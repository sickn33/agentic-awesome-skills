# Read-Only Iceberg Snapshot Retention Harness

This self-contained Python `pytest` module and CLI tool evaluates Apache Iceberg table metadata (`metadata.json`) strictly read-only:

1. **Validates every snapshot entry and retention property strictly** (no silent defaulting on invalid values, catching duplicate IDs, missing/invalid `timestamp-ms` even on unreferenced snapshots, and partial `refs` maps omitting `main`).
2. **Separates per-reference retention reasons from contiguous surviving `main` ancestry** computed against the **union** of all retained snapshots (so an active tag protecting an older `main` parent keeps `surviving_main_ancestry` contiguous).
3. **Withholds expiration candidates (`expirable_snapshots = None`, `indeterminate = True`)** whenever metadata is materially incomplete, malformed, missing `main` in a partial `refs` map, or has broken/cyclic ancestry, and **never** marks `current-snapshot-id` as expirable.
4. **Documents `gc.enabled=false` accurately** (reference Iceberg implementations reject `expire_snapshots` when GC is disabled).

## Run the test or CLI

Save as `test_iceberg_snapshot_review.py` and run `pytest -v test_iceberg_snapshot_review.py`, or run `python test_iceberg_snapshot_review.py --metadata table.metadata.json --as-of-ms 1800000000000 --window-ms 604800000`. The CLI entrypoint uses Python 3.10+ standard library modules only (`pytest` is optional and only required to run the bundled `test_*` verification suite; zero catalog connections or mutations).

