# OpenType fvar Axis and Instance Validation verification

## Evidence contract

Supply axes in fvar order, each with tag, min, default and max. Supply instances as ordered coordinate arrays. Encode positions as signed raw 16.16 integers, with one user unit equal to 65536.

Use one UTF-8 JSON file. The harness checks a 64 KiB byte limit, 16 nesting levels and a 4,096-token structural budget before JSON decoding. The exact profile enforces lower per-field limits and rejects duplicate JSON keys and nonfinite values. Wrapping checks use authorized stable regular files.

## Replay

Copy the single fenced block to `verify.py` in a disposable directory. Run `python -I verify.py --self-test` for the embedded synthetic fixtures. Run `python -I verify.py --audit capture.json` for your supplied capture.

Exit 0 indicates a clean profile or a successful test suite. Exit 1 means findings or an unverified observation. Exit 2 means a structured input refusal. Finding basis distinguishes specification requirements, project choices and compatibility. The accepted input profile can be narrower than the underlying format.

## Verification block

```python
from contextlib import contextmanager
import json
import math
import re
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
        require(len(value.lstrip("-")) <= 19, "json_integer_limit")
        return int(value)
    def decimal(value):
        require(len(value) <= 32, "json_number_limit")
        value = float(value)
        require(math.isfinite(value), "nonfinite_number")
        return value
    def unsupported_number(value):
        raise InputError("nonfinite_number")
    return json.loads(text, object_pairs_hook=pairs, parse_int=integer,
                      parse_float=decimal, parse_constant=unsupported_number)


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


def number(value, low=-10**12, high=10**12, code="invalid_number"):
    require(type(value) in (int, float) and low <= value <= high, code)
    return value


def hex_bytes(value, limit, code="invalid_hex"):
    require(type(value) is str and len(value) <= limit * 2, "hex_byte_limit")
    require(len(value) % 2 == 0 and re.fullmatch(r"[0-9A-Fa-f]*", value), code)
    return bytes.fromhex(value)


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


def fixed(value):
    return integer_value(value, -(2**31), 2**31 - 1, "invalid_fixed_16_16")


def inspect(capture):
    row = evidence_map(capture, "axes instances")
    axes = []
    seen = set()
    found = []
    for raw in items(row["axes"], 24, "axis_limit"):
        axis = evidence_map(raw, "tag min default max", "invalid_axis_record")
        tag = text_value(axis["tag"], 4)
        require(re.fullmatch(r"[A-Za-z][A-Za-z0-9 ]{3}", tag), "axis_tag_profile")
        low, default, high = (fixed(axis[k]) for k in ("min", "default", "max"))
        if tag in seen:
            found.append(finding("duplicate_variation_axis", "spec", tag=tag))
        seen.add(tag)
        if not low <= default <= high:
            found.append(finding("axis_range_disagrees", "spec", tag=tag))
        axes.append((tag, low, high))
    require(axes, "variation_axes_required")
    for index, raw in enumerate(items(row["instances"], 96, "instance_limit")):
        coords = [fixed(value) for value in items(raw, 24)]
        require(len(coords) == len(axes), "instance_axis_count")
        for (tag, low, high), value in zip(axes, coords):
            if not low <= value <= high:
                found.append(finding("named_coordinate_outside_axis", "spec", instance=index, axis=tag))
    return found


def self_test():
    scaled = 1 << 16
    good = dict(axes=[dict(tag="wght", min=100 * scaled, default=400 * scaled, max=900 * scaled)],
                instances=[[400 * scaled], [700 * scaled]])
    assert inspect(good) == []
    assert inspect({**good, "instances": [[950 * scaled]]}) == [
        finding("named_coordinate_outside_axis", "spec", instance=0, axis="wght")]
    dup_axes = [dict(tag="wght", min=100 * scaled, default=400 * scaled, max=900 * scaled)] * 2
    assert inspect({"axes": dup_axes, "instances": [[400 * scaled, 500 * scaled]]}) == [
        finding("duplicate_variation_axis", "spec", tag="wght")]
    expect_error("instance_axis_count", inspect, {"axes": dup_axes, "instances": [[400 * scaled]]})
    expect_error("axis_tag_profile", inspect, {
        **good,
        "axes": [dict(tag="1ABC", min=100 * scaled, default=400 * scaled, max=900 * scaled)],
    })
    expect_error("instance_axis_count", inspect, {**good, "instances": [[0, 1]]})
    return ["positive", "negative", "duplicate_axis_preserved", "malformed", "leading_letter_tag"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
