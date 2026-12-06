# ELF RUNPATH Dependency Resolution Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON loader glibc, entry (absolute POSIX fixture path) and objects. Each has path, needed (array of bare library names) and runpath (array containing literal dollar-prefixed ORIGIN and optional slash components). An empty array denotes no fixture RUNPATH.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Check up to 64 objects, 16 needed entries and eight RUNPATH values per object.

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


from collections import deque
from pathlib import PurePosixPath
import re

LIBNAME = r"[A-Za-z0-9_+.-]+"


def captured_path(value):
    value = text_value(value, 256, "invalid_fixture_path")
    parts = value.split("/")
    require(parts[0] == "" and 3 <= len(parts) <= 12
            and all(p not in (".", "..") and re.fullmatch(LIBNAME, p) for p in parts[1:]),
            "invalid_fixture_path")
    return PurePosixPath(value)


def parse_object(raw):
    row = evidence_map(raw, "path needed runpath", "invalid_object")
    path = captured_path(row["path"])
    needed = []
    for raw_name in items(row["needed"], 16, "needed_limit"):
        name = text_value(raw_name, 80, "invalid_needed")
        require(re.fullmatch(LIBNAME, name) and name not in (".", ".."), "invalid_needed")
        needed.append(name)
    paths = []
    for value in items(row["runpath"], 8, "runpath_limit"):
        value = text_value(value, 160, "unsupported_runpath")
        require(value == "$ORIGIN" or value.startswith("$ORIGIN/"), "unsupported_runpath")
        tokens = value.split("/")
        require(all(p not in (".", "..") and re.fullmatch(LIBNAME, p) for p in tokens[1:]),
                "unsupported_runpath")
        paths.append(path.parent.joinpath(*tokens[1:]))
    return path, needed, paths


def inspect(raw):
    model = evidence_map(raw, "loader entry objects")
    require(model["loader"] == "glibc", "unsupported_loader")
    root = captured_path(model["entry"])
    objects, names = {}, set()
    for entry in items(model["objects"], 64, "object_limit"):
        path, needed, search = parse_object(entry)
        require(path not in objects and path.name not in names, "duplicate_object_basename")
        objects[path] = (needed, search)
        names.add(path.name)
    require(root in objects, "entry_object_required")
    pending, visited, found = deque([root]), {root}, []
    while pending:
        parent = pending.popleft()
        needed, dirs = objects[parent]
        for name in needed:
            child = next((directory / name for directory in dirs
                          if directory / name in objects), None)
            if child is None:
                found.append(finding("no_candidate_in_own_runpath", "compatibility",
                                     parent=parent.name, needed=name))
            elif child not in visited:
                pending.append(child)
                visited.add(child)
    return found


def self_test():
    program = {"path": "/prefix/bin/demo", "needed": ["libmain.so"], "runpath": ["$ORIGIN/lib"]}
    mainlib = {"path": "/prefix/bin/lib/libmain.so", "needed": ["libhelp.so"], "runpath": ["$ORIGIN"]}
    helper = {"path": "/prefix/bin/lib/libhelp.so", "needed": [], "runpath": []}
    data = {"loader": "glibc", "entry": program["path"], "objects": [program, mainlib, helper]}
    assert inspect(data) == []
    assert inspect({**data, "objects": [program, {**mainlib, "runpath": []}, helper]}) == [
        finding("no_candidate_in_own_runpath", "compatibility", parent="libmain.so", needed="libhelp.so")]
    assert inspect({**data, "objects": [program, mainlib]})[0]["needed"] == "libhelp.so"
    cycle = {**helper, "needed": ["libmain.so"], "runpath": ["$ORIGIN"]}
    assert inspect({**data, "objects": [program, mainlib, cycle]}) == []
    expect_error("unsupported_runpath", inspect, {**data, "objects": [{**program, "runpath": ["$ORIGIN/../lib"]}]})
    expect_error("object_limit", inspect, {**data, "objects": [program] * 65})
    return ["positive", "negative", "missing_fixture_library", "cycle_is_bounded", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
