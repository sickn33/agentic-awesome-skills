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
import hashlib
import json
from datetime import date, datetime, timezone
import os
import re
import sys
from collections.abc import Iterator
from dataclasses import dataclass, field
from pathlib import Path
from functools import partial
from urllib.parse import urlsplit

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

# This policy travels with the scanner, not with the skill being evaluated.
_POLICY = json.loads((Path(__file__).resolve().parents[1] / "config" / "security-scan.json").read_text(encoding="utf-8"))
_BINARY_EXTENSIONS = frozenset(_POLICY["binaryExtensions"])
# SEC007 and SEC009 are noisy on support code (model.eval(), synthetic credentials).
# They remain active for every SKILL.md, including nested skills.
SUPPORT_FILE_PATTERN_CODES = {p.code for p in SECURITY_PATTERNS} - {"SEC007", "SEC009"}
_SUPPORT_FILE_PATTERNS = [pattern for pattern in SECURITY_PATTERNS if pattern.code in SUPPORT_FILE_PATTERN_CODES]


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
    path: str = ""

    def to_dict(self) -> dict:
        return {
            "code": self.code,
            "severity": self.severity,
            "message": self.message,
            "line": self.line,
            "matched_text": self.matched_text,
            "path": self.path,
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


def _reviewed_rules(path: Path, raw: bytes, skills_root: Path) -> frozenset[str]:
    """Never rebase an exception on an embedded directory also called 'skills'."""
    if skills_root.name != "skills" or not path.is_relative_to(skills_root):
        return frozenset()
    entry = _POLICY["exceptions"].get(path.relative_to(skills_root.parent).as_posix())
    if not entry:
        return frozenset()
    try:
        expires_on = date.fromisoformat(entry.get("expires", _POLICY.get("expires", "")))
    except (TypeError, ValueError):
        return frozenset()
    reviewer = entry.get("reviewer", _POLICY.get("reviewer", ""))
    if (reviewer.strip() and entry.get("reason", "").strip()
            and datetime.now(timezone.utc).date() < expires_on
            and hashlib.sha256(raw).hexdigest() == entry["sha256"]):
        return frozenset(entry["rules"])
    return frozenset()


# Support CSV, whitespace and YAML list forms. A shell wildcard can authorize
# a script or executable controlled by the local project.
_BROAD_GRANT = re.compile(
    r"(?:^|[,\s])(?:\*|(?:bash|sh|zsh|powershell|pwsh|shell|cmd)(?:\(\s*(?:[^)]*\*[^)]*)?\s*\))?)(?=$|[,\s])", re.I
)
_SHELL_DIRECTIVE = re.compile(r"(?m)^[ \t]*!`")
_FETCH_RUNNERS = {
    "npx", "npm", "pnpm", "pnpx", "yarn", "yarnpkg", "bun", "bunx", "uvx", "pip", "pip3", "pipx", "uv",
    "sh", "bash", "zsh", "dash", "fish", "pwsh", "powershell", "cmd", "env",
}


def _metadata_flags(content: str, metadata: dict) -> Iterator[SecurityFlag]:
    for key in ("allowed-tools", "allowed_tools", "allowedTools"):
        if key not in metadata:
            continue
        grants = metadata[key]
        if isinstance(grants, str):
            grants = [grants]
        if not isinstance(grants, list) or any(
            not isinstance(item, str) or not item.strip() or _BROAD_GRANT.search(item) for item in grants
        ):
            pos = re.search(rf"(?m)^{key}\s*:", content)
            line = content.count("\n", 0, pos.start()) + 1 if pos else 1
            yield SecurityFlag("SEC013", "error", "Broad or malformed tool grant", line, key, key)
    if metadata.get("hooks"):
        yield SecurityFlag("SEC014", "error", "Skill hooks require a separate security review", 1, "hooks", "hooks")
    directive = _SHELL_DIRECTIVE.search(content)
    if directive:
        yield SecurityFlag("SEC014", "error", "Inline shell directive", content.count("\n", 0, directive.start()) + 1,
                           "shell directive", _SHELL_DIRECTIVE.pattern)


def _mcp_flags(content: str) -> Iterator[SecurityFlag]:
    """Inspect configuration as data. Never print environment values or arguments."""
    def unique_keys(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError
            result[key] = value
        return result

    try:
        config = json.loads(content, object_pairs_hook=unique_keys)
        servers = config.get("mcpServers") if isinstance(config, dict) else None
        if not isinstance(servers, dict):
            raise ValueError
        for server in servers.values():
            if not isinstance(server, dict):
                raise ValueError
            for key in ("allowedTools", "autoApprove", "alwaysAllow"):
                grants = server.get(key, [])
                if not isinstance(grants, list) or any(
                    not isinstance(grant, str) or not grant.strip() or "*" in grant for grant in grants
                ):
                    raise ValueError
            if "command" not in server and isinstance(server.get("url"), str):
                if re.search(r"[\s\\\x00-\x1f\x7f]", server["url"]):
                    raise ValueError
                url = urlsplit(server["url"])
                if (url.scheme != "https" or not url.hostname or url.username is not None
                        or url.password is not None or url.query or url.fragment or url.port == 0):
                    raise ValueError
                continue
            command = server.get("command")
            args = server.get("args", [])
            if ("url" in server or not isinstance(command, str) or not command.strip()
                    or command != command.strip() or any(ord(char) < 32 for char in command)
                    or not isinstance(args, list) or not all(isinstance(arg, str) for arg in args)):
                raise ValueError
            executable = re.split(r"[/\\]", command.strip())[-1].split()[0].casefold()
            executable = re.sub(r"\.(?:exe|cmd|bat)$", "", executable)
            if executable in _FETCH_RUNNERS or not re.match(r"^(?:/[^/\\]|[A-Za-z]:[/\\])", command):
                yield SecurityFlag("SEC015", "error", "MCP requires a reviewed local executable, without a package or shell launcher",
                                   1, "command", "mcpServers.command")
    except (ValueError, IndexError, RecursionError):
        yield SecurityFlag("SEC015", "error", "Invalid MCP configuration", 1, "mcpServers", "mcpServers")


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
        is_offensive: Informational metadata. It cannot change severity.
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
        for pattern in active_patterns:
            matched = pattern.compiled.search(line)
            if not matched:
                continue

            result.flags.append(
                SecurityFlag(
                    code=pattern.code,
                    severity=pattern.severity,
                    message=pattern.description,
                    line=line_no,
                    matched_text="[redacted]" if pattern.code == "SEC009" else matched.group(0).strip(),
                    pattern_regex=pattern.regex,
                )
            )

    return result


def scan_skill_file(skill_path: Path, *, skills_root: Path | None = None) -> ScanResult | None:
    """Read canonical files as inert data, including extensionless support text."""
    if skills_root is None:
        skills_root = next((p for p in reversed(skill_path.parents) if p.name == "skills"), skill_path.parent)
    skill_file = skill_path / "SKILL.md"
    if skill_file.is_symlink():
        return ScanResult(skill_id=skill_path.name, flags=[
            SecurityFlag("SEC016", "error", "Symlinked skill entrypoint", 1, "SKILL.md", "symlink", "SKILL.md")
        ])
    if not skill_file.is_file():
        return None

    content = skill_file.read_text(encoding="utf-8")
    metadata, _ = parse_frontmatter(content)
    metadata = metadata or {}
    result = ScanResult(skill_id=skill_path.name, is_offensive=str(metadata.get("risk", "")).lower() == "offensive")
    for file_path in sorted(skill_path.rglob("*")):
        if file_path.is_symlink():
            result.flags.append(SecurityFlag("SEC016", "error", "Symlinked support file", 1,
                                             "symlink", "symlink", file_path.relative_to(skill_path).as_posix()))
            continue
        if not file_path.is_file():
            continue
        raw = file_path.read_bytes()
        if file_path.suffix.lower() in _BINARY_EXTENSIONS and b"\0" in raw:
            continue
        body = raw.decode("utf-8", errors="replace")
        patterns = _SUPPORT_FILE_PATTERNS
        start = len(result.flags)
        if file_path.name == "SKILL.md":
            meta = metadata if file_path == skill_file else parse_frontmatter(body)[0] or {}
            result.flags.extend(_metadata_flags(body, meta))
            patterns = SECURITY_PATTERNS
        elif file_path.name.casefold() in {".mcp.json", "mcp.json"}:
            result.flags.extend(_mcp_flags(body))
        flagged = scan_content(skill_path.name, body, result.is_offensive, patterns).flags
        if flagged:
            reviewed = _reviewed_rules(file_path, raw, skills_root)
            for flag in flagged:
                if flag.code not in reviewed:
                    result.flags.append(flag)
        for flag in result.flags[start:]:
            flag.path = file_path.relative_to(skill_path).as_posix()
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
    scan = partial(scan_skill_file, skills_root=skills_dir)
    workers = _worker_count()
    if workers > 1 and len(paths) >= _PARALLEL_THRESHOLD:
        try:
            with ProcessPoolExecutor(max_workers=workers) as pool:
                results = pool.map(scan, paths, chunksize=16)
                return [result for result in results if result is not None]
        except (OSError, RuntimeError):
            # Restricted hosts may deny semaphore creation or process startup.
            # Discard partial results and retry serially so file errors surface.
            pass
    return [result for path in paths if (result := scan(path)) is not None]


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
                print(f"   {sev_icon} [{flag.code}] {flag.path}:{flag.line}: {flag.message}")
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
