# pkg-config Static Link Closure Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON dynamic_flags, static_flags, expected_dynamic, expected_static (ordered -l tokens) and link_exit, run_exit, observed and expected. Missing outcomes use null.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens, up to 32 ordered tokens per list and 80 characters per token.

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


def tokens(value):
    result = []
    for token in items(value, 32, "flag_limit"):
        token = text_value(token, 80, "invalid_library_flag")
        require(re.fullmatch(r"-l[A-Za-z0-9_+.-]+", token), "invalid_library_flag")
        result.append(token)
    return result


def inspect(raw):
    model = evidence_map(raw, "dynamic_flags static_flags expected_dynamic expected_static link_exit run_exit observed expected")
    ordinary, static, want_dynamic, want_static = (
        tokens(model[field]) for field in ("dynamic_flags", "static_flags", "expected_dynamic", "expected_static"))
    require(bool(want_dynamic) and bool(want_static), "expected_flags_required")
    link = None if model["link_exit"] is None else integer_value(model["link_exit"], 0, 255, "invalid_link_exit")
    run = None if model["run_exit"] is None else integer_value(model["run_exit"], 0, 255, "invalid_run_exit")
    expected = integer_value(model["expected"], -10**9, 10**9)
    observed = None if model["observed"] is None else integer_value(model["observed"], -10**9, 10**9)
    found = []
    if ordinary != want_dynamic:
        found.append(finding("ordinary_library_flags_disagree", "project_policy", expected=want_dynamic, actual=ordinary))
    if static != want_static:
        found.append(finding("static_library_flags_disagree", "project_policy", expected=want_static, actual=static))
    if link is None:
        found.append(finding("link_not_observed", "unverified"))
    elif link != 0:
        found.append(finding("downstream_link_failed", "compatibility", exit=link))
    elif run is None:
        found.append(finding("consumer_run_not_observed", "unverified"))
    elif run != 0 or observed != expected:
        found.append(finding("downstream_consumer_disagrees", "project_policy", exit=run,
                             expected=expected, actual=observed))
    return found


def self_test():
    data = {"dynamic_flags": ["-ldemo"], "static_flags": ["-ldemo", "-lhelper"],
            "expected_dynamic": ["-ldemo"], "expected_static": ["-ldemo", "-lhelper"],
            "link_exit": 0, "run_exit": 0, "observed": 42, "expected": 42}
    assert inspect(data) == []
    assert [x["code"] for x in inspect({**data, "static_flags": ["-ldemo"], "link_exit": 1,
                                       "run_exit": None, "observed": None})] == [
        "static_library_flags_disagree", "downstream_link_failed"]
    assert inspect({**data, "static_flags": ["-lhelper", "-ldemo"]})[0]["code"] == "static_library_flags_disagree"
    assert inspect({**data, "observed": 41})[0]["code"] == "downstream_consumer_disagrees"
    assert inspect({**data, "link_exit": None})[0]["status"] == "unverified"
    expect_error("invalid_library_flag", inspect, {**data, "static_flags": ["-Wl,arbitrary"]})
    expect_error("flag_limit", inspect, {**data, "static_flags": ["-ldemo"] * 33})
    return ["positive", "negative", "ordered_flags", "consumer_value", "missing_observation", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
