#!/usr/bin/env python3
"""
Security Scanner — Agentic Awesome Skills
Scans skill content for dangerous command patterns.

Can be used as a module or run standalone:
    node tools/scripts/run-python.js tools/scripts/security_scanner.py
    node tools/scripts/run-python.js tools/scripts/security_scanner.py --strict
"""
from __future__ import annotations

import argparse
import os
import re
import sys
from collections.abc import Iterator
from dataclasses import dataclass, field
from pathlib import Path

try:
    from concurrent.futures import ProcessPoolExecutor
    from multiprocessing import current_process
except ImportError:  # Python builds without multiprocessing support
    ProcessPoolExecutor = None

from _project_paths import find_repo_root
from validate_skills import configure_utf8_output, parse_frontmatter


# ---------------------------------------------------------------------------
# Security pattern definitions
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class SecurityPattern:
    code: str
    regex: str
    severity: str          # error | warning | info
    description: str
    rationale: str
    compiled: re.Pattern[str] = field(init=False, repr=False, compare=False)

    def __post_init__(self) -> None:
        object.__setattr__(self, "compiled", re.compile(self.regex, re.IGNORECASE))


SECURITY_PATTERNS: list[SecurityPattern] = [
    SecurityPattern(
        code="SEC001",
        regex=r"rm\s+-[rf]{1,2}\s+/(?!\S)",
        severity="error",
        description="Destructive rm targeting root filesystem",
        rationale="rm -rf / deletes the entire filesystem; always destructive when unguarded.",
    ),
    SecurityPattern(
        code="SEC002",
        regex=r"curl\b[^\n]*\|\s*(?:sudo\s+)?(?:bash|sh|zsh)|(?:bash|sh|zsh)\s+<\s*\(\s*curl\b",
        severity="error",
        description="Remote code execution: curl piped to shell",
        rationale="Pipes untrusted remote content directly into a shell without integrity verification.",
    ),
    SecurityPattern(
        code="SEC003",
        regex=r"wget\b[^\n]*\|\s*(?:sh|bash|zsh)|(?:bash|sh|zsh)\s+<\s*\(\s*wget\b",
        severity="error",
        description="Remote code execution: wget | sh",
        rationale="Same class of risk as curl | bash — downloads and executes without verification.",
    ),
    SecurityPattern(
        code="SEC004",
        regex=r"\bInvoke-Expression\b",
        severity="error",
        description="PowerShell RCE: Invoke-Expression",
        rationale="Evaluates arbitrary strings as PowerShell code; classic RCE vector.",
    ),
    SecurityPattern(
        code="SEC005",
        regex=r"\biex\b",
        severity="warning",
        description="PowerShell alias: iex (Invoke-Expression)",
        rationale="Alias for Invoke-Expression; context-dependent but frequently abused.",
    ),
    SecurityPattern(
        code="SEC006",
        regex=r"chmod\s+[0-7]*[2367](?:\s|$)",
        severity="warning",
        description="World-writable permission (other-write bit set)",
        rationale="Modes where the last octal digit is 2/3/6/7 grant write access to all users.",
    ),
    SecurityPattern(
        code="SEC007",
        regex=r"(?<!\$)\beval\s*\(",
        severity="warning",
        description="Dynamic eval() detected",
        rationale="eval() can execute arbitrary code; acceptable only in controlled contexts.",
    ),
    SecurityPattern(
        code="SEC008",
        regex=r"base64\s+-d\b[^\n]*\|",
        severity="warning",
        description="Possible obfuscation via base64 decode + pipe",
        rationale="Pattern commonly used to hide malicious payloads from static scanners.",
    ),
    SecurityPattern(
        code="SEC009",
        regex=r"(password|passwd|secret|api[_-]?key)\s*=\s*['\"][^'\"]{4,}['\"]",
        severity="error",
        description="Hardcoded credential detected",
        rationale="Credentials in source files get committed and exposed in version history.",
    ),
    SecurityPattern(
        code="SEC010",
        regex=r"sudo\s+rm\s+-[rf]{1,2}",
        severity="warning",
        description="Privileged destructive deletion: sudo rm -rf",
        rationale="Privileged deletion amplifies blast radius; requires explicit authorization context.",
    ),
    SecurityPattern(
        code="SEC011",
        regex=r":\s*\(\)\s*\{\s*:|fork\s+bomb",
        severity="error",
        description="Fork bomb or infinite process spawner",
        rationale="Fork bombs consume all system resources and force a reboot.",
    ),
    SecurityPattern(
        code="SEC012",
        regex=r"dd\s+if=/dev/(?:zero|random|urandom)\s+of=/dev/[sh]d[a-z]",
        severity="error",
        description="Disk overwrite via dd",
        rationale="Overwrites raw disk device, causing permanent data loss.",
    ),
]

