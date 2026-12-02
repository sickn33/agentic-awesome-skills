# MQTT 5 Session Recovery Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON clean_start (boolean), session_state_before (boolean or null), connack_hex (complete packet as contiguous hex), expected_message_ids and observed_message_ids (arrays of bounded synthetic identifiers).

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Check at most 64 decoded packet bytes, four bytes per variable integer and 128 items in either delivery list.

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

MAX_FRAME = 64


def variable_integer(buffer, start):
    n = 0
    for index in range(4):
        require(start + index < len(buffer), "truncated_variable_integer")
        byte = buffer[start + index]
        n += (byte & 127) << (7 * index)
        if byte < 128:
            require(index == 0 or byte != 0, "nonminimal_variable_integer")
            return n, start + index + 1
    raise InputError("variable_integer_too_long")


def connack(value):
    value = text_value(value, 2 * MAX_FRAME, "connack_byte_limit")
    require(len(value) % 2 == 0 and re.fullmatch(r"[0-9a-fA-F]+", value), "invalid_connack_hex")
    buffer = bytes.fromhex(value)
    require(buffer[0] == 0x20, "invalid_connack_packet_type")
    length, start = variable_integer(buffer, 1)
    require(length <= MAX_FRAME - start, "connack_byte_limit")
    require(length == len(buffer) - start and length >= 3, "connack_length_mismatch")
    flags, reason = buffer[start], buffer[start + 1]
    require(flags & 0xFE == 0, "invalid_connack_flags")
    props, first_property = variable_integer(buffer, start + 2)
    require(first_property + props == len(buffer), "invalid_property_length")
    require(props == 0, "unsupported_connack_properties")
    return bool(flags & 1), reason


def ids(raw):
    result = []
    for value in items(raw, 128, "delivery_limit"):
        value = text_value(value, 64, "invalid_delivery_id")
        require(re.fullmatch(r"[A-Za-z0-9_-]+", value), "invalid_delivery_id")
        result.append(value)
    return result


def inspect(raw):
    model = evidence_map(raw, "clean_start session_state_before connack_hex expected_message_ids observed_message_ids")
    clean, before = model["clean_start"], model["session_state_before"]
    require(type(clean) is bool and (before is None or type(before) is bool), "invalid_session_state")
    expected, observed = ids(model["expected_message_ids"]), ids(model["observed_message_ids"])
    require(len(expected) == len(set(expected)), "duplicate_expected_delivery")
    present, reason = connack(model["connack_hex"])
    found = []
    if reason != 0:
        if present:
            found.append(finding("session_present_on_failed_connection", "spec"))
        found.append(finding("connection_not_accepted_in_fixture", "project_policy", reason=reason))
        return found
    if clean or before is not None:
        wanted = not clean and before
        if present != wanted:
            found.append(finding("session_present_disagrees", "spec", expected=wanted, actual=present))
    else:
        found.append(finding("prior_session_state_missing", "unverified"))
    want, seen = set(expected), set(observed)
    if want != seen:
        found.append(finding("delivery_set_disagrees", "project_policy",
                             missing_count=len(want - seen), unexpected_count=len(seen - want)))
    return found


def self_test():
    data = {"clean_start": False, "session_state_before": True, "connack_hex": "2003010000",
            "expected_message_ids": ["event-27"], "observed_message_ids": ["event-27", "event-27"]}
    assert inspect(data) == []
    assert {x["code"] for x in inspect({**data, "connack_hex": "2003000000", "observed_message_ids": []})} == {
        "session_present_disagrees", "delivery_set_disagrees"}
    assert inspect({**data, "clean_start": True})[0]["expected"] is False
    assert inspect({**data, "session_state_before": None})[0]["status"] == "unverified"
    assert inspect({**data, "connack_hex": "2003018000"})[0]["code"] == "session_present_on_failed_connection"
    expect_error("nonminimal_variable_integer", connack, "208300000000")
    expect_error("connack_length_mismatch", connack, "20030100")
    expect_error("connack_byte_limit", connack, "20ff7f")
    expect_error("delivery_limit", inspect, {**data, "observed_message_ids": ["item"] * 129})
    return ["positive", "negative", "clean_start", "unknown_prior_session", "negative_connack",
            "malformed", "truncated_frame", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
