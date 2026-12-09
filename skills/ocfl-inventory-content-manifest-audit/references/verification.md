# OCFL Inventory Content Manifest Audit verification

## Evidence contract

Supply manifest and one version state as lower-case SHA-512 keys mapped to path arrays, plus content_directory. Use portable logical and physical paths from a reviewed snapshot.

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


def parts(value):
    value = text_value(value, 160, "invalid_ocfl_path")
    chunks = value.split("/")
    require(1 <= len(chunks) <= 12 and all(
        p not in ("", ".", "..") and re.fullmatch(r"[A-Za-z0-9_. -]+", p) for p in chunks), "invalid_ocfl_path")
    return chunks


def mapping(raw):
    require(type(raw) is dict and len(raw) <= 64, "digest_map_limit")
    result = {}
    count = 0
    for digest, records in raw.items():
        require(re.fullmatch(r"[0-9a-f]{128}", digest), "unsupported_ocfl_digest")
        values = items(records, 96, "path_list_limit")
        require(values, "empty_digest_path_list")
        count += len(values)
        require(count <= 192, "total_path_limit")
        result[digest] = ["/".join(parts(path)) for path in values]
    return result


def inspect(capture):
    row = evidence_map(capture, "manifest state content_directory")
    manifest, state = mapping(row["manifest"]), mapping(row["state"])
    stem = parts(row["content_directory"])
    require(len(stem) == 1, "invalid_content_directory")
    found = []
    for index, values in enumerate(manifest.values()):
        if any(not re.fullmatch(r"v0*[1-9][0-9]*", parts(p)[0]) or parts(p)[1:2] != stem
               or len(parts(p)) < 3 for p in values):
            found.append(finding("invalid_manifest_content_path_shape", "spec", manifest_entry=index))
    manifest_paths = [path for paths in manifest.values() for path in paths]
    unique_manifest = set(manifest_paths)
    if len(unique_manifest) != len(manifest_paths):
        found.append(finding("physical_path_duplicated_in_manifest", "spec"))
    for name in sorted(unique_manifest):
        elements = name.split("/")
        if any("/".join(elements[:i]) in unique_manifest for i in range(1, len(elements))):
            found.append(finding("physical_path_used_as_directory_and_file", "spec", path=name))
    for index, digest in enumerate(state):
        if digest not in manifest:
            found.append(finding("state_digest_absent_from_manifest", "spec", state_entry=index))
    logical = [path for paths in state.values() for path in paths]
    unique = set(logical)
    if len(unique) != len(logical):
        found.append(finding("logical_path_duplicated_in_version", "spec"))
    for name in sorted(unique):
        elements = name.split("/")
        if any("/".join(elements[:i]) in unique for i in range(1, len(elements))):
            found.append(finding("logical_path_used_as_directory_and_file", "spec", path=name))
    return found


def self_test():
    digest = "a" * 128
    good = {"manifest": {digest: ["v1/content/a"]}, "state": {digest: ["a"]},
            "content_directory": "content"}
    assert inspect(good) == []
    assert inspect({**good, "state": {"b" * 128: ["a"]}}) == [
        finding("state_digest_absent_from_manifest", "spec", state_entry=0)]
    assert inspect({**good, "state": {digest: ["a", "a/file"]}})[0]["code"] == "logical_path_used_as_directory_and_file"
    assert inspect({**good, "manifest": {digest: ["v0/content/a"]}}) == [
        finding("invalid_manifest_content_path_shape", "spec", manifest_entry=0)]
    assert inspect({**good, "manifest": {digest: ["v1/content/a"], "b" * 128: ["v1/content/a/b"]}}) == [
        finding("physical_path_used_as_directory_and_file", "spec", path="v1/content/a/b")]
    expect_error("invalid_ocfl_path", inspect, {**good, "state": {digest: ["/outside"]}})
    return ["positive", "negative", "malformed", "logical_path_collision",
            "version_zero_rejected", "physical_path_collision"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
