# Git LFS Pointer Payload Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Provide two explicit paths in the audit command. The first is a three-line pointer with final LF. The second is the candidate payload, opened only after the pointer meets the supported profile. Omit the payload path to record a missing comparison.

Pointers must be less than 1,024 bytes. A declared payload is capped at 64 MiB before payload access. Hashing reads chunks of at most 65,536 bytes with a one-byte oversize probe.

## Run

Copy the complete code block to `verify.py` in a disposable workspace for a reviewed run. Use `python -I verify.py --self-test` for the synthetic assertions and `python -I verify.py --audit pointer.txt payload.bin` for explicitly supplied local evidence.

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


import hashlib
from io import BytesIO
import re

POINTER_LIMIT = 1024
PAYLOAD_LIMIT = 64 * 1024 * 1024
POINTER = re.compile(rb"version https://git-lfs.github.com/spec/v1\noid sha256:([0-9a-f]{64})\nsize (0|[1-9][0-9]{0,11})\n")


def parse_pointer(data):
    require(len(data) < POINTER_LIMIT, "pointer_limit")
    match = POINTER.fullmatch(data)
    require(match is not None, "unsupported_or_malformed_v1_pointer")
    expected_size = int(match[2])
    require(expected_size <= PAYLOAD_LIMIT, "payload_limit")
    return match[1].decode("ascii"), expected_size


def compare_payload(expected, stream):
    declared_digest, declared_size = expected
    digest = hashlib.sha256()
    count = 0
    while True:
        # Read at most one byte beyond the promised count to detect an oversize payload.
        chunk = stream.read(min(65536, declared_size - count + 1))
        if not chunk:
            break
        count += len(chunk)
        if count > declared_size:
            return [finding("payload_size_mismatch", "spec", expected=declared_size, actual_at_least=count)]
        digest.update(chunk)
    if count != declared_size:
        return [finding("payload_size_mismatch", "spec", expected=declared_size, actual=count)]
    if digest.hexdigest() != declared_digest:
        return [finding("payload_oid_mismatch", "spec")]
    return []


def audit_cli(paths):
    require(len(paths) in (1, 2), "input_arity")
    expected = parse_pointer(read_regular(paths[0], POINTER_LIMIT))
    if len(paths) == 1:
        return [finding("payload_not_supplied", "unverified")]
    payload = Path(paths[1])
    try:
        stat_result = payload.lstat()
        require(stat.S_ISREG(stat_result.st_mode), "regular_file_required")
        if stat_result.st_size != expected[1]:
            return [finding("payload_size_mismatch", "spec", expected=expected[1],
                            actual=stat_result.st_size)]
        with regular_stream(payload, PAYLOAD_LIMIT, stat_result) as stream:
            return compare_payload(expected, stream)
    except FileNotFoundError:
        return [finding("payload_unavailable", "unverified")]


def pointer_for(data):
    return (f"version https://git-lfs.github.com/spec/v1\n"
            f"oid sha256:{hashlib.sha256(data).hexdigest()}\nsize {len(data)}\n").encode()


def self_test():
    valid = pointer_for(b"fake")
    expected = parse_pointer(valid)
    assert compare_payload(expected, BytesIO(b"fake")) == []
    assert compare_payload(expected, BytesIO(b"bake"))[0]["code"] == "payload_oid_mismatch"
    assert compare_payload(expected, BytesIO(b"overflow"))[0]["actual_at_least"] == 5
    expect_error("unsupported_or_malformed_v1_pointer", parse_pointer, valid.replace(b"sha256", b"sha512"))
    expect_error("payload_limit", parse_pointer, valid.replace(b"size 4", b"size 1000000000"))
    expect_error("pointer_limit", parse_pointer, b"x" * POINTER_LIMIT)
    return ["positive", "negative", "bounded_oversize_stream", "malformed", "declared_limit",
            "pointer_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
