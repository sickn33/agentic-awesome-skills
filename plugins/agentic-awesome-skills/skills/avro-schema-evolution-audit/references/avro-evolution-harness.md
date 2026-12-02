# Local Avro Binary Schema Evolution Harness

This self-contained Python `pytest` module tests Apache Avro `1.12.0` writer-reader schema resolution rules using actual binary serialization (`fastavro.schemaless_writer` + `fastavro.schemaless_reader`) with **`fastavro==1.13.1`**.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `fastavro==1.13.1` and `pytest==9.1.1`. Pin every tested dependency in the reference setup command (no unpinned resolution):

```bash
pip install fastavro==1.13.1 pytest==9.1.1
pytest -W error -v test_avro_evolution.py
```

### Extracting and saving the runnable Markdown code blocks

The runnable `pytest` module is a fenced `python` block inside this Markdown, not a separate repository file. `bash` blocks are setup; `text` blocks are illustrative. **No separate `extract_blocks.py` helper file is required**; the inline extractor below uses only Python's standard library.

**1. Save the committed Markdown byte-for-byte** (`git show` emits raw bytes; on Windows PowerShell 5.1 use `Out-File -Encoding utf8`, not `>`):

```bash
HEAD=<full-40-char-commit-sha>
PATH_IN_REPO=skills/avro-schema-evolution-audit/references/avro-evolution-harness.md
git show "$HEAD:$PATH_IN_REPO" > reference.md            # bash / git-bash
# PowerShell: git show "$HEAD`:$PATH_IN_REPO" | Out-File -Encoding utf8 reference.md
```

**2. Extract and save the `python` block byte-for-byte** (writes UTF-8 with `\n`):

```bash
mkdir -p out
python3 - reference.md out python <<'PY'
import pathlib, re, sys
md = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
lang = sys.argv[3]; ext = {"javascript": "mjs", "python": "py", "bash": "sh"}.get(lang, "txt")
blocks = re.findall(r"(?ms)^```" + re.escape(lang) + r"[ \t]*\n(.*?)^```[ \t]*$", md)
for i, body in enumerate(blocks, 1):
    (out / f"block{i}.{ext}").write_bytes(body.encode("utf-8"))
    print(out / f"block{i}.{ext}", len(body.encode("utf-8")))
PY
cp out/block1.py test_avro_evolution.py                 # block1 = first python block = runnable test module
sha256sum out/block1.py                                 # confirm byte-for-byte reproduction
```

## Compatibility status model (C1/C2/C3)

Each direction is reported independently as **`PASS`**, **`FAIL`**, **`NOT_TESTED`**, or **`INVALID_INPUT`**:

- **`PASS`**: schema(s) valid; at least one sample tested in that direction; every tested sample resolved with no error.
- **`FAIL`**: schema(s) valid; at least one tested sample produced a genuine `fastavro.read.SchemaResolutionError` (a real writer→reader compatibility failure) and no invalid inputs.
- **`NOT_TESTED`**: no samples provided for that direction (empty list). **Absent evidence is not failed compatibility.** Nothing is inspected; do not read `NOT_TESTED` as incompatible.
- **`INVALID_INPUT`**: invalid schema (`SchemaParseException` / `UnknownType` / `ValueError` / `KeyError` / `TypeError` from `fastavro.parse_schema`) or invalid record input (not a valid record for the writer schema; `ValidationError` / `TypeError` / `ValueError` / `KeyError` from validation/encoding). **Invalid inputs are distinguished from genuine `SchemaResolutionError` compatibility failures.**

Both sample lists empty => backward `NOT_TESTED`, forward `NOT_TESTED`. Valid old sample + no new samples => backward `PASS`, forward `NOT_TESTED`. **No direction is classified incompatible merely because it was not tested.**

`classification` is a truthful pairwise summary `"<backward>/<forward> (pairwise samples only)"`. **Pairwise sample-only limitation preserved:** passing on a single `(old, new)` pair and the inspected samples proves resolution only for that pair and those branches; it is **not** structural compatibility across all possible records/union branches and **not** transitive compatibility (`BACKWARD_TRANSITIVE` / `FORWARD_TRANSITIVE` / `FULL_TRANSITIVE`) across `[v0, v1, v2, ...]`. Use a schema registry for structural/transitive guarantees. (`transitive_disclaimer` field.)

Per direction, `invalid_inputs` (schema/record input problems) are reported **separately** from `resolution_errors` (genuine `SchemaResolutionError`).

```python
from __future__ import annotations

