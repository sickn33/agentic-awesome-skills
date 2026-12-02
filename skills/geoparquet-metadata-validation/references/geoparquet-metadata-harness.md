# Local GeoParquet 1.1.0 Metadata Validation Harness

This self-contained Python `pytest` module creates synthetic `.parquet` files via PyArrow (`pyarrow==25.0.1`) and validates GeoParquet `1.1.0` schema metadata rules read-only (`pyarrow.parquet.read_schema`), including missing vs. explicit-`null` CRS semantics, physical schema compatibility, missing `primary_column`, incompatible encoding, `bbox` shape, and malformed/unsupported inputs.

## Run the test (pinned tested dependencies)

Tested on Python `3.12.10` with `pyarrow==25.0.1`, `jsonschema==4.26.0`, and `pytest==9.1.1`:

```bash
pip install pyarrow==25.0.1 jsonschema==4.26.0 pytest==9.1.1
pytest -W error -v test_geoparquet_metadata.py
```

### Extracting and saving the runnable Markdown code block

No external `extract_blocks.py` helper is needed. Substitute the reviewed 40-char commit SHA into `COMMIT_SHA` (or use `"HEAD"` inside a checked-out worktree), save the committed Markdown byte-for-byte, and extract the first `python` fenced block with Python's standard library:

```bash
COMMIT_SHA="<full-40-char-commit-sha>"
PATH_IN_REPO="skills/geoparquet-metadata-validation/references/geoparquet-metadata-harness.md"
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
cp out/block1.py test_geoparquet_metadata.py
sha256sum out/block1.py
```

## Runnable Python Harness and Tests

