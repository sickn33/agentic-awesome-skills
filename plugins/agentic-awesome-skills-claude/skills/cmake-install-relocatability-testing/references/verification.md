# CMake Install Relocatability Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON flavor (posix or win32), old_prefix, moved_prefix, old_available (boolean or null), target_locations, imported_includes and consumer. The consumer fields are configure_exit, build_exit, run_exit, value and expected. Use null for unavailable evidence.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Accept at most 16 paths per property and 480 characters per path.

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


from pathlib import PurePosixPath, PureWindowsPath


def normalized(value, flavor):
    value = text_value(value, 480, "invalid_absolute_path")
    parts = value.replace("\\", "/").split("/") if flavor == "win32" else value.split("/")
    require(all(p not in (".", "..") for p in parts), "unnormalized_absolute_path")
    if flavor == "win32":
        path = PureWindowsPath(value)
        require(path.is_absolute() and len(path.drive) == 2 and path.drive[0].isascii()
                and path.drive[0].isalpha() and path.drive[1] == ":", "invalid_absolute_path")
        require(all(p == "" or (p.rstrip(" .") == p) for p in parts), "unnormalized_absolute_path")
    else:
        require("\\" not in value and not value.startswith("//"), "invalid_absolute_path")
        path = PurePosixPath(value)
        require(path.is_absolute(), "invalid_absolute_path")
    return path


def inspect(raw):
    model = evidence_map(raw, "flavor old_prefix moved_prefix old_available target_locations imported_includes consumer")
    flavor = model["flavor"]
    require(flavor in ("posix", "win32"), "unsupported_path_flavor")
    old, current = (normalized(model[key], flavor) for key in ("old_prefix", "moved_prefix"))
    require(not current.is_relative_to(old) and not old.is_relative_to(current), "prefixes_overlap")
    available = model["old_available"]
    require(available is None or type(available) is bool, "invalid_prefix_evidence")
    found = []
    if available is not False:
        found.append(finding("original_prefix_absence_unverified", "unverified"))
    for key in ("target_locations", "imported_includes"):
        locations = items(model[key], 16, "target_path_limit")
        if not locations:
            found.append(finding("target_path_capture_missing", "unverified", field=key))
        for index, value in enumerate(locations):
            path = normalized(value, flavor)
            if not path.is_relative_to(current) or path == current:
                found.append(finding("path_outside_moved_prefix", "project_policy", field=key, index=index))
    run = evidence_map(model["consumer"], "configure_exit build_exit run_exit value expected", "invalid_consumer")
    exits = [None if run[key] is None else integer_value(run[key], 0, 255, "invalid_exit_code")
             for key in ("configure_exit", "build_exit", "run_exit")]
    expected = integer_value(run["expected"], -10**9, 10**9)
    actual = None if run["value"] is None else integer_value(run["value"], -10**9, 10**9)
    for stage, status in zip(("configure", "build", "run"), exits):
        if status is None:
            found.append(finding("consumer_stage_missing", "unverified", stage=stage))
            return found
        if status != 0:
            found.append(finding("consumer_stage_failed", "compatibility", stage=stage, exit=status))
            return found
    if actual != expected:
        found.append(finding("consumer_value_disagrees", "project_policy", expected=expected, actual=actual))
    return found


def self_test():
    model = {"flavor": "posix", "old_prefix": "/fixture/original", "moved_prefix": "/fixture/moved install",
             "old_available": False, "target_locations": ["/fixture/moved install/lib/libdemo.a"],
             "imported_includes": ["/fixture/moved install/include"],
             "consumer": {"configure_exit": 0, "build_exit": 0, "run_exit": 0, "value": 42, "expected": 42}}
    assert inspect(model) == []
    assert inspect({**model, "imported_includes": ["/fixture/moved installer/include"]}) == [
        finding("path_outside_moved_prefix", "project_policy", field="imported_includes", index=0)]
    assert inspect({**model, "consumer": {**model["consumer"], "value": 41}})[0]["code"] == "consumer_value_disagrees"
    assert inspect({**model, "old_available": None})[0]["status"] == "unverified"
    windows = {**model, "flavor": "win32", "old_prefix": "C:/tmp/original", "moved_prefix": "C:/tmp/new",
               "target_locations": ["c:/TMP/NEW/lib/demo.lib"], "imported_includes": ["C:/tmp/new/include"]}
    assert inspect(windows) == []
    expect_error("unnormalized_absolute_path", inspect, {**model, "target_locations": ["/fixture/moved install/../original/lib"]})
    expect_error("target_path_limit", inspect, {**model, "imported_includes": model["imported_includes"] * 17})
    return ["positive", "negative", "consumer_value", "old_prefix_unverified", "win32_path_profile",
            "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