from dataclasses import dataclass, field
from io import BytesIO
from typing import Any

import fastavro
from fastavro.read import SchemaResolutionError
from fastavro.schema import SchemaParseException
from fastavro.validation import ValidationError
import pytest

# Per-direction compatibility status.
PASS = "PASS"
FAIL = "FAIL"
NOT_TESTED = "NOT_TESTED"
INVALID_INPUT = "INVALID_INPUT"

PAIRWISE_ONLY = "(pairwise samples only)"
TRANSITIVE_DISCLAIMER = (
    "Pairwise binary sample checks cannot establish universal compatibility across untested "
    "union branches, cannot prove structural compatibility for all possible records, and cannot "
    "establish transitive compatibility (BACKWARD_TRANSITIVE / FORWARD_TRANSITIVE / FULL_TRANSITIVE) "
    "across historical schema versions."
)

# Exceptions indicating INVALID SCHEMA input (not a compatibility failure).
_SCHEMA_PARSE_ERRORS = (SchemaParseException, ValueError, KeyError, TypeError, AttributeError)
# Exceptions indicating INVALID RECORD input for a writer schema (not a compatibility failure).
_RECORD_INVALID_ERRORS = (ValidationError, TypeError, ValueError, KeyError, AttributeError)


@dataclass
class CompatibilityAudit:
    backward_status: str  # PASS | FAIL | NOT_TESTED | INVALID_INPUT
    forward_status: str   # PASS | FAIL | NOT_TESTED | INVALID_INPUT
    classification: str   # "<backward>/<forward> (pairwise samples only)"
    decoded_backward: list[dict[str, Any]] = field(default_factory=list)
    decoded_forward: list[dict[str, Any]] = field(default_factory=list)
    backward_invalid_inputs: list[str] = field(default_factory=list)      # invalid schema/record inputs
    forward_invalid_inputs: list[str] = field(default_factory=list)       # invalid schema/record inputs
    backward_resolution_errors: list[str] = field(default_factory=list)   # genuine SchemaResolutionError
    forward_resolution_errors: list[str] = field(default_factory=list)    # genuine SchemaResolutionError
    pairwise_only: str = PAIRWISE_ONLY
    transitive_disclaimer: str = TRANSITIVE_DISCLAIMER


def _parse_schema(schema: dict[str, Any], label: str) -> tuple[Any, str | None]:
    """Parse an Avro schema; distinguish invalid schema input from compatibility."""
    try:
        return fastavro.parse_schema(schema), None
    except _SCHEMA_PARSE_ERRORS as exc:
        return None, f"{label}: invalid schema input: {type(exc).__name__}: {exc}"


def binary_roundtrip(
    writer_schema: dict[str, Any],
    reader_schema: dict[str, Any],
    record: dict[str, Any],
) -> dict[str, Any]:
    # Invalid schema raises SchemaParseException/UnknownType/ValueError (input),
    # invalid record raises ValidationError/TypeError (input); only a valid
    # writer/reader + valid record can raise SchemaResolutionError (compatibility).
    parsed_writer = fastavro.parse_schema(writer_schema)
    parsed_reader = fastavro.parse_schema(reader_schema)
    buf = BytesIO()
    fastavro.schemaless_writer(buf, parsed_writer, record)
    buf.seek(0)
    return fastavro.schemaless_reader(buf, parsed_writer, parsed_reader)