```python
from __future__ import annotations

import argparse
from dataclasses import asdict, dataclass, field
import json
from pathlib import Path
from typing import Any

DAY_MS = 86_400_000
DEFAULT_MAX_SNAPSHOT_AGE_MS = 5 * DAY_MS  # 432,000,000 ms (5 days)
DEFAULT_MIN_SNAPSHOTS_TO_KEEP = 1
MAX_JAVA_INT = 2**31 - 1
MAX_JAVA_LONG = 2**63 - 1


@dataclass
class RetentionAssessment:
    spec_estimates_only: bool
    indeterminate: bool
    effective_settings: dict[str, dict[str, dict[str, Any]]]
    active_refs: dict[str, dict[str, Any]]
    expired_refs: dict[str, dict[str, Any]]
    retained_snapshots: dict[int, list[str]]
    surviving_main_ancestry: list[int]
    oldest_surviving_main_timestamp_ms: int | None
    expirable_snapshots: list[int] | None
    rollback: dict[str, Any]
    incomplete_metadata_warnings: list[str] = field(default_factory=list)
    historical_ancestry_gaps: list[str] = field(default_factory=list)
    engine_behavior_notes: list[str] = field(default_factory=list)


def _is_strict_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _indeterminate_assessment(warning: str, window_ms: Any) -> RetentionAssessment:
    return RetentionAssessment(
        spec_estimates_only=True,
        indeterminate=True,
        effective_settings={},
        active_refs={},
        expired_refs={},
        retained_snapshots={},
        surviving_main_ancestry=[],
        oldest_surviving_main_timestamp_ms=None,
        expirable_snapshots=None,
        rollback={
            "window_ms": window_ms if _is_strict_int(window_ms) and window_ms >= 0 else None,
            "known_main_ids_in_window": [],
            "unprotected_known_main_ids": None,
            "known_boundary_id": None,
            "boundary_retained": None,
            "main_history_truncated_at_missing_parent": None,
        },
        incomplete_metadata_warnings=[warning],
        historical_ancestry_gaps=[],
        engine_behavior_notes=[],
    )


def _validate_setting_value(
    raw: Any,
    key: str,
    source: str,
    max_limit: int,
) -> tuple[int | None, str | None]:
    if raw is None:
        return None, f"Explicit null for {key} in {source}; refusing authoritative estimate"
    if isinstance(raw, bool):
        return None, f"Invalid boolean for {key} ({raw!r}); refusing authoritative estimate"
    if isinstance(raw, str):
        if not raw.isascii() or not raw.isdecimal():
            return None, f"Invalid string integer for {key} ({raw!r}); refusing authoritative estimate"
        try:
            val = int(raw)
        except ValueError:
            return None, f"Out-of-bounds integer string for {key} ({raw!r}); refusing authoritative estimate"
    elif isinstance(raw, int):
        val = raw
    else:
        return None, f"Non-integer type for {key} ({raw!r}); refusing authoritative estimate"

    if not (0 < val <= max_limit):
        return None, f"Out-of-bounds positive integer for {key} ({val}); refusing authoritative estimate"
    return val, None


def _resolve_setting(
    ref: dict[str, Any],
    props: dict[str, Any],
    key: str,
    default: int | None,
    warnings: list[str],
    max_limit: int,
) -> tuple[dict[str, Any], bool]:
    prop_name = f"history.expire.{key}"
    if key in ref:
        raw, source = ref[key], "reference"
    elif prop_name in props:
        raw, source = props[prop_name], prop_name
    else:
        return {"value": default, "source": "specification default"}, False

    val, err = _validate_setting_value(raw, key, source, max_limit)
    if err is not None:
        if err not in warnings:
            warnings.append(err)
        return {"value": None, "source": f"invalid ({source})"}, True
    return {"value": val, "source": source}, False


def assess_snapshot_retention(
    metadata: dict[str, Any],
    as_of_ms: int,
    window_ms: int = 7 * DAY_MS,
) -> RetentionAssessment:
    if not isinstance(metadata, dict):
        return _indeterminate_assessment("Root Iceberg metadata must be a JSON object", window_ms)

    if not _is_strict_int(as_of_ms) or as_of_ms < 0 or not _is_strict_int(window_ms) or window_ms < 0:
        return _indeterminate_assessment(
            "Invalid assessment timestamp or window_ms; refusing authoritative estimate",
            window_ms,
        )

    warnings: list[str] = []
    indeterminate = False

    props = metadata.get("properties")
    if props is None:
        props = {}
    elif not isinstance(props, dict):
        warnings.append("metadata.properties must be an object; refusing authoritative estimate")
        props = {}
        indeterminate = True

    for prop_key, max_limit in (
        ("max-snapshot-age-ms", MAX_JAVA_LONG),
        ("min-snapshots-to-keep", MAX_JAVA_INT),
        ("max-ref-age-ms", MAX_JAVA_LONG),
    ):
        prop_name = f"history.expire.{prop_key}"
        if prop_name in props:
            _, err = _validate_setting_value(props[prop_name], prop_key, prop_name, max_limit)
            if err is not None:
                if err not in warnings:
                    warnings.append(err)
                indeterminate = True

    format_version = metadata.get("format-version")
    if not _is_strict_int(format_version) or format_version not in {1, 2, 3}:
        warnings.append(f"Unrecognized or missing format-version ({format_version!r}); assessment indeterminate")
        indeterminate = True

    snapshots_raw = metadata.get("snapshots")
    if snapshots_raw is None:
        snapshots_raw = []
    elif not isinstance(snapshots_raw, list):
        warnings.append("metadata.snapshots must be a list")
        snapshots_raw = []
        indeterminate = True

    snapshots_by_id: dict[int, dict[str, Any]] = {}
    for idx, snap in enumerate(snapshots_raw):
        if not isinstance(snap, dict):
            warnings.append(f"snapshots[{idx}] is not an object")
            indeterminate = True
            continue
        sid = snap.get("snapshot-id")
        if not _is_strict_int(sid) or sid < 0:
            warnings.append(f"snapshots[{idx}] has missing or invalid snapshot-id {sid!r}")
            indeterminate = True
            continue
        if sid in snapshots_by_id:
            warnings.append(f"Duplicate snapshot-id {sid} in snapshots[]")
            indeterminate = True
            continue
        ts = snap.get("timestamp-ms")
        if not _is_strict_int(ts) or ts < 0:
            warnings.append(f"Snapshot {sid} has missing or invalid timestamp-ms {ts!r}")
            indeterminate = True
        elif _is_strict_int(as_of_ms) and ts > as_of_ms:
            warnings.append(f"Snapshot {sid} timestamp-ms ({ts}) is after assessment time {as_of_ms}")
            indeterminate = True
        parent = snap.get("parent-snapshot-id")
        if parent is not None and (not _is_strict_int(parent) or parent < 0):
            warnings.append(f"Snapshot {sid} has invalid parent-snapshot-id {parent!r}")
            indeterminate = True
        snapshots_by_id[sid] = snap

    raw_refs_field = metadata.get("refs")
    if "refs" not in metadata:
        raw_refs: dict[str, Any] = {}
        has_explicit_refs = False
    elif isinstance(raw_refs_field, dict):
        if not all(isinstance(k, str) for k in raw_refs_field):
            warnings.append("metadata.refs keys must all be strings")
            indeterminate = True
        raw_refs = {k: v for k, v in raw_refs_field.items() if isinstance(k, str)}
        has_explicit_refs = True
    else:
        warnings.append("metadata.refs must be an object")
        raw_refs = {}
        has_explicit_refs = False
        indeterminate = True

    current_raw = metadata.get("current-snapshot-id")
    current_id: int | None = None
    if current_raw is None or (_is_strict_int(current_raw) and current_raw == -1):
        current_id = None
    elif _is_strict_int(current_raw) and current_raw >= 0:
        current_id = current_raw
    else:
        warnings.append(f"Invalid current-snapshot-id {current_raw!r}")
        indeterminate = True

    if "main" in raw_refs:
        main_ref = raw_refs["main"]
        main_sid = main_ref.get("snapshot-id") if isinstance(main_ref, dict) else None
        if (
            not isinstance(main_ref, dict)
            or main_ref.get("type") != "branch"
            or not _is_strict_int(main_sid)
            or main_sid != current_id
        ):
            warnings.append("Explicit 'main' ref disagrees with current-snapshot-id")
            indeterminate = True
    elif current_id is not None:
        if has_explicit_refs:
            warnings.append(
                "Partial refs map omits 'main' while current-snapshot-id is set; pinning current-snapshot-id and marking indeterminate"
            )
            indeterminate = True
        else:
            warnings.append("metadata.refs absent; synthesized implicit 'main' branch from current-snapshot-id")
        raw_refs["main"] = {"type": "branch", "snapshot-id": current_id}
    elif snapshots_by_id:
        warnings.append("Nonempty snapshots[] has no main branch or current-snapshot-id")
        indeterminate = True

    effective_settings: dict[str, dict[str, dict[str, Any]]] = {}
    active_refs: dict[str, dict[str, Any]] = {}
    expired_refs: dict[str, dict[str, Any]] = {}
    retained_reasons: dict[int, list[str]] = {}

    def mark_retained(sid: int, reason: str) -> None:
        retained_reasons.setdefault(sid, [])
        if reason not in retained_reasons[sid]:
            retained_reasons[sid].append(reason)

    # Scan ALL supplied snapshots (including unreferenced snapshots) for parent cycles and missing historical parents.
    reported_cycle_nodes: set[int] = set()
    missing_parent_gaps: list[str] = []
    missing_parent_pairs: set[tuple[int, int]] = set()
    for start_sid in sorted(snapshots_by_id):
        seen: set[int] = set()
        cursor: int | None = start_sid
        while cursor is not None and cursor in snapshots_by_id:
            if cursor in seen:
                if cursor not in reported_cycle_nodes:
                    reported_cycle_nodes.add(cursor)
                    warnings.append(
                        f"Cycle detected in parent-snapshot-id history involving snapshot {cursor}"
                    )
                indeterminate = True
                break
            seen.add(cursor)
            parent_raw = snapshots_by_id[cursor].get("parent-snapshot-id")
            if _is_strict_int(parent_raw) and parent_raw >= 0:
                if parent_raw not in snapshots_by_id and (cursor, parent_raw) not in missing_parent_pairs:
                    missing_parent_pairs.add((cursor, parent_raw))
                    gap_msg = (
                        f"Historical parent gap (may reflect legitimate prior snapshot expiration rather than corruption): "
                        f"snapshot {cursor} references parent-snapshot-id {parent_raw} absent from snapshots[]"
                    )
                    missing_parent_gaps.append(gap_msg)
                    warnings.append(gap_msg)
                    break
                cursor = parent_raw
            else:
                cursor = None

    if current_id is not None and current_id in snapshots_by_id:
        mark_retained(current_id, "current-snapshot-id protection")

    def walk_lineage(head_id: int, context: str) -> tuple[list[int], int | None]:
        nonlocal indeterminate
        chain: list[int] = []
        cursor: int | None = head_id
        visited: set[int] = set()
        truncated_missing_parent: int | None = None
        while cursor is not None:
            if cursor in visited:
                if cursor not in reported_cycle_nodes:
                    reported_cycle_nodes.add(cursor)
                    warnings.append(f"Cycle detected in parent-snapshot-id chain for {context} at snapshot {cursor}")
                indeterminate = True
                break
            visited.add(cursor)
            snap = snapshots_by_id.get(cursor)
            if snap is None:
                if not chain:
                    warnings.append(f"Missing active snapshot head for {context}: snapshot-id {cursor}")
                    indeterminate = True
                else:
                    truncated_missing_parent = cursor
                break
            chain.append(cursor)
            parent_raw = snap.get("parent-snapshot-id")
            cursor = parent_raw if (_is_strict_int(parent_raw) and parent_raw >= 0) else None
        return chain, truncated_missing_parent

    for ref_name, ref in sorted(raw_refs.items()):
        if not isinstance(ref, dict):
            warnings.append(f"Reference '{ref_name}' is not an object")
            indeterminate = True
            continue
        ref_type = ref.get("type")
        if not isinstance(ref_type, str) or ref_type not in {"branch", "tag"}:
            warnings.append(f"Reference '{ref_name}' has invalid type {ref_type!r}; refusing expiry decision")
            indeterminate = True
            head_raw = ref.get("snapshot-id")
            if _is_strict_int(head_raw) and head_raw in snapshots_by_id:
                active_refs[ref_name] = {"type": ref_type, "snapshot-id": head_raw}
                mark_retained(head_raw, f"conservative pin for invalid ref type '{ref_name}'")
            continue
        if ref_name == "main" and ref_type != "branch":
            warnings.append(f"Reference 'main' must have type 'branch', got {ref_type!r}")
            indeterminate = True
            head_raw = ref.get("snapshot-id")
            if _is_strict_int(head_raw) and head_raw in snapshots_by_id:
                active_refs[ref_name] = {"type": ref_type, "snapshot-id": head_raw}
                mark_retained(head_raw, "conservative pin for invalid 'main' ref type")
            continue
        head_raw = ref.get("snapshot-id")
        if not _is_strict_int(head_raw) or head_raw not in snapshots_by_id:
            warnings.append(f"Reference '{ref_name}' points to missing or invalid snapshot-id {head_raw!r}")
            indeterminate = True
            continue
        head_id = head_raw
        head_ts = snapshots_by_id[head_id].get("timestamp-ms")

        ref_settings: dict[str, dict[str, Any]] = {}
        invalid_setting = False
        if ref_name != "main":
            s_ref, bad = _resolve_setting(ref, props, "max-ref-age-ms", None, warnings, MAX_JAVA_LONG)
            ref_settings["max-ref-age-ms"] = s_ref
            invalid_setting = invalid_setting or bad
        if ref_type == "branch":
            s_min, bad1 = _resolve_setting(
                ref, props, "min-snapshots-to-keep", DEFAULT_MIN_SNAPSHOTS_TO_KEEP, warnings, MAX_JAVA_INT
            )
            s_age, bad2 = _resolve_setting(
                ref, props, "max-snapshot-age-ms", DEFAULT_MAX_SNAPSHOT_AGE_MS, warnings, MAX_JAVA_LONG
            )
            ref_settings["min-snapshots-to-keep"] = s_min
            ref_settings["max-snapshot-age-ms"] = s_age
            invalid_setting = invalid_setting or bad1 or bad2
        effective_settings[ref_name] = ref_settings
        if invalid_setting:
            indeterminate = True
            active_refs[ref_name] = {"type": ref_type, "snapshot-id": head_id}
            mark_retained(head_id, f"conservative pin due to invalid retention setting on '{ref_name}'")
            continue

        # Official Iceberg spec: 'main' never expires; ref expiry is strictly age > max_ref_age_ms
        ref_expired = False
        if ref_name != "main":
            max_ref_age = ref_settings["max-ref-age-ms"]["value"]
            if max_ref_age is not None:
                if not _is_strict_int(head_ts):
                    indeterminate = True
                elif (as_of_ms - head_ts) > max_ref_age:
                    ref_expired = True

        if ref_expired:
            expired_refs[ref_name] = {
                "type": ref_type,
                "snapshot-id": head_id,
                "age_ms": as_of_ms - head_ts,
                "max_ref_age_ms": ref_settings["max-ref-age-ms"]["value"],
            }
            continue

        active_refs[ref_name] = {"type": ref_type, "snapshot-id": head_id}

        if ref_type == "tag":
            mark_retained(head_id, f"pinned by active tag '{ref_name}'")
            continue

        min_keep = ref_settings["min-snapshots-to-keep"]["value"]
        max_age = ref_settings["max-snapshot-age-ms"]["value"]
        lineage, branch_missing_parent = walk_lineage(head_id, f"branch '{ref_name}'")
        if branch_missing_parent is not None and len(lineage) < min_keep:
            warnings.append(
                f"Branch '{ref_name}' ancestry truncated at missing parent {branch_missing_parent} before min-snapshots-to-keep ({min_keep})"
            )
        for depth, sid in enumerate(lineage):
            snap_ts = snapshots_by_id[sid].get("timestamp-ms")
            within_min_keep = depth < min_keep
            if not _is_strict_int(snap_ts):
                indeterminate = True
                within_age = True
            else:
                within_age = (as_of_ms - snap_ts) <= max_age
            if within_min_keep or within_age:
                reason = f"branch '{ref_name}' ({'min-keep' if within_min_keep else 'within max-snapshot-age-ms'})"
                mark_retained(sid, reason)
            else:
                break

    # Compute contiguous surviving main ancestry from the UNION of retained snapshots
    full_main, main_missing_parent = (
        walk_lineage(current_id, "main rollback") if current_id is not None else ([], None)
    )
    surviving_main_ancestry: list[int] = []
    for sid in full_main:
        if sid in retained_reasons:
            surviving_main_ancestry.append(sid)
        else:
            break

    surviving_ts = [
        snapshots_by_id[sid]["timestamp-ms"]
        for sid in surviving_main_ancestry
        if _is_strict_int(snapshots_by_id[sid].get("timestamp-ms"))
    ]
    oldest_surviving_ts = min(surviving_ts) if surviving_ts else None

    known_in_window = [
        sid
        for sid in full_main
        if _is_strict_int(snapshots_by_id[sid].get("timestamp-ms"))
        and _is_strict_int(as_of_ms)
        and (as_of_ms - snapshots_by_id[sid]["timestamp-ms"]) <= window_ms
    ]
    at_or_before = [
        sid
        for sid in full_main
        if _is_strict_int(snapshots_by_id[sid].get("timestamp-ms"))
        and _is_strict_int(as_of_ms)
        and (as_of_ms - snapshots_by_id[sid]["timestamp-ms"]) >= window_ms
    ]
    boundary_id = (
        min(at_or_before, key=lambda sid: as_of_ms - snapshots_by_id[sid]["timestamp-ms"])
        if at_or_before
        else None
    )

    expirable = (
        None
        if indeterminate
        else sorted(sid for sid in snapshots_by_id if sid not in retained_reasons and sid != current_id)
    )
    rollback = {
        "window_ms": window_ms,
        "known_main_ids_in_window": known_in_window,
        "unprotected_known_main_ids": None
        if indeterminate
        else [sid for sid in known_in_window if sid not in retained_reasons],
        "known_boundary_id": boundary_id,
        "boundary_retained": None if (boundary_id is None or indeterminate) else boundary_id in retained_reasons,
        "main_history_truncated_at_missing_parent": main_missing_parent,
    }

    engine_notes = [
        "Spec-derived retention estimate only; does not prove physical file safety, byte savings, or runtime overrides (older_than / retain_last).",
        "surviving_main_ancestry models contiguous retained lineage in snapshots[] only; timestamp-based time travel (AS OF TIMESTAMP) also requires snapshot-log history and readable physical files.",
        "File deletion also depends on shared manifests/Parquet files across retained snapshots and catalog commit state.",
    ]
    if str(props.get("gc.enabled", "true")).lower() == "false":
        engine_notes.append(
            "Table property gc.enabled=false: documented Apache Iceberg implementations (e.g., RemoveSnapshots / Spark expire_snapshots) reject snapshot expiration altogether to protect shared files."
        )

    return RetentionAssessment(
        spec_estimates_only=True,
        indeterminate=indeterminate,
        effective_settings=effective_settings,
        active_refs=active_refs,
        expired_refs=expired_refs,
        retained_snapshots=retained_reasons,
        surviving_main_ancestry=surviving_main_ancestry,
        oldest_surviving_main_timestamp_ms=oldest_surviving_ts,
        expirable_snapshots=expirable,
        rollback=rollback,
        incomplete_metadata_warnings=warnings,
        historical_ancestry_gaps=missing_parent_gaps,
        engine_behavior_notes=engine_notes,
    )


def _snap(sid: int, days_old: int, parent: int | None = None) -> dict[str, Any]:
    entry: dict[str, Any] = {"snapshot-id": sid, "timestamp-ms": 1_800_000_000_000 - days_old * DAY_MS}
    if parent is not None:
        entry["parent-snapshot-id"] = parent
    return entry


def _sample_metadata() -> dict[str, Any]:
    return {
        "format-version": 2,
        "current-snapshot-id": 4,
        "properties": {
            "history.expire.max-ref-age-ms": str(DAY_MS // 2),
            "history.expire.max-snapshot-age-ms": str(3 * DAY_MS),
            "history.expire.min-snapshots-to-keep": "1",
        },
        "snapshots": [
            _snap(1, 12),
            _snap(2, 7, 1),
            _snap(3, 3, 2),
            _snap(4, 1, 3),
            _snap(5, 6, 2),
            _snap(6, 2, 5),
            _snap(7, 11, 1),
            _snap(8, 10, 1),
        ],
        "refs": {
            "main": {"type": "branch", "snapshot-id": 4},
            "experiment": {
                "type": "branch",
                "snapshot-id": 6,
                "max-ref-age-ms": 14 * DAY_MS,
                "max-snapshot-age-ms": 2 * DAY_MS,
                "min-snapshots-to-keep": 2,
            },
            "stale": {"type": "branch", "snapshot-id": 7},
            "checkpoint": {"type": "tag", "snapshot-id": 8, "max-ref-age-ms": 10 * DAY_MS},
            "stale-checkpoint": {"type": "tag", "snapshot-id": 8},
        },
    }


def test_tag_protecting_main_parent_extends_surviving_main_ancestry():
    now = 1_800_000_000_000
    meta = {
        "format-version": 2,
        "current-snapshot-id": 2,
        "properties": {
            "history.expire.max-snapshot-age-ms": str(5 * DAY_MS),
            "history.expire.min-snapshots-to-keep": "1",
        },
        "snapshots": [_snap(1, 30), _snap(2, 1, 1)],
        "refs": {
            "main": {"type": "branch", "snapshot-id": 2},
            "audit-q1": {"type": "tag", "snapshot-id": 1},
        },
    }
    res = assess_snapshot_retention(meta, as_of_ms=now, window_ms=25 * DAY_MS)
    assert res.indeterminate is False
    assert res.expirable_snapshots == []
    # Per-ref retention is distinct, while contiguous surviving main ancestry includes BOTH 2 and 1!
    assert any("branch 'main'" in r for r in res.retained_snapshots[2])
    assert res.retained_snapshots[1] == ["pinned by active tag 'audit-q1'"]
    assert res.surviving_main_ancestry == [2, 1]
    assert res.oldest_surviving_main_timestamp_ms == now - 30 * DAY_MS
    assert res.rollback["known_boundary_id"] == 1
    assert res.rollback["boundary_retained"] is True


def test_divergent_branches_cutoff_equality_and_rollback_gap():
    now = 1_800_000_000_000
    res = assess_snapshot_retention(_sample_metadata(), as_of_ms=now, window_ms=7 * DAY_MS)
    assert res.indeterminate is False
    assert set(res.retained_snapshots.keys()) == {3, 4, 5, 6, 8}
    assert sorted(res.expired_refs.keys()) == ["stale", "stale-checkpoint"]
    assert res.expirable_snapshots == [1, 2, 7]
    assert res.surviving_main_ancestry == [4, 3]
    assert res.rollback["known_boundary_id"] == 2
    assert res.rollback["boundary_retained"] is False


def test_unreferenced_snapshot_missing_timestamp_marks_indeterminate():
    now = 1_800_000_000_000
    meta = _sample_metadata()
    # Snapshot 999 is outside any branch traversal and lacks timestamp-ms
    meta["snapshots"].append({"snapshot-id": 999})
    res = assess_snapshot_retention(meta, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res.indeterminate is True
    assert res.expirable_snapshots is None
    assert any("Snapshot 999 has missing or invalid timestamp-ms" in w for w in res.incomplete_metadata_warnings)


def test_partial_refs_missing_main_and_invalid_property_are_indeterminate():
    now = 1_800_000_000_000
    partial_refs_meta = {
        "format-version": 2,
        "current-snapshot-id": 2,
        "snapshots": [_snap(1, 20), _snap(2, 1, 1)],
        "refs": {"release-tag": {"type": "tag", "snapshot-id": 1}},
    }
    res = assess_snapshot_retention(partial_refs_meta, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res.indeterminate is True
    assert res.expirable_snapshots is None
    assert 2 in res.retained_snapshots
    assert any("Partial refs map omits 'main'" in w for w in res.incomplete_metadata_warnings)

    bad_prop_meta = _sample_metadata()
    bad_prop_meta["properties"]["history.expire.min-snapshots-to-keep"] = "-5"
    bad_prop_meta["properties"]["gc.enabled"] = "false"
    res_bad = assess_snapshot_retention(bad_prop_meta, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_bad.indeterminate is True
    assert res_bad.expirable_snapshots is None
    assert any("refusing authoritative estimate" in w for w in res_bad.incomplete_metadata_warnings)
    assert any("reject snapshot expiration altogether" in n for n in res_bad.engine_behavior_notes)


def test_duplicate_ids_and_cyclic_ancestry_withhold_candidates():
    now = 1_800_000_000_000
    dup = _sample_metadata()
    dup["snapshots"].append(_snap(4, 2))
    res_dup = assess_snapshot_retention(dup, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_dup.indeterminate is True
    assert res_dup.expirable_snapshots is None
    assert any("Duplicate snapshot-id 4" in w for w in res_dup.incomplete_metadata_warnings)

    cyc = _sample_metadata()
    cyc["snapshots"][2]["parent-snapshot-id"] = 4
    res_cyc = assess_snapshot_retention(cyc, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_cyc.indeterminate is True
    assert res_cyc.expirable_snapshots is None
    assert any("Cycle detected" in w for w in res_cyc.incomplete_metadata_warnings)


def test_cli_readonly_report_preserves_input_file(tmp_path: Path):
    meta_file = tmp_path / "table.metadata.json"
    meta_file.write_text(json.dumps(_sample_metadata()), encoding="utf-8")
    before_bytes = meta_file.read_bytes()
    res = assess_snapshot_retention(json.loads(meta_file.read_text(encoding="utf-8")), 1_800_000_000_000, 7 * DAY_MS)
    assert res.expirable_snapshots == [1, 2, 7]
    assert meta_file.read_bytes() == before_bytes


def test_unreferenced_cycle_historical_parent_gap_and_expired_bogus_ref():
    now = 1_800_000_000_000

    # 1. Unreferenced snapshot 99 self-cycle must be caught and marked indeterminate
    self_cyc = _sample_metadata()
    self_cyc["snapshots"].append(_snap(99, 20, 99))
    res_cyc = assess_snapshot_retention(self_cyc, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_cyc.indeterminate is True
    assert res_cyc.expirable_snapshots is None
    assert any("Cycle detected" in w and "99" in w for w in res_cyc.incomplete_metadata_warnings)

    # 2a. Unreferenced snapshot 99 with missing parent 999 emits non-silent historical gap notice
    #     distinguishing prior expiration from corruption without falsely marking indeterminate
    gap_unref = _sample_metadata()
    gap_unref["snapshots"].append(_snap(99, 20, 999))
    res_gap = assess_snapshot_retention(gap_unref, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_gap.indeterminate is False
    assert 99 in res_gap.expirable_snapshots
    assert any("99" in g and "999" in g for g in res_gap.historical_ancestry_gaps)
    assert any("99" in w and "999" in w for w in res_gap.incomplete_metadata_warnings)

    # 2b. Healthy post-expiration main history whose parent expired earlier stays non-indeterminate,
    #     while missing active head marks indeterminate
    post_expire = {
        "format-version": 2,
        "current-snapshot-id": 20,
        "properties": {"history.expire.max-snapshot-age-ms": str(5 * DAY_MS), "history.expire.min-snapshots-to-keep": "1"},
        "snapshots": [_snap(20, 1, 19)],
        "refs": {"main": {"type": "branch", "snapshot-id": 20}},
    }
    res_post = assess_snapshot_retention(post_expire, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_post.indeterminate is False
    assert res_post.surviving_main_ancestry == [20]
    assert res_post.rollback["main_history_truncated_at_missing_parent"] == 19
    assert any("parent-snapshot-id 19" in g for g in res_post.historical_ancestry_gaps)
    assert any("surviving_main_ancestry models contiguous retained lineage" in n for n in res_post.engine_behavior_notes)

    missing_head = _sample_metadata()
    missing_head["refs"]["stale"] = {"type": "branch", "snapshot-id": 888}
    res_missing_head = assess_snapshot_retention(missing_head, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_missing_head.indeterminate is True
    assert res_missing_head.expirable_snapshots is None

    # 3. Expired reference with type='bogus' must be rejected before expiry evaluation
    bogus_ref = _sample_metadata()
    bogus_ref["refs"]["bad-expired"] = {"type": "bogus", "snapshot-id": 7}
    res_bogus = assess_snapshot_retention(bogus_ref, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_bogus.indeterminate is True
    assert res_bogus.expirable_snapshots is None
    assert "bad-expired" not in res_bogus.expired_refs
    assert any("bad-expired" in w and "invalid type 'bogus'" in w for w in res_bogus.incomplete_metadata_warnings)


def test_invalid_assessment_inputs_and_typed_enumerations_fail_closed():
    now = 1_800_000_000_000
    empty_meta = {"format-version": 2, "current-snapshot-id": -1, "snapshots": []}

    for bad_as_of in ("1800000000000", None, True, 1.5, -1):
        for meta in (_sample_metadata(), empty_meta):
            res = assess_snapshot_retention(meta, as_of_ms=bad_as_of, window_ms=7 * DAY_MS)  # type: ignore[arg-type]
            assert res.indeterminate is True
            assert res.expirable_snapshots is None

    for bad_window in ("bad", None, False, 2.5, -5):
        res = assess_snapshot_retention(_sample_metadata(), as_of_ms=now, window_ms=bad_window)  # type: ignore[arg-type]
        assert res.indeterminate is True
        assert res.expirable_snapshots is None

    for bad_fv in ([2], {"v": 2}, True, "2", 99):
        meta = _sample_metadata()
        meta["format-version"] = bad_fv
        res = assess_snapshot_retention(meta, as_of_ms=now, window_ms=7 * DAY_MS)
        assert res.indeterminate is True
        assert res.expirable_snapshots is None

    for bad_ref_type in (["branch"], {"type": "branch"}, 123, None):
        meta = _sample_metadata()
        meta["refs"]["experiment"]["type"] = bad_ref_type
        res = assess_snapshot_retention(meta, as_of_ms=now, window_ms=7 * DAY_MS)
        assert res.indeterminate is True
        assert res.expirable_snapshots is None

    bad_ref_key_meta = _sample_metadata()
    bad_ref_key_meta["refs"][123] = {"type": "branch", "snapshot-id": 4}  # type: ignore[index]
    res_key = assess_snapshot_retention(bad_ref_key_meta, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_key.indeterminate is True
    assert res_key.expirable_snapshots is None

    float_cur = {"format-version": 2, "current-snapshot-id": -1.0, "snapshots": []}
    res_cur = assess_snapshot_retention(float_cur, as_of_ms=now, window_ms=7 * DAY_MS)
    assert res_cur.indeterminate is True
    assert res_cur.expirable_snapshots is None


def test_explicit_null_retention_settings_are_rejected():
    now = 1_800_000_000_000

    for prop in (
        "history.expire.max-snapshot-age-ms",
        "history.expire.min-snapshots-to-keep",
        "history.expire.max-ref-age-ms",
    ):
        for bad_val in (None, "null"):
            meta = _sample_metadata()
            meta["properties"][prop] = bad_val
            res = assess_snapshot_retention(meta, as_of_ms=now, window_ms=7 * DAY_MS)
            assert res.indeterminate is True
            assert res.expirable_snapshots is None
            assert any("refusing authoritative estimate" in w for w in res.incomplete_metadata_warnings)

    for ref_name, ref_key in (
        ("experiment", "max-snapshot-age-ms"),
        ("experiment", "min-snapshots-to-keep"),
        ("experiment", "max-ref-age-ms"),
        ("main", "max-snapshot-age-ms"),
    ):
        meta = _sample_metadata()
        meta["refs"][ref_name][ref_key] = None
        res = assess_snapshot_retention(meta, as_of_ms=now, window_ms=7 * DAY_MS)
        assert res.indeterminate is True
        assert res.expirable_snapshots is None
        assert any("Explicit null" in w for w in res.incomplete_metadata_warnings)


def test_present_refs_must_be_an_object_with_main_for_an_active_snapshot():
    for refs in (None, {}):
        meta = _sample_metadata()
        meta["refs"] = refs
        result = assess_snapshot_retention(meta, as_of_ms=1_800_000_000_000)
        assert result.indeterminate
        assert result.expirable_snapshots is None


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Read-only Apache Iceberg snapshot retention reviewer")
    parser.add_argument("--metadata", type=Path, required=True)
    parser.add_argument("--as-of-ms", type=int, required=True)
    parser.add_argument("--window-ms", type=int, default=7 * DAY_MS)
    args = parser.parse_args()
    payload = json.loads(args.metadata.read_text(encoding="utf-8"))
    print(json.dumps(asdict(assess_snapshot_retention(payload, args.as_of_ms, args.window_ms)), indent=2))
```
