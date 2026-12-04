# Git Submodule Release Archive Coverage verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use one JSON object with `gitlinks` mapping submodule paths to object IDs, `manifests` mapping each path to a record with `commit` and `files`, and `archive` mapping complete archive member paths to SHA-256 hex. `files` maps submodule-relative names to SHA-256 hex. Paths are exact POSIX relative file names.

The JSON reader caps bytes at 64 KiB, nesting at 16 and lexical tokens at 4,096 before parsing. Each inventory contains at most 512 entries. At most 32 submodule paths are checked. Paths are at most 512 characters.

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

GIT_OID = re.compile(r"(?:[0-9a-f]{40}|[0-9a-f]{64})")
SHA256 = re.compile(r"[0-9a-f]{64}")


def path_key(value):
    value = text_value(value, 512, "invalid_member_path")
    fields = value.split("/")
    require(len(fields) <= 40 and all(p not in ("", ".", "..") for p in fields)
            and "\\" not in value and ":" not in value, "invalid_member_path")
    return value


def hexadecimal(value, pattern):
    require(type(value) is str and len(value) <= 64 and pattern.fullmatch(value), "invalid_digest")
    return value


def members(value):
    require(type(value) is dict and len(value) <= 512, "member_limit")
    result = {}
    for name, digest in value.items():
        result[path_key(name)] = hexadecimal(digest, SHA256)
    return result


def inspect(model):
    root = evidence_map(model, "gitlinks manifests archive")
    require(type(root["gitlinks"]) is dict and len(root["gitlinks"]) <= 32, "gitlink_limit")
    require(type(root["manifests"]) is dict and len(root["manifests"]) <= 32, "manifest_limit")
    pins = {path_key(path): hexadecimal(oid, GIT_OID) for path, oid in root["gitlinks"].items()}
    expected = {}
    for path, manifest in root["manifests"].items():
        path = path_key(path)
        require(path in pins, "manifest_without_gitlink")
        manifest = evidence_map(manifest, "commit files", "invalid_manifest")
        expected[path] = (hexadecimal(manifest["commit"], GIT_OID), members(manifest["files"]))
    archive = members(root["archive"])
    found = []
    for path, commit in sorted(pins.items()):
        if path not in expected:
            found.append(finding("missing_pinned_inventory", "unverified", submodule=path))
            continue
        manifest_commit, files = expected[path]
        if manifest_commit != commit:
            found.append(finding("wrong_inventory_commit", "unverified", submodule=path))
            continue
        for name, digest in sorted(files.items()):
            full_path = f"{path}/{name}"
            if full_path not in archive:
                found.append(finding("required_member_missing", "project_policy", member=full_path))
            elif archive[full_path] != digest:
                found.append(finding("member_digest_mismatch", "project_policy", member=full_path))
    return found


def self_test():
    commit, digest = "a" * 40, "b" * 64
    data = {"gitlinks": {"vendor/demo": commit},
            "manifests": {"vendor/demo": {"commit": commit, "files": {"needed.txt": digest}}},
            "archive": {"vendor/demo/needed.txt": digest}}
    assert inspect(data) == []
    assert inspect({**data, "archive": {}})[0]["code"] == "required_member_missing"
    assert inspect({**data, "archive": {"vendor/demo/needed.txt": "c" * 64}})[0]["code"] == "member_digest_mismatch"
    assert inspect({**data, "manifests": {}})[0]["status"] == "unverified"
    expect_error("invalid_member_path", inspect, {**data, "archive": {"../needed.txt": digest}})
    expect_error("duplicate_json_key", bounded_json, b'{"archive": {}, "archive": {}}')
    expect_error("json_depth_limit", bounded_json, b"[" * 17 + b"]" * 17)
    return ["positive", "negative", "digest", "missing_evidence", "malformed",
            "duplicate_json", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
