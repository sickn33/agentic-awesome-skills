# Android Split Install Coverage Audit verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON device with sdk and abi, min_sdk, modules with name and needs_abi, inventory with id (APK basename), module, role (master or abi) and abi (null for master), and selected as an array of APK basenames.

Limit JSON to 64 KiB, 16 levels and 4,096 lexical tokens. Accept at most 16 modules, 128 inventory entries and 64 selected APKs.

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

ABIS = {"arm64-v8a", "armeabi-v7a", "x86", "x86_64"}


def identifier(value, code="invalid_module"):
    value = text_value(value, 80, code)
    require(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]*", value), code)
    return value


def filename(value):
    value = identifier(value, "invalid_apk_id")
    require(value.endswith(".apk"), "invalid_apk_id")
    return value


def inspect(raw):
    model = evidence_map(raw, "device min_sdk modules inventory selected")
    device = evidence_map(model["device"], "sdk abi", "invalid_device")
    sdk = integer_value(device["sdk"], 21, 35, "invalid_device_sdk")
    abi = text_value(device["abi"], 16, "invalid_device_abi")
    require(abi in ABIS, "invalid_device_abi")
    minimum = integer_value(model["min_sdk"], 21, 35, "invalid_min_sdk")
    modules = { "base": False }
    names = set()
    for raw_module in items(model["modules"], 16, "module_limit"):
        module = evidence_map(raw_module, "name needs_abi", "invalid_module")
        name = identifier(module["name"])
        require(name not in names and type(module["needs_abi"]) is bool, "invalid_module")
        names.add(name)
        modules[name] = module["needs_abi"]
    require("base" in names, "base_contract_required")
    by_name, slots = {}, {}
    for raw_apk in items(model["inventory"], 128, "inventory_limit"):
        apk = evidence_map(raw_apk, "id module role abi", "invalid_apk")
        name = filename(apk["id"])
        module = identifier(apk["module"])
        role, target = apk["role"], apk["abi"]
        require(name not in by_name, "duplicate_apk")
        require(module in modules, "unknown_module")
        require((role == "master" and target is None) or
                (role == "abi" and type(target) is str and target in ABIS), "invalid_apk_target")
        slot = (module, target)
        require(slot not in slots, "duplicate_apk_target")
        by_name[name] = slot
        slots[slot] = name
    selected = set()
    for value in items(model["selected"], 64, "selection_limit"):
        value = filename(value)
        require(value not in selected, "duplicate_selected_apk")
        selected.add(value)
    if sdk < minimum:
        return [finding("device_below_min_sdk", "project_policy", sdk=sdk, minimum=minimum)]
    expected, found = set(), []
    for module, needs_abi in modules.items():
        for target in (None, abi) if needs_abi else (None,):
            actual = slots.get((module, target))
            if actual is None:
                found.append(finding("required_target_not_packaged", "project_policy",
                                     module=module, abi=target))
            else:
                expected.add(actual)
    for apk in sorted(expected - selected):
        found.append(finding("required_split_not_selected", "project_policy", apk=apk))
    for apk in sorted(selected - expected):
        found.append(finding("unexpected_split_selected", "project_policy", apk=apk))
    return found


def self_test():
    base = {"id": "base-master.apk", "module": "base", "role": "master", "abi": None}
    arm = {**base, "id": "base-arm.apk", "role": "abi", "abi": "arm64-v8a"}
    other = {**arm, "id": "base-x64.apk", "abi": "x86_64"}
    model = {"device": {"sdk": 34, "abi": "arm64-v8a"}, "min_sdk": 28,
             "modules": [{"name": "base", "needs_abi": True}], "inventory": [base, arm, other],
             "selected": ["base-master.apk", "base-arm.apk"]}
    assert inspect(model) == []
    assert [f["code"] for f in inspect({**model, "selected": [base["id"], other["id"]]})] == [
        "required_split_not_selected", "unexpected_split_selected"]
    assert inspect({**model, "inventory": [base, other], "selected": [base["id"]]})[0]["code"] == "required_target_not_packaged"
    assert inspect({**model, "device": {"sdk": 27, "abi": "arm64-v8a"}})[0]["code"] == "device_below_min_sdk"
    expect_error("duplicate_apk_target", inspect, {**model, "inventory": [base, arm, {**arm, "id": "alt.apk"}]})
    expect_error("inventory_limit", inspect, {**model, "inventory": [base] * 129})
    return ["positive", "negative", "target_unavailable", "min_sdk", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
