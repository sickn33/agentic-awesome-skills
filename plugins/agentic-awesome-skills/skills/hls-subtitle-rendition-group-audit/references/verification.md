# HLS Subtitle Rendition Group Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Input is a UTF-8 Master Playlist with EXTM3U at the first line. The harness parses uppercase HLS tag names for EXT-X-MEDIA and EXT-X-STREAM-INF. Unknown tags are outside the inspection.

Limit the file to 32 KiB, 256 lines, and 1,024 characters per line. At most 32 attributes per checked tag are accepted before group comparison.

## Run

Copy the complete code block to `verify.py` in a disposable workspace for a reviewed run. Use `python -I verify.py --self-test` for the synthetic assertions and `python -I verify.py --audit master.m3u8` for explicitly supplied local evidence.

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

MAX_PLAYLIST = 32768
ATTRIBUTE = re.compile(r'([A-Z0-9-]+)=("[^"\x00-\x1f]+"|[^",\s\x00-\x1f]+)(,|$)')


def attributes(text):
    values = {}
    while text:
        match = ATTRIBUTE.match(text)
        require(match is not None and len(values) < 32, "invalid_attribute_list")
        key, token, comma = match.groups()
        require(key not in values and (not comma or match.end() < len(text)), "invalid_attribute_list")
        quoted = token.startswith('"')
        values[key] = (token[1:-1] if quoted else token, quoted)
        text = text[match.end():]
    return values


def inspect(raw):
    require(len(raw) <= MAX_PLAYLIST, "playlist_limit")
    require(raw.count(b"\n") <= 256, "playlist_line_limit")
    playlist = raw.decode("utf-8").replace("\r\n", "\n")
    require("\r" not in playlist, "invalid_playlist_line_ending")
    lines = playlist.removesuffix("\n").split("\n")
    require(lines and lines[0] == "#EXTM3U", "missing_extm3u")
    require(len(lines) <= 256 and all(len(line) <= 1024 for line in lines), "playlist_line_limit")
    groups, variants, found = {}, [], []
    for index, line in enumerate(lines):
        key, separator, value = line.partition(":")
        if key not in ("#EXT-X-MEDIA", "#EXT-X-STREAM-INF"):
            continue
        require(separator and value, "malformed_tag")
        fields = attributes(value)
        if key == "#EXT-X-MEDIA" and fields.get("TYPE") == ("SUBTITLES", False):
            for name in ("GROUP-ID", "NAME", "URI"):
                if name not in fields or not fields[name][1] or not fields[name][0]:
                    found.append(finding("missing_or_unquoted_subtitle_field", "spec",
                                         line=index + 1, field=name))
            for field in ("DEFAULT", "AUTOSELECT"):
                if field in fields:
                    require(fields[field] in (("YES", False), ("NO", False)),
                            "invalid_boolean_attribute")
            default = fields.get("DEFAULT") == ("YES", False)
            if default and "AUTOSELECT" in fields and fields["AUTOSELECT"] != ("YES", False):
                found.append(finding("subtitle_default_autoselect", "spec", line=index + 1))
            if "GROUP-ID" in fields and "NAME" in fields:
                group, name = fields["GROUP-ID"][0], fields["NAME"][0]
                names, defaults = groups.setdefault(group, (set(), set()))
                if name in names:
                    found.append(finding("duplicate_subtitle_name", "spec", line=index + 1))
                if default:
                    if defaults:
                        found.append(finding("duplicate_subtitle_default", "spec", line=index + 1))
                    defaults.add(name)
                names.add(name)
        if key == "#EXT-X-STREAM-INF":
            require(index + 1 < len(lines) and lines[index + 1] and not lines[index + 1].startswith("#"),
                    "missing_variant_uri")
            if "SUBTITLES" in fields:
                group, quoted = fields["SUBTITLES"]
                require(group and quoted, "invalid_subtitle_group_reference")
                variants.append((index + 1, group))
    for line_no, group in variants:
        if group not in groups:
            found.append(finding("dangling_subtitle_group", "spec", line=line_no))
    if not groups and not variants:
        found.append(finding("no_subtitle_evidence", "unverified"))
    return found


def self_test():
    good = (b'#EXTM3U\n#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="sub",NAME="English",'
            b'URI="en.m3u8",DEFAULT=YES,AUTOSELECT=YES\n'
            b'#EXT-X-STREAM-INF:BANDWIDTH=800000,SUBTITLES="sub"\nvideo.m3u8\n')
    assert inspect(good) == []
    assert inspect(good.replace(b",AUTOSELECT=YES", b"")) == []
    assert inspect(good.replace(b"\n", b"\r\n")) == []
    assert inspect(good.replace(b'SUBTITLES="sub"', b'SUBTITLES="missing"'))[0]["code"] == "dangling_subtitle_group"
    assert inspect(good.replace(b',URI="en.m3u8"', b''))[0]["field"] == "URI"
    assert inspect(good.replace(b"AUTOSELECT=YES", b"AUTOSELECT=NO"))[0]["code"] == "subtitle_default_autoselect"
    expect_error("invalid_attribute_list", inspect, good.replace(b'GROUP-ID="sub"', b'GROUP-ID="sub,'))
    expect_error("playlist_limit", inspect, b"x" * (MAX_PLAYLIST + 1))
    expect_error("playlist_line_limit", inspect, b"#EXTM3U\n" + b"\n" * 256)
    return ["positive", "negative", "required_uri", "explicit_autoselect_no",
            "autoselect_omitted", "crlf", "malformed", "resource_limit"]


def audit_cli(paths):
    require(len(paths) == 1, "input_arity")
    return inspect(read_regular(paths[0], MAX_PLAYLIST))


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