# Lines containing this marker are excluded from scanning (project convention).
# Prefix match covers both bare (<!-- security-allowlist -->) and colon forms
# (<!-- security-allowlist: reason -->) documented in skill-template.md.
_ALLOWLIST_MARKERS = (
    "# security-allowlist",
    "// security-allowlist",
    "<!-- security-allowlist",
    "-- security-allowlist",
)
TEXT_EXTENSIONS = {".cjs", ".js", ".json", ".md", ".mjs", ".py", ".sh", ".ts", ".txt", ".yaml", ".yml"}
SUPPORT_FILE_PATTERN_CODES = {"SEC002", "SEC003", "SEC004", "SEC005", "SEC008"}
_SUPPORT_FILE_PATTERNS = [pattern for pattern in SECURITY_PATTERNS if pattern.code in SUPPORT_FILE_PATTERN_CODES]
_FRONTMATTER = re.compile(r"^---\s*\n.*?\n---\s*\n?", re.DOTALL)


# ---------------------------------------------------------------------------
# Data models
# ---------------------------------------------------------------------------

@dataclass
class SecurityFlag:
    code: str
    severity: str
    message: str
    line: int
    matched_text: str
    pattern_regex: str

    def to_dict(self) -> dict:
        return {
            "code": self.code,
            "severity": self.severity,
            "message": self.message,
            "line": self.line,
            "matched_text": self.matched_text,
        }


@dataclass
class ScanResult:
    skill_id: str
    flags: list[SecurityFlag] = field(default_factory=list)
    is_offensive: bool = False

    @property
    def error_count(self) -> int:
        return sum(1 for f in self.flags if f.severity == "error")

    @property
    def warning_count(self) -> int:
        return sum(1 for f in self.flags if f.severity == "warning")

    @property
    def status(self) -> str:
        if self.error_count > 0:
            return "error"
        if self.warning_count > 0:
            return "warning"
        return "ok"

    def to_dict(self) -> dict:
        return {
            "skill_id": self.skill_id,
            "status": self.status,
            "is_offensive": self.is_offensive,
            "error_count": self.error_count,
            "warning_count": self.warning_count,
            "flags": [f.to_dict() for f in self.flags],
        }


# ---------------------------------------------------------------------------
# Scanner
# ---------------------------------------------------------------------------

_ALLOWLIST = re.compile("|".join(map(re.escape, _ALLOWLIST_MARKERS)))

# Necessary fragments only. Each can cross a continuation at whitespace,
# never inside a literal. Key by the original pattern so a custom regex with
# the same code (including dataclasses.replace) always gets a full scan.
_FRAGMENTS = {
    "SEC001": r"rm\s+-[rf]",
    "SEC002": r"curl\b",
    "SEC003": r"wget\b",
    "SEC004": r"invoke-expression",
    "SEC005": r"iex\b",
    "SEC006": r"chmod\s+[0-7]",
    "SEC007": r"eval\s*\(",
    "SEC008": r"base64\s+-d",
    "SEC009": r"(?:password|passwd|secret|api[_-]?key)\s*=",
    "SEC010": r"sudo\s+rm",
    "SEC011": r":\s*\(\)\s*\{|fork\s+bomb",
    "SEC012": r"if=/dev/",
}
_PREFILTERS = {
    pattern: re.compile(_FRAGMENTS[pattern.code])
    for pattern in SECURITY_PATTERNS if pattern.code in _FRAGMENTS
}


