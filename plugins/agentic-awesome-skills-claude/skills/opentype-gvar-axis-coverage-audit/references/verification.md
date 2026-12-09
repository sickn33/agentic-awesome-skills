# OpenType gvar Axis and Glyph Coverage Audit verification

## Evidence contract

Supply fvar_axes, maxp_glyphs, gvar_axes, gvar_glyphs, offset_width in bytes, data_base, table_length and raw offsets including the sentinel.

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


def inspect(capture):
    row = evidence_map(capture, "fvar_axes maxp_glyphs gvar_axes gvar_glyphs offset_width data_base table_length offsets")
    ga, fa = (integer_value(row[k], 1, 64, "axis_count_limit") for k in ("gvar_axes", "fvar_axes"))
    gg, mg = (integer_value(row[k], 1, 512, "glyph_count_limit") for k in ("gvar_glyphs", "maxp_glyphs"))
    width = integer_value(row["offset_width"], 2, 4, "invalid_gvar_offset_width")
    require(width in (2, 4), "invalid_gvar_offset_width")
    min_base = 20 + (gg + 1) * width
    total = integer_value(row["table_length"], min_base, 16 * 1024 * 1024)
    base = integer_value(row["data_base"], min_base, total, "invalid_gvar_data_base")
    raw = items(row["offsets"], 513)
    require(len(raw) == gg + 1, "gvar_offset_cardinality")
    maximum = 2 ** (width * 8) - 1
    offsets = [integer_value(v, 0, maximum, "invalid_gvar_offset") * (2 if width == 2 else 1) for v in raw]
    found = []
    if ga != fa or gg != mg:
        found.append(finding("gvar_ecosystem_counts_disagree", "spec",
                             expected=[fa, mg], observed=[ga, gg]))
    if any(a > b for a, b in zip(offsets, offsets[1:])) or max(offsets) > total - base:
        found.append(finding("gvar_offsets_outside_data", "spec"))
    return found


def self_test():
    good = dict(fvar_axes=2, maxp_glyphs=2, gvar_axes=2, gvar_glyphs=2,
                offset_width=2, data_base=28, table_length=48, offsets=[0, 5, 10])
    assert inspect(good) == []
    assert inspect({**good, "data_base": 26}) == []
    assert inspect({**good, "gvar_axes": 1}) == [
        finding("gvar_ecosystem_counts_disagree", "spec", expected=[2, 2], observed=[1, 2])]
    assert inspect({**good, "offsets": [0, 5, 11]})[0]["code"] == "gvar_offsets_outside_data"
    expect_error("invalid_gvar_data_base", inspect, {**good, "data_base": 20})
    expect_error("gvar_offset_cardinality", inspect, {**good, "offsets": [0, 5]})
    return ["positive", "minimum_data_base", "negative", "malformed",
            "data_base_inside_offset_array", "short_offset_scaling"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
