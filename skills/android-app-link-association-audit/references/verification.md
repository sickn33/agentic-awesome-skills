# Android App Link Association Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON api, application_id, release_fingerprint (uppercase colon-delimited hex), filters with host and booleans https, view, browsable, default, auto_verify, and hosts with host and statements (array of asset links statements or null).

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Accept up to 32 filters, 16 host records, 32 statements per host and 16 fingerprints per selected statement.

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

RELATION = "delegate_permission/common.handle_all_urls"
PACKAGE = r"[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+"
LABEL = r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"


def hostname(value):
    value = text_value(value, 253, "invalid_https_host").lower()
    require(re.fullmatch(fr"{LABEL}(?:\.{LABEL})+", value), "invalid_https_host")
    return value


def app(value):
    value = text_value(value, 200, "invalid_application_id")
    require(re.fullmatch(PACKAGE, value), "invalid_application_id")
    return value


def fingerprint(value):
    value = text_value(value, 95, "invalid_fingerprint")
    require(re.fullmatch(r"[0-9A-F]{2}(?::[0-9A-F]{2}){31}", value), "invalid_fingerprint")
    return value


def agrees(raw, package, signer):
    matched = False
    for record in items(raw, 32, "statements_limit"):
        require(type(record) is dict and {"relation", "target"} <= record.keys(), "invalid_statement")
        relations = [text_value(x, 160, "invalid_relation")
                     for x in items(record["relation"], 16, "relation_limit")]
        target = record["target"]
        require(type(target) is dict and "namespace" in target, "invalid_target")
        namespace = text_value(target["namespace"], 40, "invalid_namespace")
        if namespace != "android_app":
            continue
        require({"package_name", "sha256_cert_fingerprints"} <= target.keys(), "invalid_android_target")
        target_package = app(target["package_name"])
        hashes = {fingerprint(x) for x in items(target["sha256_cert_fingerprints"], 16, "fingerprint_limit")}
        require(bool(hashes), "empty_fingerprints")
        if RELATION in relations and target_package == package and signer in hashes:
            matched = True
    return matched


def inspect(raw):
    model = evidence_map(raw, "api application_id release_fingerprint filters hosts")
    integer_value(model["api"], 31, 34, "unsupported_api_band")
    package = app(model["application_id"])
    signer = fingerprint(model["release_fingerprint"])
    hosts = {}
    for doc in items(model["hosts"], 16, "host_limit"):
        document = evidence_map(doc, "host statements", "invalid_host_record")
        host = hostname(document["host"])
        require(host not in hosts, "duplicate_host")
        entry = document["statements"]
        hosts[host] = None if entry is None else agrees(entry, package, signer)
    found, verified_hosts = [], set()
    filters = items(model["filters"], 32, "filter_limit")
    require(bool(filters), "filter_required")
    for index, raw_filter in enumerate(filters):
        row = evidence_map(raw_filter, "host https view browsable default auto_verify", "invalid_filter")
        host = hostname(row["host"])
        flags = [row[k] for k in ("https", "view", "browsable", "default", "auto_verify")]
        require(all(type(val) is bool for val in flags), "invalid_filter_flag")
        if not all(flags):
            found.append(finding("filter_lacks_verification_profile", "project_policy", filter=index))
            continue
        if host in verified_hosts:
            continue
        verified_hosts.add(host)
        if hosts.get(host) is None:
            found.append(finding("association_document_missing", "unverified", filter=index))
        elif hosts[host] is False:
            found.append(finding("release_identity_unassociated", "spec", filter=index))
    return found


def self_test():
    correct = ":".join(["A1"] * 32)
    wrong = ":".join(["BB"] * 32)
    package = "org.example.reader"
    statement = {"relation": [RELATION], "target": {
        "namespace": "android_app", "package_name": package, "sha256_cert_fingerprints": [correct]}}
    row = {"host": "sample.example", "https": True, "view": True, "browsable": True,
           "default": True, "auto_verify": True}
    model = {"api": 34, "application_id": package, "release_fingerprint": correct,
             "filters": [row], "hosts": [{"host": row["host"], "statements": [statement]}]}
    assert inspect(model) == []
    assert inspect({**model, "release_fingerprint": wrong}) == [
        finding("release_identity_unassociated", "spec", filter=0)]
    assert inspect({**model, "hosts": []})[0]["status"] == "unverified"
    assert inspect({**model, "filters": [{**row, "auto_verify": False}]})[0]["code"] == "filter_lacks_verification_profile"
    wrong_relation = {**statement, "relation": ["delegate_permission/common.get_login_creds"]}
    assert inspect({**model, "hosts": [{"host": row["host"], "statements": [wrong_relation]}]})[0]["code"] == "release_identity_unassociated"
    expect_error("invalid_https_host", inspect, {**model, "filters": [{**row, "host": "*.sample.example"}]})
    expect_error("host_limit", inspect, {**model, "hosts": model["hosts"] * 17})
    return ["positive", "negative", "missing_capture", "auto_verify", "relation_scope", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