def _eval_direction(
    label: str,
    writer_parsed: Any,
    reader_parsed: Any,
    samples: list[dict[str, Any]],
) -> tuple[str, list[dict[str, Any]], list[str], list[str]]:
    decoded: list[dict[str, Any]] = []
    invalid: list[str] = []
    resolution: list[str] = []

    # NOT_TESTED: no samples. Absent evidence != failed compatibility.
    if len(samples) == 0:
        return NOT_TESTED, decoded, invalid, resolution

    for idx, rec in enumerate(samples):
        # 1) Invalid record for the writer schema -> INVALID_INPUT (not compatibility).
        try:
            fastavro.validate(rec, writer_parsed, raise_errors=True)
        except _RECORD_INVALID_ERRORS as exc:
            invalid.append(f"{label}[{idx}]: invalid record for writer schema: {type(exc).__name__}: {exc}")
            continue
        # 2) Encode valid record, then read with reader schema.
        try:
            buf = BytesIO()
            fastavro.schemaless_writer(buf, writer_parsed, rec)
            buf.seek(0)
            decoded.append(fastavro.schemaless_reader(buf, writer_parsed, reader_parsed))
        except SchemaResolutionError as exc:
            # genuine writer->reader compatibility failure
            resolution.append(f"{label}[{idx}]: SchemaResolutionError: {exc}")
        except _RECORD_INVALID_ERRORS as exc:
            invalid.append(f"{label}[{idx}]: invalid record for writer schema: {type(exc).__name__}: {exc}")

    if invalid:
        status = INVALID_INPUT
    elif resolution:
        status = FAIL
    elif len(decoded) == 0:
        status = NOT_TESTED
    else:
        status = PASS
    return status, decoded, invalid, resolution


def audit_schema_pair(
    old_schema: dict[str, Any],
    new_schema: dict[str, Any],
    old_samples: list[dict[str, Any]],
    new_samples: list[dict[str, Any]],
) -> CompatibilityAudit:
    # ---- Invalid schema/record inputs are distinct from compatibility ----
    parsed_old, old_err = _parse_schema(old_schema, "old_schema")
    parsed_new, new_err = _parse_schema(new_schema, "new_schema")
    schema_invalid = [e for e in (old_err, new_err) if e is not None]
    if schema_invalid:
        return CompatibilityAudit(
            backward_status=INVALID_INPUT,
            forward_status=INVALID_INPUT,
            classification=f"{INVALID_INPUT}/{INVALID_INPUT} {PAIRWISE_ONLY}",
            backward_invalid_inputs=list(schema_invalid),
            forward_invalid_inputs=list(schema_invalid),
        )

    # Sample lists must be lists of records; a non-list is invalid input.
    if not isinstance(old_samples, list) or not isinstance(new_samples, list):
        msg = "samples must be a list of records"
        return CompatibilityAudit(
            backward_status=INVALID_INPUT if not isinstance(old_samples, list) else NOT_TESTED,
            forward_status=INVALID_INPUT if not isinstance(new_samples, list) else NOT_TESTED,
            classification=f"{INVALID_INPUT} {PAIRWISE_ONLY}",
            backward_invalid_inputs=[f"old_samples: {msg}"] if not isinstance(old_samples, list) else [],
            forward_invalid_inputs=[f"new_samples: {msg}"] if not isinstance(new_samples, list) else [],
        )

    # backward: old writer -> new reader ; forward: new writer -> old reader
    backward_status, decoded_b, invalid_b, resolution_b = _eval_direction(
        "old_sample", parsed_old, parsed_new, old_samples
    )
    forward_status, decoded_f, invalid_f, resolution_f = _eval_direction(
        "new_sample", parsed_new, parsed_old, new_samples
    )

    return CompatibilityAudit(
        backward_status=backward_status,
        forward_status=forward_status,
        classification=f"{backward_status}/{forward_status} {PAIRWISE_ONLY}",
        decoded_backward=decoded_b,
        decoded_forward=decoded_f,
        backward_invalid_inputs=invalid_b,
        forward_invalid_inputs=invalid_f,
        backward_resolution_errors=resolution_b,
        forward_resolution_errors=resolution_f,
    )


