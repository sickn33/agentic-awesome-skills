# Kubernetes Node Drain Inventory Review verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON node, ignore_daemonsets (boolean) and pods. Pod fields are id (namespace/name), node, phase, mirror, owner_kind (string or null), daemonset_exists (boolean or null) and empty_dir (boolean).

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Accept at most 128 distinct pod records from the selected node.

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


TERMINAL = {"Succeeded", "Failed"}


def classify(pod, ignore_daemonsets):
    d = evidence_map(pod, "id node phase mirror owner_kind daemonset_exists empty_dir", "invalid_pod")
    name = text_value(d["id"], 140, "invalid_pod_id")
    node = text_value(d["node"], 253, "invalid_node")
    require(type(d["phase"]) is str and d["phase"] in ("Pending", "Running", "Succeeded", "Failed", "Unknown"), "invalid_phase")
    require(type(d["mirror"]) is bool and type(d["empty_dir"]) is bool, "invalid_pod_flags")
    owner = None if d["owner_kind"] is None else text_value(d["owner_kind"], 64)
    known = d["daemonset_exists"]
    require(known is None or type(known) is bool, "invalid_daemonset_state")
    if d["mirror"]:
        return node, name, "mirror", []
    if d["phase"] in TERMINAL:
        return node, name, "terminal", []
    if owner == "DaemonSet" and known is True:
        return (node, name, "daemonset",
                [] if ignore_daemonsets else [finding("daemonset_requires_profile", "project_policy", pod=name)])
    findings = []
    if owner == "DaemonSet" and known is not True:
        findings.append(finding("daemonset_ownership_unverified", "unverified", pod=name))
    if d["empty_dir"]:
        findings.append(finding("local_data_blocker", "project_policy", pod=name))
    if owner is None:
        findings.append(finding("ownerless_workload", "project_policy", pod=name))
    return node, name, "workload", findings


def inspect(raw):
    d = evidence_map(raw, "node ignore_daemonsets pods")
    node = text_value(d["node"], 253, "invalid_node")
    require(type(d["ignore_daemonsets"]) is bool, "invalid_drain_profile")
    seen, found = set(), []
    for pod in items(d["pods"], 128, "pod_limit"):
        actual_node, name, _, findings = classify(pod, d["ignore_daemonsets"])
        require(actual_node == node and name not in seen, "unscoped_or_duplicate_pod")
        seen.add(name)
        found.extend(findings)
    return found


def self_test():
    pod = {"id": "default/app", "node": "node-a", "phase": "Running", "mirror": False,
           "owner_kind": "ReplicaSet", "daemonset_exists": None, "empty_dir": False}
    mirror = {**pod, "id": "infra/mirror", "mirror": True}
    daemon = {**pod, "id": "infra/agent", "owner_kind": "DaemonSet", "daemonset_exists": True}
    root = {"node": "node-a", "ignore_daemonsets": True, "pods": [pod, mirror, daemon]}
    assert inspect(root) == [] and classify(mirror, True)[2] == "mirror"
    troubled = {**pod, "owner_kind": None, "empty_dir": True}
    assert {x["code"] for x in inspect({**root, "pods": [troubled]})} == {
        "local_data_blocker", "ownerless_workload"}
    assert inspect({**root, "ignore_daemonsets": False})[0]["code"] == "daemonset_requires_profile"
    assert inspect({**root, "pods": [{**daemon, "daemonset_exists": None}]})[0]["status"] == "unverified"
    expect_error("invalid_phase", inspect, {**root, "pods": [{**pod, "phase": "Gone"}]})
    expect_error("pod_limit", inspect, {**root, "pods": [pod] * 129})
    return ["positive", "negative", "daemonset_profile", "unknown_owner", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
