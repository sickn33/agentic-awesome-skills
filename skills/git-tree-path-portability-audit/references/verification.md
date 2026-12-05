# Git Tree Path Portability Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use raw `git ls-tree --full-tree -rzt` bytes. Each NUL-terminated record contains a six-digit mode, object type, an object ID and a tab followed by the raw path. Use a binary writer on Windows. Object IDs may be 40 or 64 lowercase hex characters.

The capture is capped at 1 MiB, 4,096 records, 16,384 prefixes, 40 components per record, and 1,024 raw path bytes. The local input must be a regular file.

## Run

Copy the complete code block to `verify.py` in a disposable workspace for a reviewed run. Use `python -I verify.py --self-test` for the synthetic assertions and `python -I verify.py --audit tree.bin` for explicitly supplied local evidence.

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
import unicodedata

MAX_TREE = 1024 * 1024
MAX_ENTRIES = 4096
MODE_TYPES = {b"040000": b"tree", b"100644": b"blob", b"100755": b"blob",
              b"120000": b"blob", b"160000": b"commit"}
OID = re.compile(rb"(?:[0-9a-f]{40}|[0-9a-f]{64})")
WINDOWS_DEVICE = re.compile(r"(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])", re.I)


def inspect(raw):
    require(len(raw) <= MAX_TREE and raw.count(b"\0") <= MAX_ENTRIES, "tree_limit")
    require(not raw or raw.endswith(b"\0"), "unterminated_tree_record")
    found, seen, keys = [], set(), {}
    prefixes = 0
    for row in raw.split(b"\0")[:-1]:
        metadata, tab, name = row.partition(b"\t")
        tokens = metadata.split(b" ")
        require(tab and len(tokens) == 3 and 0 < len(name) <= 1024, "tree_record")
        mode, kind, object_id = tokens
        require(MODE_TYPES.get(mode) == kind and OID.fullmatch(object_id), "tree_metadata")
        require(name not in seen, "duplicate_tree_path")
        seen.add(name)
        fields = name.split(b"/")
        prefixes += len(fields)
        require(prefixes <= 16384, "tree_prefix_limit")
        require(len(fields) <= 40 and all(p not in (b"", b".", b"..") for p in fields),
                "tree_components")
        try:
            path = name.decode("utf-8")
        except UnicodeDecodeError:
            found.append(finding("non_utf8_path", "compatibility", path_hex=name.hex()))
            continue
        prefix = []
        for part in path.split("/"):
            prefix.append(part)
            original = "/".join(prefix)
            stem = part.split(".", 1)[0].rstrip(" ")
            if (part.endswith((".", " ")) or WINDOWS_DEVICE.fullmatch(stem)
                    or any(ord(c) < 32 or c in '<>:"\\|?*' for c in part)):
                found.append(finding("windows_component", "compatibility", path=original))
            key = unicodedata.normalize("NFC", original).casefold()
            earlier = keys.setdefault(key, original)
            if earlier != original:
                found.append(finding("folded_path_collision", "compatibility",
                                     path=original, other=earlier))
    unique = {json.dumps(entry, sort_keys=True): entry for entry in found}
    return [unique[key] for key in sorted(unique)]


def ls_row(path, mode=b"100644", kind=b"blob"):
    return mode + b" " + kind + b" " + b"1" * 40 + b"\t" + path + b"\0"


def self_test():
    assert inspect(ls_row(b"src/library.c")) == []
    bad = inspect(ls_row(b"Src/a.c") + ls_row(b"src/b.c") + ls_row(b"shared/NUL.txt"))
    assert {entry["code"] for entry in bad} == {"folded_path_collision", "windows_component"}
    assert inspect(ls_row(b"bad-\xff"))[0]["code"] == "non_utf8_path"
    expect_error("unterminated_tree_record", inspect, ls_row(b"short")[:-1])
    expect_error("tree_metadata", inspect, ls_row(b"x", b"160000", b"blob"))
    expect_error("tree_limit", inspect, b"\0" * (MAX_ENTRIES + 1))
    return ["positive", "negative", "non_utf8", "malformed", "mode_type", "resource_limit"]


def audit_cli(paths):
    require(len(paths) == 1, "input_arity")
    return inspect(read_regular(paths[0], MAX_TREE))


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
