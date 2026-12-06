# HLS WebVTT Timestamp Mapping Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON header with the WebVTT header text and cues as an array of records with start, end, expected_start and expected_end. Times use the supported MM:SS.mmm or HH:MM:SS.mmm forms. Expected ticks are unsigned 33-bit integers.

Limit JSON to 64 KiB, 16 levels and 4,096 lexical tokens. The header is at most 4,096 characters and the cue count at most 256.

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

WRAP = 1 << 33
TIMESTAMP = re.compile(r"(?:(\d{2,4}):)?([0-5]\d):([0-5]\d)\.(\d{3})", flags=re.ASCII)


def milliseconds(value):
    value = text_value(value, 16, "invalid_vtt_timestamp")
    match = TIMESTAMP.fullmatch(value)
    require(match is not None, "invalid_vtt_timestamp")
    hours, minute, second, millisecond = (int(part or 0) for part in match.groups())
    return ((hours * 60 + minute) * 60 + second) * 1000 + millisecond


def timestamp_map(header):
    require(type(header) is str and 0 < len(header) <= 4096, "header_limit")
    lines = header.splitlines()
    require(lines and (lines[0] == "WEBVTT" or lines[0].startswith(("WEBVTT ", "WEBVTT\t"))),
            "missing_webvtt")
    metadata = []
    for line in lines[1:]:
        if not line:
            break
        if line.startswith("X-TIMESTAMP-MAP"):
            require(line.startswith("X-TIMESTAMP-MAP="), "invalid_timestamp_map")
            metadata.append(line.split("=", 1)[1])
    if not metadata:
        return 0, 0
    require(len(metadata) == 1, "multiple_timestamp_maps")
    parts = [piece.partition(":") for piece in metadata[0].split(",")]
    require(len(parts) == 2 and all(sep for _, sep, _ in parts), "invalid_timestamp_map")
    fields = {name: data for name, _, data in parts}
    require(fields.keys() == {"LOCAL", "MPEGTS"}, "invalid_timestamp_map")
    pts = fields["MPEGTS"]
    require(re.fullmatch(r"[0-9]{1,10}", pts) is not None, "invalid_mpegts")
    return milliseconds(fields["LOCAL"]), integer_value(int(pts), 0, WRAP - 1, "invalid_mpegts")


def inspect(data):
    d = evidence_map(data, "header cues")
    local, clock = timestamp_map(d["header"])
    found = []
    for index, cue in enumerate(items(d["cues"], 256, "cue_limit")):
        d = evidence_map(cue, "start end expected_start expected_end", "invalid_cue")
        start, end = milliseconds(d["start"]), milliseconds(d["end"])
        require(start < end, "invalid_cue_order")
        actual = [(clock + 90 * (time - local)) % WRAP for time in (start, end)]
        oracle = [integer_value(d[k], 0, WRAP - 1, "invalid_expected_tick")
                  for k in ("expected_start", "expected_end")]
        if actual != oracle:
            found.append(finding("cue_clock_mismatch", "project_policy", cue=index,
                                 expected=oracle, actual=actual))
    return found


def self_test():
    header = f"WEBVTT\nX-TIMESTAMP-MAP=LOCAL:00:00:00.000,MPEGTS:{WRAP-45000}\n\n"
    cue = {"start": "00:01.000", "end": "00:02.000", "expected_start": 45000, "expected_end": 135000}
    assert inspect({"header": header, "cues": [cue]}) == []
    assert inspect({"header": header, "cues": [{**cue, "expected_end": 1}]})[0]["actual"] == [45000, 135000]
    assert timestamp_map("WEBVTT\n\n") == (0, 0)
    expect_error("invalid_mpegts", timestamp_map, header.replace(str(WRAP-45000), str(WRAP)))
    expect_error("invalid_vtt_timestamp", inspect, {"header": header, "cues": [{**cue, "start": "bad"}]})
    expect_error("cue_limit", inspect, {"header": header, "cues": [cue] * 257})
    return ["positive", "negative", "default_map", "overflow_mpegts", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
