# OpenTimelineIO Edit Range Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Provide JSON clips containing records with clip, source_range and available_range. Each range is null or contains start and duration. Each time has integer value, rate_n, rate_d. A time in seconds is value times rate_d divided by rate_n.

Limit JSON to 64 KiB, 16 levels and 4,096 lexical tokens. Compare up to 256 clips with signed integer frame values, bounded positive rate factors and nonnegative duration.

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


from fractions import Fraction


def instant(raw):
    d = evidence_map(raw, "value rate_n rate_d", "invalid_rational_time")
    frames = integer_value(d["value"], -10**9, 10**9, "time_value")
    rate_n = integer_value(d["rate_n"], 1, 120000, "invalid_rate")
    rate_d = integer_value(d["rate_d"], 1, 10000, "invalid_rate")
    return Fraction(frames * rate_d, rate_n)


def extent(raw):
    d = evidence_map(raw, "start duration", "invalid_time_range")
    start, duration = instant(d["start"]), instant(d["duration"])
    require(duration >= 0, "negative_duration")
    return start, start + duration


def inspect(data):
    found, seen = [], set()
    for clip in items(evidence_map(data, "clips")["clips"], 256, "clip_limit"):
        clip = evidence_map(clip, "clip source_range available_range", "invalid_clip")
        name = text_value(clip["clip"], 120)
        require(name not in seen, "duplicate_clip")
        seen.add(name)
        source = None if clip["source_range"] is None else extent(clip["source_range"])
        available = None if clip["available_range"] is None else extent(clip["available_range"])
        if available is None:
            found.append(finding("clip_range_missing", "spec", clip=name) if source is None
                         else finding("media_availability_unknown", "unverified", clip=name))
        elif source is not None and (source[0] < available[0] or source[1] > available[1]):
            found.append(finding("trim_outside_available", "project_policy", clip=name,
                                 source_seconds=list(map(str, source)),
                                 available_seconds=list(map(str, available))))
    return found


def time(frames, rate=24):
    return {"value": frames, "rate_n": rate, "rate_d": 1}


def time_range(start, length, rate=24):
    return {"start": time(start, rate), "duration": time(length, rate)}


def self_test():
    clip = {"clip": "scene", "source_range": time_range(24, 48),
            "available_range": time_range(25, 50, 25)}
    assert inspect({"clips": [clip]}) == []
    past_end = {**clip, "source_range": time_range(24, 50)}
    assert inspect({"clips": [past_end]})[0]["source_seconds"] == ["1", "37/12"]
    assert inspect({"clips": [{**clip, "source_range": None}]}) == []
    assert inspect({"clips": [{**clip, "available_range": None}]})[0]["status"] == "unverified"
    assert inspect({"clips": [{**clip, "available_range": None, "source_range": None}]})[0]["code"] == "clip_range_missing"
    malformed = {**clip, "source_range": time_range(24, 48, 0)}
    expect_error("invalid_rate", inspect, {"clips": [malformed]})
    expect_error("clip_limit", inspect, {"clips": [clip] * 257})
    return ["positive", "negative", "implicit_source", "unknown_media", "missing_clip_range",
            "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