def test_added_default_field_removed_field_and_required_field_without_default():
    v1 = {
        "type": "record",
        "name": "OrderEvent",
        "namespace": "example.avro",
        "fields": [
            {"name": "order_id", "type": "string"},
            {"name": "legacy_note", "type": "string"},
        ],
    }
    # v2 adds `priority` with valid default AND removes `legacy_note` (no default in v1!)
    v2_backward = {
        "type": "record",
        "name": "OrderEvent",
        "namespace": "example.avro",
        "fields": [
            {"name": "order_id", "type": "string"},
            {"name": "priority", "type": "int", "default": 5},
        ],
    }

    rep = audit_schema_pair(
        v1,
        v2_backward,
        old_samples=[{"order_id": "ord-1", "legacy_note": "rush"}],
        new_samples=[{"order_id": "ord-2", "priority": 1}],
    )
    assert rep.backward_status == PASS
    assert rep.decoded_backward == [{"order_id": "ord-1", "priority": 5}]
    # v1 requires `legacy_note` (no default), so reading v2 with v1 fails forward compatibility
    assert rep.forward_status == FAIL
    assert rep.classification == f"{PASS}/{FAIL} {PAIRWISE_ONLY}"
    assert any("SchemaResolutionError" in e for e in rep.forward_resolution_errors)
    assert "FULL_TRANSITIVE" in rep.transitive_disclaimer
    assert rep.pairwise_only == PAIRWISE_ONLY

    # Adding a required field without a default breaks backward compatibility too
    v2_missing_default = {
        "type": "record",
        "name": "OrderEvent",
        "namespace": "example.avro",
        "fields": [
            {"name": "order_id", "type": "string"},
            {"name": "legacy_note", "type": "string"},
            {"name": "currency", "type": "string"},
        ],
    }
    with pytest.raises(SchemaResolutionError):
        binary_roundtrip(v1, v2_missing_default, {"order_id": "ord-1", "legacy_note": "ok"})


def test_numeric_promotions_and_incompatible_narrowing():
    writer_int = {
        "type": "record",
        "name": "Metrics",
        "fields": [{"name": "a", "type": "int"}, {"name": "b", "type": "int"}, {"name": "c", "type": "float"}],
    }
    reader_promoted = {
        "type": "record",
        "name": "Metrics",
        "fields": [{"name": "a", "type": "long"}, {"name": "b", "type": "double"}, {"name": "c", "type": "double"}],
    }
    decoded = binary_roundtrip(writer_int, reader_promoted, {"a": 42, "b": 7, "c": 1.5})
    assert decoded["a"] == 42 and isinstance(decoded["a"], int)
    assert decoded["b"] == 7.0 and isinstance(decoded["b"], float)
    assert decoded["c"] == pytest.approx(1.5)

    # Disallowed narrowing: long -> int and double -> float
    with pytest.raises(SchemaResolutionError):
        binary_roundtrip(reader_promoted, writer_int, {"a": 42, "b": 7.0, "c": 1.5})

    writer_double = {"type": "record", "name": "D", "fields": [{"name": "x", "type": "double"}]}
    reader_float = {"type": "record", "name": "D", "fields": [{"name": "x", "type": "float"}]}
    with pytest.raises(SchemaResolutionError):
        binary_roundtrip(writer_double, reader_float, {"x": 3.14})


def test_union_evolution_and_per_branch_coverage_trap():
    # Single primitive writer (`string`) resolved into a reader union (["null", "string"])
    w_str = {"type": "record", "name": "U", "fields": [{"name": "tag", "type": "string"}]}
    r_union = {"type": "record", "name": "U", "fields": [{"name": "tag", "type": ["null", "string"]}]}
    assert binary_roundtrip(w_str, r_union, {"tag": "v1"}) == {"tag": "v1"}

    # Branch trap: writer union ["null", "long"] vs reader union ["null", "string"].
    # Sample 1 (`tag=None`) matches "null" cleanly; sample 2 (`tag=99`) fails on the active "long" branch!
    w_null_long = {"type": "record", "name": "U", "fields": [{"name": "tag", "type": ["null", "long"]}]}
    assert binary_roundtrip(w_null_long, r_union, {"tag": None}) == {"tag": None}
    with pytest.raises(SchemaResolutionError):
        binary_roundtrip(w_null_long, r_union, {"tag": 99})

    # Expanding union ["null", "string"] -> ["null", "string", "int"] is backward only across new branch
    r_expanded = {"type": "record", "name": "U", "fields": [{"name": "tag", "type": ["null", "string", "int"]}]}
    rep = audit_schema_pair(
        r_union,
        r_expanded,
        old_samples=[{"tag": None}, {"tag": "alpha"}],
        new_samples=[{"tag": None}, {"tag": "beta"}, {"tag": 12}],
    )
    assert rep.backward_status == PASS
    assert rep.forward_status == FAIL
    assert rep.classification == f"{PASS}/{FAIL} {PAIRWISE_ONLY}"
    assert len(rep.forward_resolution_errors) == 1
    assert "new_sample[2]" in rep.forward_resolution_errors[0]


