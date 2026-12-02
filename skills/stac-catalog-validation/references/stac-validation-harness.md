# Offline STAC Subset Validation Harness

This self-contained Python `pytest` module demonstrates **partial offline validation** of STAC `1.0.0` and `1.1.0` Catalogs, Collections, and Items without requiring external network access or cloned schema repositories. Where full official STAC/GeoJSON/extension `$ref` schemas are unavailable offline, it uses minimal Draft-07 subset schemas plus explicit geometry, temporal, extent, and URI-confinement checks, and clearly labels subset/extension results under `partial_checks` and `unverified_remote_resources`.

Before reading a top-level STAC file, `validate_stac_document(doc_path, catalog_root, ...)` resolves both paths and enforces the same `catalog_root` containment (`is_relative_to`) and regular-file (`is_file()`) checks on `doc_path` as it does on local `links` and `assets`. Callers must supply a trusted `catalog_root` directory (and any pre-loaded `parent_collection` dict or untrusted linked fields are validated defensively so malformed linked data yields structured findings rather than exceptions).

## Run the test

Save as `test_stac_validation.py` and run `pytest -W error -v test_stac_validation.py`. Requires Python 3.10+, `jsonschema`, and `pytest`.

```python
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
import json
import math
from pathlib import Path
import re
from typing import Any
from urllib.parse import unquote, urlsplit
from urllib.request import url2pathname

import jsonschema
import pytest

RFC3339_FORMATS = (
    "%Y-%m-%dT%H:%M:%SZ",
    "%Y-%m-%dT%H:%M:%S%z",
    "%Y-%m-%dT%H:%M:%S.%fZ",
    "%Y-%m-%dT%H:%M:%S.%f%z",
)
REMOTE_SCHEMES = {"http", "https", "s3", "gs", "az"}
VALID_GEOMETRY_TYPES = {
    "Point",
    "MultiPoint",
    "LineString",
    "MultiLineString",
    "Polygon",
    "MultiPolygon",
}

# Minimal offline subset Draft-07 schemas (distinct from complete official STAC schemas).
LINK_SCHEMA = {
    "type": "object",
    "required": ["href", "rel"],
    "properties": {
        "href": {"type": "string", "minLength": 1},
        "rel": {"type": "string", "minLength": 1},
        "type": {"type": "string"},
        "title": {"type": "string"},
    },
}

ASSET_SCHEMA = {
    "type": "object",
    "required": ["href"],
    "properties": {
        "href": {"type": "string", "minLength": 1},
        "type": {"type": "string"},
        "title": {"type": "string"},
        "roles": {"type": "array", "items": {"type": "string"}},
    },
}

CATALOG_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "required": ["type", "stac_version", "id", "description", "links"],
    "properties": {
        "type": {"const": "Catalog"},
        "stac_version": {"enum": ["1.0.0", "1.1.0"]},
        "stac_extensions": {"type": "array", "items": {"type": "string"}},
        "id": {"type": "string", "minLength": 1},
        "title": {"type": "string"},
        "description": {"type": "string"},
        "links": {"type": "array", "items": LINK_SCHEMA},
    },
}

COLLECTION_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "required": ["type", "stac_version", "id", "description", "license", "extent", "links"],
    "properties": {
        "type": {"const": "Collection"},
        "stac_version": {"enum": ["1.0.0", "1.1.0"]},
        "stac_extensions": {"type": "array", "items": {"type": "string"}},
        "id": {"type": "string", "minLength": 1},
        "description": {"type": "string"},
        "license": {"type": "string", "minLength": 1},
        "extent": {
            "type": "object",
            "required": ["spatial", "temporal"],
            "properties": {
                "spatial": {
                    "type": "object",
                    "required": ["bbox"],
                    "properties": {
                        "bbox": {
                            "type": "array",
                            "minItems": 1,
                            "items": {
                                "type": "array",
                                "minItems": 4,
                                "maxItems": 6,
                                "items": {"type": "number"},
                            },
                        }
                    },
                },
                "temporal": {
                    "type": "object",
                    "required": ["interval"],
                    "properties": {
                        "interval": {
                            "type": "array",
                            "minItems": 1,
                            "items": {
                                "type": "array",
                                "minItems": 2,
                                "maxItems": 2,
                                "items": {"type": ["string", "null"]},
                            },
                        }
                    },
                },
            },
        },
        "links": {"type": "array", "items": LINK_SCHEMA},
        "assets": {"type": "object", "additionalProperties": ASSET_SCHEMA},
    },
}

ITEM_SCHEMA = {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "required": ["type", "stac_version", "id", "geometry", "properties", "links", "assets"],
    "properties": {
        "type": {"const": "Feature"},
        "stac_version": {"enum": ["1.0.0", "1.1.0"]},
        "stac_extensions": {"type": "array", "items": {"type": "string"}},
        "id": {"type": "string", "minLength": 1},
        "collection": {"type": "string", "minLength": 1},
        "geometry": {
            "anyOf": [
                {"type": "null"},
                {
                    "type": "object",
                    "required": ["type"],
                    "properties": {"type": {"enum": sorted(VALID_GEOMETRY_TYPES)}},
                },
            ]
        },
        "bbox": {
            "type": "array",
            "minItems": 4,
            "maxItems": 6,
            "items": {"type": "number"},
        },
        "properties": {
            "type": "object",
            "required": ["datetime"],
            "properties": {
                "datetime": {"type": ["string", "null"]},
                "start_datetime": {"type": ["string", "null"]},
                "end_datetime": {"type": ["string", "null"]},
            },
        },
        "links": {"type": "array", "items": LINK_SCHEMA},
        "assets": {"type": "object", "additionalProperties": ASSET_SCHEMA},
    },
}

PARTIAL_EXTENSION_RULES: dict[str, dict[str, Any]] = {
    "https://stac-extensions.github.io/projection/v2.0.0/schema.json": {
        "required_any": ["proj:code", "proj:wkt2", "proj:projjson"],
    },
    "https://stac-extensions.github.io/projection/v1.1.0/schema.json": {
        "required_any": ["proj:epsg", "proj:wkt2", "proj:projjson"],
    },
}


@dataclass
class ValidationReport:
    spec_violations: list[str] = field(default_factory=list)
    consistency_findings: list[str] = field(default_factory=list)
    partial_checks: list[str] = field(default_factory=list)
    unverified_remote_resources: list[str] = field(default_factory=list)


def _is_num(value: Any) -> bool:
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def test_coordinate_numbers_must_fit_a_finite_float():
    assert _is_num(180)
    assert not _is_num(10 ** 400)
    assert not _is_num(float("inf"))


def parse_rfc3339(value: Any) -> datetime | None:
    if not isinstance(value, str):
        return None
    for fmt in RFC3339_FORMATS:
        try:
            dt = datetime.strptime(value, fmt)
            return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt
        except ValueError:
            continue
    return None


def _parse_temporal_interval(
    pair: Any,
    label: str,
) -> tuple[datetime | None, datetime | None, list[str]]:
    """Parse a [start, end] STAC interval, distinguishing null open bounds from invalid endpoints."""
    if not isinstance(pair, list) or len(pair) != 2:
        return None, None, [f"{label}: expected 2-item [start, end] array, got {pair!r}"]
    s_raw, e_raw = pair
    errors: list[str] = []
    s_val = parse_rfc3339(s_raw) if s_raw is not None else None
    e_val = parse_rfc3339(e_raw) if e_raw is not None else None
    if s_raw is not None and s_val is None:
        errors.append(f"{label}: invalid interval start {s_raw!r}")
    if e_raw is not None and e_val is None:
        errors.append(f"{label}: invalid interval end {e_raw!r}")
    if s_val is not None and e_val is not None and s_val > e_val:
        errors.append(f"inverted {label} ({s_raw} > {e_raw})")
    return s_val, e_val, errors


def _is_pos(pos: Any) -> bool:
    return isinstance(pos, list) and len(pos) in {2, 3} and all(_is_num(v) for v in pos)


def validate_geometry_shape(geom: dict[str, Any]) -> tuple[bool, list[tuple[float, float]]]:
    gtype = geom.get("type")
    if not isinstance(gtype, str) or gtype not in VALID_GEOMETRY_TYPES:
        return False, []
    pts: list[tuple[float, float]] = []

    coords = geom.get("coordinates")
    if gtype == "Point":
        if not _is_pos(coords):
            return False, []
        return True, [(float(coords[0]), float(coords[1]))]

    if gtype == "MultiPoint":
        if not isinstance(coords, list) or not coords or not all(_is_pos(p) for p in coords):
            return False, []
        return True, [(float(p[0]), float(p[1])) for p in coords]

    if gtype == "LineString":
        if not isinstance(coords, list) or len(coords) < 2 or not all(_is_pos(p) for p in coords):
            return False, []
        return True, [(float(p[0]), float(p[1])) for p in coords]

    if gtype == "MultiLineString":
        if not isinstance(coords, list) or not coords:
            return False, []
        for line in coords:
            if not isinstance(line, list) or len(line) < 2 or not all(_is_pos(p) for p in line):
                return False, []
            pts.extend((float(p[0]), float(p[1])) for p in line)
        return True, pts

    if gtype == "Polygon":
        if not isinstance(coords, list) or not coords:
            return False, []
        for ring in coords:
            if not isinstance(ring, list) or len(ring) < 4 or not all(_is_pos(p) for p in ring):
                return False, []
            if ring[0][:2] != ring[-1][:2]:
                return False, []
            pts.extend((float(p[0]), float(p[1])) for p in ring)
        return True, pts

    # MultiPolygon
    if not isinstance(coords, list) or not coords:
        return False, []
    for poly in coords:
        if not isinstance(poly, list) or not poly:
            return False, []
        for ring in poly:
            if not isinstance(ring, list) or len(ring) < 4 or not all(_is_pos(p) for p in ring):
                return False, []
            if ring[0][:2] != ring[-1][:2]:
                return False, []
            pts.extend((float(p[0]), float(p[1])) for p in ring)
    return True, pts


def _bbox_2d(bbox: Any) -> tuple[float, float, float, float] | None:
    if not isinstance(bbox, list) or len(bbox) not in {4, 6} or not all(_is_num(v) for v in bbox):
        return None
    if len(bbox) == 4:
        return float(bbox[0]), float(bbox[1]), float(bbox[2]), float(bbox[3])
    return float(bbox[0]), float(bbox[1]), float(bbox[3]), float(bbox[4])


def _validate_bbox_range(
    bbox: list[Any],
    parsed: tuple[float, float, float, float],
    prefix: str,
    report: ValidationReport,
) -> bool:
    """Validate bbox axis ordering (excluding antimeridian minx > maxx) and WGS84 ranges."""
    minx, miny, maxx, maxy = parsed
    ok = True
    if miny > maxy:
        report.spec_violations.append(f"{prefix}: invalid bbox miny ({miny}) > maxy ({maxy})")
        ok = False
    if len(bbox) == 6 and bbox[2] > bbox[5]:
        report.spec_violations.append(f"{prefix}: invalid 3D bbox minz ({bbox[2]}) > maxz ({bbox[5]})")
        ok = False
    for lon in (minx, maxx):
        if not (-180.0 <= lon <= 180.0):
            report.spec_violations.append(f"{prefix}: bbox longitude {lon} outside [-180, 180]")
            ok = False
    for lat in (miny, maxy):
        if not (-90.0 <= lat <= 90.0):
            report.spec_violations.append(f"{prefix}: bbox latitude {lat} outside [-90, 90]")
            ok = False
    return ok


def check_href(
    href: Any,
    base_dir: Path,
    catalog_root: Path,
    label: str,
    report: ValidationReport,
) -> Path | None:
    if not isinstance(href, str) or not href.strip():
        report.spec_violations.append(f"{label}: invalid or empty href {href!r}")
        return None
    try:
        parsed = urlsplit(href)
    except ValueError as exc:
        report.spec_violations.append(f"{label}: malformed URI {href!r} ({exc})")
        return None
    scheme = parsed.scheme.lower()
    if scheme in REMOTE_SCHEMES:
        report.unverified_remote_resources.append(f"{label}: remote URI not fetched offline ({href})")
        return None
    try:
        if scheme == "file":
            if parsed.netloc not in {"", "localhost"}:
                report.unverified_remote_resources.append(f"{label}: non-local file URI ({href})")
                return None
            target = Path(url2pathname(unquote(parsed.path))).resolve()
        elif scheme:
            # Reject unknown URI schemes cleanly without fabricating local paths
            report.unverified_remote_resources.append(f"{label}: unsupported URI scheme '{scheme}' ({href})")
            return None
        elif parsed.netloc:
            report.unverified_remote_resources.append(f"{label}: network-path reference not resolved offline ({href})")
            return None
        else:
            rel_part = unquote(parsed.path)
            target = (base_dir / rel_part).resolve()

        root_resolved = catalog_root.resolve()
        if not target.is_relative_to(root_resolved):
            report.unverified_remote_resources.append(f"{label}: local href outside approved catalog root ({href})")
            return None
        if not target.is_file():
            report.consistency_findings.append(f"{label}: local file not found ({href})")
            return None
    except (OSError, ValueError) as exc:
        report.spec_violations.append(f"{label}: invalid local path in href {href!r} ({exc})")
        return None
    return target


def validate_stac_document(
    doc_path: Path,
    catalog_root: Path,
    parent_collection: dict[str, Any] | None = None,
) -> ValidationReport:
    report = ValidationReport()
    try:
        root_resolved = catalog_root.resolve()
        doc_resolved = doc_path.resolve()
    except (OSError, ValueError) as exc:
        report.spec_violations.append(f"{doc_path.name}: invalid or unresolvable document path ({exc})")
        return report

    if not doc_resolved.is_relative_to(root_resolved):
        report.unverified_remote_resources.append(
            f"{doc_path.name}: document path outside approved catalog root ({doc_path})"
        )
        return report

    if not doc_resolved.is_file():
        report.spec_violations.append(
            f"{doc_path.name}: document path is not a regular file or does not exist ({doc_path})"
        )
        return report

    try:
        doc = json.loads(doc_resolved.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        report.spec_violations.append(f"{doc_path.name}: malformed JSON or unreadable file ({exc})")
        return report

    if not isinstance(doc, dict):
        report.spec_violations.append(f"{doc_path.name}: root STAC document must be a JSON object, got {type(doc).__name__}")
        return report

    doc_type = doc.get("type")
    schema_map = {"Catalog": CATALOG_SCHEMA, "Collection": COLLECTION_SCHEMA, "Feature": ITEM_SCHEMA}
    if not isinstance(doc_type, str) or doc_type not in schema_map:
        report.spec_violations.append(f"{doc_path.name}: unsupported or missing STAC type {doc_type!r}")
        return report

    version = doc.get("stac_version")
    if not isinstance(version, str) or version not in {"1.0.0", "1.1.0"}:
        report.unverified_remote_resources.append(
            f"{doc_path.name}: unsupported stac_version {version!r} (offline subset schema skipped)"
        )
        return report

    report.partial_checks.append(
        f"{doc_path.name}: validated against offline {doc_type} subset schema for STAC {version} "
        "(full $ref schema, antimeridian wrapping, 3D geometry vertex bounds, and link-graph traversal incomplete offline)"
    )

    validator = jsonschema.Draft7Validator(schema_map[doc_type])
    for err in sorted(validator.iter_errors(doc), key=lambda e: [str(p) for p in e.path]):
        path_str = ".".join(str(p) for p in err.path) or "<root>"
        report.spec_violations.append(f"{doc_path.name} [{path_str}]: {err.message}")

    if doc_type == "Collection":
        extent = doc.get("extent")
        if isinstance(extent, dict) and isinstance(extent.get("temporal"), dict):
            intervals = extent["temporal"].get("interval")
            if isinstance(intervals, list):
                for idx, pair in enumerate(intervals):
                    _, _, errs = _parse_temporal_interval(pair, label=f"collection temporal interval[{idx}]")
                    for err in errs:
                        report.spec_violations.append(f"{doc_path.name}: {err}")

    if doc_type == "Feature":
        geom = doc.get("geometry")
        bbox = doc.get("bbox")
        if geom is None and bbox is not None:
            if version == "1.1.0":
                report.spec_violations.append(f"{doc_path.name}: STAC 1.1.0 prohibits bbox when geometry is null")
            else:
                report.consistency_findings.append(f"{doc_path.name}: bbox supplied while geometry is null")
        elif geom is not None and bbox is None:
            report.spec_violations.append(f"{doc_path.name}: bbox is required when geometry is non-null")

        pts: list[tuple[float, float]] = []
        if isinstance(geom, dict):
            ok_geom, pts = validate_geometry_shape(geom)
            if not ok_geom:
                report.spec_violations.append(
                    f"{doc_path.name}: invalid GeoJSON geometry shape or type ({geom.get('type')!r})"
                )

        parsed_bbox = _bbox_2d(bbox) if bbox is not None else None
        if bbox is not None:
            if parsed_bbox is None:
                report.spec_violations.append(f"{doc_path.name}: invalid bbox dimensionality or non-numeric entries")
            else:
                minx, miny, maxx, maxy = parsed_bbox
                _validate_bbox_range(bbox, parsed_bbox, doc_path.name, report)
                if pts and minx <= maxx:
                    g_minx = min(p[0] for p in pts)
                    g_miny = min(p[1] for p in pts)
                    g_maxx = max(p[0] for p in pts)
                    g_maxy = max(p[1] for p in pts)
                    eps = 1e-6
                    if g_minx < minx - eps or g_maxx > maxx + eps or g_miny < miny - eps or g_maxy > maxy + eps:
                        report.consistency_findings.append(
                            f"{doc_path.name}: geometry bounds [{g_minx}, {g_miny}, {g_maxx}, {g_maxy}] fall outside bbox {bbox}"
                        )
                elif pts and minx > maxx:
                    report.partial_checks.append(
                        f"{doc_path.name}: antimeridian-crossing bbox ({minx} > {maxx}); geometry-vs-bbox containment incomplete offline"
                    )

        props = doc.get("properties")
        dt_val = start_val = end_val = None
        if isinstance(props, dict):
            dt_raw = props.get("datetime")
            start_raw = props.get("start_datetime")
            end_raw = props.get("end_datetime")

            dt_val = parse_rfc3339(dt_raw) if dt_raw is not None else None
            if dt_raw is not None and dt_val is None:
                report.spec_violations.append(f"{doc_path.name}: invalid RFC 3339 properties.datetime {dt_raw!r}")

            start_val = parse_rfc3339(start_raw) if start_raw is not None else None
            end_val = parse_rfc3339(end_raw) if end_raw is not None else None
            if start_raw is not None and start_val is None:
                report.spec_violations.append(f"{doc_path.name}: invalid RFC 3339 properties.start_datetime {start_raw!r}")
            if end_raw is not None and end_val is None:
                report.spec_violations.append(f"{doc_path.name}: invalid RFC 3339 properties.end_datetime {end_raw!r}")

            if dt_raw is None:
                if not start_raw or start_val is None:
                    report.spec_violations.append(f"{doc_path.name}: datetime is null without valid properties.start_datetime")
                if not end_raw or end_val is None:
                    report.spec_violations.append(f"{doc_path.name}: datetime is null without valid properties.end_datetime")
            if start_val and end_val and start_val > end_val:
                report.spec_violations.append(f"{doc_path.name}: start_datetime ({start_raw}) is after end_datetime ({end_raw})")

            extensions = doc.get("stac_extensions")
            if isinstance(extensions, list):
                for idx, ext_uri in enumerate(extensions):
                    if not isinstance(ext_uri, str) or not ext_uri.strip():
                        report.spec_violations.append(
                            f"{doc_path.name} [stac_extensions.{idx}]: invalid extension URI {ext_uri!r}; expected non-empty string"
                        )
                        continue
                    rule = PARTIAL_EXTENSION_RULES.get(ext_uri)
                    if rule is None:
                        report.unverified_remote_resources.append(
                            f"{doc_path.name}: extension schema not verified offline ({ext_uri})"
                        )
                    else:
                        report.partial_checks.append(
                            f"{doc_path.name}: partial field check only for {ext_uri}; full extension JSON Schema not verified offline"
                        )
                        if not any(k in props for k in rule["required_any"]):
                            report.spec_violations.append(
                                f"{doc_path.name}: extension {ext_uri} expects one of {rule['required_any']} in properties"
                            )
                        if "proj:code" in props:
                            code_val = props["proj:code"]
                            if not isinstance(code_val, str) or not re.fullmatch(
                                r"[A-Za-z0-9_.-]+:[A-Za-z0-9_.-]+", code_val
                            ):
                                report.spec_violations.append(
                                    f"{doc_path.name} [properties.proj:code]: invalid proj:code {code_val!r}; expected AUTHORITY:CODE string"
                                )

        if parent_collection is not None:
            _validate_parent_collection(
                doc=doc,
                doc_name=doc_path.name,
                parsed_bbox=parsed_bbox,
                eff_start=start_val or dt_val,
                eff_end=end_val or dt_val,
                parent_collection=parent_collection,
                report=report,
            )

    if isinstance(doc.get("links"), list):
        for idx, link in enumerate(doc["links"]):
            if not isinstance(link, dict):
                continue
            rel = link.get("rel")
            if not isinstance(rel, str):
                continue
            href = link.get("href")
            if rel in {"child", "item", "collection", "parent", "root"}:
                check_href(href, doc_resolved.parent, catalog_root, f"{doc_path.name} link[{idx}]({rel})", report)

    if isinstance(doc.get("assets"), dict):
        for key, asset in doc["assets"].items():
            if not isinstance(asset, dict):
                continue
            check_href(asset.get("href"), doc_resolved.parent, catalog_root, f"{doc_path.name} asset[{key}]", report)

    return report


def _validate_parent_collection(
    doc: dict[str, Any],
    doc_name: str,
    parsed_bbox: tuple[float, float, float, float] | None,
    eff_start: datetime | None,
    eff_end: datetime | None,
    parent_collection: Any,
    report: ValidationReport,
) -> None:
    """Validate linked parent_collection structure and check Item temporal/spatial containment."""
    if not isinstance(parent_collection, dict):
        report.spec_violations.append(
            f"{doc_name}: malformed parent_collection metadata; expected JSON object, got {type(parent_collection).__name__}"
        )
        return

    col_id = parent_collection.get("id")
    if not isinstance(col_id, str) or not col_id:
        report.spec_violations.append(f"{doc_name}: parent collection missing valid string 'id'")
    if doc.get("collection") != col_id:
        report.consistency_findings.append(
            f"{doc_name}: item.collection {doc.get('collection')!r} does not match parent collection {col_id!r}"
        )
    links_list = doc.get("links") if isinstance(doc.get("links"), list) else []
    if not any(isinstance(lk, dict) and lk.get("rel") == "collection" for lk in links_list):
        report.consistency_findings.append(f"{doc_name}: missing rel='collection' link to parent collection")

    extent = parent_collection.get("extent")
    if not isinstance(extent, dict):
        report.spec_violations.append(
            f"{doc_name}: parent collection 'extent' must be an object, got {type(extent).__name__}"
        )
        return

    temporal = extent.get("temporal")
    if not isinstance(temporal, dict):
        report.spec_violations.append(
            f"{doc_name}: parent collection 'extent.temporal' must be an object, got {type(temporal).__name__}"
        )
    else:
        intervals = temporal.get("interval")
        if not isinstance(intervals, list) or not intervals:
            report.spec_violations.append(
                f"{doc_name}: parent collection 'extent.temporal.interval' must be a non-empty array"
            )
        else:
            valid_intervals: list[tuple[datetime | None, datetime | None]] = []
            for idx, pair in enumerate(intervals):
                t_min, t_max, errs = _parse_temporal_interval(
                    pair, label=f"parent collection temporal interval[{idx}]"
                )
                if errs:
                    report.spec_violations.extend(f"{doc_name}: {err}" for err in errs)
                    continue
                valid_intervals.append((t_min, t_max))
            if eff_start and eff_end:
                if not valid_intervals:
                    report.consistency_findings.append(
                        f"{doc_name}: cannot verify item temporal span against invalid parent collection temporal extent"
                    )
                elif not any(
                    (t_min is None or eff_start >= t_min) and (t_max is None or eff_end <= t_max)
                    for t_min, t_max in valid_intervals
                ):
                    report.consistency_findings.append(
                        f"{doc_name}: item temporal span [{eff_start.isoformat()}, {eff_end.isoformat()}] falls outside collection temporal extent"
                    )

    spatial = extent.get("spatial")
    if not isinstance(spatial, dict):
        report.spec_violations.append(
            f"{doc_name}: parent collection 'extent.spatial' must be an object, got {type(spatial).__name__}"
        )
    else:
        col_bboxes = spatial.get("bbox")
        if not isinstance(col_bboxes, list) or not col_bboxes:
            report.spec_violations.append(
                f"{doc_name}: parent collection 'extent.spatial.bbox' must be a non-empty array"
            )
        else:
            valid_bboxes: list[tuple[float, float, float, float]] = []
            for idx, cb in enumerate(col_bboxes):
                c2 = _bbox_2d(cb)
                if c2 is None:
                    report.spec_violations.append(f"{doc_name}: invalid parent collection spatial bbox[{idx}] {cb!r}")
                    continue
                if not _validate_bbox_range(cb, c2, f"{doc_name} parent collection spatial bbox[{idx}]", report):
                    continue
                valid_bboxes.append(c2)
            if parsed_bbox is not None:
                if not valid_bboxes:
                    report.consistency_findings.append(
                        f"{doc_name}: cannot verify item bbox against invalid parent collection spatial extent"
                    )
                elif not any(
                    cx0 <= parsed_bbox[0] and parsed_bbox[2] <= cx1 and cy0 <= parsed_bbox[1] and parsed_bbox[3] <= cy1
                    for cx0, cy0, cx1, cy1 in valid_bboxes
                ):
                    report.consistency_findings.append(
                        f"{doc_name}: item bbox {list(parsed_bbox)} falls outside collection spatial extent"
                    )


def _write_json(path: Path, payload: dict[str, Any]) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return path


def test_valid_stac_1_1_collection_and_items_with_encoded_local_asset(tmp_path: Path):
    local_cog = tmp_path / "items" / "scene 01-preview.tif"
    local_cog.parent.mkdir(parents=True, exist_ok=True)
    local_cog.write_bytes(b"synthetic-tif-header")

    col = {
        "type": "Collection",
        "stac_version": "1.1.0",
        "id": "sentinel-sample",
        "description": "Synthetic STAC 1.1.0 collection",
        "license": "CC-BY-4.0",
        "extent": {
            "spatial": {"bbox": [[-122.5, 37.5, -122.0, 38.0]]},
            "temporal": {"interval": [["2026-01-01T00:00:00Z", "2026-12-31T23:59:59Z"]]},
        },
        "links": [
            {"rel": "self", "href": "./collection.json"},
            {"rel": "item", "href": "./items/scene-01.json"},
        ],
    }
    col_path = _write_json(tmp_path / "collection.json", col)
    item = {
        "type": "Feature",
        "stac_version": "1.1.0",
        "stac_extensions": ["https://stac-extensions.github.io/projection/v2.0.0/schema.json"],
        "id": "scene-01",
        "collection": "sentinel-sample",
        "geometry": {
            "type": "Polygon",
            "coordinates": [[[-122.4, 37.6], [-122.1, 37.6], [-122.1, 37.9], [-122.4, 37.9], [-122.4, 37.6]]],
        },
        "bbox": [-122.4, 37.6, -122.1, 37.9],
        "properties": {"datetime": "2026-06-15T18:30:00Z", "proj:code": "EPSG:32610"},
        "links": [{"rel": "collection", "href": "../collection.json"}],
        "assets": {
            "preview": {"href": "./scene%2001-preview.tif", "roles": ["overview"]},
            "local_uri": {"href": local_cog.as_uri()},
            "remote_band": {"href": "https://example.invalid/cog/B04.tif", "roles": ["data"]},
        },
    }
    item_path = _write_json(tmp_path / "items" / "scene-01.json", item)

    col_report = validate_stac_document(col_path, tmp_path)
    assert col_report.spec_violations == []
    assert col_report.consistency_findings == []

    item_report = validate_stac_document(item_path, tmp_path, parent_collection=col)
    assert item_report.spec_violations == []
    assert item_report.consistency_findings == []
    assert any("partial field check only" in p for p in item_report.partial_checks)
    assert len(item_report.unverified_remote_resources) == 1
    assert "remote URI not fetched offline" in item_report.unverified_remote_resources[0]


def test_malformed_json_null_properties_bogus_geometry_and_temporal_violations(tmp_path: Path):
    malformed = tmp_path / "malformed.json"
    malformed.write_text("{not-valid-json", encoding="utf-8")
    assert any("malformed JSON" in m for m in validate_stac_document(malformed, tmp_path).spec_violations)

    non_obj = _write_json(tmp_path / "list.json", [1, 2, 3])  # type: ignore[arg-type]
    assert any("must be a JSON object" in m for m in validate_stac_document(non_obj, tmp_path).spec_violations)

    null_props = _write_json(
        tmp_path / "null-props.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "id": "null-props",
            "geometry": None,
            "properties": None,
            "links": [],
            "assets": {},
        },
    )
    assert any("[properties]" in m for m in validate_stac_document(null_props, tmp_path).spec_violations)

    bogus_geom = _write_json(
        tmp_path / "bogus-geom.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "id": "bogus-geom",
            "geometry": {"type": "Bogus", "coordinates": [0, 0]},
            "bbox": [0, 0, 1, 1],
            "properties": {"datetime": None, "start_datetime": "2026-02-30T00:00:00Z"},
            "links": [],
            "assets": {},
        },
    )
    b_report = validate_stac_document(bogus_geom, tmp_path)
    assert any("geometry" in m.lower() for m in b_report.spec_violations)
    assert any("end_datetime" in m for m in b_report.spec_violations)
    assert any("start_datetime" in m for m in b_report.spec_violations)


def test_item_interval_and_spatial_bounds_vs_collection_plus_schemes(tmp_path: Path):
    col = {
        "type": "Collection",
        "stac_version": "1.1.0",
        "id": "bound-collection",
        "description": "Bounded extent collection",
        "license": "MIT",
        "extent": {
            "spatial": {"bbox": [[-10.0, -10.0, 10.0, 10.0]]},
            "temporal": {"interval": [["2026-01-01T00:00:00Z", "2026-01-31T23:59:59Z"]]},
        },
        "links": [],
    }
    # Starts inside [Jan 1..Jan 31] at Jan 15, ends OUTSIDE at Feb 05; bbox exceeds Collection spatial extent
    item_path = _write_json(
        tmp_path / "out-of-bounds.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "id": "spanning-out",
            "collection": "wrong-collection",
            "geometry": {"type": "Point", "coordinates": [15.0, 0.0]},
            "bbox": [14.0, -1.0, 16.0, 1.0],
            "properties": {
                "datetime": None,
                "start_datetime": "2026-01-15T00:00:00Z",
                "end_datetime": "2026-02-05T00:00:00Z",
            },
            "links": [{"rel": "parent", "href": "../../../outside.json"}],
            "assets": {
                "ftp_asset": {"href": "ftp://example.invalid/data.tif"},
                "missing_file": {"href": "./missing.tif"},
            },
        },
    )
    report = validate_stac_document(item_path, tmp_path, parent_collection=col)
    assert any("outside collection temporal extent" in m for m in report.consistency_findings)
    assert any("outside collection spatial extent" in m for m in report.consistency_findings)
    assert any("does not match parent collection" in m for m in report.consistency_findings)
    assert any("missing rel='collection' link" in m for m in report.consistency_findings)
    assert any("missing.tif" in m for m in report.consistency_findings)
    assert any("outside approved catalog root" in m for m in report.unverified_remote_resources)
    assert any("unsupported URI scheme 'ftp'" in m for m in report.unverified_remote_resources)


def test_inverted_collection_interval_and_unsupported_version(tmp_path: Path):
    inv_col = _write_json(
        tmp_path / "inverted-col.json",
        {
            "type": "Collection",
            "stac_version": "1.1.0",
            "id": "inv-col",
            "description": "Inverted interval",
            "license": "MIT",
            "extent": {
                "spatial": {"bbox": [[-10, -10, 10, 10]]},
                "temporal": {"interval": [["2026-02-01T00:00:00Z", "2026-01-01T00:00:00Z"]]},
            },
            "links": [],
        },
    )
    assert any("inverted collection temporal interval" in m for m in validate_stac_document(inv_col, tmp_path).spec_violations)

    legacy = _write_json(
        tmp_path / "legacy.json",
        {
            "type": "Feature",
            "stac_version": "0.9.0",
            "id": "legacy",
            "geometry": None,
            "properties": {"datetime": "2026-01-01T00:00:00Z"},
            "links": [],
            "assets": {},
        },
    )
    leg_rep = validate_stac_document(legacy, tmp_path)
    assert leg_rep.spec_violations == []
    assert any("unsupported stac_version" in m for m in leg_rep.unverified_remote_resources)


def test_catalog_unclosed_polygon_null_geom_bbox_and_bad_proj_code(tmp_path: Path):
    catalog = _write_json(
        tmp_path / "catalog.json",
        {
            "type": "Catalog",
            "stac_version": "1.1.0",
            "id": "root-cat",
            "description": "Root catalog",
            "links": [{"rel": "self", "href": "./catalog.json"}],
        },
    )
    cat_rep = validate_stac_document(catalog, tmp_path)
    assert cat_rep.spec_violations == []
    assert cat_rep.consistency_findings == []

    bad_poly_and_proj = _write_json(
        tmp_path / "bad-poly.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "stac_extensions": ["https://stac-extensions.github.io/projection/v2.0.0/schema.json"],
            "id": "bad-poly",
            "geometry": {
                "type": "Polygon",
                "coordinates": [[[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.5, 0.5]]],  # unclosed ring
            },
            "bbox": [0.0, 0.0, 1.0, 1.0],
            "properties": {"datetime": "2026-06-15T18:30:00Z", "proj:code": 4326},
            "links": [],
            "assets": {"remote_file": {"href": "file://remotehost/share/data.tif"}},
        },
    )
    bp_rep = validate_stac_document(bad_poly_and_proj, tmp_path)
    assert any("invalid GeoJSON geometry" in m for m in bp_rep.spec_violations)
    assert any("proj:code" in m for m in bp_rep.spec_violations)
    assert any("non-local file URI" in m for m in bp_rep.unverified_remote_resources)

    null_geom_bbox = _write_json(
        tmp_path / "null-geom-bbox.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "id": "null-geom-bbox",
            "geometry": None,
            "bbox": [0.0, 0.0, 1.0, 1.0],
            "properties": {"datetime": "2026-06-15T18:30:00Z"},
            "links": [],
            "assets": {},
        },
    )
    assert any("prohibits bbox when geometry is null" in m for m in validate_stac_document(null_geom_bbox, tmp_path).spec_violations)


def test_unhashable_fields_malformed_uri_and_geometry_collection(tmp_path: Path):
    list_type = _write_json(
        tmp_path / "list-type.json",
        {
            "type": [],
            "stac_version": "1.1.0",
            "id": "list-type",
        },
    )
    list_type_rep = validate_stac_document(list_type, tmp_path)
    assert any("unsupported or missing STAC type" in m for m in list_type_rep.spec_violations)

    bad_ext_and_uri = _write_json(
        tmp_path / "bad-ext-uri.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "stac_extensions": [{}],
            "id": "bad-ext-uri",
            "geometry": {
                "type": "GeometryCollection",
                "geometries": [
                    {"type": "Point", "coordinates": [10.0, 20.0]},
                ],
            },
            "bbox": [10.0, 20.0, 10.0, 20.0],
            "properties": {"datetime": "2026-06-15T18:30:00Z"},
            "links": [],
            "assets": {"broken_uri": {"href": "https://["}},
        },
    )
    rep = validate_stac_document(bad_ext_and_uri, tmp_path)
    assert any("invalid extension URI" in m for m in rep.spec_violations)
    assert any("GeometryCollection" in m for m in rep.spec_violations)
    assert any("malformed URI" in m for m in rep.spec_violations)


def test_malformed_linked_data_returns_findings_without_raising(tmp_path: Path):
    bad_links_cat = _write_json(
        tmp_path / "bad-links-cat.json",
        {
            "type": "Catalog",
            "stac_version": "1.1.0",
            "id": "bad-links",
            "description": "Catalog with non-string link.rel and null-byte href",
            "links": [
                {"rel": ["self"], "href": "./bad-links-cat.json"},
                {"rel": {}, "href": "./other.json"},
                {"rel": 123, "href": "./num.json"},
                {"rel": "item", "href": "./bad\x00item.json"},
            ],
        },
    )
    cat_rep = validate_stac_document(bad_links_cat, tmp_path)
    assert any("[links.0.rel]" in m for m in cat_rep.spec_violations)
    assert any("invalid local path in href" in m for m in cat_rep.spec_violations)

    col_file = _write_json(
        tmp_path / "col.json",
        {
            "type": "Collection",
            "stac_version": "1.1.0",
            "id": "col1",
            "description": "Placeholder",
            "license": "MIT",
            "extent": {"spatial": {"bbox": [[-1, -1, 1, 1]]}, "temporal": {"interval": [[None, None]]}},
            "links": [],
        },
    )
    assert col_file.is_file()

    item_path = _write_json(
        tmp_path / "item.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "id": "i1",
            "collection": "col1",
            "geometry": {"type": "Point", "coordinates": [0.0, 0.0]},
            "bbox": [0.0, 0.0, 0.0, 0.0],
            "properties": {"datetime": "2026-06-01T00:00:00Z"},
            "links": [{"rel": "collection", "href": "./col.json"}],
            "assets": {},
        },
    )

    non_dict_rep = validate_stac_document(item_path, tmp_path, parent_collection=["not-an-object"])  # type: ignore[arg-type]
    assert any("malformed parent_collection" in m for m in non_dict_rep.spec_violations)

    for bad_extent in (None, ["not-an-object"], "bad-extent"):
        rep = validate_stac_document(
            item_path,
            tmp_path,
            parent_collection={"type": "Collection", "id": "col1", "extent": bad_extent},
        )
        assert any("parent collection 'extent' must be an object" in m for m in rep.spec_violations)

    nested_bad_rep = validate_stac_document(
        item_path,
        tmp_path,
        parent_collection={
            "type": "Collection",
            "id": "col1",
            "extent": {"temporal": "not-a-dict", "spatial": 123},
        },
    )
    assert any("extent.temporal" in m for m in nested_bad_rep.spec_violations)
    assert any("extent.spatial" in m for m in nested_bad_rep.spec_violations)

    empty_extent_rep = validate_stac_document(
        item_path,
        tmp_path,
        parent_collection={
            "type": "Collection",
            "id": "col1",
            "extent": {"temporal": {"interval": []}, "spatial": {"bbox": ["bad-bbox"]}},
        },
    )
    assert any("extent.temporal.interval" in m for m in empty_extent_rep.spec_violations)
    assert any("invalid parent collection spatial bbox" in m for m in empty_extent_rep.spec_violations)
    assert any("invalid parent collection spatial extent" in m for m in empty_extent_rep.consistency_findings)


def test_temporal_interval_open_null_bounds_vs_invalid_endpoints(tmp_path: Path):
    col_path = _write_json(
        tmp_path / "open-col.json",
        {
            "type": "Collection",
            "stac_version": "1.1.0",
            "id": "open-col",
            "description": "Collection with legitimate null open bounds",
            "license": "MIT",
            "extent": {
                "spatial": {"bbox": [[-10.0, -10.0, 10.0, 10.0]]},
                "temporal": {
                    "interval": [
                        [None, "2026-12-31T23:59:59Z"],
                        ["2026-01-01T00:00:00Z", None],
                        [None, None],
                    ]
                },
            },
            "links": [],
        },
    )
    assert validate_stac_document(col_path, tmp_path).spec_violations == []

    open_item = _write_json(
        tmp_path / "open-item.json",
        {
            "type": "Feature",
            "stac_version": "1.1.0",
            "id": "open-item",
            "collection": "open-col",
            "geometry": {"type": "Point", "coordinates": [0.0, 0.0]},
            "bbox": [0.0, 0.0, 0.0, 0.0],
            "properties": {
                "datetime": None,
                "start_datetime": "2026-01-01T00:00:00Z",
                "end_datetime": "2026-01-02T00:00:00+00:00",
            },
            "links": [{"rel": "collection", "href": "./open-col.json"}],
            "assets": {},
        },
    )
    for pair in ([None, "2026-12-31T23:59:59Z"], ["2026-01-01T00:00:00Z", None], [None, None]):
        ok_rep = validate_stac_document(
            open_item,
            tmp_path,
            parent_collection={
                "type": "Collection",
                "id": "open-col",
                "extent": {
                    "spatial": {"bbox": [[-10.0, -10.0, 10.0, 10.0]]},
                    "temporal": {"interval": [pair]},
                },
            },
        )
        assert ok_rep.spec_violations == []
        assert ok_rep.consistency_findings == []

    # Invalid endpoints must NOT be treated as legitimate null open bounds
    for bad_pair, expected_substr in (
        ([123, "not-a-timestamp"], "invalid interval start"),
        (["bad-date", None], "invalid interval start"),
        (["2026-12-31T00:00:00Z", "2026-01-01T00:00:00Z"], "inverted parent collection temporal interval"),
        (["2026-01-01T00:00:00Z"], "expected 2-item [start, end] array"),
    ):
        bad_rep = validate_stac_document(
            open_item,
            tmp_path,
            parent_collection={
                "type": "Collection",
                "id": "open-col",
                "extent": {
                    "spatial": {"bbox": [[-10.0, -10.0, 10.0, 10.0]]},
                    "temporal": {"interval": [bad_pair]},
                },
            },
        )
        assert any(expected_substr in m for m in bad_rep.spec_violations)
        assert any("invalid parent collection temporal extent" in m for m in bad_rep.consistency_findings)


def test_top_level_document_path_containment_and_regular_file(tmp_path: Path):
    catalog_root = tmp_path / "catalog"
    catalog_root.mkdir()
    outside_doc = tmp_path / "outside.json"
    outside_doc.write_text("{untrusted-outside-file", encoding="utf-8")

    esc_rep = validate_stac_document(outside_doc, catalog_root)
    assert any("document path outside approved catalog root" in m for m in esc_rep.unverified_remote_resources)
    # Refused before reading so malformed JSON outside root is not reported as parsed JSON
    assert esc_rep.spec_violations == []

    dir_rep = validate_stac_document(catalog_root, catalog_root)
    assert any("not a regular file" in m for m in dir_rep.spec_violations)
```
