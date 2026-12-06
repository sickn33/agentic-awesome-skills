# AsyncAPI v3 Operation Contract Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON document, operation_id and samples. The document contains asyncapi 3.0.0, info (title and version), channels (each address and messages), and operations (each action, channel and messages). Each reference is a sole $ref property with a root-local pointer. Each message contains payload with type object, properties, required and boolean additionalProperties. Each property has type and optional const.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens, at most 64 samples, 16 channels, 32 operations and 32 messages per selected channel.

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

TYPES = {"string": str, "integer": int, "boolean": bool}


def object_entries(value, limit, code):
    require(type(value) is dict and len(value) <= limit, code)
    for key in value:
        text_value(key, 96, code)
    return value


def pointer(raw):
    row = evidence_map(raw, "$ref", "invalid_reference")
    ref = text_value(row["$ref"], 320, "invalid_reference")
    require(ref.startswith("#/") and "%" not in ref, "unsupported_reference_origin")
    tokens = ref[2:].split("/")
    require(len(tokens) <= 4 and all(token and not re.search(r"~(?![01])", token) for token in tokens),
            "invalid_pointer")
    return tuple(token.replace("~1", "/").replace("~0", "~") for token in tokens)


def schema(raw):
    row = evidence_map(raw, "type properties required additionalProperties", "unsupported_payload_schema")
    require(row["type"] == "object" and type(row["additionalProperties"]) is bool, "unsupported_payload_schema")
    properties = object_entries(row["properties"], 32, "property_limit")
    fields = {}
    for name, value in properties.items():
        require(type(value) is dict and set(value) in ({"type"}, {"type", "const"}), "unsupported_property_schema")
        kind = text_value(value["type"], 16, "unsupported_property_type")
        require(kind in TYPES, "unsupported_property_type")
        require("const" not in value or type(value["const"]) is TYPES[kind], "invalid_property_const")
        fields[name] = (TYPES[kind], "const" in value, value.get("const"))
    required = [text_value(key, 96) for key in items(row["required"], 32, "required_limit")]
    require(len(required) == len(set(required)) and set(required) <= fields.keys(), "invalid_required_fields")
    return fields, set(required), row["additionalProperties"]


def matches(sample, contract):
    fields, required, additional = contract
    if not required <= sample.keys() or (not additional and not sample.keys() <= fields.keys()):
        return False
    return all(type(sample[key]) is kind and (not fixed or sample[key] == constant)
               for key, (kind, fixed, constant) in fields.items() if key in sample)


def inspect(raw):
    root = evidence_map(raw, "document operation_id samples")
    doc = evidence_map(root["document"], "asyncapi info channels operations", "unsupported_document_profile")
    require(doc["asyncapi"] == "3.0.0", "unsupported_asyncapi_version")
    info = evidence_map(doc["info"], "title version", "invalid_info")
    for value in info.values():
        text_value(value, 96, "invalid_info_value")
    channels = object_entries(doc["channels"], 16, "channel_limit")
    operations = object_entries(doc["operations"], 32, "operation_limit")
    operation_id = text_value(root["operation_id"], 96, "invalid_operation_id")
    require(operation_id in operations, "operation_missing")
    operation = evidence_map(operations[operation_id], "action channel messages", "unsupported_operation_profile")
    require(operation["action"] in ("send", "receive"), "invalid_action")
    channel_ref = pointer(operation["channel"])
    if len(channel_ref) != 2 or channel_ref[0] != "channels" or channel_ref[1] not in channels:
        return [finding("channel_reference_not_bound", "spec")]
    channel = evidence_map(channels[channel_ref[1]], "address messages", "unsupported_channel_profile")
    text_value(channel["address"], 256, "invalid_channel_address")
    messages = object_entries(channel["messages"], 32, "message_limit")
    references = items(operation["messages"], 32, "message_ref_limit")
    require(bool(references), "message_refs_required")
    contracts, used = [], set()
    for index, ref in enumerate(references):
        tokens = pointer(ref)
        if len(tokens) != 4 or tokens[:3] != (*channel_ref, "messages") or tokens[3] not in messages:
            return [finding("message_outside_operation_channel", "spec", message_ref=index)]
        name = tokens[3]
        require(name not in used, "duplicate_message_reference")
        used.add(name)
        message = evidence_map(messages[name], "payload", "unsupported_message_profile")
        contracts.append(schema(message["payload"]))
    found = []
    samples = items(root["samples"], 64, "sample_limit")
    require(bool(samples), "sample_required")
    for index, sample in enumerate(samples):
        sample = object_entries(sample, 32, "invalid_sample")
        for value in sample.values():
            require(type(value) in (str, int, bool, type(None)), "unsupported_sample_value")
        count = sum(matches(sample, contract) for contract in contracts)
        if count != 1:
            found.append(finding("payload_message_match_count", "spec", sample=index, count=count))
    return found


def self_test():
    def message(kind):
        return {"payload": {"type": "object", "properties": {"kind": {"type": "string", "const": kind}},
                            "required": ["kind"], "additionalProperties": False}}
    channel = {"address": "device/events", "messages": {"ready": message("ready"), "down": message("down")}}
    path = "#/channels/device~1events"
    op = {"action": "receive", "channel": {"$ref": path},
          "messages": [{"$ref": path + "/messages/" + key} for key in channel["messages"]]}
    doc = {"asyncapi": "3.0.0", "info": {"title": "Device", "version": "1.0.0"},
           "channels": {"device/events": channel}, "operations": {"accept": op}}
    model = {"document": doc, "operation_id": "accept", "samples": [{"kind": "ready"}, {"kind": "down"}]}
    assert inspect(model) == []
    assert inspect({**model, "samples": [{"kind": "unknown"}]})[0]["count"] == 0
    duplicate = {**channel, "messages": {"ready": message("ready"), "down": message("ready")}}
    assert inspect({**model, "document": {**doc, "channels": {"device/events": duplicate}},
                    "samples": [{"kind": "ready"}]})[0]["count"] == 2
    other = {**op, "messages": [{"$ref": "#/channels/other/messages/ready"}]}
    assert inspect({**model, "document": {**doc, "operations": {"accept": other}}})[0]["code"] == "message_outside_operation_channel"
    expect_error("invalid_pointer", pointer, {"$ref": "#/channels/device~2events"})
    expect_error("unsupported_reference_origin", pointer, {"$ref": "https://example.invalid/schema.json#/messages"})
    expect_error("sample_limit", inspect, {**model, "samples": model["samples"] * 33})
    return ["positive", "negative", "ambiguous_message", "foreign_channel", "malformed", "remote_reference_refused", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
