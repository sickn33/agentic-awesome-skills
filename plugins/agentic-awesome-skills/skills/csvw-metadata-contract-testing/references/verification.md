# CSVW Metadata Contract Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON source and target, each with csv text, columns (name, datatype, required, null) and primary_key (column name). Supply foreign_key containing column and reference_column. Use UTF-8 input with LF or CRLF encoded within each JSON CSV string.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Each table allows 24,576 characters, a header plus up to 256 rows, 2,048 characters per raw row and at most 16 columns.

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


import csv
import re

FIELD = r'(?:[^",]*|"(?:[^"]|"")*")'
KINDS = ("string", "integer", "boolean")


def row_values(line, limit):
    require(len(line) <= 2048 and line.count(",") <= 64, "csv_row_limit")
    require(not any(ord(c) < 32 or 0xD800 <= ord(c) <= 0xDFFF for c in line), "invalid_csv_character")
    require(re.fullmatch(fr"{FIELD}(?:,{FIELD})*", line), "invalid_csv_quoting")
    try:
        parsed = next(csv.reader([line], strict=True)) if line else [""]
    except csv.Error:
        raise InputError("invalid_csv_quoting") from None
    require(len(parsed) == limit, "csv_column_count")
    require(all(len(cell) <= 256 for cell in parsed), "csv_cell_limit")
    return parsed


def cell(raw, kind):
    if kind == "string":
        return raw
    if kind == "integer":
        if not re.fullmatch(r"[+-]?[0-9]+", raw):
            return None
        require(len(raw.lstrip("+-")) <= 16, "csv_integer_limit")
        return int(raw)
    return {"true": True, "1": True, "false": False, "0": False}.get(raw)


def parse_table(raw, label):
    table = evidence_map(raw, "csv columns primary_key", "invalid_table")
    columns = {}
    for value in items(table["columns"], 16, "column_limit"):
        entry = evidence_map(value, "name datatype required null", "invalid_column")
        name = text_value(entry["name"], 64, "invalid_column_name")
        require(name not in columns and entry["datatype"] in KINDS
                and type(entry["required"]) is bool, "invalid_column")
        sentinel = entry["null"]
        require(type(sentinel) is str and len(sentinel) <= 32 and
                (not sentinel or text_value(sentinel, 32, "invalid_null_sentinel")), "invalid_null_sentinel")
        columns[name] = (entry["datatype"], entry["required"], sentinel)
    require(bool(columns), "columns_required")
    pk = text_value(table["primary_key"], 64, "invalid_primary_key")
    require(pk in columns, "invalid_primary_key")
    content = table["csv"]
    require(type(content) is str and 0 < len(content) <= 24576, "csv_text_limit")
    require(content.count("\n") <= 257, "csv_row_limit")
    body = content.removesuffix("\n").split("\n")
    require(len(body) <= 257, "csv_row_limit")
    header = row_values(body[0].removesuffix("\r"), len(columns))
    found = []
    if header != list(columns):
        found.append(finding("header_disagrees_with_profile", "project_policy", table=label))
    keys, rows = set(), []
    for number, line in enumerate(body[1:], 2):
        parsed = row_values(line.removesuffix("\r"), len(columns))
        cells = {}
        for value, (name, (kind, required, sentinel)) in zip(parsed, columns.items()):
            actual = None if value == sentinel else cell(value, kind)
            cells[name] = actual
            if value != sentinel and actual is None:
                found.append(finding("cell_datatype_disagrees", "spec", table=label, row=number, column=name))
            elif required and actual is None:
                found.append(finding("required_cell_missing", "spec", table=label, row=number, column=name))
        key = cells[pk]
        if key is None:
            found.append(finding("null_primary_key_in_profile", "project_policy", table=label, row=number))
        elif key in keys:
            found.append(finding("duplicate_primary_key", "spec", table=label, row=number))
        else:
            keys.add(key)
        rows.append((number, cells))
    return columns, rows, found


def inspect(raw):
    model = evidence_map(raw, "source target foreign_key")
    left, rows, findings = parse_table(model["source"], "source")
    right, target_rows, target_findings = parse_table(model["target"], "target")
    fk = evidence_map(model["foreign_key"], "column reference_column", "invalid_foreign_key")
    column, other = text_value(fk["column"], 64), text_value(fk["reference_column"], 64)
    require(column in left and other in right and left[column][0] == right[other][0], "incompatible_key_columns")
    counts = {}
    for _, row in target_rows:
        value = row[other]
        if value is not None:
            counts[value] = counts.get(value, 0) + 1
    findings.extend(target_findings)
    for number, row in rows:
        val = row[column]
        if val is not None:
            count = counts.get(val, 0)
            if count != 1:
                findings.append(finding("foreign_key_match_count", "spec", table="source", row=number, count=count))
    return findings


def self_test():
    def col(name, kind):
        return {"name": name, "datatype": kind, "required": True, "null": ""}
    source = {"csv": "id,customer\r\n1,002\r\n", "columns": [col("id", "integer"), col("customer", "integer")],
              "primary_key": "id"}
    target = {"csv": 'customer,name\n+2,"A, B"\n', "columns": [col("customer", "integer"), col("name", "string")],
              "primary_key": "customer"}
    model = {"source": source, "target": target, "foreign_key": {"column": "customer", "reference_column": "customer"}}
    assert inspect(model) == []
    assert inspect({**model, "source": {**source, "csv": "id,customer\n1,3\n"}}) == [
        finding("foreign_key_match_count", "spec", table="source", row=2, count=0)]
    duplicate = {**target, "csv": target["csv"] + "2,C\n"}
    assert [f["code"] for f in inspect({**model, "target": duplicate})] == [
        "duplicate_primary_key", "foreign_key_match_count"]
    assert inspect({**model, "source": {**source, "csv": "id,customer\n1,no\n"}})[0]["code"] == "cell_datatype_disagrees"
    expect_error("invalid_csv_quoting", inspect, {**model, "source": {**source, "csv": 'id,customer\n"1,2\n'}})
    expect_error("csv_row_limit", inspect, {**model, "source": {**source, "csv": "id,customer\n" + "1,2\n" * 257}})
    return ["positive", "negative", "ambiguous_reference", "datatype", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
