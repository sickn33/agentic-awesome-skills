# SHACL Core Validation Regression Testing verification

- [Evidence format](#evidence-format)
- [Run](#run)
- [Verification block](#verification-block)

## Evidence format

Use JSON triples with s, p and o. Use @type for RDF.type. Object is either {id} or {datatype,value}. Supply shapes with id, target_class, property, min_count and datatype. Identifiers are bounded local names, types are string, integer or boolean.

Limit JSON to 64 KiB, 16 levels and 4,096 tokens. Bound the input to 128 data triples and 16 generated shapes, with no arbitrary nested paths or shape references.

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


from importlib.metadata import PackageNotFoundError, version
import re

BASE = "urn:fixture:"
KINDS = {"string": str, "integer": int, "boolean": bool}


def token(value, code="invalid_rdf_identifier"):
    value = text_value(value, 64, code)
    require(re.fullmatch(r"[A-Za-z][A-Za-z0-9_.-]*", value), code)
    return value


def dependencies():
    try:
        require(version("pyshacl") == "0.30.1" and version("rdflib") == "7.4.0", "dependency_version")
        from pyshacl import validate
        from rdflib import Graph, Literal, URIRef
        from rdflib.namespace import RDF, SH, XSD
    except (PackageNotFoundError, ImportError):
        raise InputError("dependencies_unavailable") from None
    return validate, Graph, Literal, URIRef, RDF, SH, XSD


def decode(raw):
    row = evidence_map(raw, "triples shapes")
    triples, shapes = [], []
    for item in items(row["triples"], 128, "triple_limit"):
        triple = evidence_map(item, "s p o", "invalid_rdf_triple")
        subject = token(triple["s"])
        predicate = "@type" if triple["p"] == "@type" else token(triple["p"])
        obj = triple["o"]
        if type(obj) is dict and set(obj) == {"id"}:
            triples.append((subject, predicate, None, token(obj["id"])))
            continue
        require(predicate != "@type", "rdf_type_must_be_resource")
        obj = evidence_map(obj, "datatype value", "invalid_rdf_literal")
        dtype = token(obj["datatype"], "invalid_literal_datatype")
        require(dtype in KINDS and type(obj["value"]) is KINDS[dtype], "invalid_rdf_literal")
        if dtype == "string" and obj["value"] != "":
            text_value(obj["value"], 200, "invalid_rdf_literal")
        triples.append((subject, predicate, dtype, obj["value"]))
    ids = set()
    for item in items(row["shapes"], 16, "shape_limit"):
        shape = evidence_map(item, "id target_class property min_count datatype", "invalid_shape")
        identity, cls, prop = (token(shape[key]) for key in ("id", "target_class", "property"))
        count = integer_value(shape["min_count"], 0, 128, "invalid_min_count")
        dtype = token(shape["datatype"], "invalid_shape_datatype")
        require(dtype in KINDS and identity not in ids, "invalid_shape")
        ids.add(identity)
        shapes.append((identity, cls, prop, count, dtype))
    require(bool(shapes), "shapes_required")
    return triples, shapes


def inspect(raw):
    triples, shapes = decode(raw)
    validate, Graph, Literal, URIRef, RDF, SH, XSD = dependencies()
    uri = lambda name: URIRef(BASE + name)
    datatypes = {"string": XSD.string, "integer": XSD.integer, "boolean": XSD.boolean}
    data, rules = Graph(), Graph()
    for subject, predicate, dtype, value in triples:
        term = uri(value) if dtype is None else Literal(value, datatype=datatypes[dtype])
        data.add((uri(subject), RDF.type if predicate == "@type" else uri(predicate), term))
    for identity, target, prop, count, dtype in shapes:
        node = URIRef(BASE + "shape:" + identity)
        property_shape = URIRef(BASE + "property-shape:" + identity)
        for triple in ((node, RDF.type, SH.NodeShape), (node, SH.targetClass, uri(target)),
                       (node, SH.property, property_shape), (property_shape, SH.path, uri(prop)),
                       (property_shape, SH.minCount, Literal(count)),
                       (property_shape, SH.datatype, datatypes[dtype])):
            rules.add(triple)
    conforms, report, _ = validate(data, shacl_graph=rules, advanced=False, js=False,
                                   inference="none", do_owl_imports=False)
    require(isinstance(report, Graph) and type(conforms) is bool, "unexpected_validator_report")
    components = {SH.MinCountConstraintComponent: "min_count", SH.DatatypeConstraintComponent: "datatype"}
    found = []
    for result in report.subjects(RDF.type, SH.ValidationResult):
        require(len(found) < 2176, "report_result_limit")
        component = report.value(result, SH.sourceConstraintComponent)
        focus, path = report.value(result, SH.focusNode), report.value(result, SH.resultPath)
        require(component in components and isinstance(focus, URIRef) and isinstance(path, URIRef),
                "unexpected_validator_result")
        found.append(finding("shacl_" + components[component], "spec",
                             focus=str(focus).removeprefix(BASE), path=str(path).removeprefix(BASE)))
    require(conforms == (not found), "unexpected_validator_report")
    return sorted(found, key=lambda row: (row["focus"], row["path"], row["code"]))


def self_test():
    first = {"s": "customer1", "p": "@type", "o": {"id": "Customer"}}
    email = {"s": "customer1", "p": "email", "o": {"datatype": "string", "value": "sample@example.invalid"}}
    shape = {"id": "contact", "target_class": "Customer", "property": "email", "min_count": 1, "datatype": "string"}
    model = {"triples": [first, email], "shapes": [shape]}
    assert inspect(model) == []
    assert inspect({**model, "triples": [first]}) == [
        finding("shacl_min_count", "spec", focus="customer1", path="email")]
    typed = {**email, "o": {"datatype": "integer", "value": 2}}
    assert inspect({**model, "triples": [first, typed]}) == [
        finding("shacl_datatype", "spec", focus="customer1", path="email")]
    assert inspect({**model, "triples": [{**first, "o": {"id": "Other"}}, typed]}) == []
    expect_error("invalid_rdf_literal", inspect, {**model, "triples": [{**typed, "o": {"datatype": "integer", "value": True}}]})
    expect_error("triple_limit", inspect, {**model, "triples": [first] * 129})
    return ["positive", "negative", "datatype", "untargeted_node", "malformed", "resource_limit"]


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
```
