# STAC Version Differences and Extension Rules

This reference highlights version shifts between STAC `1.0.0` and `1.1.0` and how offline validators classify full vs. partial checks.

## 1. STAC `1.0.0` vs `1.1.0` Contract Matrix

| Surface | STAC `1.0.0` | STAC `1.1.0` | Offline validation rule |
| --- | --- | --- | --- |
| `geometry: null` + `bbox` | Best practice recommends omitting `bbox` when `geometry` is `null`. | **Prohibited** (`bbox` cannot appear when `geometry` is `null`). | Reject `1.1.0` Items containing both `geometry: null` and `bbox` under `spec_violations`; flag on `1.0.0` under `consistency_findings`. |
| `datetime: null` | Requires **both** `start_datetime` and `end_datetime` (non-null RFC 3339). | Same (`start_datetime` and `end_datetime` required). | Report `spec_violations` if `datetime` is `null` and either bound is absent, `null`, malformed, or `start > end`. |
| `geometry` types (`GeometryCollection`) | Prohibits `GeometryCollection` on STAC Items. | Explicitly prohibits `GeometryCollection` on STAC Items (`v1.1.0` item spec). | Reject `GeometryCollection` under `spec_violations` for both `1.0.0` and `1.1.0`. |
| Spectral & raster bands | Defined via `eo:bands` (`eo` extension) and `raster:bands` (`raster` extension). | Common Asset Metadata supports core `bands`, `data_type`, `nodata`, `statistics`. | Recognize version context; do not demand `eo` extension when `1.1.0` core `bands` is used. |
| Projection extension | Commonly `proj:epsg` (`projection` v1.x). | Projection `v2.0.0` replaces deprecated `proj:epsg` with `proj:code` (`"EPSG:32610"`). | Validate known projection field shapes when official extension schemas are unavailable offline, and always label them as **partial checks** (`partial_checks`). |

## 2. Four-Bucket Audit Reporting

Never collapse schema errors, relationship mismatches, partial checks, and unprobed remote resources into one pass/fail badge:

1. **Specification Violations** (`spec_violations`): malformed JSON, non-object roots, non-regular top-level document paths, invalid property/field types (`type: []`, `properties: null`, `stac_extensions: [{}]`, `link.rel: ["self"]`), malformed linked `parent_collection` / `extent` / `spatial` / `temporal` structures, malformed asset/link URI syntax or invalid local path characters, unsupported or prohibited GeoJSON geometry types (`GeometryCollection`), malformed coordinate arrays, subset schema errors, `datetime: null` missing `end_datetime`, invalid/non-2-item/inverted temporal intervals (while permitting legitimate `null` open bounds `[null, end]`, `[start, null]`, `[null, null]`), `bbox` with `geometry: null` in `1.1.0`, or invalid RFC 3339 timestamps.
2. **Additional Consistency Findings** (`consistency_findings`): Item geometry bounds outside Item `bbox` (when not antimeridian-wrapping), Item `collection` mismatch or missing `rel="collection"` link, **either** Item temporal bound falling outside Collection `extent.temporal.interval` (or unverifiable due to invalid parent Collection intervals), Item `bbox` falling outside Collection `extent.spatial.bbox` (or unverifiable due to invalid parent Collection bboxes), or missing local files.
3. **Partial Checks** (`partial_checks`): explicit acknowledgment that bundled offline subset schemas, 2D-projected bounds (excluding antimeridian splitting and 3D coordinate checks), or partial extension field rules ran without the complete official STAC/GeoJSON/extension JSON Schema `$ref` registry, and without recursive link-graph traversal.
4. **Unverified Remote Resources** (`unverified_remote_resources`): unsupported `stac_version`, unpinned `stac_extensions` URIs, remote `https://`/`s3://` URIs, unknown URI schemes (`ftp://`), non-local `file://remotehost/...` URIs, or top-level document paths / local `links` / `assets` resolving outside the trusted approved `catalog_root` (enforced via `is_relative_to` before reading).