```python
from __future__ import annotations

from dataclasses import dataclass, field
import json
import math
from pathlib import Path
from typing import Any

import jsonschema
import pyarrow as pa
import pyarrow.lib as palib
import pyarrow.parquet as pq
import pytest


SUPPORTED_VERSIONS = {"1.1.0"}
NATIVE_GEOARROW_NESTING = {
    "point": 0,
    "linestring": 1,
    "multipoint": 1,
    "polygon": 2,
    "multilinestring": 2,
    "multipolygon": 3,
}
NATIVE_GEOARROW_ENCODINGS = set(NATIVE_GEOARROW_NESTING)
SUPPORTED_ENCODINGS = {"WKB"} | NATIVE_GEOARROW_ENCODINGS
BASE_GEOM_TYPES = {
    "Point",
    "LineString",
    "Polygon",
    "MultiPoint",
    "MultiLineString",
    "MultiPolygon",
    "GeometryCollection",
}
VALID_GEOM_TYPES = BASE_GEOM_TYPES | {f"{g} Z" for g in BASE_GEOM_TYPES}

GEOPARQUET_110_SCHEMA: dict[str, Any] = {
    "type": "object",
    "required": ["version", "primary_column", "columns"],
    "properties": {
        "version": {"type": "string"},
        "primary_column": {"type": "string", "minLength": 1},
        "columns": {
            "type": "object",
            "minProperties": 1,
            "additionalProperties": {
                "type": "object",
                "required": ["encoding", "geometry_types"],
                "properties": {
                    "encoding": {"type": "string"},
                    "geometry_types": {"type": "array", "items": {"type": "string"}, "uniqueItems": True},
                    "crs": {"type": ["object", "null"]},
                    "orientation": {"type": "string", "enum": ["counterclockwise"]},
                    "edges": {"type": "string", "enum": ["planar", "spherical"]},
                    "bbox": {"type": "array", "items": {"type": "number"}},
                    "covering": {
                        "type": "object",
                        "properties": {
                            "bbox": {
                                "type": "object",
                                "required": ["xmin", "ymin", "xmax", "ymax"],
                                "properties": {
                                    "xmin": {"type": "array", "items": {"type": "string", "minLength": 1}, "minItems": 2},
                                    "ymin": {"type": "array", "items": {"type": "string", "minLength": 1}, "minItems": 2},
                                    "xmax": {"type": "array", "items": {"type": "string", "minLength": 1}, "minItems": 2},
                                    "ymax": {"type": "array", "items": {"type": "string", "minLength": 1}, "minItems": 2},
                                },
                                "additionalProperties": False,
                            }
                        },
                    },
                },
            },
        },
    },
}


@dataclass(frozen=True)
class AuditFinding:
    code: str
    severity: str
    message: str


@dataclass
class GeoParquetAuditReport:
    status: str  # "PASS" | "FAIL" | "INVALID_INPUT" | "UNSUPPORTED"
    scope: str = "metadata_only"
    version: str | None = None
    primary_column: str | None = None
    crs_statuses: dict[str, str] = field(default_factory=dict)
    findings: list[AuditFinding] = field(default_factory=list)


def _reject_nonfinite_json(token: str) -> Any:
    raise ValueError(f"Non-standard non-finite JSON token {token!r}")


def _is_binary_type(arrow_type: pa.DataType) -> bool:
    return pa.types.is_binary(arrow_type) or pa.types.is_large_binary(arrow_type)


def _is_valid_struct_names(names: list[str]) -> bool:
    if len(names) < 2 or len(names) != len(set(names)) or names[:2] != ["x", "y"]:
        return False
    return set(names[2:]).issubset({"z", "m"})


def _is_native_coord_type(arrow_type: pa.DataType, *, strict_native_layout: bool = True) -> tuple[bool, str | None]:
    if pa.types.is_struct(arrow_type):
        names = [field.name for field in arrow_type]
        if not _is_valid_struct_names(names):
            return False, None
        if all(pa.types.is_float64(field.type) for field in arrow_type):
            return True, None
        if not strict_native_layout and all(pa.types.is_floating(field.type) for field in arrow_type):
            return True, "non-double separated struct coordinates permitted only under compatibility mode"
        return False, None
    if not strict_native_layout and pa.types.is_fixed_size_list(arrow_type):
        if arrow_type.list_size in (2, 3, 4) and pa.types.is_floating(arrow_type.value_type):
            return True, "interleaved FixedSizeList coordinates permitted only under compatibility mode"
    return False, None


def _check_native_geo_type(arrow_type: pa.DataType, encoding: str, *, strict_native_layout: bool = True) -> tuple[bool, str | None]:
    depth = NATIVE_GEOARROW_NESTING.get(encoding)
    if depth is None:
        return False, None
    cur = arrow_type
    for _ in range(depth):
        if pa.types.is_list(cur) or pa.types.is_large_list(cur):
            cur = cur.value_type
        else:
            return False, None
    return _is_native_coord_type(cur, strict_native_layout=strict_native_layout)


def _resolve_schema_path(schema: pa.Schema, path_segments: list[str]) -> pa.DataType | None:
    if not path_segments or not all(isinstance(s, str) and s for s in path_segments):
        return None
    idx = schema.get_field_index(path_segments[0])
    if idx == -1:
        return None
    cur_type = schema.field(idx).type
    for seg in path_segments[1:]:
        if not pa.types.is_struct(cur_type):
            return None
        sub_idx = cur_type.get_field_index(seg)
        if sub_idx == -1:
            return None
        cur_type = cur_type.field(sub_idx).type
    return cur_type


def _validate_bbox(bbox: Any, col: str) -> list[AuditFinding]:
    if not isinstance(bbox, list) or len(bbox) not in (4, 6) or not all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) for v in bbox):
        return [AuditFinding("INVALID_BBOX_SHAPE", "ERROR", f"Column {col!r} bbox must be 4 or 6 finite numeric coordinates")]
    if len(bbox) == 4:
        xmin, ymin, xmax, ymax = bbox
        if ymin > ymax:
            return [AuditFinding("INVALID_BBOX_BOUNDS", "ERROR", f"Column {col!r} bbox ymin ({ymin}) > ymax ({ymax})")]
        if xmin > xmax:
            return [AuditFinding("ANTIMERIDIAN_BBOX", "WARN", f"Column {col!r} bbox xmin > xmax indicates antimeridian-crossing bounds")]
    else:
        xmin, ymin, zmin, xmax, ymax, zmax = bbox
        if ymin > ymax or zmin > zmax:
            return [AuditFinding("INVALID_BBOX_BOUNDS", "ERROR", f"Column {col!r} 3D bbox y or z min > max")]
        if xmin > xmax:
            return [AuditFinding("ANTIMERIDIAN_BBOX", "WARN", f"Column {col!r} 3D bbox xmin > xmax indicates antimeridian-crossing bounds")]
    return []


def audit_geoparquet_file(path: Path, *, strict_native_layout: bool = True) -> GeoParquetAuditReport:
    if not path.is_file():
        return GeoParquetAuditReport(status="INVALID_INPUT", findings=[AuditFinding("FILE_NOT_FOUND", "ERROR", f"Missing file: {path}")])
    try:
        schema = pq.read_schema(path)
    except (palib.ArrowInvalid, OSError, ValueError) as exc:
        return GeoParquetAuditReport(status="INVALID_INPUT", findings=[AuditFinding("INVALID_PARQUET", "ERROR", str(exc))])

    raw_meta = schema.metadata or {}
    if b"geo" not in raw_meta:
        return GeoParquetAuditReport(
            status="FAIL",
            findings=[AuditFinding("MISSING_GEO_METADATA", "ERROR", "Parquet schema metadata does not contain required 'geo' key")],
        )

    try:
        geo = json.loads(raw_meta[b"geo"].decode("utf-8"), parse_constant=_reject_nonfinite_json)
    except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
        return GeoParquetAuditReport(status="INVALID_INPUT", findings=[AuditFinding("INVALID_GEO_JSON", "ERROR", str(exc))])
    if not isinstance(geo, dict):
        return GeoParquetAuditReport(status="INVALID_INPUT", findings=[AuditFinding("INVALID_GEO_JSON", "ERROR", "'geo' metadata must be a JSON object")])

    version = geo.get("version")
    if not isinstance(version, str):
        return GeoParquetAuditReport(status="FAIL", findings=[AuditFinding("MISSING_GEO_VERSION", "ERROR", "'geo.version' must be a string")])
    if version not in SUPPORTED_VERSIONS:
        return GeoParquetAuditReport(
            status="UNSUPPORTED",
            version=version,
            findings=[AuditFinding("UNSUPPORTED_GEO_VERSION", "ERROR", f"Unsupported GeoParquet version {version!r}; supported: {sorted(SUPPORTED_VERSIONS)}")],
        )

    findings: list[AuditFinding] = []
    try:
        jsonschema.validate(instance=geo, schema=GEOPARQUET_110_SCHEMA)
    except jsonschema.ValidationError as exc:
        findings.append(AuditFinding("GEOPARQUET_SCHEMA_ERROR", "ERROR", f"GeoParquet 1.1.0 schema violation: {exc.message}"))

    crs_statuses: dict[str, str] = {}
    primary = geo.get("primary_column")
    columns = geo.get("columns")

    if not isinstance(primary, str) or not primary:
        findings.append(AuditFinding("INVALID_PRIMARY_COLUMN", "ERROR", "'geo.primary_column' must be a non-empty string"))
    if not isinstance(columns, dict) or not columns:
        findings.append(AuditFinding("INVALID_COLUMNS_OBJECT", "ERROR", "'geo.columns' must be a non-empty mapping"))
        return GeoParquetAuditReport(status="FAIL", version=version, primary_column=primary if isinstance(primary, str) else None, findings=findings)

    physical_fields = {f.name: f.type for f in schema}
    if isinstance(primary, str) and primary:
        if primary not in columns:
            findings.append(AuditFinding("PRIMARY_NOT_IN_GEO_COLUMNS", "ERROR", f"primary_column {primary!r} missing from geo.columns"))
        if primary not in physical_fields:
            findings.append(AuditFinding("MISSING_PRIMARY_COLUMN", "ERROR", f"primary_column {primary!r} missing from Parquet physical schema"))

    for col_name, col_meta in columns.items():
        if col_name not in physical_fields:
            findings.append(AuditFinding("MISSING_DECLARED_COLUMN", "ERROR", f"Declared geo column {col_name!r} absent from Parquet schema"))
            continue
        if not isinstance(col_meta, dict):
            findings.append(AuditFinding("INVALID_COLUMN_METADATA", "ERROR", f"Metadata for {col_name!r} must be an object"))
            continue

        encoding = col_meta.get("encoding")
        if not isinstance(encoding, str) or encoding not in SUPPORTED_ENCODINGS:
            findings.append(AuditFinding("UNSUPPORTED_ENCODING", "ERROR", f"Column {col_name!r} encoding {encoding!r} is unsupported"))
        else:
            phys_type = physical_fields[col_name]
            if encoding == "WKB" and not _is_binary_type(phys_type):
                findings.append(
                    AuditFinding("INCOMPATIBLE_PHYSICAL_SCHEMA", "ERROR", f"Column {col_name!r} declares encoding='WKB' but physical Arrow type is {phys_type}")
                )
            elif encoding in NATIVE_GEOARROW_ENCODINGS:
                native_ok, compat_note = _check_native_geo_type(phys_type, encoding, strict_native_layout=strict_native_layout)
                if not native_ok:
                    findings.append(
                        AuditFinding(
                            "INCOMPATIBLE_PHYSICAL_SCHEMA",
                            "ERROR",
                            f"Column {col_name!r} declares native encoding {encoding!r} but physical Arrow type {phys_type} does not match strict GeoParquet 1.1.0 separated float64 struct layout",
                        )
                    )
                elif compat_note is not None:
                    findings.append(AuditFinding("COMPAT_NATIVE_LAYOUT", "WARN", f"Column {col_name!r}: {compat_note}"))

        geom_types = col_meta.get("geometry_types")
        if not isinstance(geom_types, list) or not all(isinstance(g, str) and g in VALID_GEOM_TYPES for g in geom_types):
            findings.append(AuditFinding("INVALID_GEOMETRY_TYPES", "ERROR", f"Column {col_name!r} geometry_types invalid: {geom_types!r}"))
        elif len(geom_types) != len(set(geom_types)):
            findings.append(AuditFinding("DUPLICATE_GEOMETRY_TYPE", "ERROR", f"Column {col_name!r} geometry_types must contain unique entries: {geom_types!r}"))

        if "crs" not in col_meta:
            crs_statuses[col_name] = "DEFAULT_OGC_CRS84"
        elif col_meta["crs"] is None:
            crs_statuses[col_name] = "UNKNOWN_NULL_CRS"
        elif isinstance(col_meta["crs"], dict) and col_meta["crs"]:
            crs_statuses[col_name] = "EXPLICIT_PROJJSON"
        else:
            findings.append(AuditFinding("INVALID_CRS", "ERROR", f"Column {col_name!r} crs must be omitted, null, or PROJJSON object"))

        if "bbox" in col_meta:
            findings.extend(_validate_bbox(col_meta["bbox"], col_name))

        if "edges" in col_meta and col_meta["edges"] not in ("planar", "spherical"):
            findings.append(AuditFinding("INVALID_EDGES", "ERROR", f"Column {col_name!r} edges must be 'planar' or 'spherical'"))

        if "orientation" in col_meta and col_meta["orientation"] != "counterclockwise":
            findings.append(AuditFinding("INVALID_ORIENTATION", "ERROR", f"Column {col_name!r} orientation must be 'counterclockwise'"))

        if "covering" in col_meta:
            covering = col_meta.get("covering")
            bbox_cov = covering.get("bbox") if isinstance(covering, dict) else None
            if not isinstance(bbox_cov, dict) or set(bbox_cov.keys()) != {"xmin", "ymin", "xmax", "ymax"}:
                findings.append(AuditFinding("INVALID_COVERING", "ERROR", f"Column {col_name!r} covering.bbox must define all four keys xmin, ymin, xmax, ymax"))
            else:
                valid_paths: dict[str, list[str]] = {}
                for key, path_segs in bbox_cov.items():
                    if not isinstance(path_segs, list) or len(path_segs) < 2:
                        findings.append(
                            AuditFinding("INVALID_COVERING", "ERROR", f"Column {col_name!r} covering.bbox.{key}={path_segs!r} must specify a nested child path [root_group, ..., child]")
                        )
                        continue
                    resolved_type = _resolve_schema_path(schema, path_segs)
                    if resolved_type is None or not (pa.types.is_floating(resolved_type) or pa.types.is_integer(resolved_type)):
                        findings.append(
                            AuditFinding("INVALID_COVERING", "ERROR", f"Column {col_name!r} covering.bbox.{key}={path_segs!r} does not resolve to a numeric Parquet leaf field")
                        )
                        continue
                    valid_paths[key] = path_segs
                if len(valid_paths) == 4:
                    root_groups = {segs[0] for segs in valid_paths.values()}
                    parent_groups = {tuple(segs[:-1]) for segs in valid_paths.values()}
                    leaf_tuples = {tuple(segs) for segs in valid_paths.values()}
                    if len(root_groups) != 1 or len(parent_groups) != 1:
                        findings.append(
                            AuditFinding(
                                "INVALID_COVERING",
                                "ERROR",
                                f"Column {col_name!r} covering.bbox coordinates must be child fields under the same root struct group; found {valid_paths!r}",
                            )
                        )
                    elif len(leaf_tuples) != 4:
                        findings.append(
                            AuditFinding(
                                "INVALID_COVERING",
                                "ERROR",
                                f"Column {col_name!r} covering.bbox must reference four distinct child coordinate paths",
                            )
                        )

    return GeoParquetAuditReport(
        status="FAIL" if any(f.severity == "ERROR" for f in findings) else "PASS",
        scope="metadata_only",
        version=version,
        primary_column=primary if isinstance(primary, str) else None,
        crs_statuses=crs_statuses,
        findings=findings,
    )


def _write_geoparquet(path: Path, columns: dict[str, pa.Array], geo_meta: dict[str, Any] | None) -> Path:
    table = pa.table(columns)
    if geo_meta is not None:
        meta = dict(table.schema.metadata or {})
        meta[b"geo"] = json.dumps(geo_meta).encode("utf-8")
        table = table.replace_schema_metadata(meta)
    pq.write_table(table, path)
    return path


def test_valid_geoparquet_110_wkb_and_covering(tmp_path: Path) -> None:
    fp = _write_geoparquet(
        tmp_path / "valid.parquet",
        {
            "id": pa.array([1], type=pa.int64()),
            "geometry": pa.array([b"\x01\x01\x00\x00\x00" + b"\x00" * 16], type=pa.binary()),
            "bbox": pa.array([{"xmin": -122.5, "ymin": 37.7, "xmax": -122.3, "ymax": 37.8}]),
        },
        {
            "version": "1.1.0",
            "primary_column": "geometry",
            "columns": {
                "geometry": {
                    "encoding": "WKB",
                    "geometry_types": ["Point"],
                    "edges": "planar",
                    "bbox": [-122.5, 37.7, -122.3, 37.8],
                    "covering": {
                        "bbox": {
                            "xmin": ["bbox", "xmin"],
                            "ymin": ["bbox", "ymin"],
                            "xmax": ["bbox", "xmax"],
                            "ymax": ["bbox", "ymax"],
                        }
                    },
                }
            },
        },
    )
    report = audit_geoparquet_file(fp)
    assert report.status == "PASS"
    assert report.scope == "metadata_only"
    assert report.version == "1.1.0"
    assert report.crs_statuses["geometry"] == "DEFAULT_OGC_CRS84"


def test_missing_vs_explicit_null_crs_semantics(tmp_path: Path) -> None:
    fp_null = _write_geoparquet(
        tmp_path / "null_crs.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary())},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "WKB", "geometry_types": [], "crs": None}}},
    )
    report = audit_geoparquet_file(fp_null)
    assert report.status == "PASS"
    assert report.crs_statuses["geometry"] == "UNKNOWN_NULL_CRS"


def test_missing_primary_column_fails(tmp_path: Path) -> None:
    fp = _write_geoparquet(
        tmp_path / "missing_primary.parquet",
        {"id": pa.array([1], type=pa.int64())},
        {
            "version": "1.1.0",
            "primary_column": "geom",
            "columns": {"geom": {"encoding": "WKB", "geometry_types": ["Polygon"]}},
        },
    )
    report = audit_geoparquet_file(fp)
    assert report.status == "FAIL"
    assert "MISSING_PRIMARY_COLUMN" in {f.code for f in report.findings}


def test_incompatible_declared_encoding_fails(tmp_path: Path) -> None:
    fp_str_wkb = _write_geoparquet(
        tmp_path / "bad_wkb.parquet",
        {"geometry": pa.array(["POINT (0 0)"], type=pa.string())},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "WKB", "geometry_types": ["Point"]}}},
    )
    r1 = audit_geoparquet_file(fp_str_wkb)
    assert r1.status == "FAIL"
    assert "INCOMPATIBLE_PHYSICAL_SCHEMA" in {f.code for f in r1.findings}

    fp_bin_native = _write_geoparquet(
        tmp_path / "bad_native.parquet",
        {"geometry": pa.array([b"\x01\x02"], type=pa.binary())},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "point", "geometry_types": ["Point"]}}},
    )
    r2 = audit_geoparquet_file(fp_bin_native)
    assert r2.status == "FAIL"
    assert "INCOMPATIBLE_PHYSICAL_SCHEMA" in {f.code for f in r2.findings}


def test_invalid_bbox_and_unsupported_version_and_malformed_parquet(tmp_path: Path) -> None:
    fp_bad_bbox = _write_geoparquet(
        tmp_path / "bad_bbox.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary())},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "WKB", "geometry_types": ["Point"], "bbox": [0, 1, 2]}}},
    )
    assert audit_geoparquet_file(fp_bad_bbox).status == "FAIL"

    fp_v1 = _write_geoparquet(
        tmp_path / "v1.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary())},
        {"version": "1.0.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "WKB", "geometry_types": ["Point"]}}},
    )
    assert audit_geoparquet_file(fp_v1).status == "UNSUPPORTED"

    fp_v2 = _write_geoparquet(
        tmp_path / "v2.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary())},
        {"version": "2.0.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "WKB", "geometry_types": ["Point"]}}},
    )
    assert audit_geoparquet_file(fp_v2).status == "UNSUPPORTED"

    corrupt = tmp_path / "corrupt.parquet"
    corrupt.write_bytes(b"NOT_A_PARQUET_FILE")
    assert audit_geoparquet_file(corrupt).status == "INVALID_INPUT"


def test_list_encoding_bogus_native_struct_and_partial_covering_fail_cleanly(tmp_path: Path) -> None:
    fp_list_enc = _write_geoparquet(
        tmp_path / "list_enc.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary())},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": ["WKB"], "geometry_types": ["Point"]}}},
    )
    assert audit_geoparquet_file(fp_list_enc).status == "FAIL"

    fp_bad_struct = _write_geoparquet(
        tmp_path / "bad_struct.parquet",
        {"geometry": pa.array([{"foo": "bar"}])},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "point", "geometry_types": ["Point"]}}},
    )
    assert "INCOMPATIBLE_PHYSICAL_SCHEMA" in {f.code for f in audit_geoparquet_file(fp_bad_struct).findings}

    fp_bad_cov = _write_geoparquet(
        tmp_path / "bad_cov.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary()), "bbox": pa.array([{"xmin": 0.0, "ymin": 0.0, "xmax": 1.0, "ymax": 1.0}])},
        {
            "version": "1.1.0",
            "primary_column": "geometry",
            "columns": {
                "geometry": {
                    "encoding": "WKB",
                    "geometry_types": ["Point"],
                    "covering": {"bbox": {"xmin": ["bbox", "xmin"], "ymin": ["bbox", "missing_field"], "xmax": ["bbox", "xmax"]}},
                }
            },
        },
    )
    assert "INVALID_COVERING" in {f.code for f in audit_geoparquet_file(fp_bad_cov).findings}


def test_strict_native_double_struct_vs_fixed_size_list_and_float32(tmp_path: Path) -> None:
    point_double_struct = pa.struct([pa.field("x", pa.float64()), pa.field("y", pa.float64()), pa.field("z", pa.float64())])
    fp_valid = _write_geoparquet(
        tmp_path / "native_point_double.parquet",
        {"geometry": pa.array([{"x": -122.4, "y": 37.8, "z": 10.0}], type=point_double_struct)},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "point", "geometry_types": ["Point Z"]}}},
    )
    r_valid = audit_geoparquet_file(fp_valid)
    assert r_valid.status == "PASS", r_valid.findings
    assert r_valid.scope == "metadata_only"

    fp_f32_struct = _write_geoparquet(
        tmp_path / "native_point_f32.parquet",
        {"geometry": pa.array([{"x": -122.4, "y": 37.8}], type=pa.struct([pa.field("x", pa.float32()), pa.field("y", pa.float32())]))},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "point", "geometry_types": ["Point"]}}},
    )
    assert audit_geoparquet_file(fp_f32_struct).status == "FAIL"
    r_f32_compat = audit_geoparquet_file(fp_f32_struct, strict_native_layout=False)
    assert r_f32_compat.status == "PASS" and any(f.code == "COMPAT_NATIVE_LAYOUT" for f in r_f32_compat.findings)

    fp_fsl = _write_geoparquet(
        tmp_path / "native_point_fsl.parquet",
        {"geometry": pa.array([[1.0, 2.0]], type=pa.list_(pa.float64(), 2))},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "point", "geometry_types": ["Point"]}}},
    )
    assert "INCOMPATIBLE_PHYSICAL_SCHEMA" in {f.code for f in audit_geoparquet_file(fp_fsl).findings}
    r_fsl_compat = audit_geoparquet_file(fp_fsl, strict_native_layout=False)
    assert r_fsl_compat.status == "PASS" and any(f.code == "COMPAT_NATIVE_LAYOUT" for f in r_fsl_compat.findings)


def test_geometry_types_z_suffix_uniqueness_and_covering_shared_root_group(tmp_path: Path) -> None:
    fp_dup_geom = _write_geoparquet(
        tmp_path / "dup_geom.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary())},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "WKB", "geometry_types": ["Point Z", "Point Z"]}}},
    )
    assert "DUPLICATE_GEOMETRY_TYPE" in {f.code for f in audit_geoparquet_file(fp_dup_geom).findings}

    fp_zm_geom = _write_geoparquet(
        tmp_path / "zm_geom.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary())},
        {"version": "1.1.0", "primary_column": "geometry", "columns": {"geometry": {"encoding": "WKB", "geometry_types": ["Point ZM"]}}},
    )
    assert "INVALID_GEOMETRY_TYPES" in {f.code for f in audit_geoparquet_file(fp_zm_geom).findings}

    fp_disparate_cov = _write_geoparquet(
        tmp_path / "disparate_cov.parquet",
        {
            "geometry": pa.array([b"\x01"], type=pa.binary()),
            "bbox_a": pa.array([{"xmin": 0.0, "ymin": 0.0}]),
            "bbox_b": pa.array([{"xmax": 1.0, "ymax": 1.0}]),
        },
        {
            "version": "1.1.0",
            "primary_column": "geometry",
            "columns": {
                "geometry": {
                    "encoding": "WKB",
                    "geometry_types": ["Point"],
                    "covering": {"bbox": {"xmin": ["bbox_a", "xmin"], "ymin": ["bbox_a", "ymin"], "xmax": ["bbox_b", "xmax"], "ymax": ["bbox_b", "ymax"]}},
                }
            },
        },
    )
    assert "INVALID_COVERING" in {f.code for f in audit_geoparquet_file(fp_disparate_cov).findings}

    fp_flat_cov = _write_geoparquet(
        tmp_path / "flat_cov.parquet",
        {"geometry": pa.array([b"\x01"], type=pa.binary()), "xmin": pa.array([0.0]), "ymin": pa.array([0.0]), "xmax": pa.array([1.0]), "ymax": pa.array([1.0])},
        {
            "version": "1.1.0",
            "primary_column": "geometry",
            "columns": {
                "geometry": {
                    "encoding": "WKB",
                    "geometry_types": ["Point"],
                    "covering": {"bbox": {"xmin": ["xmin"], "ymin": ["ymin"], "xmax": ["xmax"], "ymax": ["ymax"]}},
                }
            },
        },
    )
    assert "INVALID_COVERING" in {f.code for f in audit_geoparquet_file(fp_flat_cov).findings}
```
