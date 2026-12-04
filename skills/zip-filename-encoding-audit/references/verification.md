# ZIP Filename Encoding Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use the ZIP bytes directly. The harness reads the EOCD and ordinary central-directory records, then checks UTF-8 and 0x7075 metadata. The test uses Python ZIP writing solely to generate trusted fixtures.

The archive is capped at 16 MiB, the central directory at 4 MiB, and the entry count at 4,096. Each name is at most 1,024 bytes and each extra-field block at most 4,096 bytes. The EOCD scan is confined to the final 65,557 bytes.

## Run

Copy the complete code block to `verify.py` in a disposable workspace for a reviewed run. Use `python -I verify.py --self-test` for the synthetic assertions and `python -I verify.py --audit release.zip` for explicitly supplied local evidence.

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


from io import BytesIO
import struct
import zipfile
import zlib

MAX_ZIP = 16 * 1024 * 1024
TAIL = struct.Struct("<4s4H2IH")
MEMBER = struct.Struct("<4s6H3I5H2I")


def unicode_path(raw_name, extra):
    chosen = None
    findings = []
    offset = 0
    while offset < len(extra):
        require(len(extra) - offset >= 4, "malformed_extra_field")
        tag, size = struct.unpack_from("<HH", extra, offset)
        offset += 4
        require(size <= len(extra) - offset, "malformed_extra_field")
        payload = extra[offset:offset + size]
        offset += size
        if tag != 0x7075:
            continue
        require(chosen is None, "duplicate_unicode_path_extra")
        chosen = b""
        require(len(payload) >= 5, "truncated_unicode_path")
        version, crc = struct.unpack_from("<BI", payload)
        if version != 1:
            findings.append("unicode_path_version_unverified")
        elif crc != zlib.crc32(raw_name):
            findings.append("unicode_path_crc_mismatch")
        else:
            chosen = payload[5:]
            require(bool(chosen), "empty_unicode_path")
    return chosen, findings


def inspect(raw):
    require(len(raw) <= MAX_ZIP, "zip_limit")
    floor = max(0, len(raw) - TAIL.size - 65535)
    candidate = len(raw)
    tails = []
    while True:
        candidate = raw.rfind(b"PK\x05\x06", floor, candidate)
        if candidate < 0:
            break
        if candidate + TAIL.size <= len(raw):
            record = TAIL.unpack_from(raw, candidate)
            if candidate + TAIL.size + record[-1] == len(raw):
                tails.append((candidate, record))
                require(len(tails) == 1, "ambiguous_zip_directory")
    require(len(tails) == 1, "missing_zip_directory")
    end, (_, disk, start, on_disk, count, size, offset, _) = tails[0]
    require(not disk and not start and on_disk == count, "multidisk_out_of_scope")
    require(count <= 4096 and size <= 4 * 1024 * 1024, "directory_limit")
    require(offset + size == end, "directory_bounds")
    found, names = [], set()
    for index in range(count):
        require(offset + MEMBER.size <= end, "truncated_directory_entry")
        record = MEMBER.unpack_from(raw, offset)
        signature, flags = record[0], record[3]
        name_len, extra_len, comment_len, member_disk = record[10:14]
        local_offset = record[-1]
        offset += MEMBER.size
        require(signature == b"PK\x01\x02" and not member_disk and local_offset < tails[0][1][6],
                "directory_entry")
        # Reject masked directory fields and ZIP64 size/offset sentinels in this profile.
        require(not flags & (1 << 13) and 0xFFFFFFFF not in (*record[8:10], local_offset),
                "directory_profile")
        require(0 < name_len <= 1024 and extra_len <= 4096
                and offset + name_len + extra_len + comment_len <= end, "member_field_bounds")
        raw_name = raw[offset:offset + name_len]
        extra = raw[offset + name_len:offset + name_len + extra_len]
        offset += name_len + extra_len + comment_len
        alternative, flags_found = unicode_path(raw_name, extra)
        utf8 = bool(flags & (1 << 11))
        try:
            base_name = raw_name.decode("utf-8" if utf8 else "cp437")
            alternate_name = alternative.decode("utf-8") if alternative else None
        except UnicodeDecodeError:
            raise InputError("invalid_utf8_member") from None
        require("\0" not in base_name and "\0" not in (alternate_name or ""), "nul_in_member")
        name = base_name if utf8 else alternate_name or base_name
        for code in flags_found:
            found.append(finding(code, "compatibility", index=index))
        if utf8 and alternate_name is not None and base_name != alternate_name:
            found.append(finding("unicode_path_disagrees_with_utf8_flag", "compatibility",
                                 index=index))
        if name in names:
            found.append(finding("duplicate_decoded_name", "project_policy", index=index))
        names.add(name)
    require(offset == end, "unconsumed_directory")
    return found


def fixture(extra=b"", name="café.txt"):
    stream = BytesIO()
    entry = zipfile.ZipInfo(name)
    entry.extra = extra
    with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_STORED) as archive:
        archive.writestr(entry, b"synthetic")
    return stream.getvalue()


def self_test():
    assert inspect(fixture()) == []
    stale = struct.pack("<HHBI", 0x7075, 6, 1, 0) + b"x"
    assert inspect(fixture(stale))[0]["code"] == "unicode_path_crc_mismatch"
    conflicting = struct.pack("<HHBI", 0x7075, 6, 1, zlib.crc32("café.txt".encode())) + b"x"
    assert inspect(fixture(conflicting))[0]["code"] == "unicode_path_disagrees_with_utf8_flag"
    expect_error("malformed_extra_field", inspect, fixture(b"\x00\x00\xff\xff"))
    expect_error("missing_zip_directory", inspect, fixture()[:-1])
    expect_error("zip_limit", inspect, b"\0" * (MAX_ZIP + 1))
    return ["positive", "negative", "flag_conflict", "malformed", "truncated", "resource_limit"]


def audit_cli(paths):
    require(len(paths) == 1, "input_arity")
    return inspect(read_regular(paths[0], MAX_ZIP))


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
