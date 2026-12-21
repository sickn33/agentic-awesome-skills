#!/usr/bin/env python3
"""Deterministic before/after evidence for canonical skills changed by a PR."""
from __future__ import annotations

import argparse
import json
import re
import tempfile
from collections import Counter, defaultdict
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import TypedDict, cast

from _project_paths import find_repo_root
from audit_skills import build_skill_report
from check_readme_credits import (
    SOURCE_REPO_PATTERN,
    credit_sets_for_head,
    normalize_repo_slug,
    parse_frontmatter,
)
from git_change_records import (
    BatchBlobReader,
    ChangeRecord,
    TreeEntry,
    batch_blob_reader,
    list_tree,
    materialize_tree,
    read_change_records,
    read_path,
    resolve_commit,
)
from security_scanner import scan_skill_file
import reviewed_source_exceptions


SCHEMA_VERSION = 1
RISK_RANK = {"unknown": -1, "none": 0, "safe": 1, "critical": 2, "offensive": 3}
SEVERITY_RANK = {"info": 0, "warning": 1, "error": 2}
PROVENANCE_EXCEPTION_PATH = "docs/maintainers/provenance-identity-exceptions.json"
DATE_PATTERN = re.compile(r"\d{4}-\d{2}-\d{2}")


def load_provenance_exceptions(
    repo: Path,
    policy_ref: str,
) -> tuple[str, set[tuple[str, str, str, str]]]:
    """Load exact, maintainer-reviewed provenance transitions from trusted policy."""
    policy_oid = resolve_commit(repo, policy_ref)
    payload = read_path(repo, policy_oid, PROVENANCE_EXCEPTION_PATH)
    if payload is None:
        return policy_oid, set()
    try:
        document = json.loads(payload.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: {error}") from error
    if not isinstance(document, dict) or document.get("schema_version") != 1:
        raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: schema_version must be 1")
    entries = document.get("exceptions")
    if not isinstance(entries, list):
        raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: exceptions must be a list")

    allowed: set[tuple[str, str, str, str]] = set()
    required_fields = {
        "skill_id",
        "field",
        "before",
        "after",
        "upstream_repository_id",
        "verified_at",
        "evidence_url",
    }
    for index, entry in enumerate(entries):
        if not isinstance(entry, dict) or set(entry) != required_fields:
            raise ValueError(
                f"Invalid {PROVENANCE_EXCEPTION_PATH}: exception {index} has unexpected fields"
            )
        skill_id = entry["skill_id"]
        field = entry["field"]
        before = normalize_repo_slug(entry["before"])
        after = normalize_repo_slug(entry["after"])
        repository_id = entry["upstream_repository_id"]
        verified_at = entry["verified_at"]
        evidence_url = entry["evidence_url"]
        if not isinstance(skill_id, str) or not skill_id or "/" in skill_id:
            raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: exception {index} skill_id")
        if field != "source_repo":
            raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: exception {index} field")
        if (
            not isinstance(before, str)
            or not SOURCE_REPO_PATTERN.fullmatch(before)
            or not isinstance(after, str)
            or not SOURCE_REPO_PATTERN.fullmatch(after)
            or before == after
        ):
            raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: exception {index} transition")
        if not isinstance(repository_id, int) or isinstance(repository_id, bool) or repository_id <= 0:
            raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: exception {index} repository id")
        if not isinstance(verified_at, str) or not DATE_PATTERN.fullmatch(verified_at):
            raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: exception {index} verified_at")
        if (
            not isinstance(evidence_url, str)
            or not evidence_url.startswith("https://github.com/")
            or normalize_repo_slug(evidence_url) != after
        ):
            raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: exception {index} evidence_url")
        transition = (skill_id, field, before, after)
        if transition in allowed:
            raise ValueError(f"Invalid {PROVENANCE_EXCEPTION_PATH}: duplicate exception {index}")
        allowed.add(transition)
    return policy_oid, allowed


def index_skill_trees(repo: Path, commit_oid: str) -> dict[str, list[TreeEntry]]:
    entries = list_tree(repo, commit_oid, "skills")
    trees: dict[str, list[TreeEntry]] = {
        entry.path[len("skills/") : -len("/SKILL.md")]: []
        for entry in entries
        if entry.path.startswith("skills/") and entry.path.endswith("/SKILL.md")
    }
    for entry in entries:
        parent = entry.path.rpartition("/")[0]
        while parent.startswith("skills/"):
            skill_id = parent[len("skills/") :]
            if skill_id in trees:
                trees[skill_id].append(entry)
            parent = parent.rpartition("/")[0]
    return trees


def canonical_skill_id(path: str | None, roots: set[str]) -> str | None:
    """Resolve a path to its nearest canonical SKILL.md ancestor."""
    if path is None or not path.startswith("skills/"):
        return None
    relative = path[len("skills/") :]
    parts = relative.split("/")
    candidates = []
    for end in range(1, len(parts)):
        root = "/".join(parts[:end])
        if root in roots and (
            relative == f"{root}/SKILL.md" or relative.startswith(f"{root}/")
        ):
            candidates.append(root)
    return max(candidates, key=lambda root: (root.count("/"), len(root))) if candidates else None


def skill_pairs(
    records: list[ChangeRecord],
    old_roots: set[str],
    new_roots: set[str],
) -> list[tuple[str | None, str | None, list[ChangeRecord]]]:
    affected: set[str] = set()
    rename_pairs: dict[tuple[str, str], list[ChangeRecord]] = defaultdict(list)
    for record in records:
        old_id = canonical_skill_id(record.old_path, old_roots)
        new_id = canonical_skill_id(record.new_path, new_roots)
        if old_id:
            affected.add(old_id)
        if new_id:
            affected.add(new_id)
        if (
            record.status in {"R", "C"}
            and old_id
            and new_id
            and old_id != new_id
            and new_id not in old_roots
        ):
            rename_pairs[(old_id, new_id)].append(record)

    def belongs_to_source(record: ChangeRecord, source: str, target: str) -> bool:
        if canonical_skill_id(record.old_path, old_roots) != source:
            return False
        # A move out of skills/ removes a bundled file. No destination skill
        # can claim the rename. A copy out leaves the source unchanged.
        if record.status == "R" and record.new_path and not record.new_path.startswith("skills/"):
            return True
        if record.status in {"R", "C"}:
            return canonical_skill_id(record.new_path, new_roots) in {source, target}
        return True

    result: list[tuple[str | None, str | None, list[ChangeRecord]]] = []
    consumed: set[str] = set()
    for (old_id, new_id), pair_records in sorted(rename_pairs.items()):
        if old_id in consumed or new_id in consumed:
            continue
        is_copy = any(record.status == "C" for record in pair_records)
        if is_copy:
            relevant = [
                record
                for record in records
                if canonical_skill_id(record.new_path, new_roots) == new_id
            ]
        else:
            relevant = [
                record
                for record in records
                if (
                    canonical_skill_id(record.new_path, new_roots) == new_id
                    or belongs_to_source(record, old_id, new_id)
                )
            ]
        result.append((old_id, new_id, relevant or pair_records))
        consumed.add(new_id)
        if not is_copy:
            consumed.add(old_id)

    for skill_id in sorted(affected - consumed):
        relevant = [
            record
            for record in records
            if (
                canonical_skill_id(record.new_path, new_roots) == skill_id
                or belongs_to_source(record, skill_id, skill_id)
            )
        ]
        if relevant:
            result.append((skill_id, skill_id, relevant))
    return result


def _findings_by_severity_and_code(findings: Sequence[Mapping[str, object]]) -> dict[str, dict[str, list[str]]]:
    grouped: dict[str, dict[str, list[str]]] = {}
    for finding in findings:
        severity = str(finding.get("severity", "unknown"))
        code = str(finding.get("code", "unknown"))
        grouped.setdefault(severity, {}).setdefault(code, []).append(str(finding.get("message", "")))
    return {
        severity: {
            code: sorted(messages)
            for code, messages in sorted(codes.items())
        }
        for severity, codes in sorted(grouped.items())
    }


def _metadata(skill_file: Path) -> dict[str, object]:
    try:
        return parse_frontmatter(skill_file.read_text(encoding="utf-8"))
    except (OSError, UnicodeError):
        return {}


def _safe_metadata_value(value: object) -> object:
    if value is None or isinstance(value, (str, bool, int, float)):
        return value
    return {"invalid_type": type(value).__name__}


class AuditEvidenceDetails(TypedDict, total=False):
    status: str
    counts: dict[str, int]


class AuditEvidence(AuditEvidenceDetails):
    findings: dict[str, dict[str, list[str]]]


class SecurityFlagEvidence(TypedDict):
    code: str
    severity: str
    message: str
    line: int
    matched_text: str


class SecurityEvidenceDetails(TypedDict, total=False):
    skill_id: str
    status: str
    is_offensive: bool
    error_count: int
    warning_count: int


class SecurityEvidence(SecurityEvidenceDetails):
    flags: list[SecurityFlagEvidence]


class RiskEvidence(TypedDict):
    declared: object


class LicenseEvidence(TypedDict):
    declared: object
    source: object
    retained_notice: bool


class ProvenanceEvidence(TypedDict):
    source: object
    source_type: str | None
    source_repo: str | None


class RegressionSnapshot(TypedDict):
    audit: AuditEvidence
    security: SecurityEvidence | None
    risk: RiskEvidence


class SkillSnapshot(RegressionSnapshot):
    license: LicenseEvidence
    provenance: ProvenanceEvidence


def evaluate_snapshot(snapshot_root: Path, skill_id: str) -> SkillSnapshot:
    skills_root = snapshot_root / "skills"
    skill_root = skills_root / skill_id
    audit = build_skill_report(skill_root, skills_root, snapshot_root=snapshot_root)
    try:
        security = scan_skill_file(skill_root)
        # ScanResult.to_dict serializes the scanner's fixed report fields.
        security_payload: SecurityEvidence | None = (
            cast(SecurityEvidence, security.to_dict()) if security is not None else None
        )
    except (OSError, UnicodeError, TypeError, ValueError):
        security_payload = {
            "skill_id": skill_id,
            "status": "error",
            "is_offensive": False,
            "error_count": 1,
            "warning_count": 0,
            "flags": [
                {
                    "code": "INVALID_SKILL_ENCODING",
                    "severity": "error",
                    "message": "SKILL.md is not valid UTF-8.",
                    "line": 0,
                    "matched_text": "",
                }
            ],
        }
    audit_findings = _findings_by_severity_and_code(audit["findings"])
    audit_error_count = audit["error_count"]
    metadata = _metadata(skill_root / "SKILL.md")
    source_repo = normalize_repo_slug(metadata.get("source_repo"))
    raw_source_type = metadata.get("source_type")
    source_type = raw_source_type.strip().lower() if isinstance(raw_source_type, str) else None
    return {
        "audit": {
            "status": "error" if audit_error_count else audit["status"],
            "counts": {
                "error": audit_error_count,
                "warning": audit["warning_count"],
                "info": audit["info_count"],
            },
            "findings": audit_findings,
        },
        "security": security_payload,
        "risk": {
            "declared": _safe_metadata_value(metadata.get("risk")),
        },
        "license": {
            "declared": _safe_metadata_value(metadata.get("license")),
            "source": _safe_metadata_value(metadata.get("license_source")),
            "retained_notice": (skill_root / "LICENSE").is_file()
                and 0 < (skill_root / "LICENSE").stat().st_size <= 64 * 1024,
        },
        "provenance": {
            "source": _safe_metadata_value(metadata.get("source")),
            "source_type": source_type,
            "source_repo": source_repo,
        },
    }


def materialize_skill_snapshot(
    repo: Path,
    commit_oid: str,
    skill_id: str,
    snapshot_root: Path,
    entries: list[TreeEntry],
    blobs: BatchBlobReader,
) -> list[dict[str, str]]:
    """Materialize a skill, parsing a legacy executable SKILL.md as inert data.

    The generic tree helper intentionally rejects every executable blob. Some
    historical canonical SKILL.md files nevertheless use mode 100755. Reading
    that exact documentation blob into a private 0600 file lets the evidence
    evaluator compare before/after metadata without executing it or admitting
    any other unsafe tree entry.
    """
    skill_root = snapshot_root / "skills" / skill_id
    unsafe = materialize_tree(
        repo,
        commit_oid,
        f"skills/{skill_id}",
        skill_root,
        entries=entries,
        blobs=blobs,
    )
    skill_file = skill_root / "SKILL.md"
    if not skill_file.exists():
        expected_path = f"skills/{skill_id}/SKILL.md"
        legacy_entry = next(
            (
                entry
                for entry in unsafe
                if entry["path"] == expected_path and entry["mode"] == "100755"
            ),
            None,
        )
        if legacy_entry is not None:
            skill_file.write_bytes(blobs.read(legacy_entry["oid"]))
            skill_file.chmod(0o600)
    return unsafe


def _audit_severities(snapshot: RegressionSnapshot | None) -> dict[str, list[str]]:
    severities: dict[str, list[str]] = defaultdict(list)
    if not snapshot:
        return severities
    findings = snapshot["audit"]["findings"]
    for severity, by_code in findings.items():
        for code, messages in by_code.items():
            severities[code].extend([severity] * len(messages))
    return severities


def _security_severities(snapshot: RegressionSnapshot | None) -> dict[str, list[str]]:
    severities: dict[str, list[str]] = defaultdict(list)
    security = snapshot.get("security") if snapshot else None
    if security is None:
        return severities
    for flag in security["flags"]:
        severities[str(flag["code"])].append(str(flag["severity"]))
    return severities


def _worsened_codes(
    before: dict[str, list[str]],
    after: dict[str, list[str]],
) -> list[tuple[str, str, int]]:
    worsened: list[tuple[str, str, int]] = []
    for code, after_values in sorted(after.items()):
        after_ranks = [SEVERITY_RANK.get(value, 0) for value in after_values]
        before_ranks = [SEVERITY_RANK.get(value, 0) for value in before.get(code, [])]
        if not after_ranks or max(after_ranks) == 0:
            continue
        maximum_increased = max(after_ranks) > max(before_ranks, default=0)
        weight_increased = sum(after_ranks) > sum(before_ranks)
        if maximum_increased or weight_increased:
            highest = max(after_ranks)
            severity = "error" if highest >= 2 else "warning"
            worsened.append((severity, code, max(1, sum(after_ranks) - sum(before_ranks))))
    return worsened


def regression_reasons(
    skill_id: str,
    change_type: str,
    before: RegressionSnapshot | None,
    after: RegressionSnapshot | None,
) -> list[str]:
    if change_type == "deleted" or after is None:
        return []
    reasons: list[str] = []
    for severity, code, increase in _worsened_codes(_audit_severities(before), _audit_severities(after)):
        reasons.append(f"{skill_id}:audit_{severity}_regression:{code}:+{increase}")

    for severity, code, increase in _worsened_codes(
        _security_severities(before), _security_severities(after)
    ):
        reasons.append(f"{skill_id}:security_{severity}_regression:{code}:+{increase}")

    before_declared = str(before["risk"].get("declared") or "unknown").lower() if before else "unknown"
    after_declared = str(after["risk"].get("declared") or "unknown").lower()
    if before and RISK_RANK.get(after_declared, -1) < RISK_RANK.get(before_declared, -1):
        reasons.append(f"{skill_id}:risk_downgrade:{before_declared}->{after_declared}")
    return reasons


def license_reasons(skill_id, change_type, before, after):
    """Enforce new-import notices without imposing a full legacy migration.

    Presence and declared provenance are structural evidence, not a legal
    determination that the license grants the requested use.
    """
    if after is None or change_type == "deleted":
        return []
    reasons = []
    current = after.get("license", {})
    if before and before.get("license", {}).get("retained_notice") and not current.get("retained_notice"):
        reasons.append(f"{skill_id}:license_notice_removed")
    provenance = after.get("provenance", {})
    source = provenance.get("source")
    external = not (isinstance(source, str) and source.strip().lower() == "self")
    if change_type in {"added", "copied"} and external:
        declared, origin = current.get("declared"), current.get("source")
        if (not isinstance(declared, str) or declared.strip().upper() in {"", "NOASSERTION", "NONE"}
                or not isinstance(origin, str) or not origin.startswith("https://")):
            reasons.append(f"{skill_id}:external_license_metadata_missing")
        if not current.get("retained_notice"):
            reasons.append(f"{skill_id}:external_license_notice_missing")
    return reasons


def provenance_reasons(
    skill_id: str,
    change_type: str,
    before: SkillSnapshot | None,
    after: SkillSnapshot | None,
    readme_credits: dict[str, set[str]],
    provenance_exceptions: set[tuple[str, str, str, str]],
) -> tuple[list[str], list[str]]:
    if change_type == "deleted" or after is None:
        return [], []
    provenance = after["provenance"]
    source = provenance.get("source")
    source_type = provenance.get("source_type")
    source_repo = provenance.get("source_repo")
    reasons: list[str] = []
    applied_exceptions: list[str] = []
    source_is_self = isinstance(source, str) and source.strip().lower() == "self"
    before_provenance = before.get("provenance") if before else None
    before_source = before_provenance.get("source") if before_provenance else None
    before_is_self = (
        isinstance(before_source, str) and before_source.strip().lower() == "self"
    )

    if change_type in {"modified", "renamed"} and before_provenance:
        if not before_is_self or not source_is_self:
            for field in ("source", "source_type", "source_repo"):
                before_value = before_provenance.get(field)
                after_value = provenance.get(field)
                if before_value != after_value:
                    transition = (
                        (skill_id, field, before_value, after_value)
                        if field == "source_repo"
                        and isinstance(before_value, str)
                        and isinstance(after_value, str)
                        else None
                    )
                    if transition is not None and transition in provenance_exceptions:
                        applied_exceptions.append(
                            f"{skill_id}:{field}:{before_value}->{after_value}"
                        )
                    else:
                        reasons.append(f"{skill_id}:provenance_identity_changed:{field}")

    needs_full_validation = change_type in {"added", "copied"} or (
        before_provenance is not None and before_is_self and not source_is_self
    )
    if not source_is_self and needs_full_validation:
        if source_type not in {"official", "community"}:
            reasons.append(f"{skill_id}:new_external_skill_invalid_source_type")
        if not isinstance(source_repo, str) or not SOURCE_REPO_PATTERN.fullmatch(source_repo):
            reasons.append(f"{skill_id}:new_external_skill_invalid_source_repo")
        elif source_type in readme_credits and source_repo not in readme_credits[source_type]:
            reasons.append(
                f"{skill_id}:new_external_skill_missing_readme_credit:{source_type}:{source_repo}"
            )
    return reasons, applied_exceptions


def _unsafe_counter(entries: list[dict[str, str]], skill_id: str | None) -> Counter[tuple[str, str, str]]:
    prefix = f"skills/{skill_id}/" if skill_id else ""
    return Counter(
        (
            item["path"][len(prefix) :] if prefix and item["path"].startswith(prefix) else item["path"],
            item["mode"],
            item["oid"],
        )
        for item in entries
    )


def build_report(
    repo: str | Path,
    base_ref: str,
    head_ref: str,
    policy_ref: str | None = None,
) -> dict[str, object]:
    root = Path(repo)
    with batch_blob_reader(root) as blobs:
        return _build_report(root, base_ref, head_ref, policy_ref, blobs)


def _build_report(
    root: Path, base_ref: str, head_ref: str, policy_ref: str | None, blobs: BatchBlobReader,
) -> dict[str, object]:
    base_oid, head_oid, records = read_change_records(root, base_ref, head_ref, merge_base=True)
    policy_oid, provenance_exceptions = load_provenance_exceptions(
        root, policy_ref or base_ref
    )
    reviewed_sources = reviewed_source_exceptions.load(root, policy_oid)
    old_trees = index_skill_trees(root, base_oid)
    new_trees = index_skill_trees(root, head_oid)
    old_roots, new_roots = set(old_trees), set(new_trees)
    pairs = skill_pairs(records, old_roots, new_roots)
    readme_bytes = read_path(root, head_oid, "README.md") or b""
    changed_skill_paths = sorted({
        f"skills/{new_id}/SKILL.md"
        for _, new_id, _ in pairs
        if new_id and new_id in new_roots
    })
    readme_credits, _ = credit_sets_for_head(root, head_oid, changed_skill_paths, readme_bytes.decode("utf-8", "replace"))
    changes: list[dict[str, object]] = []
    all_reasons: list[str] = []
    all_applied_exceptions: list[str] = []

    with tempfile.TemporaryDirectory(prefix="changed-skill-evidence-") as temporary:
        temp_root = Path(temporary)
        for index, (old_id, new_id, pair_records) in enumerate(pairs):
            # Tree membership, rather than blob readability, distinguishes a
            # deleted skill from a SKILL.md replaced by a symlink or gitlink.
            base_exists = bool(old_id and old_id in old_roots)
            head_exists = bool(new_id and new_id in new_roots)
            if not base_exists and not head_exists:
                continue
            copied = any(record.status == "C" for record in pair_records) and old_id != new_id
            if copied:
                change_type = "copied"
            elif base_exists and head_exists and old_id != new_id:
                change_type = "renamed"
            elif base_exists and head_exists:
                change_type = "modified"
            elif head_exists:
                change_type = "added"
            else:
                change_type = "deleted"

            before = None
            after = None
            before_unsafe: list[dict[str, str]] = []
            after_unsafe: list[dict[str, str]] = []
            if base_exists and old_id:
                before_root = temp_root / f"{index}-before"
                before_unsafe = materialize_skill_snapshot(root, base_oid, old_id, before_root, old_trees[old_id], blobs)
                if (before_root / "skills" / old_id / "SKILL.md").is_file():
                    before = evaluate_snapshot(before_root, old_id)
            if head_exists and new_id:
                after_root = temp_root / f"{index}-after"
                after_unsafe = materialize_skill_snapshot(root, head_oid, new_id, after_root, new_trees[new_id], blobs)
                if (after_root / "skills" / new_id / "SKILL.md").is_file():
                    after = evaluate_snapshot(after_root, new_id)

            effective_id = new_id or old_id or "unknown"
            reasons: list[str] = []
            if change_type != "deleted":
                before_modes = (
                    Counter()
                    if change_type in {"added", "copied"}
                    else _unsafe_counter(before_unsafe, old_id)
                )
                after_modes = _unsafe_counter(after_unsafe, new_id)
                for (relative_path, mode, oid), count in sorted(after_modes.items()):
                    increase = count - before_modes[(relative_path, mode, oid)]
                    if increase > 0:
                        reasons.append(
                            f"{effective_id}:unsafe_snapshot_regression:{mode}:{relative_path}:{oid}:+{increase}"
                        )
            comparison_before = None if change_type in {"added", "copied"} else before
            reasons.extend(regression_reasons(effective_id, change_type, comparison_before, after))
            reasons.extend(license_reasons(effective_id, change_type, comparison_before, after))
            provenance_blockers, applied_exceptions = provenance_reasons(
                effective_id,
                change_type,
                comparison_before,
                after,
                readme_credits,
                provenance_exceptions,
            )
            provenance_blockers, source_exceptions = reviewed_source_exceptions.apply(
                root, head_oid, effective_id, change_type, comparison_before, after,
                provenance_blockers, reviewed_sources, readme_bytes.decode("utf-8", "replace"),
            )
            applied_exceptions.extend(source_exceptions)
            reasons.extend(provenance_blockers)
            reasons = sorted(set(reasons))
            all_reasons.extend(reasons)
            all_applied_exceptions.extend(applied_exceptions)
            changes.append(
                {
                    "change_type": change_type,
                    "old_skill_id": old_id if base_exists else None,
                    "new_skill_id": new_id if head_exists else None,
                    "records": [record.to_dict() for record in pair_records],
                    "before": before,
                    "after": after,
                    "unsafe_entries": {"before": before_unsafe, "after": after_unsafe},
                    "blocking": bool(reasons),
                    "reasons": reasons,
                    "provenance_exceptions_applied": sorted(applied_exceptions),
                }
            )

    # Account only for top-level aliases removed together with their canonical
    # target. Other orphan content remains uncovered and the merge gate rejects it.
    deleted_ids = {item["old_skill_id"] for item in changes if item["change_type"] == "deleted"}
    deleted_aliases = []
    for record in records:
        if (record.status != "D" or record.old_mode != "120000"
                or not re.fullmatch(r"skills/[a-z0-9-]+", record.old_path or "")):
            continue
        target = blobs.read(record.old_oid).decode("ascii", "replace")
        if re.fullmatch(r"[a-z0-9-]+", target) and target in deleted_ids:
            deleted_aliases.append({"target_skill_id": target, "record": record.to_dict()})

    changes.sort(key=lambda item: (str(item["new_skill_id"] or item["old_skill_id"]), item["change_type"]))
    reasons = sorted(set(all_reasons))
    return {
        "schema_version": SCHEMA_VERSION,
        "base_ref": base_ref,
        "head_ref": head_ref,
        "base_oid": base_oid,
        "head_oid": head_oid,
        "policy_oid": policy_oid,
        "changes": changes,
        "deleted_aliases": deleted_aliases,
        "blocking": bool(reasons),
        "reasons": reasons,
        "provenance_exceptions_applied": sorted(set(all_applied_exceptions)),
    }


def stable_json(report: dict[str, object]) -> str:
    return json.dumps(report, indent=2, sort_keys=True, ensure_ascii=True) + "\n"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build changed-skill before/after evidence.")
    parser.add_argument("--base", required=True)
    parser.add_argument("--head", required=True)
    parser.add_argument(
        "--policy-ref",
        help="Trusted policy commit containing provenance exception records (defaults to --base).",
    )
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument(
        "--repo",
        type=Path,
        help="Repository whose immutable Git objects should be evaluated (defaults to the script checkout).",
    )
    parser.add_argument("--json", action="store_true", help="Also print the report to stdout.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    root = args.repo.resolve() if args.repo else find_repo_root(__file__)
    report = build_report(root, args.base, args.head, policy_ref=args.policy_ref)
    payload = stable_json(report)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(payload, encoding="utf-8")
    if args.json:
        print(payload, end="")
    return 1 if report["blocking"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
