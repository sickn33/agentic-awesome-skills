# HTTP 304 Cache Freshening Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Supply JSON keys status (304), validator (one strong quoted ETag), cache_control, before and after. Each record has id, eligible, etag, cache_control and a lowercase body_sha256 hex value. Record membership, tags and eligibility must remain fixed in the capture.

Limit JSON to 64 KiB, 16 levels and 4,096 lexical tokens. Each capture has at most 64 records. Identifiers, tags and header fields are bounded before matching.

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

STRONG = re.compile(r'"[!#-~]*"')
HASH = re.compile(r"[0-9a-f]{64}")


def etag(raw):
    token = text_value(raw, 160, "invalid_strong_validator")
    require(STRONG.fullmatch(token) is not None, "invalid_strong_validator")
    return token


def records(value):
    by_id = {}
    for row in items(value, 64, "stored_record_limit"):
        d = evidence_map(row, "id eligible etag cache_control body_sha256", "stored_record")
        key = text_value(d["id"], 80, "invalid_record_id")
        require(type(d["eligible"]) is bool and key not in by_id, "stored_record")
        tag = etag(d["etag"])
        control = text_value(d["cache_control"], 256)
        digest = text_value(d["body_sha256"], 64)
        require(HASH.fullmatch(digest) is not None, "invalid_body_digest")
        by_id[key] = (d["eligible"], tag, control, digest)
    return by_id


def inspect(data):
    d = evidence_map(data, "status validator cache_control before after")
    require(type(d["status"]) is int and d["status"] == 304, "requires_304")
    new_tag, new_control = etag(d["validator"]), text_value(d["cache_control"], 256)
    before, after = records(d["before"]), records(d["after"])
    require(before.keys() == after.keys(), "fixture_record_set_changed")
    found = []
    for key, (eligible, tag, control, digest) in sorted(before.items()):
        new_eligible, actual_tag, actual_control, actual_digest = after[key]
        require(new_eligible == eligible and actual_tag == tag, "fixture_identity_changed")
        expected = new_control if eligible and tag == new_tag else control
        if actual_control != expected:
            found.append(finding("freshening_wrong_record_or_field", "spec", record=key))
        if actual_digest != digest:
            found.append(finding("stored_body_changed", "project_policy", record=key))
    return found


def self_test():
    a = {"id": "en", "eligible": True, "etag": '"en-1"', "cache_control": "max-age=0",
         "body_sha256": "a" * 64}
    b = {**a, "id": "fr", "eligible": False, "etag": '"fr-1"'}
    changed = {**a, "cache_control": "max-age=60"}
    fixture = {"status": 304, "validator": a["etag"], "cache_control": "max-age=60",
               "before": [a, b], "after": [changed, b]}
    assert inspect(fixture) == []
    assert {x["record"] for x in inspect({**fixture, "after": [a, {**b, "cache_control": "max-age=60"}]})} == {"en", "fr"}
    assert inspect({**fixture, "validator": '"other"', "after": [a, b]}) == []
    assert inspect({**fixture, "after": [{**changed, "body_sha256": "b" * 64}, b]})[0]["code"] == "stored_body_changed"
    expect_error("invalid_strong_validator", inspect, {**fixture, "validator": 'W/"en-1"'})
    expect_error("stored_record_limit", inspect, {**fixture, "before": [a] * 65})
    return ["positive", "negative", "unknown_validator", "retained_body", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
