# Kubernetes PDB Eviction Feasibility Review verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON generation, observed_generation, expected, healthy, min_available, max_unavailable and disruptions_allowed. Supply one null budget and one nonnegative integer or canonical 0% through 100%.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Counts are bounded to 10,000 and generation numbers to one billion.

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


def scaled(value, expected):
    if type(value) is int:
        return integer_value(value, 0, 10000, "invalid_budget")
    require(type(value) is str and len(value) <= 4 and re.fullmatch(r"(?:0|[1-9][0-9]?|100)%", value),
            "invalid_budget")
    return (int(value[:-1]) * expected + 99) // 100


def inspect(data):
    d = evidence_map(data, "generation observed_generation expected healthy min_available max_unavailable disruptions_allowed")
    generation = integer_value(d["generation"], 1, 10**9)
    observed = integer_value(d["observed_generation"], 0, 10**9)
    expected = integer_value(d["expected"], 0, 10000)
    healthy = integer_value(d["healthy"], 0, 10000)
    actual = integer_value(d["disruptions_allowed"], 0, 10000)
    require((d["min_available"] is None) != (d["max_unavailable"] is None), "ambiguous_budget")
    if d["min_available"] is not None:
        desired = scaled(d["min_available"], expected)
    else:
        desired = max(0, expected - scaled(d["max_unavailable"], expected))
    if generation != observed:
        return [finding("stale_budget_generation", "unverified",
                        generation=generation, observed_generation=observed)]
    allowance = max(0, healthy - desired) if expected > 0 else 0
    if actual != allowance:
        return [finding("budget_snapshot_disagrees", "compatibility",
                        desired_healthy=desired, expected=allowance, actual=actual)]
    return []


def self_test():
    sample = {"generation": 4, "observed_generation": 4, "expected": 7, "healthy": 7,
              "min_available": None, "max_unavailable": "30%", "disruptions_allowed": 3}
    assert inspect(sample) == []
    assert inspect({**sample, "disruptions_allowed": 2})[0]["expected"] == 3
    assert inspect({**sample, "max_unavailable": None, "min_available": "50%"}) == []
    assert inspect({**sample, "observed_generation": 3})[0]["status"] == "unverified"
    expect_error("invalid_budget", inspect, {**sample, "max_unavailable": "101%"})
    expect_error("invalid_integer", inspect, {**sample, "expected": 10001})
    return ["positive", "negative", "minimum_percentage", "stale_generation", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
