# HTTP Precondition Order Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON keys method, etag, modified, if_match, if_unmodified_since, if_none_match, if_modified_since, observed_status and observed_writes. Supply field lists as null, the string `*`, or an array of syntactically valid ASCII ETags. Times are integral seconds and absent conditional dates are null.

Limit JSON to 64 KiB, 16 levels and 4,096 lexical tokens. Each validator list has at most 16 tags of at most 192 characters. Times must be within 0 to 4,102,444,800.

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

ETAG = re.compile(r'(?:W/)?"[!#-~]*"')


def tag(value):
    value = text_value(value, 192, "invalid_etag")
    require(ETAG.fullmatch(value), "invalid_etag")
    return value


def validators(value):
    if value is None or value == "*":
        return value
    values = items(value, 16, "invalid_etag_list")
    require(bool(values), "invalid_etag_list")
    return [tag(item) for item in values]


def timestamp(value):
    return None if value is None else integer_value(value, 0, 4_102_444_800, "invalid_date")


def expected_status(method, current, modified, match, unmodified, none_match, since):
    if match is not None:
        if match != "*" and (current.startswith("W/") or current not in match):
            return 412
    elif unmodified is not None and modified > unmodified:
        return 412
    if none_match is not None:
        weak = current.removeprefix("W/")
        if none_match == "*" or any(v.removeprefix("W/") == weak for v in none_match):
            return 304 if method in ("GET", "HEAD") else 412
    elif method in ("GET", "HEAD") and since is not None and modified <= since:
        return 304
    return 204 if method == "PATCH" else 200


def inspect(data):
    d = evidence_map(data, "method etag modified if_match if_unmodified_since if_none_match if_modified_since observed_status observed_writes")
    require(d["method"] in ("GET", "HEAD", "PATCH"), "unsupported_method")
    modified = timestamp(d["modified"])
    require(modified is not None, "missing_last_modified")
    status = expected_status(d["method"], tag(d["etag"]), modified, validators(d["if_match"]),
                             timestamp(d["if_unmodified_since"]), validators(d["if_none_match"]),
                             timestamp(d["if_modified_since"]))
    observed_status = integer_value(d["observed_status"], 100, 599)
    observed_writes = integer_value(d["observed_writes"], 0, 16)
    findings = []
    if observed_status != status:
        basis = "spec" if status in (304, 412) else "project_policy"
        findings.append(finding("precondition_status", basis, expected=status, actual=observed_status))
    writes = int(status == 204)
    if observed_writes != writes:
        findings.append(finding("fixture_mutation_count", "project_policy",
                                expected=writes, actual=observed_writes))
    return findings


def self_test():
    fixture = {"method": "PATCH", "etag": '"v2"', "modified": 100, "if_match": ['"v2"'],
               "if_unmodified_since": 10, "if_none_match": None, "if_modified_since": None,
               "observed_status": 204, "observed_writes": 1}
    assert inspect(fixture) == []
    assert {x["code"] for x in inspect({**fixture, "if_match": ['"v1"']})} == {
        "precondition_status", "fixture_mutation_count"}
    read = {**fixture, "method": "GET", "if_match": None, "if_unmodified_since": None,
            "if_none_match": ['W/"v2"'], "if_modified_since": 0,
            "observed_status": 304, "observed_writes": 0}
    assert inspect(read) == []
    assert expected_status("GET", '"v2"', 100, None, None, ['"v0"'], 200) == 200
    expect_error("invalid_etag", inspect, {**fixture, "if_match": ["v2"]})
    expect_error("invalid_etag_list", inspect, {**fixture, "if_match": ['"v2"'] * 17})
    return ["positive", "negative", "weak_get", "date_precedence", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