def _candidate_patterns(content: str, patterns: list[SecurityPattern]) -> list[SecurityPattern]:
    # Python IGNORECASE also matches dotted/dotless I, long s and Kelvin K.
    # Normalize dotted I before lower() expands it. Kelvin K lowers to k.
    if not content.isascii():
        content = content.replace("İ", "i").replace("ı", "i").replace("ſ", "s")
    # Over-approximate continuations. Only the original logical lines and
    # original compiled rules decide matches, ordering and reported text.
    folded = content.lower().replace("\\", " ")
    # Both shell download rules require a pipe or process substitution.
    shell_operator = "|" in folded or ("<" in folded and "(" in folded)
    candidates = []
    for pattern in patterns:
        probe = _PREFILTERS.get(pattern)
        if probe is not None:
            if pattern.code in {"SEC002", "SEC003"} and not shell_operator:
                continue
            if pattern.code == "SEC009" and "=" not in folded:
                continue
            if pattern.code == "SEC011" and "()" not in folded and "bomb" not in folded:
                continue
            if not probe.search(folded):
                continue
        candidates.append(pattern)
    return candidates


def _is_allowlisted(line: str) -> bool:
    return "security-allowlist" in line and _ALLOWLIST.search(line) is not None


def _logical_lines(content: str) -> Iterator[tuple[int, str]]:
    current = ""
    for line_no, line in enumerate(content.splitlines(), start=1):
        if not current:
            start_line = line_no
        trimmed = line.rstrip()
        continued = trimmed.endswith("\\")
        if continued:
            line = trimmed[:-1]
        current = (f"{current} {line}" if current else line).strip()
        if not continued:
            yield start_line, current
            current = ""

    if current:
        yield start_line, current


def scan_content(
    skill_id: str,
    content: str,
    is_offensive: bool = False,
    patterns: list[SecurityPattern] | None = None,
) -> ScanResult:
    """
    Scan raw skill body text for security patterns.

    Args:
        skill_id: Identifier for the skill (used in result).
        content: Raw markdown body (without frontmatter).
        is_offensive: When True, errors are downgraded to warnings
            because offensive skills legitimately document dangerous commands.
        patterns: Override the default SECURITY_PATTERNS list (useful for testing).

    Returns:
        ScanResult with all detected flags.
    """
    active_patterns = patterns if patterns is not None else SECURITY_PATTERNS
    result = ScanResult(skill_id=skill_id, is_offensive=is_offensive)
    active_patterns = _candidate_patterns(content, active_patterns)
    if not active_patterns:
        return result

    for line_no, line in _logical_lines(content):
        if _is_allowlisted(line):
            continue

        for pattern in active_patterns:
            matched = pattern.compiled.search(line)
            if not matched:
                continue

            # Offensive skills get errors downgraded to warnings
            severity = pattern.severity
            if is_offensive and severity == "error":
                severity = "warning"

            result.flags.append(
                SecurityFlag(
                    code=pattern.code,
                    severity=severity,
                    message=pattern.description,
                    line=line_no,
                    matched_text=matched.group(0).strip(),
                    pattern_regex=pattern.regex,
                )
            )

    return result


