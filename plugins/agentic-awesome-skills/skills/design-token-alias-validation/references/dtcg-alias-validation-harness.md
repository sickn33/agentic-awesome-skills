# Local DTCG 2025.10 Design-Token Alias Validation Harness

This self-contained Python `pytest` module validates a documented subset of **DTCG 2025.10** JSON token documents using `jsonschema==4.26.0` and `referencing==0.37.0`: curly-brace `{group.token}` chains, local RFC 6901 JSON Pointer `{"$ref": "#/..."}` references, `$extends` and group `$type` inheritance, circular reference detection, missing targets, and incompatible resolved types.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `jsonschema==4.26.0`, `referencing==0.37.0`, and `pytest==9.1.1`:

```bash
pip install jsonschema==4.26.0 referencing==0.37.0 pytest==9.1.1
pytest -W error -v test_dtcg_aliases.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/design-token-alias-validation/references/dtcg-alias-validation-harness.md"
git show "${COMMIT_SHA}:${PATH_IN_REPO}" > reference.md
```

```bash
mkdir -p out
python3 - reference.md out python <<'PY'
import pathlib, re, sys
md = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8-sig")
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
lang = sys.argv[3]; ext = {"javascript": "mjs", "python": "py", "bash": "sh"}.get(lang, "txt")
blocks = re.findall(r"(?ms)^```" + re.escape(lang) + r"[ \t]*\n(.*?)^```[ \t]*$", md)
for i, body in enumerate(blocks, 1):
    (out / f"block{i}.{ext}").write_bytes(body.encode("utf-8"))
    print(out / f"block{i}.{ext}", len(body.encode("utf-8")))
PY
cp out/block1.py test_dtcg_aliases.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

import copy
from dataclasses import dataclass, field
import json
import re
from urllib.parse import unquote
from typing import Any

import jsonschema
import pytest
import referencing
import referencing.jsonschema


CURLY_ALIAS_RE = re.compile(r"^\{([^{}]+)\}$")
INVALID_POINTER_ESCAPE_RE = re.compile(r"~(?![01])")
MAX_RESOLUTION_DEPTH = 64

COLOR_VALUE_SCHEMA: dict[str, Any] = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "required": ["colorSpace", "components"],
    "properties": {
        "colorSpace": {"type": "string", "minLength": 1},
        "components": {
            "type": "array",
            "minItems": 3,
            "maxItems": 4,
            "items": {"anyOf": [{"type": "number"}, {"const": "none"}]},
        },
        "alpha": {"type": "number", "minimum": 0, "maximum": 1},
        "hex": {"type": "string", "pattern": r"^#[0-9a-fA-F]{6}$"},
    },
    "additionalProperties": False,
}

DIMENSION_VALUE_SCHEMA: dict[str, Any] = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "required": ["value", "unit"],
    "properties": {"value": {"type": "number"}, "unit": {"enum": ["px", "rem"]}},
    "additionalProperties": False,
}

SHADOW_VALUE_SCHEMA: dict[str, Any] = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "required": ["color", "offsetX", "offsetY", "blur"],
    "properties": {
        "color": {"$ref": "urn:dtcg:color"},
        "offsetX": {"$ref": "urn:dtcg:dimension"},
        "offsetY": {"$ref": "urn:dtcg:dimension"},
        "blur": {"$ref": "urn:dtcg:dimension"},
        "spread": {"$ref": "urn:dtcg:dimension"},
    },
}

VALUE_SCHEMAS_BY_TYPE: dict[str, dict[str, Any]] = {
    "color": COLOR_VALUE_SCHEMA,
    "dimension": DIMENSION_VALUE_SCHEMA,
    "number": {"type": "number"},
    "fontWeight": {"anyOf": [{"type": "number", "minimum": 1, "maximum": 1000}, {"type": "string", "minLength": 1}]},
    "shadow": SHADOW_VALUE_SCHEMA,
}

SCHEMA_REGISTRY = referencing.Registry().with_resources(
    [
        ("urn:dtcg:color", referencing.jsonschema.DRAFT202012.create_resource(COLOR_VALUE_SCHEMA)),
        ("urn:dtcg:dimension", referencing.jsonschema.DRAFT202012.create_resource(DIMENSION_VALUE_SCHEMA)),
        ("urn:dtcg:shadow", referencing.jsonschema.DRAFT202012.create_resource(SHADOW_VALUE_SCHEMA)),
    ]
)


@dataclass(frozen=True)
class TokenFinding:
    code: str
    path: str
    message: str


@dataclass
class DtcgAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSUPPORTED"
    resolved_tokens: dict[str, dict[str, Any]] = field(default_factory=dict)
    findings: list[TokenFinding] = field(default_factory=list)


def _decode_json_pointer(root: dict[str, Any], pointer: str) -> tuple[Any, str | None, str | None]:
    """Resolve local RFC 6901 JSON Pointer '#/...'. Returns (target, token_dot_path, err_kind)."""
    if not pointer.startswith("#"):
        return None, None, "UNSUPPORTED_EXTERNAL_REF"
    raw_fragment = pointer[1:]
    if re.search(r"%(?![0-9a-fA-F]{2})", raw_fragment):
        return None, None, "INVALID_JSON_POINTER"
    try:
        fragment = unquote(raw_fragment, errors="strict")
    except UnicodeDecodeError:
        return None, None, "INVALID_JSON_POINTER"
    if not fragment:
        return root, "", None
    if not fragment.startswith("/"):
        return None, None, "INVALID_JSON_POINTER"
    raw_segments = fragment[1:].split("/")
    for seg in raw_segments:
        if INVALID_POINTER_ESCAPE_RE.search(seg):
            return None, None, "INVALID_JSON_POINTER"
    segments = [seg.replace("~1", "/").replace("~0", "~") for seg in raw_segments]
    cur: Any = root
    for seg in segments:
        if isinstance(cur, dict) and seg in cur:
            cur = cur[seg]
        elif isinstance(cur, list):
            if not re.fullmatch(r"0|[1-9][0-9]*", seg):
                return None, None, "INVALID_JSON_POINTER"
            if len(seg) > len(str(len(cur))) or int(seg) >= len(cur):
                return None, None, "MISSING_ALIAS_TARGET"
            cur = cur[int(seg)]
        else:
            return None, None, "MISSING_ALIAS_TARGET"
    dot_segments = segments[:-1] if segments and segments[-1] == "$value" else segments
    return cur, ".".join(dot_segments), None


def _deep_merge_groups(base: dict[str, Any], override: dict[str, Any], depth: int = 0) -> dict[str, Any]:
    if depth > MAX_RESOLUTION_DEPTH:
        raise ValueError("Group nesting exceeded MAX_RESOLUTION_DEPTH during $extends merge")
    merged = copy.deepcopy(base)
    for k, v in override.items():
        if k == "$extends":
            continue
        is_base_group = isinstance(merged.get(k), dict) and "$value" not in merged[k] and "$ref" not in merged[k]
        is_over_group = isinstance(v, dict) and "$value" not in v and "$ref" not in v
        if is_base_group and is_over_group:
            merged[k] = _deep_merge_groups(merged[k], v, depth + 1)
        else:
            merged[k] = copy.deepcopy(v)
    return merged


def _expand_extends(doc: dict[str, Any]) -> tuple[dict[str, Any], list[TokenFinding]]:
    findings: list[TokenFinding] = []
    expanded = copy.deepcopy(doc)

    def resolve_group(node: dict[str, Any], path: str, stack: tuple[str, ...], depth: int = 0) -> dict[str, Any]:
        if depth > MAX_RESOLUTION_DEPTH or len(stack) > MAX_RESOLUTION_DEPTH:
            findings.append(TokenFinding("RESOLUTION_DEPTH_EXCEEDED", path, "$extends/group depth exceeded limit"))
            return node
        if "$extends" not in node:
            out: dict[str, Any] = {}
            for k, v in node.items():
                if k.startswith("$") or not isinstance(v, dict):
                    out[k] = v
                else:
                    child_path = f"{path}.{k}" if path else k
                    out[k] = resolve_group(v, child_path, stack, depth + 1)
            return out

        ext_raw = node["$extends"]
        target_path: str | None = None
        if isinstance(ext_raw, str):
            m = CURLY_ALIAS_RE.fullmatch(ext_raw.strip())
            if m:
                target_path = m.group(1)
        elif isinstance(ext_raw, dict) and isinstance(ext_raw.get("$ref"), str):
            _, target_path, err = _decode_json_pointer(expanded, ext_raw["$ref"])
            if err:
                findings.append(TokenFinding(err, path, f"$extends pointer {ext_raw['$ref']!r} failed: {err}"))
                target_path = None

        if not target_path:
            findings.append(TokenFinding("INVALID_EXTENDS", path, f"Invalid $extends reference {ext_raw!r}"))
            return node
        if target_path in stack:
            findings.append(TokenFinding("CIRCULAR_EXTENDS", path, f"Circular $extends chain: {' -> '.join((*stack, target_path))}"))
            return node

        base_obj: Any = expanded
        for part in target_path.split("."):
            if isinstance(base_obj, dict) and part in base_obj:
                base_obj = base_obj[part]
            else:
                findings.append(TokenFinding("MISSING_ALIAS_TARGET", path, f"$extends target {target_path!r} does not exist"))
                return node
        if not isinstance(base_obj, dict) or "$value" in base_obj or "$ref" in base_obj:
            findings.append(TokenFinding("INVALID_EXTENDS", path, f"$extends target {target_path!r} must be a token group"))
            return node

        resolved_base = resolve_group(base_obj, target_path, (*stack, target_path), depth + 1)
        try:
            merged = _deep_merge_groups(resolved_base, node, depth + 1)
        except ValueError as exc:
            findings.append(TokenFinding("RESOLUTION_DEPTH_EXCEEDED", path, str(exc)))
            return node
        return resolve_group(merged, path, (*stack, target_path), depth + 1)

    result = resolve_group(expanded, "", ())
    return result, findings


def _collect_tokens(
    node: dict[str, Any],
    prefix: str,
    inherited_type: Any,
    out: dict[str, dict[str, Any]],
    findings: list[TokenFinding],
    depth: int = 0,
) -> None:
    if depth > MAX_RESOLUTION_DEPTH:
        findings.append(TokenFinding("RESOLUTION_DEPTH_EXCEEDED", prefix, "Token group nesting exceeded limit"))
        return
    if "$type" in node:
        declared_type = node["$type"]
        if not isinstance(declared_type, str) or not declared_type.strip():
            findings.append(TokenFinding("INVALID_TOKEN_TYPE", prefix, f"$type must be a non-empty string, got {declared_type!r}"))
            current_type = None
        else:
            current_type = declared_type
    else:
        current_type = inherited_type

    if "$value" in node or "$ref" in node:
        raw_val = node["$value"] if "$value" in node else {"$ref": node["$ref"]}
        if not prefix:
            findings.append(TokenFinding("INVALID_ROOT_TOKEN", "", "Root object cannot act as a leaf token"))
            return
        out[prefix] = {"raw_value": raw_val, "effective_type": current_type, "declared_type": node.get("$type")}
        return

    for key, val in node.items():
        if key.startswith("$") or not isinstance(val, dict):
            continue
        child_path = f"{prefix}.{key}" if prefix else key
        _collect_tokens(val, child_path, current_type, out, findings, depth + 1)


def audit_dtcg_tokens(raw_json: str) -> DtcgAuditReport:
    if not isinstance(raw_json, str) or not raw_json.strip():
        return DtcgAuditReport(status="INVALID_INPUT", findings=[TokenFinding("EMPTY_INPUT", "", "Token JSON is empty")])
    try:
        doc = json.loads(raw_json)
    except RecursionError:
        return DtcgAuditReport(status="INVALID_INPUT", findings=[TokenFinding("INPUT_DEPTH_EXCEEDED", "", "Token JSON is too deeply nested")])
    except json.JSONDecodeError as exc:
        return DtcgAuditReport(status="INVALID_INPUT", findings=[TokenFinding("JSON_PARSE_ERROR", "", str(exc))])
    if not isinstance(doc, dict):
        return DtcgAuditReport(status="INVALID_INPUT", findings=[TokenFinding("INVALID_ROOT", "", "Root token document must be a JSON object")])

    pending = [(doc, 0)]
    while pending:
        node, depth = pending.pop()
        if depth > MAX_RESOLUTION_DEPTH:
            return DtcgAuditReport(status="INVALID_INPUT", findings=[TokenFinding("INPUT_DEPTH_EXCEEDED", "", "Token JSON nesting exceeds the supported depth")])
        if isinstance(node, dict):
            pending.extend((child, depth + 1) for child in node.values())
        elif isinstance(node, list):
            pending.extend((child, depth + 1) for child in node)

    expanded_doc, findings = _expand_extends(doc)
    tokens: dict[str, dict[str, Any]] = {}
    _collect_tokens(expanded_doc, "", None, tokens, findings)

    unsupported = False

    def resolve_value(val: Any, source_path: str, expected_type: str | None, stack: tuple[str, ...], depth: int = 0) -> tuple[Any, str | None]:
        nonlocal unsupported
        if max(depth, len(stack)) > MAX_RESOLUTION_DEPTH:
            findings.append(TokenFinding("RESOLUTION_DEPTH_EXCEEDED", source_path, "Alias chain exceeded max depth"))
            return val, expected_type

        if isinstance(val, str):
            m = CURLY_ALIAS_RE.fullmatch(val.strip())
            if m:
                target_path = m.group(1)
                if target_path in stack:
                    findings.append(TokenFinding("CIRCULAR_ALIAS", source_path, f"Circular alias: {' -> '.join((*stack, target_path))}"))
                    return val, expected_type
                if target_path not in tokens:
                    findings.append(TokenFinding("MISSING_ALIAS_TARGET", source_path, f"Missing target token {target_path!r}"))
                    return val, expected_type
                target = tokens[target_path]
                target_type = target["effective_type"]
                if expected_type and target_type and expected_type != target_type:
                    findings.append(
                        TokenFinding(
                            "INCOMPATIBLE_RESOLVED_TYPE",
                            source_path,
                            f"Token type {expected_type!r} references {target_path!r} with incompatible type {target_type!r}",
                        )
                    )
                return resolve_value(target["raw_value"], source_path, expected_type or target_type, (*stack, target_path), depth + 1)
            return val, expected_type

        if isinstance(val, dict) and "$ref" in val:
            ptr = val["$ref"]
            if not isinstance(ptr, str):
                findings.append(TokenFinding("INVALID_JSON_POINTER", source_path, f"$ref must be a string URI/JSON Pointer, got {ptr!r}"))
                return val, expected_type
            target_obj, target_dot_path, err = _decode_json_pointer(expanded_doc, ptr)
            if err == "UNSUPPORTED_EXTERNAL_REF":
                unsupported = True
                findings.append(TokenFinding("UNSUPPORTED_EXTERNAL_REF", source_path, f"External JSON Pointer URI {ptr!r} is unsupported"))
                return val, expected_type
            if err is not None:
                findings.append(TokenFinding(err, source_path, f"JSON Pointer {ptr!r} failed: {err}"))
                return val, expected_type

            cycle_key = f"$ref:{ptr}"
            if cycle_key in stack or (target_dot_path and target_dot_path in stack):
                findings.append(TokenFinding("CIRCULAR_ALIAS", source_path, f"Circular JSON Pointer alias at {ptr!r}"))
                return val, expected_type

            target_meta = tokens.get(target_dot_path or "")
            if target_meta is not None:
                target_type = target_meta["effective_type"]
                if expected_type and target_type and expected_type != target_type:
                    findings.append(
                        TokenFinding(
                            "INCOMPATIBLE_RESOLVED_TYPE",
                            source_path,
                            f"Token type {expected_type!r} $ref {ptr!r} resolves incompatible type {target_type!r}",
                        )
                    )
                next_val = target_meta["raw_value"]
                next_stack = (*stack, cycle_key, *([target_dot_path] if target_dot_path else []))
                return resolve_value(next_val, source_path, expected_type or target_type, next_stack, depth + 1)

            return resolve_value(target_obj, source_path, expected_type, (*stack, cycle_key), depth + 1)

        if isinstance(val, dict):
            return {k: resolve_value(v, source_path, None, stack, depth + 1)[0] for k, v in val.items()}, expected_type
        if isinstance(val, list):
            return [resolve_value(item, source_path, None, stack, depth + 1)[0] for item in val], expected_type
        return val, expected_type

    resolved_tokens: dict[str, dict[str, Any]] = {}
    for path, meta in tokens.items():
        resolved_val, eff_type = resolve_value(meta["raw_value"], path, meta["effective_type"], (path,))
        if eff_type is None and not any(f.path == path for f in findings):
            findings.append(TokenFinding("MISSING_TOKEN_TYPE", path, f"Token {path!r} lacks a valid effective $type"))
        elif isinstance(eff_type, str) and eff_type not in VALUE_SCHEMAS_BY_TYPE:
            unsupported = True
            findings.append(TokenFinding("UNSUPPORTED_TOKEN_TYPE", path, f"Token type {eff_type!r} is outside supported DTCG 2025.10 subset"))
        elif isinstance(eff_type, str) and not any(f.path == path for f in findings):
            validator = jsonschema.Draft202012Validator(VALUE_SCHEMAS_BY_TYPE[eff_type], registry=SCHEMA_REGISTRY)
            errs = sorted(validator.iter_errors(resolved_val), key=lambda e: list(e.path))
            if errs:
                findings.append(TokenFinding("INVALID_TOKEN_VALUE_FOR_TYPE", path, f"Value {resolved_val!r} invalid for {eff_type!r}: {errs[0].message}"))
        resolved_tokens[path] = {"type": eff_type, "value": resolved_val}

    if unsupported:
        return DtcgAuditReport(status="UNSUPPORTED", resolved_tokens=resolved_tokens, findings=findings)
    return DtcgAuditReport(status="FAIL" if findings else "PASS", resolved_tokens=resolved_tokens, findings=findings)


def test_valid_dtcg_curly_json_pointer_inheritance_and_extends() -> None:
    blue_val = {"colorSpace": "srgb", "components": [0.114, 0.306, 0.847], "hex": "#1d4ed8"}
    px8 = {"value": 8, "unit": "px"}
    px4 = {"value": 4, "unit": "px"}
    px12 = {"value": 12, "unit": "px"}
    doc = {
        "color": {
            "$type": "color",
            "brand": {"primary": {"$value": blue_val}},
            "surface": {
                "accent": {"$value": "{color.brand.primary}"},
                "accent-alias": {"$ref": "#/color/surface/accent"},
            },
        },
        "space": {
            "$type": "dimension",
            "nested": {"sm": {"$value": px8}},
        },
        "space-compact": {
            "$extends": "{space}",
            "nested": {"xs": {"$value": px4}},
        },
        "elevation": {
            "card": {
                "$type": "shadow",
                "$value": {
                    "color": {"$ref": "#/color/surface/accent-alias"},
                    "offsetX": "{space-compact.nested.xs}",
                    "offsetY": "{space-compact.nested.sm}",
                    "blur": px12,
                },
            }
        },
    }
    report = audit_dtcg_tokens(json.dumps(doc))
    assert report.status == "PASS", report.findings
    assert report.resolved_tokens["color.surface.accent-alias"] == {"type": "color", "value": blue_val}
    assert report.resolved_tokens["space-compact.nested.sm"] == {"type": "dimension", "value": px8}
    assert report.resolved_tokens["space-compact.nested.xs"] == {"type": "dimension", "value": px4}
    assert report.resolved_tokens["elevation.card"]["value"]["color"] == blue_val
    assert report.resolved_tokens["elevation.card"]["value"]["offsetX"] == px4


def test_detect_missing_targets_across_curly_and_json_pointer() -> None:
    doc = {
        "color": {"$type": "color", "broken": {"$value": "{color.does_not_exist}"}},
        "ptr": {"$type": "color", "broken_ptr": {"$value": {"$ref": "#/color/missing/$value"}}},
    }
    report = audit_dtcg_tokens(json.dumps(doc))
    assert report.status == "FAIL"
    assert len([f for f in report.findings if f.code == "MISSING_ALIAS_TARGET"]) == 2


def test_detect_circular_references_across_curly_pointer_and_extends() -> None:
    doc = {
        "a": {"$type": "color", "x": {"$value": "{a.y}"}, "y": {"$value": {"$ref": "#/a/x/$value"}}},
        "g1": {"$extends": "{g2}", "$type": "dimension"},
        "g2": {"$extends": "{g1}"},
    }
    report = audit_dtcg_tokens(json.dumps(doc))
    assert report.status == "FAIL"
    codes = {f.code for f in report.findings}
    assert {"CIRCULAR_ALIAS", "CIRCULAR_EXTENDS"} <= codes


def test_detect_incompatible_inherited_and_explicit_resolved_types() -> None:
    black = {"colorSpace": "srgb", "components": [0.0, 0.0, 0.0]}
    doc = {
        "color": {"$type": "color", "primary": {"$value": black}},
        "layout": {
            "$type": "dimension",
            "gap": {"$value": "{color.primary}"},
            "explicit_num": {"$type": "number", "$value": "{color.primary}"},
        },
    }
    report = audit_dtcg_tokens(json.dumps(doc))
    assert report.status == "FAIL"
    type_errs = {f.path for f in report.findings if f.code == "INCOMPATIBLE_RESOLVED_TYPE"}
    assert {"layout.gap", "layout.explicit_num"} <= type_errs


def test_distinguish_external_ref_unsupported_and_invalid_json() -> None:
    ext = {"token": {"$type": "color", "$value": {"$ref": "https://example.com/tokens.json#/a/$value"}}}
    assert audit_dtcg_tokens(json.dumps(ext)).status == "UNSUPPORTED"
    assert audit_dtcg_tokens("{not json").status == "INVALID_INPUT"


def test_reject_untyped_array_type_and_arbitrary_string_color() -> None:
    untyped = {"x": {"$value": 42}}
    r_untyped = audit_dtcg_tokens(json.dumps(untyped))
    assert r_untyped.status == "FAIL" and any(f.code == "MISSING_TOKEN_TYPE" for f in r_untyped.findings)

    list_type = {"x": {"$type": ["color"], "$value": {"colorSpace": "srgb", "components": [0, 0, 0]}}}
    r_list = audit_dtcg_tokens(json.dumps(list_type))
    assert r_list.status == "FAIL" and any(f.code == "INVALID_TOKEN_TYPE" for f in r_list.findings)

    bad_color_str = {"c": {"$type": "color", "$value": "not-a-color"}}
    r_str = audit_dtcg_tokens(json.dumps(bad_color_str))
    assert r_str.status == "FAIL" and any(f.code == "INVALID_TOKEN_VALUE_FOR_TYPE" for f in r_str.findings)

def test_bounded_input_depth_and_pointer_fragment_syntax():
    doc = '{"token":' + "[" * 70 + "0" + "]" * 70 + "}"
    report = audit_dtcg_tokens(doc)
    assert report.status == "INVALID_INPUT"
    assert report.findings[0].code == "INPUT_DEPTH_EXCEEDED"
    root = {"a b": ["first"]}
    assert _decode_json_pointer(root, "#/a%20b/0")[0] == "first"
    assert _decode_json_pointer(root, "#/a%20b/00")[2] == "INVALID_JSON_POINTER"
    assert _decode_json_pointer(root, "#/a%20b/%ZZ")[2] == "INVALID_JSON_POINTER"
```
