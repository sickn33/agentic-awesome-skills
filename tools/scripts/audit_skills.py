#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from collections import Counter
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import TypedDict, cast


def safe_user_path(path_value, base_dir="."):
    """Resolve a path under an explicit trusted base directory."""
    base_path = Path(base_dir).expanduser().resolve()
    resolved_path = Path(path_value).expanduser().resolve()
    try:
        resolved_path.relative_to(base_path)
    except ValueError as exc:
        raise ValueError(f"Path escapes allowed directory: {path_value}") from exc
    return resolved_path

from _project_paths import find_repo_root
from validate_skills import configure_utf8_output, has_when_to_use_section, parse_frontmatter


ELLIPSIS_PATTERN = re.compile(r"(?:\.\.\.|…)\s*$")
FENCED_CODE_BLOCK_PATTERN = re.compile(r"^```", re.MULTILINE)
EXAMPLES_HEADING_PATTERNS = [
    re.compile(r"^#{2,4}\s+.*\bExample(s)?\b", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+Usage\b", re.MULTILINE | re.IGNORECASE),
]
LIMITATIONS_HEADING_PATTERNS = [
    re.compile(r"^##\s+Limitations?\b", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+Known\s+Limitations?\b", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+Constraints?\b", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+Out\s+of\s+Scope\b", re.MULTILINE | re.IGNORECASE),
    re.compile(r"^##\s+What\s+(This\s+Skill\s+)?Does(?:\s+Not|n't)\s+Do\b", re.MULTILINE | re.IGNORECASE),
]
MARKDOWN_LINK_PATTERN = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")
SECURITY_DISCLAIMER_PATTERN = re.compile(
    r"> \*\*⚠️ AUTHORIZED USE ONLY\*\*\s*\n"
    r"> This skill is for educational purposes or authorized security assessments only\.\s*\n"
    r"> You must have explicit, written permission from the system owner before using this tool\.\s*\n"
    r"> Misuse of this tool is illegal and strictly prohibited\.",
)
OFFENSIVE_CONFIRMATION_PATTERN = re.compile(
    r"Mandatory confirmation gate[\s\S]{0,900}"
    r"exact target URL, IP, account, or resource[\s\S]{0,900}"
    r"Wait for explicit confirmation in the current conversation",
    re.IGNORECASE,
)
VALID_RISK_LEVELS = {"none", "safe", "critical", "offensive", "unknown"}
DEFAULT_MARKDOWN_TOP_FINDINGS = 15
DEFAULT_MARKDOWN_TOP_SKILLS = 20
STRICT_BUDGET_PATH = Path("tools/config/audit-skills-strict-budget.json")


class SkillAudit(TypedDict):
    id: str
    path: str
    status: str
    error_count: int
    warning_count: int
    info_count: int
    risk: object
    findings: list[dict[str, str]]


class FindingCount(TypedDict):
    code: str
    count: int


class AuditBudgetSummary(TypedDict):
    errors: int
    warnings: int
    skills_with_warnings_only: int
    top_finding_codes: list[FindingCount]


class AuditSummary(AuditBudgetSummary):
    skills_scanned: int
    skills_ok: int
    skills_with_errors: int
    infos: int


class AuditReport(TypedDict):
    generated_at: str
    skills_dir: str
    summary: AuditSummary
    skills: list[SkillAudit]


class StrictBudget(TypedDict):
    maxWarnings: int
    maxWarningOnlySkills: int
    maxTopFindingCodes: dict[str, int]


@dataclass(frozen=True)
class Finding:
    severity: str
    code: str
    message: str

    def to_dict(self) -> dict[str, str]:
        return {
            "severity": self.severity,
            "code": self.code,
            "message": self.message,
        }
def safe_bundled_files(directory: Path, *, skip_nested_skills: bool = False):
    if directory.is_symlink() or not directory.is_dir():
        return

    for root, dirs, files in os.walk(directory, followlinks=False):
        root_path = Path(root)
        if skip_nested_skills and root_path != directory and (root_path / "SKILL.md").exists():
            dirs[:] = []
            continue
        dirs[:] = [name for name in dirs if not (root_path / name).is_symlink()]
        for filename in files:
            path = root_path / filename
            try:
                if not path.is_symlink() and path.is_file() and path.stat().st_size > 0:
                    yield path
            except OSError:
                continue


def has_bundled_examples(skill_root: Path) -> bool:
    examples_root = skill_root / "examples"
    if next(safe_bundled_files(examples_root), None) is not None:
        return True

    for support_path in safe_bundled_files(skill_root, skip_nested_skills=True):
        if support_path == skill_root / "SKILL.md":
            continue
        if support_path.suffix.lower() not in {".md", ".rst", ".txt"}:
            continue
        try:
            support_content = support_path.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        if has_examples(support_content):
            return True
    return False


def has_examples(content: str, skill_root: Path | None = None) -> bool:
    inline_examples = bool(FENCED_CODE_BLOCK_PATTERN.search(content)) or any(
        pattern.search(content) for pattern in EXAMPLES_HEADING_PATTERNS
    )
    return inline_examples or (skill_root is not None and has_bundled_examples(skill_root))


def has_limitations(content: str) -> bool:
    return any(pattern.search(content) for pattern in LIMITATIONS_HEADING_PATTERNS)


def find_dangling_links(
    content: str,
    skill_root: Path,
    snapshot_root: Path | None = None,
) -> list[str]:
    """Return missing or escaping local links without consulting host paths.

    ``snapshot_root`` is the trust boundary. A link that escapes it is broken
    even when the destination happens to exist on the machine running the
    audit.
    """
    broken_links: list[str] = []
    containment_root = (snapshot_root or skill_root).resolve()
    for link in MARKDOWN_LINK_PATTERN.findall(content):
        link_clean = link.split("#", 1)[0].strip()
        if link_clean.startswith("<") and link_clean.endswith(">"):
            link_clean = link_clean[1:-1].strip()
        if not link_clean or link_clean.startswith(("http://", "https://", "mailto:")):
            continue
        if os.path.isabs(link_clean):
            broken_links.append(link)
            continue

        target_path = (skill_root / link_clean).resolve()
        try:
            target_path.relative_to(containment_root)
        except ValueError:
            broken_links.append(link)
            continue
        if not target_path.exists():
            broken_links.append(link)
    return broken_links


def build_skill_report(
    skill_root: Path,
    skills_dir: Path,
    *,
    snapshot_root: Path | None = None,
) -> SkillAudit:
    skill_file = skill_root / "SKILL.md"
    rel_dir = skill_root.relative_to(skills_dir).as_posix()
    rel_file = f"{rel_dir}/SKILL.md"
    findings: list[Finding] = []

    if skill_file.is_symlink():
        findings.append(
            Finding(
                "warning",
                "symlinked_skill_markdown",
                "SKILL.md is a symlink and was not audited for safety or usability.",
            )
        )
        return finalize_skill_report(rel_dir, rel_file, findings)

    try:
        content = skill_file.read_text(encoding="utf-8")
    except Exception as exc:  # pragma: no cover - defensive guard
        findings.append(Finding("error", "unreadable_file", f"Unable to read SKILL.md: {exc}"))
        return finalize_skill_report(rel_dir, rel_file, findings)

    metadata, fm_errors = parse_frontmatter(content, rel_file)
    if metadata is None:
        findings.append(Finding("error", "invalid_frontmatter", "Missing or malformed YAML frontmatter."))
        return finalize_skill_report(rel_dir, rel_file, findings)

    for error in fm_errors:
        findings.append(Finding("error", "invalid_frontmatter", error))

    name = metadata.get("name")
    description = metadata.get("description")
    risk = metadata.get("risk")
    source = metadata.get("source")
    date_added = metadata.get("date_added")

    if name != skill_root.name:
        findings.append(
            Finding(
                "error",
                "name_mismatch",
                f"Frontmatter name '{name}' does not match folder name '{skill_root.name}'.",
            )
        )

    if description is None:
        findings.append(Finding("error", "missing_description", "Missing frontmatter description."))
    elif not isinstance(description, str):
        findings.append(
            Finding(
                "error",
                "invalid_description_type",
                f"Description must be a string, got {type(description).__name__}.",
            )
        )
    else:
        stripped_description = description.strip()
        if not stripped_description:
            findings.append(Finding("error", "empty_description", "Description is empty or whitespace only."))
        if len(description) > 300:
            findings.append(
                Finding(
                    "error",
                    "description_too_long",
                    f"Description is {len(description)} characters long; keep it concise.",
                )
            )
        if ELLIPSIS_PATTERN.search(stripped_description):
            findings.append(
                Finding(
                    "warning",
                    "description_truncated",
                    "Description ends with an ellipsis and likely needs cleanup for issue #365.",
                )
            )

    if risk is None:
        findings.append(Finding("warning", "missing_risk", "Missing risk classification."))
    elif not isinstance(risk, str) or risk not in VALID_RISK_LEVELS:
        findings.append(
            Finding(
                "error",
                "invalid_risk",
                f"Risk must be one of {sorted(VALID_RISK_LEVELS)}, got '{risk}'.",
            )
        )

    if source is None:
        findings.append(Finding("warning", "missing_source", "Missing source attribution."))

    if date_added is not None and not DATE_PATTERN.match(str(date_added)):
        findings.append(
            Finding(
                "error",
                "invalid_date_added",
                f"date_added must use YYYY-MM-DD format, got '{date_added}'.",
            )
        )

    if not has_when_to_use_section(content):
        findings.append(Finding("warning", "missing_when_to_use", "Missing a recognized 'When to Use' section."))

    if not has_examples(content, skill_root):
        findings.append(Finding("warning", "missing_examples", "Missing an example section or fenced example block."))

    if not has_limitations(content):
        findings.append(Finding("warning", "missing_limitations", "Missing a limitations/constraints section."))

    line_count = content.count("\n") + 1
    if line_count > 500:
        findings.append(
            Finding(
                "warning",
                "skill_too_long",
                f"SKILL.md is {line_count} lines long; consider splitting into references/.",
            )
        )

    for broken_link in find_dangling_links(content, skill_root, snapshot_root):
        findings.append(
            Finding(
                "error",
                "dangling_link",
                f"Broken relative markdown link: {broken_link}",
            )
        )

    if risk == "offensive" and not SECURITY_DISCLAIMER_PATTERN.search(content):
        findings.append(
            Finding(
                "error",
                "missing_authorized_use_only",
                "Offensive skill is missing the required 'AUTHORIZED USE ONLY' disclaimer.",
            )
        )
    if risk == "offensive" and not OFFENSIVE_CONFIRMATION_PATTERN.search(content):
        findings.append(
            Finding(
                "error",
                "missing_offensive_confirmation_gate",
                "Offensive skill is missing the mandatory target, authorization, command preview, and explicit confirmation gate.",
            )
        )

    return finalize_skill_report(
        rel_dir,
        rel_file,
        findings,
        risk=risk,
    )


def finalize_skill_report(
    skill_id: str,
    rel_file: str,
    findings: list[Finding],
    *,
    risk: object = None,
) -> SkillAudit:
    severity_counts = Counter(finding.severity for finding in findings)
    if severity_counts["error"] > 0:
        status = "error"
    elif severity_counts["warning"] > 0:
        status = "warning"
    else:
        status = "ok"

    return {
        "id": skill_id,
        "path": rel_file,
        "status": status,
        "error_count": severity_counts["error"],
        "warning_count": severity_counts["warning"],
        "info_count": severity_counts["info"],
        "risk": risk,
        "findings": [finding.to_dict() for finding in findings],
    }


def audit_skills(skills_dir: str | Path) -> AuditReport:
    configure_utf8_output()

    skills_root = Path(skills_dir).resolve()
    reports: list[SkillAudit] = []

    for root, dirs, files in os.walk(skills_root):
        dirs[:] = [directory for directory in dirs if not directory.startswith(".")]
        if "SKILL.md" not in files:
            continue
        reports.append(
            build_skill_report(
                safe_user_path(root, skills_root),
                skills_root,
                snapshot_root=skills_root.parent,
            )
        )

    reports.sort(key=lambda report: str(report["id"]).lower())

    code_counts = Counter()
    severity_counts = Counter()
    for report in reports:
        for finding in report["findings"]:
            code_counts[finding["code"]] += 1
            severity_counts[finding["severity"]] += 1

    summary: AuditSummary = {
        "skills_scanned": len(reports),
        "skills_ok": sum(report["status"] == "ok" for report in reports),
        "skills_with_errors": sum(report["status"] == "error" for report in reports),
        "skills_with_warnings_only": sum(report["status"] == "warning" for report in reports),
        "errors": severity_counts["error"],
        "warnings": severity_counts["warning"],
        "infos": severity_counts["info"],
        "top_finding_codes": [
            {"code": code, "count": count}
            for code, count in code_counts.most_common()
        ],
    }

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "skills_dir": str(skills_root),
        "summary": summary,
        "skills": reports,
    }


def write_markdown_report(report: AuditReport, destination: str | Path) -> None:
    summary = report["summary"]
    skills = report["skills"]
    top_findings = summary["top_finding_codes"][:DEFAULT_MARKDOWN_TOP_FINDINGS]
    top_skills = [
        skill for skill in skills if skill["status"] != "ok"
    ][:DEFAULT_MARKDOWN_TOP_SKILLS]
    lines = [
        "# Skills Audit Report",
        "",
        f"Generated at: `{report['generated_at']}`",
        "",
        "## Summary",
        "",
        f"- Skills scanned: **{summary['skills_scanned']}**",
        f"- Skills ready: **{summary['skills_ok']}**",
        f"- Skills with errors: **{summary['skills_with_errors']}**",
        f"- Skills with warnings only: **{summary['skills_with_warnings_only']}**",
        f"- Total errors: **{summary['errors']}**",
        f"- Total warnings: **{summary['warnings']}**",
        f"- Total info findings: **{summary['infos']}**",
    ]

    lines.extend(
        [
            "",
            "## Top Finding Codes",
            "",
            "| Code | Count |",
            "| --- | ---: |",
        ]
    )

    if top_findings:
        lines.extend(f"| `{item['code']}` | {item['count']} |" for item in top_findings)
    else:
        lines.append("| _none_ | 0 |")

    lines.extend(
        [
            "",
            "## Skills Needing Attention",
            "",
            "| Skill | Status | Errors | Warnings |",
            "| --- | --- | ---: | ---: |",
        ]
    )

    if top_skills:
        lines.extend(
            f"| `{skill['id']}` | {skill['status']} | {skill['error_count']} | {skill['warning_count']} |"
            for skill in top_skills
        )
    else:
        lines.append("| _none_ | ok | 0 | 0 |")

    destination_path = Path(destination).expanduser().resolve()
    safe_user_path(destination_path, destination_path.parent).write_text(
        "\n".join(lines) + "\n",
        encoding="utf-8",
    )


def print_summary(report: AuditReport) -> None:
    summary = report["summary"]
    print("🔎 Skills audit completed")
    print(f"   Skills scanned: {summary['skills_scanned']}")
    print(f"   Ready: {summary['skills_ok']}")
    print(f"   Warning only: {summary['skills_with_warnings_only']}")
    print(f"   With errors: {summary['skills_with_errors']}")
    print(f"   Total warnings: {summary['warnings']}")
    print(f"   Total errors: {summary['errors']}")
    print(f"   Total info findings: {summary['infos']}")
    top_findings = summary["top_finding_codes"][:10]
    if top_findings:
        print("   Top findings:")
        for item in top_findings:
            print(f"   - {item['code']}: {item['count']}")


def load_strict_budget(repo_root: Path) -> StrictBudget:
    budget_path = repo_root / STRICT_BUDGET_PATH
    try:
        budget = json.loads(budget_path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise ValueError(f"Missing strict audit budget: {STRICT_BUDGET_PATH}") from exc
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid strict audit budget JSON: {STRICT_BUDGET_PATH}: {exc}") from exc

    max_warnings = budget.get("maxWarnings")
    max_warning_only_skills = budget.get("maxWarningOnlySkills")
    max_top_finding_codes = budget.get("maxTopFindingCodes")

    if not isinstance(max_warnings, int) or max_warnings < 0:
        raise ValueError(f"{STRICT_BUDGET_PATH} must define non-negative integer maxWarnings")
    if not isinstance(max_warning_only_skills, int) or max_warning_only_skills < 0:
        raise ValueError(f"{STRICT_BUDGET_PATH} must define non-negative integer maxWarningOnlySkills")
    if not isinstance(max_top_finding_codes, dict):
        raise ValueError(f"{STRICT_BUDGET_PATH} must define maxTopFindingCodes")
    for code, maximum in max_top_finding_codes.items():
        if not isinstance(code, str) or not isinstance(maximum, int) or maximum < 0:
            raise ValueError(f"{STRICT_BUDGET_PATH} maxTopFindingCodes values must be non-negative integers")

    # All required fields were validated above. Keep the original JSON payload.
    return cast(StrictBudget, budget)


def evaluate_strict_budget(summary: AuditBudgetSummary, budget: StrictBudget) -> list[str]:
    issues: list[str] = []
    warnings = int(summary.get("warnings", 0))
    warning_only_skills = int(summary.get("skills_with_warnings_only", 0))
    errors = int(summary.get("errors", 0))
    max_warnings = int(budget["maxWarnings"])
    max_warning_only_skills = int(budget["maxWarningOnlySkills"])
    max_top_finding_codes = dict(budget["maxTopFindingCodes"])

    if errors > 0:
        issues.append(f"errors present: {errors}")
    if warnings > max_warnings:
        issues.append(f"warnings exceed budget: {warnings}/{max_warnings}")
    if warning_only_skills > max_warning_only_skills:
        issues.append(f"warning-only skills exceed budget: {warning_only_skills}/{max_warning_only_skills}")

    finding_counts = {
        item["code"]: item["count"]
        for item in summary.get("top_finding_codes", [])
        if isinstance(item, dict) and "code" in item and "count" in item
    }
    for code, maximum in max_top_finding_codes.items():
        actual = int(finding_counts.get(code, 0))
        if actual > maximum:
            issues.append(f"{code} findings exceed budget: {actual}/{maximum}")

    return issues


def print_strict_budget_status(summary: AuditBudgetSummary, budget: StrictBudget, issues: list[str]) -> None:
    print("   Strict audit budget:")
    print(f"   - warnings: {summary['warnings']}/{budget['maxWarnings']}")
    print(f"   - warning-only skills: {summary['skills_with_warnings_only']}/{budget['maxWarningOnlySkills']}")
    for code, maximum in budget["maxTopFindingCodes"].items():
        actual = next(
            (item["count"] for item in summary["top_finding_codes"] if item["code"] == code),
            0,
        )
        print(f"   - {code}: {actual}/{maximum}")
    if issues:
        print("   Strict audit budget exceeded:")
        for issue in issues:
            print(f"   - {issue}")
    else:
        print("   Strict audit budget: within baseline")


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit every SKILL.md for conformance and baseline usability.")
    parser.add_argument(
        "--json-out",
        help="Write the full machine-readable audit report to this path.",
    )
    parser.add_argument(
        "--markdown-out",
        help="Write a concise Markdown summary to this path.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit with code 1 on errors or warning regressions above tools/config/audit-skills-strict-budget.json.",
    )
    args = parser.parse_args()

    repo_root = find_repo_root(__file__)
    report = audit_skills(repo_root / "skills")
    print_summary(report)

    if args.json_out:
        json_out = Path(args.json_out).expanduser().resolve()
        safe_user_path(json_out, json_out.parent).write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
        print(f"📝 Wrote JSON audit report to {args.json_out}")

    if args.markdown_out:
        write_markdown_report(report, args.markdown_out)
        print(f"📝 Wrote Markdown audit report to {args.markdown_out}")

    summary = report["summary"]
    if args.strict:
        try:
            budget = load_strict_budget(repo_root)
        except ValueError as exc:
            print(f"❌ {exc}", file=sys.stderr)
            return 1
        budget_issues = evaluate_strict_budget(summary, budget)
        print_strict_budget_status(summary, budget, budget_issues)
        if budget_issues:
            return 1
        return 0
    if summary["errors"] > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