def scan_skill_file(skill_path: Path) -> ScanResult | None:
    """
    Read and scan a SKILL.md file. Returns None if the file cannot be read
    or lacks valid frontmatter.
    """
    skill_file = skill_path / "SKILL.md"
    if not skill_file.exists():
        return None

    content = skill_file.read_text(encoding="utf-8")
    metadata, _ = parse_frontmatter(content)
    if metadata is None:
        metadata = {}

    is_offensive = str(metadata.get("risk", "")).lower() == "offensive"

    result = ScanResult(skill_id=skill_path.name, is_offensive=is_offensive)
    for file_path in sorted(skill_path.rglob("*")):
        if not file_path.is_file() or file_path.suffix.lower() not in TEXT_EXTENSIONS:
            continue
        body = content if file_path == skill_file else file_path.read_text(encoding="utf-8", errors="replace")
        patterns = SECURITY_PATTERNS
        if file_path.name == "SKILL.md":
            body = _FRONTMATTER.sub("", body, count=1)
        else:
            patterns = _SUPPORT_FILE_PATTERNS
        result.flags.extend(
            scan_content(
                skill_id=skill_path.name,
                content=body,
                is_offensive=is_offensive,
                patterns=patterns,
            ).flags
        )

    return result


_PARALLEL_THRESHOLD = 256


def _worker_count() -> int:
    if ProcessPoolExecutor is None or current_process().daemon:
        return 1
    cpu_count = getattr(os, "process_cpu_count", os.cpu_count)
    return min(8, cpu_count() or 1)


def scan_all_skills(skills_dir: Path) -> list[ScanResult]:
    """Scan recursively in sorted path order, even when workers finish out of order."""
    paths = [
        file.parent for file in sorted(skills_dir.rglob("SKILL.md"))
        if not any(part.startswith(".") for part in file.parent.relative_to(skills_dir).parts)
    ]
    workers = _worker_count()
    if workers > 1 and len(paths) >= _PARALLEL_THRESHOLD:
        try:
            with ProcessPoolExecutor(max_workers=workers) as pool:
                results = pool.map(scan_skill_file, paths, chunksize=16)
                return [result for result in results if result is not None]
        except (OSError, RuntimeError):
            # Restricted hosts may deny semaphore creation or process startup.
            # Discard partial results and retry serially so file errors surface.
            pass
    return [result for path in paths if (result := scan_skill_file(path)) is not None]


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def _print_results(results: list[ScanResult], strict: bool = False) -> bool:
    configure_utf8_output()

    errors_total = sum(r.error_count for r in results)
    warnings_total = sum(r.warning_count for r in results)
    flagged = [r for r in results if r.status != "ok"]

    print(f"\n🔐 Security Scan — {len(results)} skills scanned")
    print(f"   Errors  : {errors_total}")
    print(f"   Warnings: {warnings_total}")

    if flagged:
        print(f"\n{'─' * 60}")
        for result in flagged:
            icon = "❌" if result.status == "error" else "⚠️ "
            label = " [offensive]" if result.is_offensive else ""
            print(f"\n{icon} {result.skill_id}{label}")
            for flag in result.flags:
                sev_icon = "❌" if flag.severity == "error" else "⚠️ "
                print(f"   {sev_icon} [{flag.code}] line {flag.line}: {flag.message}")
                print(f"      matched: {flag.matched_text!r}")
    else:
        print("\n✅ No security flags detected.")

    if errors_total > 0:
        return False
    if strict and warnings_total > 0:
        print("\n❌ STRICT MODE: Warnings treated as errors.")
        return False
    return True


def main(argv: list[str] | None = None) -> int:
    configure_utf8_output()
    parser = argparse.ArgumentParser(
        description="Scan Antigravity skills for dangerous security patterns."
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Treat warnings as errors (CI mode).",
    )
    args = parser.parse_args(argv)

    repo_root = find_repo_root(__file__)
    skills_dir = repo_root / "skills"

    print(f"🔍 Scanning: {skills_dir}")

    results = scan_all_skills(skills_dir)
    success = _print_results(results, strict=args.strict)
    return 0 if success else 1


if __name__ == "__main__":
    sys.exit(main())
