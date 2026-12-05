# HTTP Content Digest Verification verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Provide JSON keys content_digest, repr_digest, content_b64 and representation_b64. Each is either null or a string. Digest strings use the scoped `sha-256=:BASE64:` or `sha-512=:BASE64:` form. Body strings are canonical Base64.

Limit JSON to 64 KiB, 16 levels and 4,096 lexical tokens. Each Base64 body has at most 24,000 characters. Cap digest fields at 200 characters and reject an incorrect decoded digest length.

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


import base64
import binascii
import hashlib
import hmac
import re

DIGEST = re.compile(r"(sha-256|sha-512)=:([A-Za-z0-9+/=]+):")
ALGORITHMS = {"sha-256": hashlib.sha256, "sha-512": hashlib.sha512}


def binary(value, limit):
    require(type(value) is str and len(value) <= limit, "base64_limit")
    try:
        output = base64.b64decode(value, validate=True)
    except (ValueError, binascii.Error):
        raise InputError("invalid_base64") from None
    require(base64.b64encode(output).decode() == value, "noncanonical_base64")
    return output


def field(value):
    value = text_value(value, 200, "digest_field_limit")
    match = DIGEST.fullmatch(value)
    require(match is not None, "unsupported_or_malformed_digest_field")
    algorithm = ALGORITHMS[match[1]]
    expected = binary(match[2], 96)
    require(len(expected) == algorithm().digest_size, "digest_byte_length")
    return algorithm, expected


def inspect(data):
    d = evidence_map(data, "content_digest repr_digest content_b64 representation_b64")
    found = []
    for label, content in (("content_digest", "content_b64"), ("repr_digest", "representation_b64")):
        if d[label] is None:
            continue
        algorithm, expected = field(d[label])
        if d[content] is None:
            found.append(finding("bytes_not_supplied", "unverified", field=label))
            continue
        raw = binary(d[content], 24000)
        if not hmac.compare_digest(algorithm(raw).digest(), expected):
            found.append(finding("digest_mismatch", "spec", field=label))
    if d["content_digest"] is None and d["repr_digest"] is None:
        found.append(finding("no_digest_fields", "unverified"))
    return found


def encoded(raw):
    return base64.b64encode(raw).decode()


def self_test():
    whole, piece = b"0123456789", b"234"
    good = {"content_digest": f"sha-256=:{encoded(hashlib.sha256(piece).digest())}:",
            "repr_digest": f"sha-512=:{encoded(hashlib.sha512(whole).digest())}:",
            "content_b64": encoded(piece), "representation_b64": encoded(whole)}
    assert inspect(good) == []
    assert inspect({**good, "content_b64": encoded(whole)}) == [
        {"code": "digest_mismatch", "basis": "spec", "field": "content_digest"}]
    assert inspect({**good, "representation_b64": None})[0]["status"] == "unverified"
    expect_error("unsupported_or_malformed_digest_field", inspect,
                 {**good, "repr_digest": "sha-512=abcd"})
    expect_error("invalid_base64", inspect, {**good, "content_b64": "*"})
    expect_error("base64_limit", inspect, {**good, "content_b64": "A" * 24001})
    return ["positive", "negative", "missing_representation", "malformed",
            "bad_payload_encoding", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
