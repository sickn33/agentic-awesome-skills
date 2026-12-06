# Android APK Split Signing Consistency Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON api, application_id, version_code and apks. Each APK has id, split (null for base), application_id, version_code, verified (true, false or null) and signers_sha256 as 64-digit hex strings without separators.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Accept at most 64 APKs and eight distinct fingerprints per split.

## Run

Copy the complete code block to `verify.py` in a disposable workspace for a reviewed run. Use `python -I verify.py --self-test` for the synthetic assertions and `python -I verify.py --audit evidence.json` for explicitly supplied local evidence.

Exit 0 means the exercised profile produced no findings, or every self-test assertion ran successfully. Exit 1 from the audit means findings or incomplete evidence. Exit 2 is a structured input refusal. Runtime errors in a test fail the test process.

Spec, project policy, and compatibility findings have a `basis`. Missing evidence has `status: unverified`. The audit does not grant permission to perform the operation it is checking.

## Verification block

```python
from contextlib import contextmanager
import json
import os
from pathlib import Path
import stat
import sys

JSON_LIMIT = 65536


class InputError(ValueError):
    def __init__(self, code):
        self.code = code
        super().__init__(code)


def require(condition, code="invalid_evidence"):
    if not condition:
        raise InputError(code)


@contextmanager
def regular_stream(path, limit, expected=None):
    info = Path(path).lstat() if expected is None else expected
    require(stat.S_ISREG(info.st_mode), "regular_file_required")
    require(info.st_size <= limit, "byte_limit")
    flags = os.O_RDONLY | getattr(os, "O_BINARY", 0)
    flags |= getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0)
    descriptor = os.open(path, flags)
    try:
        opened = os.fstat(descriptor)
        require(stat.S_ISREG(opened.st_mode), "regular_file_required")
        require(opened.st_size <= limit, "byte_limit")
        require((opened.st_dev, opened.st_ino, opened.st_size) ==
                (info.st_dev, info.st_ino, info.st_size), "input_changed")
        with os.fdopen(descriptor, "rb", closefd=False) as stream:
            yield stream
    finally:
        os.close(descriptor)


def read_regular(path, limit):
    with regular_stream(path, limit) as stream:
        data = stream.read(limit + 1)
    require(len(data) <= limit, "byte_limit")
    return data


def pairs(items):
    result = {}
    for key, value in items:
        require(key not in result, "duplicate_json_key")
        result[key] = value
    return result


def bounded_json(data):
    require(len(data) <= JSON_LIMIT, "byte_limit")
    text = data.decode("utf-8")
    quoted = escaped = False
    depth = tokens = 0
    for char in text:
        if quoted:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                quoted = False
        elif char == '"':
            quoted = True
            tokens += 1
        elif char in "[{":
            depth += 1
            tokens += 1
            require(depth <= 16, "json_depth_limit")
        elif char in "]}":
            depth -= 1
            require(depth >= 0, "invalid_json")
        elif char in ",:":
            tokens += 1
        require(tokens <= 4096, "json_token_limit")
    def integer(value):
        require(len(value) <= 19, "json_integer_limit")
        return int(value)
    def unsupported_number(value):
        raise InputError("json_number_profile")
    return json.loads(text, object_pairs_hook=pairs, parse_int=integer,
                      parse_float=unsupported_number, parse_constant=unsupported_number)


def evidence_map(data, fields, code="invalid_record"):
    require(type(data) is dict and set(data) == set(fields.split()), code)
    return data


def text_value(value, limit=256, code="invalid_text"):
    require(type(value) is str and 0 < len(value) <= limit, code)
    require(not any(ord(c) < 32 or 0xD800 <= ord(c) <= 0xDFFF for c in value), code)
    return value


def integer_value(value, low, high, code="invalid_integer"):
    require(type(value) is int and low <= value <= high, code)
    return value


def items(value, limit, code="invalid_list"):
    require(type(value) is list and len(value) <= limit, code)
    return value


def finding(code, basis, **location):
    if basis == "unverified":
        return {"code": code, "status": "unverified", **location}
    return {"code": code, "basis": basis, **location}


def expect_error(code, operation, *args):
    try:
        operation(*args)
    except InputError as error:
        assert error.code == code, (error.code, code)
    else:
        raise AssertionError(f"missing refusal: {code}")


def audit_cli(paths):
    require(len(paths) == 1, "input_arity")
    return inspect(bounded_json(read_regular(paths[0], JSON_LIMIT)))


def main(arguments):
    if arguments == ["--self-test"]:
        if sys.flags.optimize:
            raise SystemExit("Run regression tests with Python assertions enabled.")
        names = self_test()
        print(json.dumps({"status": "pass", "cases": names}, sort_keys=True))
        return 0
    try:
        require(arguments and arguments[0] == "--audit", "use_self_test_or_audit")
        findings = audit_cli(arguments[1:])
    except InputError as error:
        print(json.dumps({"status": "refused", "code": error.code}))
        return 2
    except (UnicodeError, json.JSONDecodeError):
        print(json.dumps({"status": "refused", "code": "invalid_serialized_input"}))
        return 2
    except OSError:
        print(json.dumps({"status": "refused", "code": "input_unavailable"}))
        return 2
    print(json.dumps({"status": "findings" if findings else "pass",
                      "findings": findings}, sort_keys=True))
    return int(bool(findings))


import re

APP_ID = r"[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+"


def app_id(value):
    value = text_value(value, 200, "invalid_application_id")
    require(re.fullmatch(APP_ID, value), "invalid_application_id")
    return value


def checksum_set(value):
    result = set()
    for digest in items(value, 8, "signer_limit"):
        digest = text_value(digest, 64, "invalid_fingerprint")
        require(re.fullmatch(r"[0-9A-Fa-f]{64}", digest), "invalid_fingerprint")
        digest = digest.lower()
        require(digest not in result, "duplicate_fingerprint")
        result.add(digest)
    return result


def inspect(raw):
    model = evidence_map(raw, "api application_id version_code apks")
    integer_value(model["api"], 33, 34, "unsupported_api_band")
    package = app_id(model["application_id"])
    version = integer_value(model["version_code"], 1, 2**63 - 1, "invalid_version_code")
    parsed, used, found = {}, set(), []
    for raw_apk in items(model["apks"], 64, "apk_limit"):
        apk = evidence_map(raw_apk, "id split application_id version_code verified signers_sha256", "invalid_apk")
        index = len(parsed)
        name = text_value(apk["id"], 80)
        split = None if apk["split"] is None else text_value(apk["split"], 80, "invalid_split_name")
        require(name not in used and split not in parsed, "duplicate_apk_or_split")
        used.add(name)
        verified = apk["verified"]
        require(verified is None or type(verified) is bool, "invalid_verification_state")
        signers = checksum_set(apk["signers_sha256"])
        require(verified is not True or bool(signers), "verified_signers_required")
        if app_id(apk["application_id"]) != package:
            found.append(finding("application_id_disagrees", "project_policy", apk=index))
        if integer_value(apk["version_code"], 1, 2**63 - 1) != version:
            found.append(finding("version_code_disagrees", "project_policy", apk=index))
        if verified is None:
            found.append(finding("apk_verification_missing", "unverified", apk=index))
        elif verified is False:
            found.append(finding("apk_verification_failed", "compatibility", apk=index))
        parsed[split] = (index, verified, signers, apk["application_id"], apk["version_code"])
    if None not in parsed:
        return [*found, finding("base_apk_missing", "spec")]
    _, base_verified, base_signers, base_package, base_version = parsed[None]
    for split, (index, verified, signers, split_package, split_version) in parsed.items():
        if split is None:
            continue
        if split_package != base_package or split_version != base_version:
            found.append(finding("split_release_identity_mismatch", "spec", apk=index))
        if base_verified is True and verified is True and signers != base_signers:
            found.append(finding("verified_signer_set_mismatch", "spec", apk=index))
    return found


def self_test():
    digest_a, digest_b = "aa" * 32, "bb" * 32
    base = {"id": "base", "split": None, "application_id": "org.example.reader",
            "version_code": 112, "verified": True, "signers_sha256": [digest_a, digest_b]}
    split = {**base, "id": "arm", "split": "config.arm64", "signers_sha256": [digest_b.upper(), digest_a]}
    model = {"api": 34, "application_id": base["application_id"], "version_code": 112, "apks": [base, split]}
    assert inspect(model) == []
    assert inspect({**model, "apks": [base, {**split, "signers_sha256": [digest_a]}]}) == [
        finding("verified_signer_set_mismatch", "spec", apk=1)]
    assert {x["code"] for x in inspect({**model, "apks": [base, {**split, "version_code": 113}]})} == {
        "version_code_disagrees", "split_release_identity_mismatch"}
    assert inspect({**model, "apks": [split]}) == [finding("base_apk_missing", "spec")]
    assert inspect({**model, "apks": [base, {**split, "verified": None, "signers_sha256": []}]})[0]["status"] == "unverified"
    expect_error("invalid_verification_state", inspect, {**model, "apks": [base, {**split, "verified": "true"}]})
    expect_error("apk_limit", inspect, {**model, "apks": [base] * 65})
    return ["positive", "negative", "version_mismatch", "base_required", "unverified_signers", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