def test_field_aliases_and_enum_evolution_with_and_without_default():
    v1 = {
        "type": "record",
        "name": "Payment",
        "fields": [
            {"name": "amount_cents", "type": "long"},
            {"name": "state", "type": {"type": "enum", "name": "State", "symbols": ["CREATED", "PAID"]}},
        ],
    }
    v2_alias_and_enum = {
        "type": "record",
        "name": "Payment",
        "fields": [
            {"name": "total_cents", "type": "long", "aliases": ["amount_cents"]},
            {
                "name": "state",
                "type": {"type": "enum", "name": "State", "symbols": ["CREATED", "PAID", "REFUNDED"]},
            },
        ],
    }

    # Backward with field alias and widened enum
    decoded = binary_roundtrip(v1, v2_alias_and_enum, {"amount_cents": 2500, "state": "PAID"})
    assert decoded == {"total_cents": 2500, "state": "PAID"}

    # Forward without enum default fails on new symbol "REFUNDED"
    v1_no_enum_default = {
        "type": "record",
        "name": "Payment",
        "fields": [
            {"name": "amount_cents", "type": "long", "aliases": ["total_cents"]},
            {"name": "state", "type": {"type": "enum", "name": "State", "symbols": ["CREATED", "PAID"]}},
        ],
    }
    with pytest.raises(SchemaResolutionError):
        binary_roundtrip(v2_alias_and_enum, v1_no_enum_default, {"total_cents": 2500, "state": "REFUNDED"})

    # Forward WITH Avro enum `default` resolves unknown symbol "REFUNDED" -> "UNKNOWN"
    v1_with_enum_default = {
        "type": "record",
        "name": "Payment",
        "fields": [
            {"name": "amount_cents", "type": "long", "aliases": ["total_cents"]},
            {
                "name": "state",
                "type": {
                    "type": "enum",
                    "name": "State",
                    "symbols": ["CREATED", "PAID", "UNKNOWN"],
                    "default": "UNKNOWN",
                },
            },
        ],
    }
    decoded_fwd = binary_roundtrip(
        v2_alias_and_enum,
        v1_with_enum_default,
        {"total_cents": 2500, "state": "REFUNDED"},
    )
    assert decoded_fwd == {"amount_cents": 2500, "state": "UNKNOWN"}

    # Symmetric FULL pairwise compatibility when old reader also defaults new fields/symbols
    v1_full = {
        "type": "record",
        "name": "Payment",
        "fields": [
            {"name": "amount_cents", "type": "long", "aliases": ["total_cents"]},
            {"name": "state", "type": {"type": "enum", "name": "State", "symbols": ["CREATED", "PAID", "UNKNOWN"], "default": "UNKNOWN"}},
        ],
    }
    full_rep = audit_schema_pair(
        v1_full,
        v2_alias_and_enum,
        old_samples=[{"amount_cents": 100, "state": "CREATED"}],
        new_samples=[{"total_cents": 200, "state": "REFUNDED"}],
    )
    assert full_rep.backward_status == PASS
    assert full_rep.forward_status == PASS
    assert full_rep.classification == f"{PASS}/{PASS} {PAIRWISE_ONLY}"


def test_absent_evidence_is_not_tested_not_incompatible():
    # Finding C1: absent evidence must NOT be classified as incompatible.
    v1 = {"type": "record", "name": "R", "fields": [{"name": "x", "type": "int"}]}
    v2 = {"type": "record", "name": "R", "fields": [{"name": "x", "type": "int"}, {"name": "y", "type": "string", "default": "d"}]}

    # both sample lists empty => NOT_TESTED / NOT_TESTED (not INCOMPATIBLE)
    both_empty = audit_schema_pair(v1, v2, old_samples=[], new_samples=[])
    assert both_empty.backward_status == NOT_TESTED
    assert both_empty.forward_status == NOT_TESTED
    assert both_empty.classification == f"{NOT_TESTED}/{NOT_TESTED} {PAIRWISE_ONLY}"
    assert both_empty.backward_resolution_errors == [] and both_empty.forward_resolution_errors == []

    # valid old sample + no new samples => backward PASS, forward NOT_TESTED (not incompatible)
    old_only = audit_schema_pair(v1, v2, old_samples=[{"x": 1}], new_samples=[])
    assert old_only.backward_status == PASS
    assert old_only.forward_status == NOT_TESTED
    assert old_only.classification == f"{PASS}/{NOT_TESTED} {PAIRWISE_ONLY}"

    # valid new sample + no old samples => forward PASS, backward NOT_TESTED
    new_only = audit_schema_pair(v1, v2, old_samples=[], new_samples=[{"x": 1, "y": "s"}])
    assert new_only.forward_status == PASS
    assert new_only.backward_status == NOT_TESTED


