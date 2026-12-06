# Rust and C FFI Struct Layout Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON representation C, expected_fields and c and rust. Each layout has target (the same declared target label), size, alignment and offsets with name and offset in bytes.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Accept 32 fields per layout, maximum size 4,096 bytes and alignment up to 256.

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


def name(value, limit=64, code="invalid_field"):
    value = text_value(value, limit, code)
    require(re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", value), code)
    return value


def layout(raw):
    row = evidence_map(raw, "target size alignment offsets", "invalid_layout")
    target = text_value(row["target"], 80, "invalid_target")
    require(re.fullmatch(r"[A-Za-z0-9_]+(?:-[A-Za-z0-9_.]+){2,3}", target), "invalid_target")
    size = integer_value(row["size"], 1, 4096, "invalid_size")
    align = integer_value(row["alignment"], 1, 256, "invalid_alignment")
    require(align & (align - 1) == 0 and size % align == 0, "invalid_size_alignment")
    offsets = {}
    for field in items(row["offsets"], 32, "field_limit"):
        record = evidence_map(field, "name offset", "invalid_field")
        member = name(record["name"])
        require(member not in offsets, "duplicate_field")
        offsets[member] = integer_value(record["offset"], 0, size - 1, "invalid_offset")
    require(bool(offsets), "fields_required")
    return target, size, align, offsets


def inspect(raw):
    record = evidence_map(raw, "representation expected_fields c rust")
    require(record["representation"] == "C", "requires_c_representation")
    expected = [name(x) for x in items(record["expected_fields"], 32, "field_limit")]
    require(bool(expected) and len(set(expected)) == len(expected), "invalid_expected_fields")
    c, rust = layout(record["c"]), layout(record["rust"])
    if c[0] != rust[0]:
        return [finding("different_compilation_targets", "unverified")]
    found = []
    for key, left, right in (("size", c[1], rust[1]), ("alignment", c[2], rust[2])):
        if left != right:
            found.append(finding("layout_disagrees", "compatibility", measure=key, c=left, rust=right))
    for member in expected:
        if member not in c[3] or member not in rust[3]:
            found.append(finding("offset_capture_missing", "unverified", member=member))
        elif c[3][member] != rust[3][member]:
            found.append(finding("member_offset_disagrees", "compatibility", member=member,
                                 c=c[3][member], rust=rust[3][member]))
    return found


def self_test():
    layout1 = {"target": "x86_64-unknown-linux-gnu", "size": 8, "alignment": 4,
               "offsets": [{"name": "flags", "offset": 0}, {"name": "length", "offset": 4}]}
    data = {"representation": "C", "expected_fields": ["flags", "length"], "c": layout1, "rust": layout1}
    assert inspect(data) == []
    layout2 = {**layout1, "offsets": [{"name": "flags", "offset": 4}, {"name": "length", "offset": 0}]}
    assert [f["member"] for f in inspect({**data, "rust": layout2})] == ["flags", "length"]
    assert inspect({**data, "rust": {**layout1, "target": "aarch64-apple-darwin"}})[0]["status"] == "unverified"
    assert inspect({**data, "c": {**layout1, "offsets": layout1["offsets"][:1]}})[0]["code"] == "offset_capture_missing"
    expect_error("invalid_size_alignment", inspect, {**data, "rust": {**layout1, "alignment": 3}})
    expect_error("field_limit", inspect, {**data, "expected_fields": ["member"] * 33})
    return ["positive", "negative", "different_target", "missing_offset", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
