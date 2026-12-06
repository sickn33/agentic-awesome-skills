# S3 Multipart Checksum Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON type COMPOSITE, algorithm SHA256, part_count, composite (canonical padded Base64) and parts with consecutive number and sha256 (canonical padded Base64). Choose files on the command line in the same order. Omit paths for metadata-only inspection.

Limit metadata to 64 KiB, 16 levels and 4,096 tokens. Cap parts at 128, each file at 64 MiB and all files at 128 MiB before streaming 64 KiB chunks.

## Run

Copy the complete code block to `verify.py` in a disposable workspace for a reviewed run. Use `python -I verify.py --self-test` for the synthetic assertions and `python -I verify.py --audit checksums.json part-1.bin part-2.bin` for explicitly supplied local evidence.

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


import base64
import binascii
import hashlib
import hmac
from io import BytesIO

PART_LIMIT = 64 * 1024 * 1024
TOTAL_LIMIT = 128 * 1024 * 1024


def b64_digest(value):
    value = text_value(value, 44, "invalid_sha256_base64")
    try:
        raw = base64.b64decode(value, validate=True)
    except (ValueError, binascii.Error):
        raise InputError("invalid_sha256_base64") from None
    require(len(raw) == 32 and base64.b64encode(raw).decode() == value, "invalid_sha256_base64")
    return raw


def evidence(raw):
    d = evidence_map(raw, "type algorithm parts composite part_count")
    require(d["algorithm"] == "SHA256" and d["type"] == "COMPOSITE", "unsupported_checksum_profile")
    parts = items(d["parts"], 128, "part_limit")
    require(bool(parts), "empty_parts")
    checksums = []
    for index, item in enumerate(parts, 1):
        item = evidence_map(item, "number sha256", "invalid_part")
        require(type(item["number"]) is int and item["number"] == index, "nonconsecutive_part")
        checksums.append(b64_digest(item["sha256"]))
    count = integer_value(d["part_count"], 1, 10000)
    return checksums, b64_digest(d["composite"]), count


def calculate(parsed, actual=None):
    expected, composite, count = parsed
    found = []
    if count != len(expected):
        found.append(finding("part_count_mismatch", "spec", expected=len(expected), actual=count))
    if actual is None:
        found.append(finding("part_bytes_not_supplied", "unverified"))
        used = expected
    else:
        require(len(actual) == len(expected), "part_file_count")
        for index, (given, computed) in enumerate(zip(expected, actual), 1):
            if not hmac.compare_digest(computed, given):
                found.append(finding("part_checksum_mismatch", "spec", part=index))
        used = actual
    if not hmac.compare_digest(hashlib.sha256(b"".join(used)).digest(), composite):
        found.append(finding("composite_checksum_mismatch", "spec"))
    return found


def stream_hash(stream, size):
    digest = hashlib.sha256()
    total = 0
    while chunk := stream.read(min(65536, size - total + 1)):
        total += len(chunk)
        require(total <= size, "part_file_changed")
        digest.update(chunk)
    require(total == size, "part_file_changed")
    return digest.digest()


def audit_cli(paths):
    require(1 <= len(paths) <= 129, "input_arity")
    result = evidence(bounded_json(read_regular(paths[0], JSON_LIMIT)))
    if len(paths) == 1:
        return calculate(result)
    require(len(paths) - 1 == len(result[0]), "part_file_count")
    files = [Path(x) for x in paths[1:]]
    info = [path.lstat() for path in files]
    require(all(stat.S_ISREG(item.st_mode) for item in info), "regular_file_required")
    sizes = [item.st_size for item in info]
    require(all(n <= PART_LIMIT for n in sizes) and sum(sizes) <= TOTAL_LIMIT, "payload_limit")
    actual = []
    for path, record in zip(files, info):
        with regular_stream(path, PART_LIMIT, record) as stream:
            actual.append(stream_hash(stream, record.st_size))
    return calculate(result, actual)


def encoded(raw):
    return base64.b64encode(raw).decode()


def self_test():
    payloads = [b"left", b"right"]
    parts = [stream_hash(BytesIO(raw), len(raw)) for raw in payloads]
    model = {"type": "COMPOSITE", "algorithm": "SHA256", "part_count": 2,
             "parts": [{"number": i, "sha256": encoded(d)} for i, d in enumerate(parts, 1)],
             "composite": encoded(hashlib.sha256(parts[0] + parts[1]).digest())}
    parsed = evidence(model)
    assert calculate(parsed, parts) == []
    assert {f["code"] for f in calculate(parsed, list(reversed(parts)))} == {
        "part_checksum_mismatch", "composite_checksum_mismatch"}
    assert calculate(parsed)[0]["status"] == "unverified"
    raw_hash = encoded(hashlib.sha256(b"leftright").digest())
    assert calculate(evidence({**model, "composite": raw_hash}), parts)[0]["code"] == "composite_checksum_mismatch"
    expect_error("invalid_sha256_base64", evidence, {**model, "composite": "*"})
    expect_error("part_file_changed", stream_hash, BytesIO(b"oversize"), 3)
    expect_error("part_limit", evidence, {**model, "parts": model["parts"] * 65})
    return ["positive", "negative", "metadata_only", "full_object_vs_composite", "malformed",
            "bounded_stream", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