def test_invalid_schema_and_record_inputs_distinct_from_schema_resolution_error():
    # Finding C2: invalid schema/record inputs != genuine SchemaResolutionError.
    valid = {"type": "record", "name": "Good", "fields": [{"name": "id", "type": "int"}]}
    incompatible_reader = {"type": "record", "name": "Good", "fields": [{"name": "id", "type": "string"}]}

    # invalid schema input -> INVALID_INPUT (not FAIL)
    bad_schema = {"type": "record", "name": "Bad", "fields": [{"name": "x", "type": "not_an_avro_type"}]}
    with pytest.raises((SchemaParseException, ValueError, KeyError)):
        fastavro.parse_schema(bad_schema)
    rep_bad_schema = audit_schema_pair(bad_schema, valid, old_samples=[{"x": 1}], new_samples=[{"id": 1}])
    assert rep_bad_schema.backward_status == INVALID_INPUT
    assert rep_bad_schema.forward_status == INVALID_INPUT
    assert rep_bad_schema.backward_invalid_inputs and rep_bad_schema.backward_resolution_errors == []

    # invalid record input (cannot be encoded against writer schema) -> INVALID_INPUT, not FAIL
    rep_bad_record = audit_schema_pair(valid, valid, old_samples=[{"id": "not-an-int"}], new_samples=[{"id": 1}])
    assert rep_bad_record.backward_status == INVALID_INPUT
    assert rep_bad_record.backward_resolution_errors == []  # not a compatibility failure
    assert rep_bad_record.backward_invalid_inputs

    # invalid record type (not a dict) -> INVALID_INPUT
    rep_nondict = audit_schema_pair(valid, valid, old_samples=["not-a-record"], new_samples=[{"id": 1}])  # type: ignore[list-item]
    assert rep_nondict.backward_status == INVALID_INPUT

    # non-list samples -> INVALID_INPUT
    rep_nonlist = audit_schema_pair(valid, valid, old_samples=None, new_samples=[])  # type: ignore[arg-type]
    assert rep_nonlist.backward_status == INVALID_INPUT

    # genuine incompatibility with VALID schema + VALID record -> FAIL (SchemaResolutionError)
    rep_incompatible = audit_schema_pair(valid, incompatible_reader, old_samples=[{"id": 1}], new_samples=[{"id": "s"}])
    assert rep_incompatible.backward_status == FAIL  # old writer int -> new reader string incompatible
    assert rep_incompatible.backward_resolution_errors and not rep_incompatible.backward_invalid_inputs

    # and binary_roundtrip surfaces SchemaResolutionError separately from SchemaParseException / record errors
    with pytest.raises(SchemaResolutionError):
        binary_roundtrip(valid, incompatible_reader, {"id": 1})
    with pytest.raises((SchemaParseException, ValueError, KeyError)):
        binary_roundtrip(bad_schema, valid, {"x": 1})
    with pytest.raises(TypeError):
        binary_roundtrip(valid, valid, {"id": "not-an-int"})
    with pytest.raises(ValidationError):
        fastavro.validation.validate({"id": "not-an-int"}, valid)


def test_malformed_schema_and_invalid_record_fail_with_expected_errors():
    bad_schema = {"type": "record", "name": "Bad", "fields": [{"name": "x", "type": "not_an_avro_type"}]}
    with pytest.raises((SchemaParseException, KeyError, ValueError)):
        fastavro.parse_schema(bad_schema)

    valid_schema = {"type": "record", "name": "Good", "fields": [{"name": "id", "type": "int"}]}
    with pytest.raises(ValidationError):
        fastavro.validation.validate({"id": "not-an-int"}, valid_schema)
    with pytest.raises(TypeError):
        binary_roundtrip(valid_schema, valid_schema, {"id": "not-an-int"})
```
