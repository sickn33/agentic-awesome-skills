# tus Upload Offset Recovery Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON length, initial and events. An event has method, status, request_offset, bytes (request body length), response_offset and independently observed_after. Use null for HEAD request_offset or an absent response offset. HEAD bytes must be zero.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens with at most 256 events and declared upload length at most 64 MiB.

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


UPLOAD_LIMIT = 64 * 1024 * 1024


def inspect(raw):
    d = evidence_map(raw, "length initial events")
    length = integer_value(d["length"], 0, UPLOAD_LIMIT, "invalid_upload_length")
    offset = integer_value(d["initial"], 0, length, "invalid_initial_offset")
    for index, entry in enumerate(items(d["events"], 256, "event_limit")):
        event = evidence_map(entry, "method status request_offset bytes response_offset observed_after", "invalid_event")
        method = event["method"]
        require(method in ("HEAD", "PATCH"), "unsupported_method")
        status = integer_value(event["status"], 100, 599)
        after = integer_value(event["observed_after"], 0, length, "invalid_observed_offset")
        response = None if event["response_offset"] is None else integer_value(event["response_offset"], 0, length)
        if method == "HEAD":
            require(event["request_offset"] is None and type(event["bytes"]) is int
                    and event["bytes"] == 0, "invalid_head_record")
            if status not in (200, 204) or response != offset or after != offset:
                return [finding("head_offset_disagrees", "spec", event=index, expected=offset)]
            continue
        requested = integer_value(event["request_offset"], 0, length, "invalid_patch_offset")
        sent = integer_value(event["bytes"], 0, length, "invalid_chunk_bytes")
        if requested != offset:
            if status != 409 or after != offset:
                return [finding("offset_conflict_not_preserved", "spec", event=index, expected=offset)]
            continue
        target = offset + sent
        require(target <= length, "chunk_exceeds_upload_length")
        if status != 204 or response != target or after != target:
            return [finding("accepted_patch_offset_disagrees", "project_policy",
                            event=index, expected=target, actual=after)]
        offset = target
    return []


def self_test():
    patch = {"method": "PATCH", "status": 204, "request_offset": 0,
             "bytes": 4, "response_offset": 4, "observed_after": 4}
    conflict = {**patch, "status": 409, "response_offset": None}
    head = {"method": "HEAD", "status": 200, "request_offset": None,
            "bytes": 0, "response_offset": 4, "observed_after": 4}
    last = {**patch, "request_offset": 4, "bytes": 3, "response_offset": 7, "observed_after": 7}
    data = {"length": 7, "initial": 0, "events": [patch, conflict, head, last]}
    assert inspect(data) == []
    assert inspect({**data, "events": [patch, {**conflict, "status": 204}]})[0]["code"] == "offset_conflict_not_preserved"
    assert inspect({**data, "events": [patch, {**head, "response_offset": 0}]})[0]["code"] == "head_offset_disagrees"
    expect_error("invalid_patch_offset", inspect, {**data, "events": [{**patch, "request_offset": "-1"}]})
    expect_error("event_limit", inspect, {**data, "events": [patch] * 257})
    return ["positive", "negative", "head_readback", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
