#!/usr/bin/env python3
"""
Checkpoint-first task archive CLI for multi-session AI agent workflows.

Manages task folders, living specs with synced metadata headers, iteration
logs, session indexes, self-contained verification evidence, cross-platform
link health checks, workspace diagnostics (doctor), search, and root
INDEX.md generation with built-in multilingual support (10 languages) and
config-driven localization overrides.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import stat
import string
import sys
import tempfile
from typing import Any
from urllib.parse import quote, unquote


# region Constants and Data Models

# Default archive root directory name relative to the workspace root
DEFAULT_ARCHIVE_ROOT = ".agent-archive"

# Subdirectory storing structured task folders
TASKS_DIR_NAME = "tasks"

# Root index file generated from task metadata
INDEX_FILE_NAME = "INDEX.md"

# Optional archive-level configuration file (stores default language and overrides)
CONFIG_FILE_NAME = "config.json"

# Per-task metadata file (single source of truth for indexing and sessions)
META_FILE_NAME = "meta.json"

# Living task specification and handoff document
TASK_DOC_NAME = "TASK.md"

# Iteration, review, and decision history document
CHANGELOG_DOC_NAME = "CHANGELOG.md"

# Rendered session index document
SESSIONS_DOC_NAME = "SESSIONS.md"

# Self-contained verification evidence directory
EVIDENCE_DIR_NAME = "evidence"

# Subdirectory for test reports, logs, and structured outputs
REPORTS_SUBDIR_NAME = "reports"

# Subdirectory for verification screenshots and visual comparisons
SCREENSHOTS_SUBDIR_NAME = "screenshots"

# Default idle-day threshold before marking an active task as stale
DEFAULT_STALE_DAYS = 7

# Default fallback language code when neither CLI nor archive config specifies one
DEFAULT_LANG = "en"

# Directory storing bundled external locale catalogs alongside scripts/
LOCALES_DIR = Path(__file__).resolve().parent.parent / "locales"

# Canonical built-in language codes shipped with this skill
BUILTIN_LANGS = ("en", "zh", "zh-tw", "ja", "ko", "es", "fr", "de", "pt", "ru")

# In-memory cache of loaded external locale JSON packs keyed by canonical code
_LOADED_BUILTIN_LOCALES: dict[str, dict[str, Any]] = {}

# Start marker protecting the auto-synced metadata header in TASK.md
TASK_HEADER_START = "<!-- task-archive:header:start -->"

# End marker protecting the auto-synced metadata header in TASK.md
TASK_HEADER_END = "<!-- task-archive:header:end -->"

# Start marker protecting the auto-rendered table in SESSIONS.md
SESSIONS_TABLE_START = "<!-- task-archive:sessions:start -->"

# End marker preserving manual notes appended below the table in SESSIONS.md
SESSIONS_TABLE_END = "<!-- task-archive:sessions:end -->"

# Start marker for managed cold-start recall rules in AGENTS.md / CLAUDE.md
RULES_BLOCK_START = "<!-- task-archive:rules:start -->"

# End marker for managed cold-start recall rules in AGENTS.md / CLAUDE.md
RULES_BLOCK_END = "<!-- task-archive:rules:end -->"

# Valid task lifecycle states
TASK_STATUSES = (
    "draft",
    "in_progress",
    "blocked",
    "done",
    "abandoned",
    "archived",
)

# Closed task lifecycle states where active sessions should normally be settled
CLOSED_TASK_STATUSES = frozenset({"done", "abandoned", "archived"})

# Valid session lifecycle states
SESSION_STATUSES = (
    "active",
    "done",
    "superseded",
    "abandoned",
)

# Active task states eligible for stale-day highlighting
STALE_CHECK_STATUSES = frozenset({"draft", "in_progress"})

# Lowercase file extensions automatically routed to evidence/screenshots/
IMAGE_EXTENSIONS = frozenset({
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".gif",
    ".bmp",
    ".svg",
})

# Windows reserved device names disallowed as cross-platform file or folder stems
WINDOWS_RESERVED_NAMES = frozenset({
    "CON",
    "PRN",
    "AUX",
    "NUL",
    "COM1",
    "COM2",
    "COM3",
    "COM4",
    "COM5",
    "COM6",
    "COM7",
    "COM8",
    "COM9",
    "LPT1",
    "LPT2",
    "LPT3",
    "LPT4",
    "LPT5",
    "LPT6",
    "LPT7",
    "LPT8",
    "LPT9",
})

# Regex rejecting unsafe cross-platform single-segment filename characters (including drive colon and control chars)
UNSAFE_FILENAME_CHARS_PATTERN = re.compile(r'[<>:"/\\|?*\x00-\x1f]')

# Regex stripping filesystem- and Markdown-unsafe characters from slugs and generated IDs
INVALID_SLUG_CHARS_PATTERN = re.compile(r'[<>:"/\\|?#%()\[\]*\x00-\x1f\s]+')

# Regex detecting CommonMark fenced code block opening delimiters (backtick info strings cannot contain backticks)
FENCE_OPEN_PATTERN = re.compile(r"^\s*(?:(`{3,})[^`]*$|(~{3,}).*$)")

# Regex detecting fenced code block closing delimiters (fence chars and optional whitespace only)
FENCE_CLOSE_PATTERN = re.compile(r"^\s*(`{3,}|~{3,})\s*$")

# Regex detecting standard UUID session IDs for Antigravity deep links
UUID_PATTERN = re.compile(
    r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\Z"
)

# Regex enforcing strict YYYY-MM-DD dates consistently across Python 3.8 and 3.11+
STRICT_ISO_DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}\Z")

# Regex detecting HTTP/HTTPS URLs so URL path segments like /tmp/ do not trigger local temp-path warnings
HTTP_URL_PATTERN = re.compile(r"https?://[^\s)>\"']+", re.IGNORECASE)

# Regex detecting URI schemes (http://, vscode://, obsidian://, etc.)
URI_SCHEME_PATTERN = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]*://")

# Regex detecting temporary directory paths that risk breaking after cleanup
TEMP_PATH_PATTERN = re.compile(
    r"(AppData[/\\]Local[/\\]Temp|%TEMP%|%TMP%|\$TMPDIR|/tmp/|/var/folders/)",
    re.IGNORECASE,
)

# Regex detecting bare Windows drive absolute paths in prose (including after CJK punctuation)
WINDOWS_ABS_PATH_PATTERN = re.compile(
    r"(?:^|[\s(`\"'：:（【「『，、；;])([A-Za-z]:[/\\][^\s)`\"'>）】」』，、；;。]+)"
)

# Regex detecting bare macOS/Linux user-home absolute paths in prose (including after CJK punctuation)
UNIX_HOME_PATH_PATTERN = re.compile(
    r"(?:^|[\s(`\"'：:（【「『，、；;])(/(?:Users|home)/[^\s)`\"'>）】」』，、；;。]+)"
)

# Built-in localization catalogs for generated Markdown documents and CLI messages
LOCALES: dict[str, dict[str, Any]] = {
    "en": {
        "task_status": {
            "draft": "Draft",
            "in_progress": "In Progress",
            "blocked": "Blocked",
            "done": "Done",
            "abandoned": "Abandoned",
            "archived": "Archived",
        },
        "session_status": {
            "active": "Active",
            "done": "Done",
            "superseded": "Superseded",
            "abandoned": "Abandoned",
        },
        "none": "None",
        "tbd": "TBD",
        "label_task_id": "Task ID",
        "label_status": "Status",
        "label_module": "Module",
        "label_refs": "References",
        "label_created": "Created",
        "label_updated": "Last Updated",
        "label_related_docs": "Related Docs",
        "link_changelog": "Changelog",
        "link_sessions": "Sessions",
        "link_task": "Task Spec",
        "task_default_summary": "Add background, goals, and acceptance criteria.",
        "sec_1_title": "1. Goals and Constraints",
        "sec_1_scope": "Scope",
        "sec_1_out_of_scope": "Out of Scope",
        "sec_1_acceptance": "Acceptance Criteria",
        "sec_2_title": "2. Context and Findings",
        "sec_2_facts": "Verified Facts",
        "sec_2_open": "Open Questions",
        "sec_3_title": "3. Detailed Plan",
        "sec_3_body": "Document actionable design, interfaces, edge cases, and trade-offs.",
        "sec_4_title": "4. Approvals and Execution Plan",
        "sec_4_approved": "Approved",
        "sec_4_pending": "Pending Approval",
        "sec_4_steps": "Steps and Stage Verification",
        "sec_5_title": "5. Progress and Verification",
        "sec_5_done": "Completed",
        "sec_5_in_progress": "In Progress",
        "sec_5_in_progress_default": "Task initialized",
        "sec_5_todo": "Next Up",
        "sec_5_evidence": "Verification Evidence",
        "sec_5_evidence_hint": "Store durable reports and screenshots under `evidence/` using relative links.",
        "sec_5_blockers": "Blockers and Ruled-Out Attempts",
        "sec_6_title": "6. Handoff Guide",
        "sec_6_next": "Immediate Next Action",
        "sec_6_commands": "Commands and Environment Notes",
        "changelog_title_suffix": "Iteration and Review Log",
        "changelog_intro": "Chronological record of plan revisions, review fixes, scope updates, and key decisions. Back to [{task_link}]({task_doc}).",
        "changelog_init_title": "Task Initialized",
        "changelog_init_default": "Initialized task archive folder.",
        "changelog_label_note": "Note",
        "changelog_label_changes": "Changes",
        "changelog_label_reason": "Reason and Decision",
        "changelog_label_refs": "References",
        "changelog_label_verification": "Verification",
        "sessions_title_suffix": "Session Index",
        "sessions_intro": "Tracks participating sessions and milestone summaries without duplicating raw transcripts. Back to [{task_link}]({task_doc}).",
        "sessions_headers": ("Last Updated", "Started", "Agent", "Session ID", "Status", "Summary"),
        "sessions_empty": "No sessions recorded yet",
        "session_init_default": "Initialized task archive",
        "index_title": "Task Archive Index",
        "index_subtitle": "Auto-generated by `task_archive.py index`. Reference date: {today} (stale threshold: {stale_days}d).",
        "index_totals": "**Total Tasks**: {total} (Active/Draft/Blocked: {active}, Done: {done}, Abandoned/Archived: {closed})",
        "index_sec_active": "Active, Draft, and Blocked",
        "index_sec_done": "Completed",
        "index_sec_closed": "Abandoned and Archived",
        "index_sec_other": "Other Standalone Artifacts",
        "index_sec_malformed": "Malformed Task Directories",
        "index_headers": ("Task", "Status", "Module", "Refs", "Updated", "Summary"),
        "index_stale_suffix": " (stale {days}d)",
        "kind_dir": "dir",
        "kind_file": "file",
        "err_missing_meta": "missing {meta_file}",
        "err_invalid_meta": "failed to parse {meta_file}: {error}",
        "warn_temp_path": "Temporary directory path detected; collect durable evidence into evidence/ using relative links.",
        "warn_file_uri": "file:// absolute URI detected; if this points to verification evidence, move it into evidence/ with a relative link.",
        "warn_broken_rel": "Relative link target does not exist.",
        "warn_backslash_rel": "Relative link uses backslashes; use forward slashes (/) for cross-platform Markdown compatibility.",
        "warn_abs_path": "Local absolute path detected; collect durable reports or screenshots into evidence/ using relative links.",
        "search_filename_hit": "Filename match: {path}",
        "search_label_module": "Module",
        "search_label_updated": "Updated",
        "doctor_stale_task": "Task has been idle in `{status}` for {days}d (last updated {updated_at}).",
        "doctor_lingering_session": "Closed task (`{status}`) still has {count} active session(s).",
        "doctor_id_mismatch": "meta.json id `{meta_id}` does not match folder name `{folder_name}`.",
        "doctor_invalid_date": "meta.json field `{field}` has invalid ISO date `{value}`.",
        "doctor_invalid_config": "config.json is invalid or unreadable: {error}",
        "doctor_date_order": "meta.json created_at ({created_at}) is later than updated_at ({updated_at}).",
        "doctor_invalid_field": "meta.json field `{field}` has invalid type or value.",
        "doctor_invalid_session": "meta.json session #{index} has missing session_id or unsupported status `{status}`.",
        "doctor_invalid_session_date": "meta.json session #{index} has invalid or reversed dates (started_at={started_at}, updated_at={updated_at}).",
        "doctor_missing_task_doc": "Missing required {task_doc} file.",
        "doctor_missing_header_anchors": "{task_doc} is missing paired metadata header anchors.",
        "doctor_invalid_task_dir": "Invalid task directory: {error}",
        "rules_line_1": "- Before debugging, refactoring, designing, or reviewing a module, check `{root}/INDEX.md` (or use the `task-archive` skill to search prior tasks) if `{root}/` exists, and verify notes against live code.",
        "rules_line_2": "- For multi-session, multi-stage, `/plan`, review-heavy work (including plans or walkthroughs written to client artifacts), or quick edits that snowball into multi-round changes, use the `task-archive` skill to save plans, decisions, and verification results to `{root}/` at each milestone.",
        "hook_header": "[task-archive] Archive detected at `{root_name}/` ({active} active/draft/blocked, {done} done, {closed} abandoned/archived).",
        "hook_open_tasks_heading": "Open tasks (active/draft/blocked):",
        "hook_updated_prefix": "updated {date}",
        "hook_more_tasks": "- ({remaining} more in `{root_name}/INDEX.md`)",
        "hook_malformed_notice": "Malformed task directories ({count}): {dirs} (run `task_archive.py doctor` to inspect).",
        "hook_footer": "Before debugging, editing, or reviewing a related module, check `{root_name}/INDEX.md` or use the `task-archive` skill to search prior notes; create or update a task archive at each milestone for `/plan`, multi-stage, or review-heavy work.",
    },
}


@dataclass(frozen=True)
class LinkIssue:
    """
    Represents a single link health risk found inside a task document.
    """

    # Document filename relative to the task directory
    doc_name: str

    # 1-based line number containing the risk
    line_no: int

    # Risk category (temp_path / broken_relative / backslash_relative / external_absolute / unreadable_doc)
    kind: str

    # Raw matched path or link destination
    target: str

    # Localized guidance message for maintainers
    message: str


@dataclass(frozen=True)
class SearchHit:
    """
    Represents one matching snippet returned by task search.
    """

    # Source relative to the task directory, or meta.json:<field>
    source: str

    # 1-based line number (0 for metadata or filename-only matches)
    line_no: int

    # Single-line matching text snippet
    snippet: str


@dataclass(frozen=True)
class TaskSearchResult:
    """
    Aggregates search matches and ranking weight for one task.
    """

    # Loaded task metadata dictionary
    meta: dict[str, Any]

    # Resolved task directory path
    task_dir: Path

    # Ranking priority (3=metadata, 2=core docs, 1=legacy docs, 0=filter only)
    priority: int

    # Top snippets collected for display
    hits: list[SearchHit]


@dataclass(frozen=True)
class DoctorFinding:
    """
    Represents a single diagnostic finding emitted by the doctor subcommand.
    """

    # Finding category (invalid_config / malformed_meta / malformed_doc / link_issue / stale_task / lingering_session)
    category: str

    # Task directory name or identifier
    task_id: str

    # Human-readable diagnostic description
    detail: str


# endregion


# region Logging, Localization, and General Utilities


def log_error(func_name: str, message: str, **fields: Any) -> None:
    """
    Writes a structured English error message to standard error.

    :param func_name: Function name emitting the diagnostic
    :param message: English sentence ending with punctuation
    :param fields: Optional key-value context fields
    """

    parts: list[str] = []
    for key, value in fields.items():
        if isinstance(value, str):
            parts.append(f'{key}: "{value}"')
        else:
            parts.append(f"{key}: {value}")

    suffix = ""
    if parts:
        suffix = " " + ", ".join(parts)

    sys.stderr.write(f"[task-archive] {func_name}() > {message}{suffix}\n")


def normalize_lang_code(raw_lang: str | None) -> str:
    """
    Normalizes user-provided language tags to a canonical built-in or BCP-47 base code.

    Distinguishes Traditional Chinese (zh-tw / zh-hk / zh-mo / zh-hant) from Simplified
    Chinese (zh / zh-cn / zh-sg / zh-hans) and resolves common aliases for built-in locales.

    :param raw_lang: Raw language tag such as zh-CN, zh-TW, en-US, ja-JP, pt-BR, or None
    :returns: Canonical lowercase language code
    """

    if raw_lang is None:
        return ""

    cleaned = raw_lang.strip().lower().replace("_", "-")
    if not cleaned or not re.fullmatch(r"[a-z0-9-]+", cleaned):
        return ""

    # Traditional Chinese tags map to zh-tw
    if (
        cleaned in ("zh-tw", "zh-hk", "zh-mo", "zh-hant", "traditional-chinese", "cht") or
        cleaned.startswith("zh-hant-")
    ):
        return "zh-tw"

    # Simplified Chinese tags map to zh
    if cleaned in ("chinese", "zh", "chs") or cleaned.startswith("zh-"):
        return "zh"

    # Common language name and country-code aliases
    alias_map = {
        "english": "en",
        "japanese": "ja",
        "jp": "ja",
        "korean": "ko",
        "kr": "ko",
        "spanish": "es",
        "french": "fr",
        "german": "de",
        "portuguese": "pt",
        "russian": "ru",
    }
    if cleaned in alias_map:
        return alias_map[cleaned]

    base = cleaned.split("-", 1)[0]
    return alias_map.get(base, base)


def load_archive_config(archive_root: Path) -> dict[str, Any]:
    """
    Loads optional archive-level configuration from config.json.

    :param archive_root: Resolved archive root directory
    :returns: Configuration dictionary (empty when config.json does not exist)
    """

    config_path = archive_root / CONFIG_FILE_NAME
    if not config_path.is_file():
        return {}

    try:
        with config_path.open("r", encoding="utf-8-sig") as handle:
            data = json.load(handle)
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        return {}

    if not isinstance(data, dict):
        return {}

    return data


def write_utf8_lf(file_path: Path, content: str) -> None:
    """
    Atomically writes UTF-8 text using LF line endings in a way compatible with Python 3.8+.

    :param file_path: Destination file path
    :param content: Text content to write
    """

    write_utf8_with_newline(file_path, content, "\n", bom=False)


def detect_file_newline(file_path: Path) -> str:
    """
    Detects whether an existing text file uses CRLF or LF line endings.

    :param file_path: Existing or target file path
    :returns: "\\r\\n" if the existing file contains CRLF, otherwise "\\n"
    """

    if not file_path.is_file():
        return "\n"

    raw = file_path.read_bytes()
    if b"\r\n" in raw:
        return "\r\n"

    return "\n"


def detect_file_bom(file_path: Path) -> bool:
    """
    Detects whether an existing text file starts with a UTF-8 byte order mark (BOM).

    :param file_path: Existing or target file path
    :returns: True when the file exists and starts with UTF-8 BOM bytes
    """

    if not file_path.is_file():
        return False

    return file_path.read_bytes().startswith(b"\xef\xbb\xbf")


def write_utf8_with_newline(
    file_path: Path,
    content: str,
    newline: str,
    bom: bool = False,
) -> None:
    """
    Atomically writes UTF-8 text using a specified line ending style (LF or CRLF) and optional BOM.

    Writes to a sibling temporary file and replaces the destination via os.replace so interrupted
    writes do not leave truncated or zero-byte archive documents on disk.

    :param file_path: Destination file path
    :param content: Normalized LF text content to write
    :param newline: Target line ending string ("\\n" or "\\r\\n")
    :param bom: When True, preserves a leading UTF-8 BOM
    """

    normalized = content.replace("\r\n", "\n")
    encoding = "utf-8-sig" if bom else "utf-8"
    tmp_path: Path | None = None
    target_mode: int | None = None
    if os.name != "nt":
        try:
            target_mode = file_path.stat().st_mode & 0o7777
        except OSError:
            current_umask = os.umask(0o022)
            os.umask(current_umask)
            target_mode = 0o666 & ~current_umask

    # Write into a sibling temp file and swap atomically to avoid partial files on abrupt exit
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding=encoding,
            newline=newline,
            dir=str(file_path.parent),
            prefix=f".{file_path.name}.",
            suffix=".tmp",
            delete=False,
        ) as handle:
            tmp_path = Path(handle.name)
            handle.write(normalized)
            handle.flush()

        if target_mode is not None:
            os.chmod(tmp_path, target_mode)

        os.replace(tmp_path, file_path)
    except BaseException:
        if tmp_path is not None:
            try:
                tmp_path.unlink()
            except OSError:
                pass

        raise


def encode_markdown_link_path(rel_posix: str) -> str:
    """
    Percent-encodes a POSIX relative path for safe use as a Markdown link target.

    :param rel_posix: Relative POSIX path (using forward slashes)
    :returns: URL-encoded Markdown link destination preserving path separators
    """

    return quote(rel_posix, safe="/-_.~")


def save_archive_config(archive_root: Path, config: dict[str, Any]) -> None:
    """
    Persists archive-level configuration to config.json in UTF-8 format.

    :param archive_root: Resolved archive root directory
    :param config: Configuration dictionary to persist
    """

    archive_root.mkdir(parents=True, exist_ok=True)
    config_path = archive_root / CONFIG_FILE_NAME
    serialized = json.dumps(config, ensure_ascii=False, indent=2) + "\n"
    write_utf8_lf(config_path, serialized)


def validate_cli_lang(cli_lang: str | None) -> str:
    """
    Validates and normalizes an explicit CLI --lang option.

    Returns an empty string when cli_lang is omitted or whitespace-only, and raises ValueError
    when a non-empty value contains invalid characters.

    :param cli_lang: Raw --lang argument value
    :returns: Normalized canonical language code, or empty string when omitted
    """

    if cli_lang is None or not cli_lang.strip():
        return ""

    normalized = normalize_lang_code(cli_lang)
    if not normalized:
        raise ValueError(
            f"Invalid --lang value: {cli_lang!r}. Use letters, digits, and hyphens (for example en, zh, zh-TW, ja)."
        )

    return normalized


def resolve_effective_lang(
    archive_root: Path,
    cli_lang: str | None = None,
    task_meta: dict[str, Any] | None = None,
) -> str:
    """
    Resolves the active language code using CLI > task meta > archive config > default.

    :param archive_root: Resolved archive root directory
    :param cli_lang: Explicit language passed via CLI
    :param task_meta: Optional loaded task metadata dictionary
    :returns: Canonical language code
    """

    normalized_cli = validate_cli_lang(cli_lang)
    if normalized_cli:
        return normalized_cli

    if task_meta is not None:
        raw_task_lang = task_meta.get("lang")
        if isinstance(raw_task_lang, str):
            normalized_task = normalize_lang_code(raw_task_lang)
            if normalized_task:
                return normalized_task

    config = load_archive_config(archive_root)
    raw_cfg_lang = config.get("lang")
    if isinstance(raw_cfg_lang, str):
        normalized_cfg = normalize_lang_code(raw_cfg_lang)
        if normalized_cfg:
            return normalized_cfg

    return DEFAULT_LANG


def resolve_effective_stale_days(archive_root: Path, cli_stale_days: int | None) -> int:
    """
    Resolves and validates the active stale-day threshold from CLI or archive config.json.

    :param archive_root: Resolved archive root directory
    :param cli_stale_days: Optional explicit CLI threshold (must be >= 0)
    :returns: Non-negative integer day threshold
    """

    if cli_stale_days is not None:
        if cli_stale_days < 0:
            raise ValueError(f"--stale-days must be a non-negative integer, got {cli_stale_days}.")

        return cli_stale_days

    config = load_archive_config(archive_root)
    cfg_stale = config.get("stale_days", DEFAULT_STALE_DAYS)
    if isinstance(cfg_stale, int) and not isinstance(cfg_stale, bool) and cfg_stale >= 0:
        return cfg_stale

    return DEFAULT_STALE_DAYS


def validate_locale_override_template(
    base_template: str,
    candidate: str,
    formatter: string.Formatter | None = None,
) -> bool:
    """
    Validates that a candidate localized template introduces no unknown fields, format specs, or conversions.

    :param base_template: Canonical English template string from LOCALES["en"]
    :param candidate: Candidate localized override string
    :param formatter: Optional reusable string.Formatter instance
    :returns: True when candidate is safe to format with the base template's keyword arguments
    """

    fmt = formatter or string.Formatter()
    base_fields = {
        fname
        for _, fname, _, _ in fmt.parse(base_template)
        if fname is not None
    }
    try:
        parsed_override = list(fmt.parse(candidate))
    except ValueError:
        return False

    for _, fname, format_spec, conversion in parsed_override:
        if fname is None:
            continue

        if fname not in base_fields or format_spec != "" or conversion is not None:
            return False

    return True


def merge_locale_overlay(
    merged: dict[str, Any],
    base: dict[str, Any],
    overlay: dict[str, Any],
) -> None:
    """
    Merges validated localized strings from an overlay dictionary onto a base catalog.

    Enforces value types, 6-column table headers, and safe format placeholders so malformed
    locale packs or user overrides cannot break rendering.

    :param merged: Target mutable catalog dictionary
    :param base: Canonical base schema dictionary (LOCALES["en"])
    :param overlay: Candidate locale overrides dictionary
    """

    formatter = string.Formatter()
    for key, value in overlay.items():
        if key in ("task_status", "session_status"):
            if isinstance(value, dict):
                for status_k, status_v in value.items():
                    if isinstance(status_k, str) and isinstance(status_v, str) and status_k in base[key]:
                        merged[key][status_k] = status_v
        elif key in ("index_headers", "sessions_headers"):
            if (
                isinstance(value, (list, tuple)) and
                len(value) == 6 and
                all(isinstance(col, str) for col in value)
            ):
                merged[key] = tuple(value)
        elif key in base and isinstance(base[key], str) and isinstance(value, str):
            # Reject custom templates that introduce unknown fields, format specs, or conversions
            if validate_locale_override_template(base[key], value, formatter=formatter):
                merged[key] = value


def load_builtin_locale(lang: str) -> dict[str, Any]:
    """
    Loads a built-in locale catalog from locales/<lang>.json merged over the English base.

    Falls back cleanly to English when the locale file does not exist or cannot be parsed.

    :param lang: Canonical language code
    :returns: Fresh mutable localization dictionary
    """

    base = LOCALES[DEFAULT_LANG]
    if lang == DEFAULT_LANG:
        copy_en: dict[str, Any] = dict(base)
        copy_en["task_status"] = dict(base["task_status"])
        copy_en["session_status"] = dict(base["session_status"])
        return copy_en

    cached = _LOADED_BUILTIN_LOCALES.get(lang)
    if cached is None:
        resolved: dict[str, Any] = dict(base)
        resolved["task_status"] = dict(base["task_status"])
        resolved["session_status"] = dict(base["session_status"])

        # Only attempt external lookup for safe single-segment locale filenames
        if re.fullmatch(r"[a-z0-9-]+", lang):
            locale_file = LOCALES_DIR / f"{lang}.json"
            if locale_file.is_file():
                try:
                    with locale_file.open("r", encoding="utf-8") as handle:
                        raw_pack = json.load(handle)
                except (OSError, json.JSONDecodeError):
                    raw_pack = None

                if isinstance(raw_pack, dict):
                    merge_locale_overlay(resolved, base, raw_pack)

        _LOADED_BUILTIN_LOCALES[lang] = resolved
        cached = resolved

    result: dict[str, Any] = dict(cached)
    result["task_status"] = dict(cached["task_status"])
    result["session_status"] = dict(cached["session_status"])
    return result


def get_locale_strings(archive_root: Path, lang: str) -> dict[str, Any]:
    """
    Returns the localized string catalog with optional config.json overrides merged in.

    :param archive_root: Resolved archive root directory
    :param lang: Canonical language code
    :returns: Localization dictionary for document rendering
    """

    base = LOCALES[DEFAULT_LANG]
    merged = load_builtin_locale(lang)

    # Merge optional user-defined overrides from config.json["overrides"] with normalized key matching
    config = load_archive_config(archive_root)
    overrides_map = config.get("overrides")
    if isinstance(overrides_map, dict):
        # Apply alias/case-variant keys first (for example zh-TW or pt-BR)
        for raw_key, candidate in overrides_map.items():
            if isinstance(raw_key, str) and raw_key != lang and normalize_lang_code(raw_key) == lang:
                if isinstance(candidate, dict):
                    merge_locale_overlay(merged, base, candidate)

        # Apply exact canonical key last so it takes highest precedence
        exact_overrides = overrides_map.get(lang)
        if isinstance(exact_overrides, dict):
            merge_locale_overlay(merged, base, exact_overrides)

    return merged


def parse_strict_iso_date(raw_value: Any) -> date:
    """
    Parses a strict YYYY-MM-DD calendar date consistently across Python 3.8 through 3.13+.

    Rejects compact YYYYMMDD or ISO week dates accepted by Python 3.11+ date.fromisoformat().

    :param raw_value: Candidate date value
    :returns: Parsed date object
    """

    if not isinstance(raw_value, str):
        raise ValueError(f"Expected YYYY-MM-DD date string, got {type(raw_value).__name__}.")

    cleaned = raw_value.strip()
    if STRICT_ISO_DATE_PATTERN.match(cleaned) is None:
        raise ValueError(f"Invalid YYYY-MM-DD date format: {raw_value!r}")

    return date.fromisoformat(cleaned)


def parse_iso_date(raw_date: str | None) -> str:
    """
    Validates and returns a YYYY-MM-DD date string.

    :param raw_date: External date string, defaulting to local today when omitted
    :returns: Valid ISO date string
    """

    if raw_date is None or raw_date.strip() == "":
        return date.today().isoformat()

    parsed = parse_strict_iso_date(raw_date)
    return parsed.isoformat()


def sanitize_slug(raw_slug: str) -> str:
    """
    Sanitizes a topic slug into a cross-platform directory name segment.

    :param raw_slug: Raw topic slug
    :returns: Cleaned safe slug segment
    """

    cleaned = INVALID_SLUG_CHARS_PATTERN.sub("-", raw_slug.strip())
    cleaned = re.sub(r"-{2,}", "-", cleaned).strip("-._")
    if not cleaned:
        raise ValueError("Slug becomes empty after sanitization.")

    return cleaned


def generate_session_id(agent: str, date_iso: str) -> str:
    """
    Generates a stable, human-readable fallback session ID when the host platform provides none.

    :param agent: Agent platform name
    :param date_iso: ISO date string (YYYY-MM-DD)
    :returns: Generated identifier in the form YYYYMMDD-<agent>-<6hex>
    """

    compact_date = date_iso.replace("-", "")
    cleaned_agent = re.sub(r"[^a-z0-9]+", "-", agent.strip().lower()).strip("-")
    if not cleaned_agent:
        cleaned_agent = "session"

    suffix = secrets.token_hex(3)
    return f"{compact_date}-{cleaned_agent}-{suffix}"


def parse_multi_values(items: list[str] | None) -> list[str]:
    """
    Expands repeatable and comma-separated CLI values while preserving unique order.

    :param items: Raw CLI argument list
    :returns: Deduplicated list of trimmed non-empty strings
    """

    result: list[str] = []
    seen: set[str] = set()
    if not items:
        return result

    for entry in items:
        for token in entry.split(","):
            value = collapse_single_line(token)
            if value and value not in seen:
                seen.add(value)
                result.append(value)

    return result


def normalize_refs(raw_refs: Any) -> list[str]:
    """
    Normalizes task references into a flat unique string list.

    Ignores None, booleans, and nested container entries so malformed metadata cannot inject
    literal "None" or serialized dict/list noise.

    :param raw_refs: Raw refs field loaded from meta.json (list or legacy mapping)
    :returns: Deduplicated list of reference strings such as PR#42 or JIRA-123
    """

    normalized: list[str] = []
    seen: set[str] = set()

    if isinstance(raw_refs, list):
        for item in raw_refs:
            if item is None or isinstance(item, (bool, dict, list)):
                continue

            text = collapse_single_line(str(item))
            if text and text not in seen:
                seen.add(text)
                normalized.append(text)
    elif isinstance(raw_refs, dict):
        # Smoothly expand legacy keyed reference maps into prefixed strings
        for prefix, values in raw_refs.items():
            if not isinstance(values, list):
                continue

            prefix_upper = collapse_single_line(str(prefix)).upper()
            for item in values:
                if item is None or isinstance(item, (bool, dict, list)):
                    continue

                text = collapse_single_line(str(item))
                if not text:
                    continue

                labeled = f"{prefix_upper}:{text}" if prefix_upper else text
                if labeled not in seen:
                    seen.add(labeled)
                    normalized.append(labeled)

    return normalized


def merge_unique_strings(existing: list[str], additions: list[str]) -> list[str]:
    """
    Appends unseen items from additions into existing while preserving order.

    :param existing: Current string list
    :param additions: New string items to append
    :returns: Merged unique list
    """

    merged = list(existing)
    seen = set(existing)
    for item in additions:
        if item not in seen:
            seen.add(item)
            merged.append(item)

    return merged


def collapse_single_line(text: str) -> str:
    """
    Collapses embedded line breaks into single spaces for headings and inline fields.

    :param text: Raw text that may contain newlines
    :returns: Single-line trimmed text
    """

    return " ".join(text.splitlines()).strip()


def escape_markdown_cell(text: str) -> str:
    """
    Escapes line breaks, trailing backslashes before pipes, and pipe characters for GFM table cells.

    :param text: Raw cell text
    :returns: Single-line escaped cell text
    """

    collapsed = collapse_single_line(text)
    return re.sub(r"(\\*)\|", lambda match: (match.group(1) * 2) + r"\|", collapsed)


def escape_markdown_link_label(label: str) -> str:
    """
    Escapes square brackets and backslashes so link labels remain valid CommonMark.

    :param label: Raw visible link label text
    :returns: Escaped Markdown link label
    """

    escaped = label.replace("\\", "\\\\")
    return escaped.replace("[", "\\[").replace("]", "\\]")


def validate_safe_single_segment(raw_name: str, label: str) -> str:
    """
    Validates that a filename or folder identifier is a safe, cross-platform single path segment.

    Rejects empty strings, path separators, drive/ADS colons, control or wildcard characters,
    dot segments, trailing dots, and Windows reserved device names.

    :param raw_name: Candidate filename or folder ID
    :param label: Human-readable field label for error diagnostics
    :returns: Trimmed validated segment name
    """

    cleaned = raw_name.strip()
    if not cleaned:
        raise ValueError(f"Invalid {label}: cannot be empty or whitespace.")

    if cleaned in (".", ".."):
        raise ValueError(f"Invalid {label}: {cleaned}")

    if UNSAFE_FILENAME_CHARS_PATTERN.search(cleaned) is not None:
        raise ValueError(f"Invalid {label}: contains unsupported path characters ({cleaned})")

    if cleaned.endswith("."):
        raise ValueError(f"Invalid {label}: cannot end with a dot ({cleaned})")

    stem = cleaned.split(".", 1)[0].upper()
    if stem in WINDOWS_RESERVED_NAMES:
        raise ValueError(f"Invalid {label}: uses Windows reserved name ({cleaned})")

    return cleaned


def compute_file_sha256(file_path: Path) -> str:
    """
    Computes the lowercase SHA-256 hex digest of a file.

    :param file_path: Target file path
    :returns: 64-character lowercase SHA-256 hex string
    """

    hasher = hashlib.sha256()
    with file_path.open("rb") as handle:
        while True:
            chunk = handle.read(65536)
            if not chunk:
                break

            hasher.update(chunk)

    return hasher.hexdigest()


# endregion


# region Path Resolution and Metadata Persistence


def resolve_archive_root(raw_root: str) -> Path:
    """
    Resolves the archive root directory to an absolute path.

    :param raw_root: Raw archive root path from CLI
    :returns: Resolved absolute Path
    """

    return Path(raw_root).expanduser().resolve()


def resolve_task_dir(archive_root: Path, task_id: str) -> Path:
    """
    Locates and validates an existing task directory by task ID.

    :param archive_root: Resolved archive root directory
    :param task_id: Task folder name (for example 20261204_my-task)
    :returns: Validated task directory Path
    """

    safe_id = validate_safe_single_segment(task_id, "task id")
    tasks_root = (archive_root / TASKS_DIR_NAME).resolve()
    task_dir = (tasks_root / safe_id).resolve()
    if task_dir.parent != tasks_root:
        raise ValueError(f"Invalid task id escapes tasks directory: {task_id}")

    if not task_dir.is_dir():
        raise FileNotFoundError(f"Task directory not found: {task_dir}")

    meta_path = task_dir / META_FILE_NAME
    if not meta_path.is_file():
        raise FileNotFoundError(f"Task metadata not found: {meta_path}")

    return task_dir


def load_meta(task_dir: Path) -> dict[str, Any]:
    """
    Loads and normalizes meta.json from a task directory.

    :param task_dir: Task directory path
    :returns: Normalized metadata dictionary
    """

    meta_path = task_dir / META_FILE_NAME
    with meta_path.open("r", encoding="utf-8-sig") as handle:
        data = json.load(handle)

    if not isinstance(data, dict):
        raise ValueError(f"Invalid metadata format in {meta_path}")

    # Validate required string fields and lifecycle status so malformed meta.json fails early
    for required_field in ("id", "title", "status", "created_at", "updated_at"):
        field_val = data.get(required_field)
        if not isinstance(field_val, str) or not field_val.strip():
            raise ValueError(f"Missing or invalid required field '{required_field}' in {meta_path}")

    if data["status"] not in TASK_STATUSES:
        raise ValueError(f"Unsupported task status '{data['status']}' in {meta_path}")

    data["refs"] = normalize_refs(data.get("refs"))
    raw_tags = data.get("tags")
    if isinstance(raw_tags, list):
        clean_tags: list[str] = []
        seen_tags: set[str] = set()
        for item in raw_tags:
            if item is None or isinstance(item, (bool, dict, list)):
                continue

            tag_text = collapse_single_line(str(item))
            if tag_text and tag_text not in seen_tags:
                seen_tags.add(tag_text)
                clean_tags.append(tag_text)

        data["tags"] = clean_tags
    else:
        data["tags"] = []

    raw_sessions = data.get("sessions")
    if raw_sessions is None:
        data["sessions"] = []
    elif not isinstance(raw_sessions, list) or not all(isinstance(entry, dict) for entry in raw_sessions):
        raise ValueError(f"Invalid 'sessions' list in {meta_path}: every entry must be an object")

    return data


def save_meta(task_dir: Path, meta: dict[str, Any]) -> None:
    """
    Persists task metadata to meta.json in UTF-8 format with LF newlines.

    :param task_dir: Task directory path
    :param meta: Metadata dictionary to write
    """

    meta_path = task_dir / META_FILE_NAME
    serialized = json.dumps(meta, ensure_ascii=False, indent=2) + "\n"
    write_utf8_lf(meta_path, serialized)


# endregion


# region Document Rendering and Core Mutation Helpers


def build_task_header_block(meta: dict[str, Any], loc: dict[str, Any]) -> str:
    """
    Renders the auto-synced metadata header block delimited by anchor comments in TASK.md.

    :param meta: Task metadata dictionary
    :param loc: Resolved localization string catalog
    :returns: Multi-line Markdown header block including start and end markers
    """

    status_key = collapse_single_line(str(meta["status"]))
    status_label = collapse_single_line(str(loc["task_status"].get(status_key, status_key)))
    module_text = collapse_single_line(str(meta.get("module") or "")) or loc["tbd"]
    refs_list = [collapse_single_line(item) for item in normalize_refs(meta.get("refs")) if collapse_single_line(item)]
    refs_text = ", ".join(refs_list) if refs_list else loc["none"]
    task_id = collapse_single_line(str(meta["id"]))
    created_at = collapse_single_line(str(meta["created_at"]))
    updated_at = collapse_single_line(str(meta["updated_at"]))

    lines = [
        TASK_HEADER_START,
        f"- **{loc['label_task_id']}**: `{task_id}`",
        f"- **{loc['label_status']}**: {status_label} (`{status_key}`)",
        f"- **{loc['label_module']}**: {module_text}",
        f"- **{loc['label_refs']}**: {refs_text}",
        f"- **{loc['label_created']}**: {created_at}",
        f"- **{loc['label_updated']}**: {updated_at}",
        f"- **{loc['label_related_docs']}**: [{loc['link_changelog']}]({CHANGELOG_DOC_NAME}) | [{loc['link_sessions']}]({SESSIONS_DOC_NAME})",
        TASK_HEADER_END,
    ]
    return "\n".join(lines)


def find_marker_span(
    text: str,
    marker: str,
    start_pos: int = 0,
    skip_fences: bool = False,
) -> tuple[int, int] | None:
    """
    Locates a standalone HTML comment marker line in text starting at or after start_pos.

    Matches only lines containing optional horizontal whitespace around marker so inline marker
    text inside summaries or table cells cannot hijack anchor replacement.

    :param text: Full document text
    :param marker: Exact HTML comment marker string
    :param start_pos: Character offset at which to begin searching
    :param skip_fences: When True, ignores marker lines appearing inside fenced code blocks
    :returns: Tuple of (line_start_offset, marker_end_offset_excluding_newline), or None
    """

    in_fence = False
    fence_char = ""
    fence_len = 0
    offset = 0

    for raw_line in text.splitlines(keepends=True):
        line_len = len(raw_line)
        content = raw_line.rstrip("\r\n")
        line_start = offset
        offset += line_len

        if skip_fences:
            if not in_fence:
                open_match = FENCE_OPEN_PATTERN.match(content)
                if open_match is not None:
                    fence_marker = open_match.group(1) or open_match.group(2)
                    in_fence = True
                    fence_char = fence_marker[0]
                    fence_len = len(fence_marker)
                    continue
            else:
                close_match = FENCE_CLOSE_PATTERN.match(content)
                if close_match is not None:
                    fence_marker = close_match.group(1)
                    if fence_marker[0] == fence_char and len(fence_marker) >= fence_len:
                        in_fence = False
                        fence_char = ""
                        fence_len = 0

                continue

        if line_start < start_pos:
            continue

        if content.strip() == marker:
            return (line_start, line_start + len(content))

    return None


def sync_task_header(task_dir: Path, meta: dict[str, Any], loc: dict[str, Any]) -> bool:
    """
    Refreshes the anchored metadata header inside TASK.md without modifying body sections.

    :param task_dir: Task directory path
    :param meta: Latest task metadata dictionary
    :param loc: Resolved localization string catalog
    :returns: True if an anchored header block was updated, False otherwise
    """

    task_md_path = task_dir / TASK_DOC_NAME
    if not task_md_path.is_file():
        return False

    existing_newline = detect_file_newline(task_md_path)
    existing_bom = detect_file_bom(task_md_path)
    existing = task_md_path.read_text(encoding="utf-8-sig")
    start_span = find_marker_span(existing, TASK_HEADER_START, skip_fences=True)
    end_span = (
        find_marker_span(existing, TASK_HEADER_END, start_pos=start_span[1], skip_fences=True)
        if start_span is not None
        else None
    )
    if start_span is None or end_span is None:
        return False

    new_block = build_task_header_block(meta, loc)
    updated = (
        existing[: start_span[0]]
        + new_block
        + existing[end_span[1] :]
    )
    if updated != existing:
        write_utf8_with_newline(task_md_path, updated, existing_newline, bom=existing_bom)

    return True


def build_task_markdown(meta: dict[str, Any], loc: dict[str, Any]) -> str:
    """
    Renders the initial 6-section handoff-ready TASK.md template with synced header anchors.

    :param meta: Task metadata dictionary
    :param loc: Resolved localization string catalog
    :returns: Initial TASK.md content
    """

    title = collapse_single_line(str(meta["title"]))
    summary_text = collapse_single_line(str(meta.get("summary") or "")) or loc["task_default_summary"]
    tbd = loc["tbd"]
    none_text = loc["none"]

    lines = [
        f"# {title}",
        "",
        build_task_header_block(meta, loc),
        "",
        f"## {loc['sec_1_title']}",
        "",
        summary_text,
        "",
        f"- **{loc['sec_1_scope']}**: {tbd}",
        f"- **{loc['sec_1_out_of_scope']}**: {tbd}",
        f"- **{loc['sec_1_acceptance']}**: {tbd}",
        "",
        f"## {loc['sec_2_title']}",
        "",
        f"- **{loc['sec_2_facts']}**: {tbd}",
        f"- **{loc['sec_2_open']}**: {tbd}",
        "",
        f"## {loc['sec_3_title']}",
        "",
        loc["sec_3_body"],
        "",
        f"## {loc['sec_4_title']}",
        "",
        f"- **{loc['sec_4_approved']}**: {none_text}",
        f"- **{loc['sec_4_pending']}**: {tbd}",
        f"- **{loc['sec_4_steps']}**: {tbd}",
        "",
        f"## {loc['sec_5_title']}",
        "",
        f"- **{loc['sec_5_done']}**: {none_text}",
        f"- **{loc['sec_5_in_progress']}**: {loc['sec_5_in_progress_default']}",
        f"- **{loc['sec_5_todo']}**: {tbd}",
        f"- **{loc['sec_5_evidence']}**: {loc['sec_5_evidence_hint']}",
        f"- **{loc['sec_5_blockers']}**: {none_text}",
        "",
        f"## {loc['sec_6_title']}",
        "",
        f"- **{loc['sec_6_next']}**: {tbd}",
        f"- **{loc['sec_6_commands']}**: {tbd}",
        "",
    ]
    return "\n".join(lines)


def build_initial_changelog(meta: dict[str, Any], loc: dict[str, Any]) -> str:
    """
    Renders the initial CHANGELOG.md skeleton.

    :param meta: Task metadata dictionary
    :param loc: Resolved localization string catalog
    :returns: Initial CHANGELOG.md content
    """

    intro = loc["changelog_intro"].format(
        task_link=loc["link_task"],
        task_doc=TASK_DOC_NAME,
    )
    title_text = collapse_single_line(str(meta["title"]))
    init_note = collapse_single_line(str(meta.get("summary") or "")) or loc["changelog_init_default"]
    lines = [
        f"# {title_text} - {loc['changelog_title_suffix']}",
        "",
        intro,
        "",
        f"## {collapse_single_line(str(meta['created_at']))} - {loc['changelog_init_title']}",
        "",
        f"- **{loc['changelog_label_note']}**: {init_note}",
        "",
    ]
    return "\n".join(lines)


def append_changelog_entry(
    task_dir: Path,
    meta: dict[str, Any],
    loc: dict[str, Any],
    current_date: str,
    title: str,
    summary: str,
    reason: str = "",
    verification: str = "",
    new_refs: list[str] | None = None,
) -> Path:
    """
    Appends a structured iteration or review record to CHANGELOG.md.

    :param task_dir: Task directory path
    :param meta: Task metadata dictionary
    :param loc: Resolved localization string catalog
    :param current_date: ISO date string for the entry heading
    :param title: Iteration or review heading title
    :param summary: Summary of changes made
    :param reason: Optional reason and decision rationale
    :param verification: Optional verification status note
    :param new_refs: Optional list of newly added references for this entry
    :returns: Path to CHANGELOG.md
    """

    safe_title = collapse_single_line(title)
    safe_summary = collapse_single_line(summary)
    safe_reason = collapse_single_line(reason)
    safe_verification = collapse_single_line(verification)
    safe_refs = [collapse_single_line(item) for item in (new_refs or []) if collapse_single_line(item)]

    entry_lines = [
        f"## {current_date} - {safe_title}",
        "",
        f"- **{loc['changelog_label_changes']}**: {safe_summary}",
    ]
    if safe_reason:
        entry_lines.append(f"- **{loc['changelog_label_reason']}**: {safe_reason}")

    if safe_refs:
        entry_lines.append(f"- **{loc['changelog_label_refs']}**: {', '.join(safe_refs)}")

    if safe_verification:
        entry_lines.append(
            f"- **{loc['changelog_label_verification']}**: {safe_verification}"
        )

    entry_lines.append("")

    changelog_path = task_dir / CHANGELOG_DOC_NAME
    existing_newline = detect_file_newline(changelog_path)
    existing_bom = detect_file_bom(changelog_path)
    existing_raw = changelog_path.read_text(encoding="utf-8-sig") if changelog_path.is_file() else ""
    if existing_raw.strip():
        existing = existing_raw.rstrip() + "\n\n"
    else:
        existing = build_initial_changelog(meta, loc).rstrip() + "\n\n"

    write_utf8_with_newline(
        changelog_path,
        existing + "\n".join(entry_lines),
        existing_newline,
        bom=existing_bom,
    )
    return changelog_path


def format_session_id_cell(agent: str, session_id: str) -> str:
    """
    Formats a session ID cell, linking Antigravity UUIDs via conversation:// URI.

    :param agent: Agent platform name
    :param session_id: Unique session identifier
    :returns: Formatted Markdown table cell
    """

    clean_id = collapse_single_line(session_id)
    safe_id = escape_markdown_cell(clean_id)
    is_agy = "antigravity" in agent.lower() or agent.lower() == "agy"
    if is_agy and UUID_PATTERN.match(clean_id):
        short_id = clean_id[:8]
        return f"[`{short_id}`](conversation://{clean_id})"

    # Choose a backtick fence strictly longer than any run inside safe_id per CommonMark
    backtick_runs = re.findall(r"`+", safe_id)
    max_run = max((len(run) for run in backtick_runs), default=0)
    fence = "`" * (max_run + 1)
    if safe_id.startswith("`") or safe_id.endswith("`") or (safe_id.startswith(" ") and safe_id.endswith(" ")):
        return f"{fence} {safe_id} {fence}"

    return f"{fence}{safe_id}{fence}"


def resolve_monotonic_date(candidate_date: str, *existing_dates: Any) -> str:
    """
    Returns the latest valid ISO date among candidate_date and any existing date strings.

    Prevents historical backfills from rewinding session updated_at timestamps earlier than
    their started_at or previous updated_at values.

    :param candidate_date: Validated ISO date string for the current operation
    :param existing_dates: Optional existing date values from metadata
    :returns: Monotonic ISO date string
    """

    best_dt = parse_strict_iso_date(candidate_date)
    for raw_val in existing_dates:
        text = str(raw_val or "").strip()
        if not text:
            continue

        try:
            parsed = parse_strict_iso_date(text)
        except ValueError:
            continue

        if parsed > best_dt:
            best_dt = parsed

    return best_dt.isoformat()


def upsert_session_record(
    meta: dict[str, Any],
    current_date: str,
    agent: str,
    session_id: str | None,
    status: str,
    summary: str,
    supersede_active: bool,
) -> tuple[str, str]:
    """
    Inserts or updates a session entry in meta["sessions"] and optionally supersedes older active ones.

    :param meta: Task metadata dictionary to mutate in place
    :param current_date: ISO date string for timestamps
    :param agent: Agent platform name
    :param session_id: Explicit session ID, or None/empty to auto-generate a fallback ID
    :param status: Session status enum value
    :param summary: Session goal or milestone summary
    :param supersede_active: Whether to mark other active sessions as superseded
    :returns: Tuple of (action: "added" | "updated", resolved_session_id)
    """

    resolved_agent = collapse_single_line(agent) or "Unknown"
    clean_session_id = collapse_single_line(session_id or "")
    if clean_session_id:
        target_session_id = clean_session_id
    else:
        target_session_id = generate_session_id(resolved_agent, current_date)

    clean_summary = collapse_single_line(summary)
    sessions: list[dict[str, Any]] = meta["sessions"]
    if supersede_active:
        for entry in sessions:
            is_other_active = (
                entry.get("session_id") != target_session_id and
                entry.get("status") == "active"
            )
            if is_other_active:
                entry["status"] = "superseded"
                entry["updated_at"] = resolve_monotonic_date(
                    current_date,
                    entry.get("started_at"),
                    entry.get("updated_at"),
                )

    existing_entry: dict[str, Any] | None = None
    for entry in sessions:
        if entry.get("session_id") == target_session_id:
            existing_entry = entry
            break

    if existing_entry is not None:
        if resolved_agent != "Unknown":
            existing_entry["agent"] = resolved_agent

        existing_entry["status"] = status
        existing_entry["updated_at"] = resolve_monotonic_date(
            current_date,
            existing_entry.get("started_at"),
            existing_entry.get("updated_at"),
        )
        existing_entry["summary"] = clean_summary
        return ("updated", target_session_id)

    sessions.append({
        "session_id": target_session_id,
        "agent": resolved_agent,
        "status": status,
        "started_at": current_date,
        "updated_at": current_date,
        "summary": clean_summary,
    })
    return ("added", target_session_id)


def render_sessions_markdown(
    task_dir: Path,
    meta: dict[str, Any],
    loc: dict[str, Any],
) -> None:
    """
    Deterministically renders SESSIONS.md from meta.json while preserving manual footer notes.

    :param task_dir: Task directory path
    :param meta: Task metadata dictionary
    :param loc: Resolved localization string catalog
    """

    sessions_path = task_dir / SESSIONS_DOC_NAME
    existing_newline = detect_file_newline(sessions_path)
    existing_bom = detect_file_bom(sessions_path)

    # Preserve any hand-written content below the matched standalone table end marker line
    preserved_tail = ""
    if sessions_path.is_file():
        existing_text = sessions_path.read_text(encoding="utf-8-sig")
        start_span = find_marker_span(existing_text, SESSIONS_TABLE_START, skip_fences=True)
        if start_span is not None:
            end_span = find_marker_span(
                existing_text,
                SESSIONS_TABLE_END,
                start_pos=start_span[1],
                skip_fences=True,
            )
        else:
            # Fall back to the last standalone end marker when the start marker was deleted manually
            end_span = None
            search_from = 0
            while True:
                next_span = find_marker_span(
                    existing_text,
                    SESSIONS_TABLE_END,
                    start_pos=search_from,
                    skip_fences=True,
                )
                if next_span is None:
                    break

                end_span = next_span
                search_from = next_span[1] + 1

        if end_span is not None:
            preserved_tail = existing_text[end_span[1] :]

    intro = loc["sessions_intro"].format(
        task_link=loc["link_task"],
        task_doc=TASK_DOC_NAME,
    )
    headers = tuple(escape_markdown_cell(str(col)) for col in loc["sessions_headers"])
    title_text = collapse_single_line(str(meta["title"]))
    table_lines = [
        f"# {title_text} - {loc['sessions_title_suffix']}",
        "",
        intro,
        "",
        SESSIONS_TABLE_START,
        f"| {headers[0]} | {headers[1]} | {headers[2]} | {headers[3]} | {headers[4]} | {headers[5]} |",
        "| :--- | :--- | :--- | :--- | :--- | :--- |",
    ]

    sessions = meta.get("sessions", [])
    if not sessions:
        empty_sessions_text = escape_markdown_cell(str(loc["sessions_empty"]))
        table_lines.append(f"| - | - | - | - | - | {empty_sessions_text} |")
    else:
        for entry in sessions:
            updated_at = escape_markdown_cell(str(entry.get("updated_at", "-")))
            started_at = escape_markdown_cell(str(entry.get("started_at", "-")))
            agent = escape_markdown_cell(str(entry.get("agent", "Unknown")))
            session_id = str(entry.get("session_id", "-"))
            status_key = str(entry.get("status", "active"))
            status_label = escape_markdown_cell(str(loc["session_status"].get(status_key, status_key)))
            summary = escape_markdown_cell(str(entry.get("summary", "")))
            id_cell = format_session_id_cell(agent, session_id)
            table_lines.append(
                f"| {updated_at} | {started_at} | {agent} | {id_cell} | {status_label} | {summary} |"
            )

    table_lines.append(SESSIONS_TABLE_END)
    body = "\n".join(table_lines)
    if preserved_tail:
        content = body + preserved_tail
    else:
        content = body + "\n"

    write_utf8_with_newline(sessions_path, content, existing_newline, bom=existing_bom)


def copy_file_atomic_writable(
    source_path: Path,
    dest_path: Path,
    replace_case_entry: Path | None = None,
) -> None:
    """
    Atomically copies source_path to dest_path while ensuring the archived copy is owner-writable.

    Strips read-only protection on the destination and replaced case-variant entry so future
    --overwrite calls or archive cleanups never fail with PermissionError on Windows or POSIX.

    :param source_path: Source file path
    :param dest_path: Final destination file path
    :param replace_case_entry: Optional existing case-variant file to remove before replacing
    """

    dest_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="wb",
            dir=str(dest_path.parent),
            prefix=f".{dest_path.name}.",
            suffix=".tmp",
            delete=False,
        ) as handle:
            tmp_path = Path(handle.name)

        shutil.copyfile(source_path, tmp_path)
        src_stat = source_path.stat()
        os.utime(tmp_path, (src_stat.st_atime, src_stat.st_mtime))
        os.chmod(tmp_path, (src_stat.st_mode & 0o777) | stat.S_IWUSR)

        if replace_case_entry is not None and replace_case_entry.exists():
            try:
                os.chmod(replace_case_entry, (replace_case_entry.stat().st_mode & 0o777) | stat.S_IWUSR)
            except OSError:
                pass

            replace_case_entry.unlink()

        if dest_path.exists():
            try:
                os.chmod(dest_path, (dest_path.stat().st_mode & 0o777) | stat.S_IWUSR)
            except OSError:
                pass

        os.replace(tmp_path, dest_path)
    except BaseException:
        if tmp_path is not None:
            try:
                tmp_path.unlink()
            except OSError:
                pass

        raise


def collect_evidence_files(
    task_dir: Path,
    raw_sources: list[str],
    kind: str = "auto",
    custom_name: str | None = None,
    overwrite: bool = False,
) -> list[str]:
    """
    Validates and copies evidence files into evidence/reports or evidence/screenshots.

    :param task_dir: Task directory path
    :param raw_sources: Source file path strings
    :param kind: Evidence routing mode (auto / report / screenshot)
    :param custom_name: Optional destination filename (only valid for single source)
    :param overwrite: Whether to overwrite differing destination files
    :returns: List of Markdown relative links for the collected files
    """

    sources = [Path(item).expanduser().resolve() for item in raw_sources]
    if custom_name is not None and len(sources) > 1:
        raise ValueError("Cannot use --name when collecting multiple files.")

    resolved_task_dir = task_dir.resolve()
    evidence_dir = resolved_task_dir / EVIDENCE_DIR_NAME
    if evidence_dir.is_symlink():
        raise ValueError(f"Evidence directory cannot be a symbolic link: {evidence_dir}")

    # Pre-validate every source, destination, symlink guard, and case-insensitive collision before mutating disk
    ordered_keys: list[tuple[Path, str]] = []
    final_by_key: dict[tuple[Path, str], tuple[Path, Path, Path, bool, str, str]] = {}
    for source_path in sources:
        if not source_path.is_file():
            raise FileNotFoundError(f"Source file does not exist: {source_path}")

        if kind == "screenshot":
            subdir_name = SCREENSHOTS_SUBDIR_NAME
            is_image = True
        elif kind == "report":
            subdir_name = REPORTS_SUBDIR_NAME
            is_image = False
        else:
            is_image = source_path.suffix.lower() in IMAGE_EXTENSIONS
            subdir_name = SCREENSHOTS_SUBDIR_NAME if is_image else REPORTS_SUBDIR_NAME

        if custom_name is not None:
            target_name = validate_safe_single_segment(custom_name, "target filename")
        else:
            target_name = validate_safe_single_segment(source_path.name, "source filename")

        source_hash = compute_file_sha256(source_path)
        expected_bucket = evidence_dir / subdir_name
        if expected_bucket.is_symlink():
            raise ValueError(f"Evidence bucket directory cannot be a symbolic link: {expected_bucket}")

        if expected_bucket.exists() and not expected_bucket.is_dir():
            raise ValueError(f"Evidence bucket path exists and is not a directory: {expected_bucket}")

        if expected_bucket.resolve() != expected_bucket:
            raise ValueError(f"Evidence bucket escapes task directory: {expected_bucket}")

        dest_path = expected_bucket / target_name
        if dest_path.is_symlink():
            raise ValueError(f"Destination file cannot be a symbolic link: {dest_path}")

        if dest_path.resolve() != dest_path:
            raise ValueError(f"Invalid target filename escapes evidence directory: {target_name}")

        dest_key = (expected_bucket, target_name.casefold())

        # Guard against two files in the same command colliding (including case-only differences across OSes)
        if dest_key in final_by_key:
            _, _, _, _, prev_name, prev_hash = final_by_key[dest_key]
            if (prev_hash != source_hash or prev_name != target_name) and not overwrite:
                raise ValueError(
                    f"Multiple source files map to the same destination (case-insensitively); "
                    f"collect separately with --name or pass --overwrite: {dest_path}"
                )
        else:
            ordered_keys.append(dest_key)

        # Last writer wins when --overwrite resolves an intra-batch collision cleanly
        final_by_key[dest_key] = (source_path, expected_bucket, dest_path, is_image, target_name, source_hash)

    # Resolve final disk action per unique destination key before mutating disk
    copy_plan: list[tuple[str, Path, Path, Path | None, bool, str]] = []
    for dest_key in ordered_keys:
        source_path, expected_bucket, dest_path, is_image, target_name, source_hash = final_by_key[dest_key]

        existing_matches: list[Path] = []
        if expected_bucket.is_dir():
            for entry in sorted(expected_bucket.iterdir(), key=lambda p: p.name):
                if entry.name.casefold() == target_name.casefold():
                    existing_matches.append(entry)

        if len(existing_matches) > 1:
            names_text = ", ".join(entry.name for entry in existing_matches)
            raise ValueError(
                f"Multiple existing files differ only by letter case ({names_text}); "
                f"clean up duplicates manually before collecting {target_name}."
            )

        existing_disk_entry: Path | None = existing_matches[0] if existing_matches else None

        action = "copy"
        if existing_disk_entry is not None:
            if existing_disk_entry.is_symlink():
                raise ValueError(f"Destination file cannot be a symbolic link: {existing_disk_entry}")

            if not existing_disk_entry.is_file():
                raise ValueError(f"Destination path exists and is not a regular file: {existing_disk_entry}")

            is_same_file = os.path.samefile(source_path, existing_disk_entry)
            same_name = existing_disk_entry.name == target_name
            same_content = is_same_file or (source_hash == compute_file_sha256(existing_disk_entry))
            if not same_name:
                if not overwrite:
                    raise ValueError(
                        f"Destination file exists with different letter case ({existing_disk_entry.name}); "
                        f"pass --name or --overwrite: {dest_path}"
                    )

                action = "rename_in_place" if is_same_file else "replace_case"
            elif same_content:
                action = "noop"
            elif not overwrite:
                raise ValueError(
                    f"Destination file exists with different content; pass --name or --overwrite: {dest_path}"
                )

        copy_plan.append((action, source_path, dest_path, existing_disk_entry, is_image, target_name))

    collected_links: list[str] = []
    for action, source_path, dest_path, existing_disk_entry, is_image, target_name in copy_plan:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        if action == "rename_in_place":
            assert existing_disk_entry is not None
            # Two-step rename safely changes letter case on both case-insensitive and case-sensitive filesystems
            tmp_rename = dest_path.parent / f".{target_name}.{secrets.token_hex(4)}.rename.tmp"
            existing_disk_entry.rename(tmp_rename)
            try:
                tmp_rename.rename(dest_path)
            except BaseException:
                if tmp_rename.exists() and not existing_disk_entry.exists():
                    tmp_rename.rename(existing_disk_entry)

                raise
        elif action == "replace_case":
            assert existing_disk_entry is not None
            copy_file_atomic_writable(source_path, dest_path, replace_case_entry=existing_disk_entry)
        elif action == "copy":
            copy_file_atomic_writable(source_path, dest_path)

        rel_posix = dest_path.relative_to(resolved_task_dir).as_posix()
        encoded_rel = encode_markdown_link_path(rel_posix)
        safe_label = escape_markdown_link_label(target_name)
        if is_image:
            collected_links.append(f"![{safe_label}]({encoded_rel})")
        else:
            collected_links.append(f"[{safe_label}]({encoded_rel})")

    return collected_links


def close_active_sessions(meta: dict[str, Any], target_task_status: str, current_date: str) -> bool:
    """
    Transitions all currently active sessions to done or abandoned to match a closed task.

    :param meta: Task metadata dictionary to mutate in place
    :param target_task_status: Task status determining target session state
    :param current_date: ISO date string for updated_at
    :returns: True if any session status changed
    """

    target_session_status = "abandoned" if target_task_status == "abandoned" else "done"
    changed = False
    for entry in meta["sessions"]:
        if entry.get("status") == "active":
            entry["status"] = target_session_status
            entry["updated_at"] = resolve_monotonic_date(
                current_date,
                entry.get("started_at"),
                entry.get("updated_at"),
            )
            changed = True

    return changed


# endregion


# region Link Health Checks and Index Rendering


def find_inline_code_end(line: str, start: int) -> int:
    """
    Finds the index immediately after a CommonMark inline code span starting at start.

    If no matching closing backtick run of identical length exists on the line,
    skips only the opening backtick run so subsequent text is still scanned.

    :param line: Single line of Markdown text
    :param start: Index of the first backtick character
    :returns: Next index to continue scanning
    """

    length = len(line)
    tick_end = start
    while tick_end < length and line[tick_end] == "`":
        tick_end += 1

    tick_len = tick_end - start
    pos = tick_end
    while pos < length:
        if line[pos] != "`":
            pos += 1
            continue

        run_end = pos
        while run_end < length and line[run_end] == "`":
            run_end += 1

        if (run_end - pos) == tick_len:
            return run_end

        pos = run_end

    return tick_end


def iter_markdown_link_targets(line: str) -> list[str]:
    """
    Extracts raw destination segments from Markdown links and images on a single line.

    Skips inline code spans, supports escaped brackets in link labels, angle-bracket
    destinations containing spaces or parentheses, balanced parentheses in unencoded
    destinations, and quoted link titles containing unbalanced parentheses.

    :param line: Single line of Markdown text
    :returns: Ordered list of raw destination strings inside (...)
    """

    targets: list[str] = []
    length = len(line)
    idx = 0
    while idx < length:
        if line[idx] == "\\":
            idx += 2
            continue

        # Skip inline code spans so code expressions like handlers[k](arg) are not treated as links
        if line[idx] == "`":
            idx = find_inline_code_end(line, idx)
            continue

        if line[idx] != "[":
            idx += 1
            continue

        # Scan for the matching unescaped ']' closing the link label
        bracket_depth = 1
        pos = idx + 1
        while pos < length and bracket_depth > 0:
            ch = line[pos]
            if ch == "\\":
                pos += 2
                continue

            if ch == "`":
                pos = find_inline_code_end(line, pos)
                continue

            if ch == "[":
                bracket_depth += 1
            elif ch == "]":
                bracket_depth -= 1

            pos += 1

        if bracket_depth != 0 or pos >= length or line[pos] != "(":
            idx += 1
            continue

        # Parse the link destination inside '(...)' supporting <...>, balanced parens, and quoted titles
        dest_start = pos + 1
        cur = dest_start
        while cur < length and line[cur].isspace():
            cur += 1

        if cur < length and line[cur] == "<":
            close_angle = cur + 1
            while close_angle < length:
                if line[close_angle] == "\\":
                    close_angle += 2
                    continue

                if line[close_angle] == ">":
                    break

                close_angle += 1

            if close_angle >= length or line[close_angle] != ">":
                idx = pos + 1
                continue

            # Advance past any optional quoted title after '>' to find the closing ')'
            scan_end = close_angle + 1
            title_quote = ""
            while scan_end < length:
                ch = line[scan_end]
                if ch == "\\":
                    scan_end += 2
                    continue

                if title_quote:
                    if ch == title_quote:
                        title_quote = ""
                else:
                    if ch in ('"', "'"):
                        title_quote = ch
                    elif ch == ")":
                        break

                scan_end += 1

            if scan_end >= length or line[scan_end] != ")":
                idx = pos + 1
                continue

            # Recursively scan link label for nested images such as [![alt](img.png)](url)
            label_segment = line[idx + 1 : pos - 1]
            if "[" in label_segment and "](" in label_segment:
                targets.extend(iter_markdown_link_targets(label_segment))

            targets.append(line[cur : close_angle + 1])
            idx = scan_end + 1
            continue

        paren_depth = 1
        in_title = False
        title_quote = ""
        while cur < length and paren_depth > 0:
            ch = line[cur]
            if ch == "\\":
                cur += 2
                continue

            if title_quote:
                if ch == title_quote:
                    title_quote = ""

                cur += 1
                continue

            if in_title and ch in ('"', "'"):
                title_quote = ch
                cur += 1
                continue

            if not in_title and ch.isspace():
                in_title = True
                cur += 1
                continue

            if ch == "(":
                paren_depth += 1
            elif ch == ")":
                paren_depth -= 1
                if paren_depth == 0:
                    break

            cur += 1

        if paren_depth != 0:
            idx = pos + 1
            continue

        # Recursively scan link label for nested images such as [![alt](img.png)](url)
        label_segment = line[idx + 1 : pos - 1]
        if "[" in label_segment and "](" in label_segment:
            targets.extend(iter_markdown_link_targets(label_segment))

        targets.append(line[dest_start:cur])
        idx = cur + 1

    return targets


def safe_relative_target_exists(task_dir: Path, rel_target: str) -> bool:
    """
    Safely checks whether a relative link target exists under task_dir without raising on OS errors.

    :param task_dir: Task directory path
    :param rel_target: Relative POSIX path string
    :returns: True when the resolved path exists, False when missing or unreadable
    """

    try:
        return (task_dir / rel_target).resolve().exists()
    except (OSError, ValueError, RuntimeError):
        return False


def scan_task_link_issues(task_dir: Path, loc: dict[str, Any]) -> list[LinkIssue]:
    """
    Scans task documents for temp paths, cross-platform absolute paths, and broken links.

    Skips fenced code blocks (``` or ~~~) to avoid false positives on example commands and logs.

    :param task_dir: Task directory path
    :param loc: Resolved localization string catalog
    :returns: List of detected LinkIssue records
    """

    issues: list[LinkIssue] = []
    docs_to_scan = (TASK_DOC_NAME, CHANGELOG_DOC_NAME, SESSIONS_DOC_NAME)

    for doc_name in docs_to_scan:
        doc_path = task_dir / doc_name
        if doc_path.is_symlink() or not doc_path.is_file():
            continue

        try:
            lines = doc_path.read_text(encoding="utf-8-sig").splitlines()
        except (UnicodeDecodeError, OSError) as exc:
            issues.append(
                LinkIssue(
                    doc_name=doc_name,
                    line_no=0,
                    kind="unreadable_doc",
                    target=doc_name,
                    message=str(exc),
                )
            )
            continue

        in_fence = False
        fence_char = ""
        fence_len = 0

        for line_no, line in enumerate(lines, start=1):
            # Track fenced code blocks so commands or logs inside them do not trigger false warnings
            if not in_fence:
                open_match = FENCE_OPEN_PATTERN.match(line)
                if open_match is not None:
                    marker = open_match.group(1) or open_match.group(2)
                    in_fence = True
                    fence_char = marker[0]
                    fence_len = len(marker)
                    continue
            else:
                close_match = FENCE_CLOSE_PATTERN.match(line)
                if close_match is not None:
                    marker = close_match.group(1)
                    if marker[0] == fence_char and len(marker) >= fence_len:
                        in_fence = False
                        fence_char = ""
                        fence_len = 0

                continue

            # Flag volatile temporary directory references while ignoring HTTP/HTTPS URL path segments
            non_http_line = HTTP_URL_PATTERN.sub("", line)
            temp_match = TEMP_PATH_PATTERN.search(non_http_line)
            if temp_match is not None:
                issues.append(
                    LinkIssue(
                        doc_name=doc_name,
                        line_no=line_no,
                        kind="temp_path",
                        target=temp_match.group(0),
                        message=loc["warn_temp_path"],
                    )
                )

            # Track absolute paths already reported via Markdown links to prevent duplicate bare-path warnings
            seen_abs: set[str] = set()

            # Validate Markdown link destinations (stripping optional link titles and decoding %XX)
            for raw_target_segment in iter_markdown_link_targets(line):
                raw_target = raw_target_segment.strip()
                if raw_target.startswith("<") and raw_target.endswith(">"):
                    dest_part = raw_target[1:-1].strip()
                else:
                    dest_part = raw_target.split(None, 1)[0] if raw_target else ""

                clean_target = unquote(dest_part.split("#", 1)[0].split("?", 1)[0])
                if not clean_target:
                    continue

                lower_target = clean_target.lower()
                if lower_target.startswith("file://"):
                    seen_abs.add(clean_target)
                    seen_abs.add(dest_part)
                    if TEMP_PATH_PATTERN.search(clean_target) is None:
                        issues.append(
                            LinkIssue(
                                doc_name=doc_name,
                                line_no=line_no,
                                kind="external_absolute",
                                target=clean_target,
                                message=loc["warn_file_uri"],
                            )
                        )
                    continue

                if lower_target.startswith("mailto:") or URI_SCHEME_PATTERN.match(clean_target):
                    continue

                # Classify absolute local, UNC (\\host\share), or root-relative (\path) links as external_absolute
                if re.match(r"^[A-Za-z]:[/\\]", clean_target) or clean_target.startswith(("/", "\\")):
                    seen_abs.add(clean_target)
                    seen_abs.add(dest_part)
                    if TEMP_PATH_PATTERN.search(clean_target) is None:
                        issues.append(
                            LinkIssue(
                                doc_name=doc_name,
                                line_no=line_no,
                                kind="external_absolute",
                                target=clean_target,
                                message=loc["warn_abs_path"],
                            )
                        )
                    continue

                # Unescape CommonMark punctuation escapes (such as \( \) \> \<) before checking Windows backslashes
                unescaped_target = re.sub(r"\\([()\[\]<>])", r"\1", clean_target)

                # Flag backslash relative links because they break on POSIX Markdown renderers
                if "\\" in unescaped_target:
                    issues.append(
                        LinkIssue(
                            doc_name=doc_name,
                            line_no=line_no,
                            kind="backslash_relative",
                            target=unescaped_target,
                            message=loc["warn_backslash_rel"],
                        )
                    )
                    normalized_rel = unescaped_target.replace("\\", "/")
                    if not safe_relative_target_exists(task_dir, normalized_rel):
                        issues.append(
                            LinkIssue(
                                doc_name=doc_name,
                                line_no=line_no,
                                kind="broken_relative",
                                target=unescaped_target,
                                message=loc["warn_broken_rel"],
                            )
                        )
                    continue

                if not safe_relative_target_exists(task_dir, unescaped_target):
                    issues.append(
                        LinkIssue(
                            doc_name=doc_name,
                            line_no=line_no,
                            kind="broken_relative",
                            target=unescaped_target,
                            message=loc["warn_broken_rel"],
                        )
                    )

            # Flag bare Windows or macOS/Linux user-home absolute paths (excluding temp and link paths already caught)
            for pattern in (WINDOWS_ABS_PATH_PATTERN, UNIX_HOME_PATH_PATTERN):
                for abs_match in pattern.finditer(line):
                    abs_target = abs_match.group(1)
                    if pattern is UNIX_HOME_PATH_PATTERN:
                        # Skip /Users/... segments that belong to a Windows drive path such as C:/Users/...
                        match_start = abs_match.start(1)
                        is_win_drive_suffix = (
                            match_start >= 2 and
                            line[match_start - 1] == ":" and
                            line[match_start - 2].isalpha() and
                            (match_start == 2 or not line[match_start - 3].isalnum())
                        )
                        if is_win_drive_suffix:
                            continue

                    if abs_target in seen_abs:
                        continue

                    if TEMP_PATH_PATTERN.search(abs_target) is not None:
                        continue

                    seen_abs.add(abs_target)
                    issues.append(
                        LinkIssue(
                            doc_name=doc_name,
                            line_no=line_no,
                            kind="external_absolute",
                            target=abs_target,
                            message=loc["warn_abs_path"],
                        )
                    )

    return issues


def format_index_row(
    meta: dict[str, Any],
    today_date: date,
    stale_days: int,
    loc: dict[str, Any],
    dir_name: str | None = None,
) -> str:
    """
    Formats a single task metadata entry into an INDEX.md table row.

    :param meta: Task metadata dictionary
    :param today_date: Reference date for stale calculation
    :param stale_days: Threshold in days before appending a stale marker
    :param loc: Resolved localization string catalog
    :param dir_name: Actual directory name on disk (defaults to meta['id'])
    :returns: Single Markdown table row string
    """

    task_id = str(meta.get("id", ""))
    folder_segment = dir_name if dir_name else task_id
    raw_title = collapse_single_line(str(meta.get("title", task_id)))
    title = escape_markdown_link_label(raw_title).replace("|", "\\|")
    status_key = str(meta.get("status", "in_progress"))
    status_label = str(loc["task_status"].get(status_key, status_key))
    module_text = escape_markdown_cell(str(meta.get("module") or "-"))
    updated_raw = collapse_single_line(str(meta.get("updated_at", "-"))) or "-"
    summary = escape_markdown_cell(str(meta.get("summary") or "-"))

    # Highlight active tasks that have not been updated within stale_days (0 disables stale warnings)
    if stale_days > 0 and status_key in STALE_CHECK_STATUSES:
        try:
            updated_date = parse_strict_iso_date(updated_raw)
            idle_days = (today_date - updated_date).days
            if idle_days >= stale_days:
                status_label += loc["index_stale_suffix"].format(days=idle_days)
        except ValueError:
            pass

    status_cell = escape_markdown_cell(status_label)
    updated_cell = escape_markdown_cell(updated_raw)
    refs_list = normalize_refs(meta.get("refs"))
    ref_text = escape_markdown_cell(", ".join(refs_list) if refs_list else "-")
    encoded_folder = encode_markdown_link_path(folder_segment)
    task_link = f"[{title}]({TASKS_DIR_NAME}/{encoded_folder}/{TASK_DOC_NAME})"
    return f"| {task_link} | {status_cell} | {module_text} | {ref_text} | {updated_cell} | {summary} |"


def render_index(
    archive_root: Path,
    stale_days: int | None = None,
    today_iso: str | None = None,
    lang: str | None = None,
) -> Path:
    """
    Scans all task metadata under tasks/ and regenerates the root INDEX.md.

    :param archive_root: Resolved archive root directory
    :param stale_days: Optional override for stale-day threshold
    :param today_iso: Optional reference date (YYYY-MM-DD)
    :param lang: Optional explicit language code
    :returns: Path to the generated INDEX.md file
    """

    archive_root.mkdir(parents=True, exist_ok=True)
    tasks_root = archive_root / TASKS_DIR_NAME
    tasks_root.mkdir(parents=True, exist_ok=True)

    effective_lang = resolve_effective_lang(archive_root, cli_lang=lang)
    loc = get_locale_strings(archive_root, effective_lang)
    effective_stale_days = resolve_effective_stale_days(archive_root, stale_days)
    today_date = parse_strict_iso_date(parse_iso_date(today_iso))

    # Collect valid task records paired with their actual directory names and surface malformed directories
    records: list[tuple[str, dict[str, Any]]] = []
    malformed_dirs: list[tuple[str, str]] = []
    for child in sorted(tasks_root.iterdir(), key=lambda p: p.name):
        if not child.is_dir():
            continue

        meta_path = child / META_FILE_NAME
        if not meta_path.is_file():
            malformed_dirs.append(
                (child.name, loc["err_missing_meta"].format(meta_file=META_FILE_NAME))
            )
            continue

        try:
            meta = load_meta(child)
        except Exception as exc:
            malformed_dirs.append(
                (
                    child.name,
                    loc["err_invalid_meta"].format(meta_file=META_FILE_NAME, error=str(exc)),
                )
            )
            continue

        records.append((child.name, meta))

    # Collect any standalone artifacts located directly under archive_root
    other_entries: list[Path] = []
    ignored_root_items = {TASKS_DIR_NAME, INDEX_FILE_NAME, CONFIG_FILE_NAME}
    for child in sorted(archive_root.iterdir(), key=lambda p: (not p.is_dir(), p.name.lower())):
        if child.name in ignored_root_items:
            continue

        other_entries.append(child)

    # Group tasks by lifecycle bucket and sort each bucket by recent update descending
    active_group: list[tuple[str, dict[str, Any]]] = []
    done_group: list[tuple[str, dict[str, Any]]] = []
    closed_group: list[tuple[str, dict[str, Any]]] = []
    for dir_name, record in records:
        status_key = str(record.get("status", "in_progress"))
        if status_key in ("in_progress", "draft", "blocked"):
            active_group.append((dir_name, record))
        elif status_key == "done":
            done_group.append((dir_name, record))
        else:
            closed_group.append((dir_name, record))

    def task_sort_key(item: tuple[str, dict[str, Any]]) -> tuple[str, str]:
        """
        Builds a deterministic sort key ordered by updated_at then task ID.

        :param item: Tuple of (directory name, task metadata dictionary)
        :returns: Tuple of (updated_at, id)
        """

        dir_name, meta_dict = item
        return (str(meta_dict.get("updated_at", "")), str(meta_dict.get("id", dir_name)))

    active_group.sort(key=task_sort_key, reverse=True)
    done_group.sort(key=task_sort_key, reverse=True)
    closed_group.sort(key=task_sort_key, reverse=True)

    headers = tuple(escape_markdown_cell(str(col)) for col in loc["index_headers"])
    header_line = (
        f"| {headers[0]} | {headers[1]} | {headers[2]} | "
        f"{headers[3]} | {headers[4]} | {headers[5]} |"
    )
    divider_line = "| :--- | :--- | :--- | :--- | :--- | :--- |"
    empty_row = f"| {escape_markdown_cell(str(loc['none']))} | - | - | - | - | - |"

    lines = [
        f"# {loc['index_title']}",
        "",
        f"> {loc['index_subtitle'].format(today=today_date.isoformat(), stale_days=effective_stale_days)}",
        "",
        "- " + loc["index_totals"].format(
            total=len(records),
            active=len(active_group),
            done=len(done_group),
            closed=len(closed_group),
        ),
        "",
        f"## {loc['index_sec_active']}",
        "",
        header_line,
        divider_line,
    ]
    if not active_group:
        lines.append(empty_row)
    else:
        for dir_name, item in active_group:
            lines.append(format_index_row(item, today_date, effective_stale_days, loc, dir_name=dir_name))

    lines.extend([
        "",
        f"## {loc['index_sec_done']}",
        "",
        header_line,
        divider_line,
    ])
    if not done_group:
        lines.append(empty_row)
    else:
        for dir_name, item in done_group:
            lines.append(format_index_row(item, today_date, effective_stale_days, loc, dir_name=dir_name))

    lines.extend([
        "",
        f"## {loc['index_sec_closed']}",
        "",
        header_line,
        divider_line,
    ])
    if not closed_group:
        lines.append(empty_row)
    else:
        for dir_name, item in closed_group:
            lines.append(format_index_row(item, today_date, effective_stale_days, loc, dir_name=dir_name))

    if other_entries:
        lines.extend([
            "",
            f"## {loc['index_sec_other']}",
            "",
        ])
        for entry in other_entries:
            kind_label = loc["kind_dir"] if entry.is_dir() else loc["kind_file"]
            safe_entry_name = escape_markdown_link_label(collapse_single_line(entry.name))
            rel_href = encode_markdown_link_path(entry.name) + ("/" if entry.is_dir() else "")
            lines.append(f"- [{safe_entry_name}]({rel_href}) ({kind_label})")

    if malformed_dirs:
        lines.extend([
            "",
            f"## {loc['index_sec_malformed']}",
            "",
        ])
        for dir_name, reason in malformed_dirs:
            safe_dir = collapse_single_line(dir_name)
            safe_reason = collapse_single_line(reason)
            lines.append(f"- `{TASKS_DIR_NAME}/{safe_dir}`: {safe_reason}")

    lines.append("")
    index_path = archive_root / INDEX_FILE_NAME
    write_utf8_lf(index_path, "\n".join(lines))
    return index_path


# endregion


# region Search Helpers


def collect_task_search_result(
    task_dir: Path,
    meta: dict[str, Any],
    terms: list[str],
    include_legacy: bool,
    max_hits: int,
    loc: dict[str, Any],
) -> TaskSearchResult | None:
    """
    Searches one task folder across metadata, core docs, and optional legacy docs.

    :param task_dir: Resolved task directory path
    :param meta: Loaded task metadata dictionary
    :param terms: Lowercased search terms that must all match
    :param include_legacy: Whether to also search Markdown files inside legacy/
    :param max_hits: Maximum snippet hits to collect for this task
    :param loc: Resolved localization string catalog
    :returns: TaskSearchResult when matched, otherwise None
    """

    if not terms:
        return TaskSearchResult(
            meta=meta,
            task_dir=task_dir,
            priority=0,
            hits=[],
        )

    # Build structured metadata blob and ordered list of Markdown documents to scan
    refs_list = normalize_refs(meta.get("refs"))
    meta_fields = [
        ("id", str(meta.get("id") or "")),
        ("title", str(meta.get("title") or "")),
        ("module", str(meta.get("module") or "")),
        ("summary", str(meta.get("summary") or "")),
        ("tags", ", ".join(str(x) for x in meta.get("tags", []) if x is not None)),
        ("refs", ", ".join(refs_list)),
    ]
    meta_blob = "\n".join(value for _, value in meta_fields).casefold()

    resolved_task_dir = task_dir.resolve()
    candidate_docs: list[tuple[Path, int]] = []
    for doc_name in (TASK_DOC_NAME, CHANGELOG_DOC_NAME, SESSIONS_DOC_NAME):
        doc_path = task_dir / doc_name
        if doc_path.is_symlink() or not doc_path.is_file():
            continue

        try:
            if doc_path.resolve().parent != resolved_task_dir:
                continue
        except (OSError, RuntimeError):
            continue

        candidate_docs.append((doc_path, 2))

    if include_legacy:
        legacy_dir = task_dir / "legacy"
        if legacy_dir.is_dir() and not legacy_dir.is_symlink():
            try:
                legacy_inside = legacy_dir.resolve().parent == resolved_task_dir
            except (OSError, RuntimeError):
                legacy_inside = False

            if legacy_inside:
                legacy_md_paths: list[Path] = []
                for dirpath, dirnames, filenames in os.walk(legacy_dir, followlinks=False):
                    current_dir = Path(dirpath)
                    dirnames[:] = sorted(
                        name for name in dirnames
                        if not (current_dir / name).is_symlink()
                    )
                    for filename in sorted(filenames):
                        if not filename.lower().endswith(".md"):
                            continue

                        md_path = current_dir / filename
                        if md_path.is_symlink() or not md_path.is_file():
                            continue

                        try:
                            md_path.resolve().relative_to(resolved_task_dir)
                        except (OSError, RuntimeError, ValueError):
                            continue

                        legacy_md_paths.append(md_path)

                for md_path in sorted(legacy_md_paths, key=lambda p: p.as_posix().casefold()):
                    candidate_docs.append((md_path, 1))

    # Load all candidate documents so multi-term queries can match across docs in the same task
    loaded_docs: list[tuple[str, int, str, str]] = []
    corpus_parts: list[str] = [meta_blob]
    for doc_path, doc_priority in candidate_docs:
        rel_name = doc_path.relative_to(task_dir).as_posix()
        try:
            text = doc_path.read_text(encoding="utf-8-sig", errors="ignore")
        except OSError:
            continue

        combined_lower = rel_name.casefold() + "\n" + text.casefold()
        loaded_docs.append((rel_name, doc_priority, text, combined_lower))
        corpus_parts.append(combined_lower)

    whole_task_corpus = "\n".join(corpus_parts)
    if not all(term in whole_task_corpus for term in terms):
        return None

    hits: list[SearchHit] = []
    priority = 0

    # Score metadata hits highest (3 if all terms hit metadata, 2 if partial metadata hit)
    meta_hits_all = all(term in meta_blob for term in terms)
    meta_hits_any = any(term in meta_blob for term in terms)
    if meta_hits_all:
        priority = 3
    elif meta_hits_any:
        priority = 2

    if meta_hits_any and max_hits > 0:
        for field_name, field_value in meta_fields:
            if len(hits) >= max_hits:
                break

            if not field_value:
                continue

            lower_val = field_value.casefold()
            if any(term in lower_val for term in terms):
                hits.append(
                    SearchHit(
                        source=f"{META_FILE_NAME}:{field_name}",
                        line_no=0,
                        snippet=collapse_single_line(field_value)[:140],
                    )
                )

    # Collect matching snippets from core and legacy documents
    for rel_name, doc_priority, text, combined_lower in loaded_docs:
        if not any(term in combined_lower for term in terms):
            continue

        if doc_priority > priority:
            priority = doc_priority

        if len(hits) >= max_hits:
            continue

        matched_line = False
        for line_no, raw_line in enumerate(text.splitlines(), start=1):
            stripped = raw_line.strip()
            if not stripped:
                continue

            lower_line = stripped.casefold()
            if any(term in lower_line for term in terms):
                hits.append(
                    SearchHit(
                        source=rel_name,
                        line_no=line_no,
                        snippet=stripped[:140],
                    )
                )
                matched_line = True
                if len(hits) >= max_hits:
                    break

        if not matched_line and len(hits) < max_hits:
            hits.append(
                SearchHit(
                    source=rel_name,
                    line_no=0,
                    snippet=loc["search_filename_hit"].format(path=rel_name),
                )
            )

    if priority == 0:
        priority = 1

    return TaskSearchResult(
        meta=meta,
        task_dir=task_dir,
        priority=priority,
        hits=hits,
    )


# endregion


# region Subcommand Handlers


def resolve_task_update_date(meta: dict[str, Any], current_date: str) -> str:
    """
    Validates current_date against task created_at and returns a monotonic updated_at date.

    Rejects dates earlier than created_at so single-task commands cannot produce malformed
    metadata, and keeps the existing updated_at when backfilling an intermediate date.

    :param meta: Loaded task metadata dictionary
    :param current_date: Validated ISO date string for the current operation
    :returns: Monotonic ISO updated_at date string
    """

    current_dt = parse_strict_iso_date(current_date)
    created_raw = str(meta.get("created_at") or "").strip()
    if created_raw:
        try:
            created_dt = parse_strict_iso_date(created_raw)
        except ValueError:
            created_dt = None

        if created_dt is not None and current_dt < created_dt:
            raise ValueError(
                f"--date ({current_date}) cannot be earlier than task created_at ({created_raw})."
            )

    updated_raw = str(meta.get("updated_at") or "").strip()
    if updated_raw:
        try:
            updated_dt = parse_strict_iso_date(updated_raw)
            if updated_dt > current_dt:
                return updated_dt.isoformat()
        except ValueError:
            pass

    return current_date


def resolve_index_reference_date(archive_root: Path, candidate_date: str) -> str:
    """
    Computes a non-regressing INDEX.md reference date when refreshing after a single-task mutation.

    Prevents backfilled historical dates from rewinding the archive-wide reference date
    earlier than newer tasks already stored under tasks/.

    :param archive_root: Resolved archive root directory
    :param candidate_date: Validated ISO date string from the current mutation
    :returns: Reference ISO date string at least as recent as all valid task updated_at dates
    """

    best_date = parse_strict_iso_date(candidate_date)
    tasks_root = archive_root / TASKS_DIR_NAME
    if tasks_root.is_dir():
        for child in tasks_root.iterdir():
            if not child.is_dir() or not (child / META_FILE_NAME).is_file():
                continue

            try:
                meta = load_meta(child)
                task_updated = parse_strict_iso_date(str(meta.get("updated_at", "")))
            except Exception:
                continue

            if task_updated > best_date:
                best_date = task_updated

    return best_date.isoformat()


def cmd_init(args: argparse.Namespace) -> int:
    """
    Initializes a new task archive folder, writes localized skeletons, and refreshes INDEX.md.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    archive_root = resolve_archive_root(args.root)
    title = collapse_single_line(args.title)
    if not title:
        raise ValueError("--title cannot be empty or whitespace.")

    normalized_cli_lang = validate_cli_lang(args.lang)

    created_at = parse_iso_date(args.date)
    slug = sanitize_slug(args.slug)
    compact_date = created_at.replace("-", "")
    task_id = f"{compact_date}_{slug}"
    task_dir = archive_root / TASKS_DIR_NAME / task_id

    if task_dir.exists():
        log_error("cmd_init", "Task directory already exists.", TaskDir=str(task_dir))
        return 1

    # Resolve language and strings upfront; defer writing config.json until task_dir creation succeeds
    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang)
    config_path = archive_root / CONFIG_FILE_NAME
    if (config_path.exists() or config_path.is_symlink()) and not config_path.is_file():
        raise ValueError(f"Archive config path exists and is not a regular file: {config_path}")

    had_config = config_path.is_file()
    should_persist_config = bool(normalized_cli_lang and not had_config)
    loc = get_locale_strings(archive_root, effective_lang)

    meta: dict[str, Any] = {
        "id": task_id,
        "title": title,
        "status": args.status,
        "lang": effective_lang,
        "created_at": created_at,
        "updated_at": created_at,
        "module": collapse_single_line(args.module or ""),
        "refs": parse_multi_values(args.ref),
        "tags": parse_multi_values(args.tags),
        "summary": collapse_single_line(args.summary or ""),
        "sessions": [],
    }

    # Register an initial session when session metadata or --auto-session is provided
    should_register_session = (
        bool(args.session_id and args.session_id.strip()) or
        bool(args.session_summary and args.session_summary.strip()) or
        args.session_status is not None or
        bool(args.auto_session) or
        (args.agent.strip() != "" and args.agent.strip() != "Unknown")
    )
    if args.status in CLOSED_TASK_STATUSES and args.session_status == "active":
        raise ValueError(
            f"--session-status active cannot be used when initializing a closed task (--status {args.status})."
        )

    registered_session_id = ""
    if should_register_session:
        initial_summary = (
            collapse_single_line(args.session_summary or "") or
            collapse_single_line(args.summary or "") or
            loc["session_init_default"]
        )
        if args.session_status is not None:
            initial_session_status = args.session_status
        elif args.status == "abandoned":
            initial_session_status = "abandoned"
        elif args.status in CLOSED_TASK_STATUSES:
            initial_session_status = "done"
        else:
            initial_session_status = "active"

        _, registered_session_id = upsert_session_record(
            meta=meta,
            current_date=created_at,
            agent=args.agent,
            session_id=args.session_id,
            status=initial_session_status,
            summary=initial_summary,
            supersede_active=False,
        )

    task_dir.mkdir(parents=True, exist_ok=False)
    wrote_config = False
    try:
        save_meta(task_dir, meta)
        write_utf8_lf(task_dir / TASK_DOC_NAME, build_task_markdown(meta, loc))
        write_utf8_lf(task_dir / CHANGELOG_DOC_NAME, build_initial_changelog(meta, loc))
        render_sessions_markdown(task_dir, meta, loc)
        if should_persist_config:
            save_archive_config(
                archive_root,
                {
                    "lang": effective_lang,
                    "stale_days": DEFAULT_STALE_DAYS,
                },
            )
            wrote_config = True

        # Respect an existing repo-level config.json language and avoid rewinding INDEX.md date
        index_lang = None if had_config else args.lang
        index_ref_date = resolve_index_reference_date(archive_root, created_at)
        index_path = render_index(archive_root, today_iso=index_ref_date, lang=index_lang)
    except BaseException:
        shutil.rmtree(task_dir, ignore_errors=True)
        if wrote_config:
            try:
                config_path.unlink()
            except OSError:
                pass

        raise
    print(f"TASK_ID={task_id}")
    print(f"LANG={effective_lang}")
    if registered_session_id:
        print(f"SESSION_ID={registered_session_id}")

    print(f"TASK_DIR={task_dir}")
    print(f"INDEX_PATH={index_path}")
    return 0


def cmd_log_session(args: argparse.Namespace) -> int:
    """
    Idempotently records or updates a session entry in meta.json and SESSIONS.md.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    archive_root = resolve_archive_root(args.root)
    summary = args.summary.strip()
    if not summary:
        raise ValueError("--summary cannot be empty or whitespace.")

    task_dir = resolve_task_dir(archive_root, args.task)
    meta = load_meta(task_dir)
    current_date = parse_iso_date(args.date)
    next_updated_at = resolve_task_update_date(meta, current_date)

    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang, task_meta=meta)
    loc = get_locale_strings(archive_root, effective_lang)

    task_status = str(meta.get("status", "in_progress"))
    if args.status == "active" and task_status in CLOSED_TASK_STATUSES:
        raise ValueError(
            f"--status active cannot be used on a closed task ({task_status})."
        )

    if args.status is not None:
        resolved_session_status = args.status
    elif task_status == "abandoned":
        resolved_session_status = "abandoned"
    elif task_status in CLOSED_TASK_STATUSES:
        resolved_session_status = "done"
    else:
        resolved_session_status = "active"

    action, resolved_session_id = upsert_session_record(
        meta=meta,
        current_date=current_date,
        agent=args.agent,
        session_id=args.session_id,
        status=resolved_session_status,
        summary=summary,
        supersede_active=args.supersede_active,
    )

    meta["updated_at"] = next_updated_at
    save_meta(task_dir, meta)
    sync_task_header(task_dir, meta, loc)
    render_sessions_markdown(task_dir, meta, loc)
    index_ref_date = resolve_index_reference_date(archive_root, next_updated_at)
    render_index(archive_root, today_iso=index_ref_date)

    print(f"SESSION_ACTION={action}")
    print(f"SESSION_ID={resolved_session_id}")
    print(f"SESSIONS_DOC={task_dir / SESSIONS_DOC_NAME}")
    return 0


def cmd_log_change(args: argparse.Namespace) -> int:
    """
    Appends a structured iteration or review record to CHANGELOG.md and merges refs.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    archive_root = resolve_archive_root(args.root)
    title = args.title.strip()
    summary = args.summary.strip()
    if not title:
        raise ValueError("--title cannot be empty or whitespace.")

    if not summary:
        raise ValueError("--summary cannot be empty or whitespace.")

    task_dir = resolve_task_dir(archive_root, args.task)
    meta = load_meta(task_dir)
    current_date = parse_iso_date(args.date)
    next_updated_at = resolve_task_update_date(meta, current_date)

    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang, task_meta=meta)
    loc = get_locale_strings(archive_root, effective_lang)

    new_refs = parse_multi_values(args.ref)
    meta["refs"] = merge_unique_strings(meta["refs"], new_refs)
    meta["updated_at"] = next_updated_at

    changelog_path = append_changelog_entry(
        task_dir=task_dir,
        meta=meta,
        loc=loc,
        current_date=current_date,
        title=title,
        summary=summary,
        reason=args.reason,
        verification=args.verification,
        new_refs=new_refs,
    )

    save_meta(task_dir, meta)
    sync_task_header(task_dir, meta, loc)
    index_ref_date = resolve_index_reference_date(archive_root, next_updated_at)
    render_index(archive_root, today_iso=index_ref_date)
    print(f"CHANGELOG_DOC={changelog_path}")
    return 0


def cmd_collect(args: argparse.Namespace) -> int:
    """
    Copies verification reports, logs, or screenshots into evidence/ and prints relative links.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    archive_root = resolve_archive_root(args.root)
    task_dir = resolve_task_dir(archive_root, args.task)
    meta = load_meta(task_dir)
    current_date = parse_iso_date(args.date)
    next_updated_at = resolve_task_update_date(meta, current_date)
    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang, task_meta=meta)
    loc = get_locale_strings(archive_root, effective_lang)

    collected_links = collect_evidence_files(
        task_dir=task_dir,
        raw_sources=args.sources,
        kind=args.kind,
        custom_name=args.name,
        overwrite=args.overwrite,
    )

    meta["updated_at"] = next_updated_at
    save_meta(task_dir, meta)
    sync_task_header(task_dir, meta, loc)
    index_ref_date = resolve_index_reference_date(archive_root, next_updated_at)
    render_index(archive_root, today_iso=index_ref_date)

    for link in collected_links:
        print(f"EVIDENCE_LINK={link}")

    return 0


def cmd_set_status(args: argparse.Namespace) -> int:
    """
    Updates task status and summary, syncs TASK.md header, optionally closes sessions, and checks links.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    archive_root = resolve_archive_root(args.root)
    task_dir = resolve_task_dir(archive_root, args.task)
    meta = load_meta(task_dir)
    current_date = parse_iso_date(args.date)
    next_updated_at = resolve_task_update_date(meta, current_date)

    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang, task_meta=meta)
    loc = get_locale_strings(archive_root, effective_lang)

    meta["status"] = args.status
    meta["updated_at"] = next_updated_at
    if args.summary is not None:
        meta["summary"] = collapse_single_line(args.summary)

    if args.ref:
        meta["refs"] = merge_unique_strings(meta["refs"], parse_multi_values(args.ref))

    if args.close_sessions:
        if close_active_sessions(meta, args.status, current_date):
            render_sessions_markdown(task_dir, meta, loc)

    save_meta(task_dir, meta)
    sync_task_header(task_dir, meta, loc)
    index_ref_date = resolve_index_reference_date(archive_root, next_updated_at)
    index_path = render_index(archive_root, today_iso=index_ref_date)

    print(f"TASK_ID={meta['id']}")
    print(f"STATUS={meta['status']}")
    print(f"INDEX_PATH={index_path}")

    # Warn when closing a task leaves active sessions open without --close-sessions
    if meta["status"] in CLOSED_TASK_STATUSES:
        active_count = sum(
            1 for entry in meta.get("sessions", [])
            if isinstance(entry, dict) and entry.get("status") == "active"
        )
        if active_count > 0:
            lingering_msg = loc["doctor_lingering_session"].format(
                status=meta["status"],
                count=active_count,
            )
            print(f"WARNING [lingering_session] {lingering_msg} Pass --close-sessions to settle.")

    if not args.no_check_links:
        issues = scan_task_link_issues(task_dir, loc)
        print(f"LINK_ISSUES={len(issues)}")
        for issue in issues:
            print(
                f"WARNING [{issue.kind}] {issue.doc_name}:{issue.line_no} "
                f"({issue.target}) - {issue.message}"
            )

    return 0


def cmd_checkpoint(args: argparse.Namespace) -> int:
    """
    Applies a milestone update across status, changelog, session, evidence, and index in one call with upfront validation.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    archive_root = resolve_archive_root(args.root)
    task_dir = resolve_task_dir(archive_root, args.task)
    meta = load_meta(task_dir)
    current_date = parse_iso_date(args.date)
    next_updated_at = resolve_task_update_date(meta, current_date)

    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang, task_meta=meta)
    loc = get_locale_strings(archive_root, effective_lang)

    # Validate paired and non-blank changelog/session arguments upfront so bad inputs abort cleanly
    if args.change_title is not None and not args.change_title.strip():
        raise ValueError("--change-title cannot be empty or whitespace.")

    if args.change_summary is not None and not args.change_summary.strip():
        raise ValueError("--change-summary cannot be empty or whitespace.")

    if args.session_summary is not None and not args.session_summary.strip():
        raise ValueError("--session-summary cannot be empty or whitespace.")

    change_title = (args.change_title or "").strip()
    change_summary = (args.change_summary or "").strip()
    session_summary = (args.session_summary or "").strip()

    if change_title and not change_summary:
        raise ValueError("--change-summary is required when --change-title is provided.")

    if change_summary and not change_title:
        raise ValueError("--change-title is required when --change-summary is provided.")

    if (args.reason.strip() or args.verification.strip()) and not change_title:
        raise ValueError("--change-title and --change-summary are required when using --reason or --verification.")

    has_session_options = (
        bool(args.session_id and args.session_id.strip()) or
        bool(args.supersede_active) or
        args.session_status is not None or
        (args.agent.strip() != "" and args.agent.strip() != "Unknown")
    )
    if has_session_options and not session_summary:
        # Fall back to task summary, existing matching session summary, or changelog summary before failing
        existing_session_summary = ""
        clean_sid = collapse_single_line(args.session_id or "")
        if clean_sid:
            for entry in meta.get("sessions", []):
                if entry.get("session_id") == clean_sid:
                    existing_session_summary = collapse_single_line(str(entry.get("summary") or ""))
                    break

        session_summary = (
            collapse_single_line(args.summary or "") or
            existing_session_summary or
            collapse_single_line(change_summary)
        )
        if not session_summary:
            raise ValueError(
                "--session-summary is required when using --session-id, --agent, --session-status, or --supersede-active "
                "(unless --summary, --change-summary, or an existing session summary is available)."
            )

    target_task_status = args.status or str(meta.get("status", "in_progress"))
    if args.session_status == "active" and args.close_sessions:
        raise ValueError("--session-status active cannot be combined with --close-sessions.")

    if args.session_status == "active" and target_task_status in CLOSED_TASK_STATUSES:
        raise ValueError(
            f"--session-status active cannot be used with a closed task status ({target_task_status})."
        )

    # Step 1: Collect evidence files first so any source/conflict error aborts cleanly
    collected_links: list[str] = []
    if args.sources:
        collected_links = collect_evidence_files(
            task_dir=task_dir,
            raw_sources=args.sources,
            kind=args.kind,
            custom_name=args.name,
            overwrite=args.overwrite,
        )

    # Step 2: Update status, module, tags, summary, and references
    new_refs = parse_multi_values(args.ref)
    if new_refs:
        meta["refs"] = merge_unique_strings(meta["refs"], new_refs)

    new_tags = parse_multi_values(args.tags)
    if new_tags:
        meta["tags"] = merge_unique_strings(meta["tags"], new_tags)

    if args.module is not None:
        meta["module"] = collapse_single_line(args.module)

    if args.status:
        meta["status"] = args.status

    if args.summary is not None:
        meta["summary"] = collapse_single_line(args.summary)

    meta["updated_at"] = next_updated_at

    # Step 3: Append optional changelog record
    changelog_updated = False
    if change_title and change_summary:
        append_changelog_entry(
            task_dir=task_dir,
            meta=meta,
            loc=loc,
            current_date=current_date,
            title=change_title,
            summary=change_summary,
            reason=args.reason,
            verification=args.verification,
            new_refs=new_refs,
        )
        changelog_updated = True

    # Step 4: Upsert optional session summary and/or close active sessions
    session_action = ""
    resolved_session_id = ""
    sessions_dirty = False
    if session_summary:
        if args.session_status is not None:
            resolved_session_status = args.session_status
        elif target_task_status == "abandoned":
            resolved_session_status = "abandoned"
        elif target_task_status in CLOSED_TASK_STATUSES:
            resolved_session_status = "done"
        else:
            resolved_session_status = "active"

        session_action, resolved_session_id = upsert_session_record(
            meta=meta,
            current_date=current_date,
            agent=args.agent,
            session_id=args.session_id,
            status=resolved_session_status,
            summary=session_summary,
            supersede_active=args.supersede_active,
        )
        sessions_dirty = True

    if args.close_sessions:
        if close_active_sessions(meta, str(meta.get("status", "done")), current_date):
            sessions_dirty = True

    if sessions_dirty:
        render_sessions_markdown(task_dir, meta, loc)

    # Step 5: Persist metadata, sync TASK.md header, and refresh root index
    save_meta(task_dir, meta)
    header_synced = sync_task_header(task_dir, meta, loc)
    index_ref_date = resolve_index_reference_date(archive_root, next_updated_at)
    index_path = render_index(archive_root, today_iso=index_ref_date)

    print(f"TASK_ID={meta['id']}")
    print(f"STATUS={meta['status']}")
    print(f"HEADER_SYNCED={header_synced}")
    if changelog_updated:
        print(f"CHANGELOG_DOC={task_dir / CHANGELOG_DOC_NAME}")

    if resolved_session_id:
        print(f"SESSION_ACTION={session_action}")
        print(f"SESSION_ID={resolved_session_id}")

    for link in collected_links:
        print(f"EVIDENCE_LINK={link}")

    print(f"INDEX_PATH={index_path}")

    if meta["status"] in CLOSED_TASK_STATUSES:
        active_count = sum(
            1 for entry in meta.get("sessions", [])
            if isinstance(entry, dict) and entry.get("status") == "active"
        )
        if active_count > 0:
            lingering_msg = loc["doctor_lingering_session"].format(
                status=meta["status"],
                count=active_count,
            )
            print(f"WARNING [lingering_session] {lingering_msg} Pass --close-sessions to settle.")

    if not args.no_check_links:
        issues = scan_task_link_issues(task_dir, loc)
        print(f"LINK_ISSUES={len(issues)}")
        for issue in issues:
            print(
                f"WARNING [{issue.kind}] {issue.doc_name}:{issue.line_no} "
                f"({issue.target}) - {issue.message}"
            )

    return 0


def cmd_index(args: argparse.Namespace) -> int:
    """
    Rescans task directories and regenerates the root INDEX.md.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    archive_root = resolve_archive_root(args.root)
    if args.stale_days is not None and args.stale_days < 0:
        raise ValueError(f"--stale-days must be a non-negative integer, got {args.stale_days}.")

    # Validate --today and explicit --lang upfront before persisting config.json
    validated_today = parse_iso_date(args.today)
    normalized_lang = validate_cli_lang(args.lang)

    if args.save_config:
        config_path = archive_root / CONFIG_FILE_NAME
        if (config_path.exists() or config_path.is_symlink()) and not config_path.is_file():
            raise ValueError(f"Archive config path exists and is not a regular file: {config_path}")

        if config_path.is_file():
            # Refuse to overwrite an existing corrupt config.json so user overrides are never destroyed silently
            try:
                with config_path.open("r", encoding="utf-8-sig") as handle:
                    raw_existing = json.load(handle)
            except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
                raise ValueError(
                    f"Cannot update existing {CONFIG_FILE_NAME} because it is invalid or unreadable: {exc}"
                ) from exc

            if not isinstance(raw_existing, dict):
                raise ValueError(
                    f"Cannot update existing {CONFIG_FILE_NAME} because its root value is not a JSON object."
                )

            config = raw_existing
        else:
            config = {}

        if normalized_lang:
            config["lang"] = normalized_lang

        if args.stale_days is not None:
            config["stale_days"] = args.stale_days

        if "lang" not in config:
            config["lang"] = resolve_effective_lang(archive_root)

        save_archive_config(archive_root, config)

    index_path = render_index(
        archive_root,
        stale_days=args.stale_days,
        today_iso=validated_today,
        lang=normalized_lang or None,
    )
    print(f"INDEX_PATH={index_path}")
    return 0


def cmd_search(args: argparse.Namespace) -> int:
    """
    Searches archived tasks by keywords, module, status, or reference ID.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    if args.max_hits < 0:
        raise ValueError(f"--max-hits must be a non-negative integer, got {args.max_hits}.")

    archive_root = resolve_archive_root(args.root)
    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang)
    tasks_root = archive_root / TASKS_DIR_NAME
    if not tasks_root.is_dir():
        print("MATCHES=0")
        return 0

    loc = get_locale_strings(archive_root, effective_lang)

    terms = [token.strip().casefold() for token in args.query if token.strip()]
    module_filter = (args.module or "").strip().casefold()
    status_filter = (args.status or "").strip()
    ref_filter = (args.ref or "").strip().casefold()

    results: list[TaskSearchResult] = []
    resolved_tasks_root = tasks_root.resolve()
    for child in sorted(tasks_root.iterdir(), key=lambda p: p.name):
        if child.is_symlink() or not child.is_dir():
            continue

        try:
            if child.resolve().parent != resolved_tasks_root:
                continue
        except (OSError, RuntimeError):
            continue

        meta_path = child / META_FILE_NAME
        if not meta_path.is_file():
            continue

        try:
            meta = load_meta(child)
        except Exception:
            continue

        if status_filter and str(meta.get("status", "")) != status_filter:
            continue

        if module_filter:
            meta_module = str(meta.get("module") or "").casefold()
            if module_filter not in meta_module:
                continue

        if ref_filter:
            all_refs = [item.casefold() for item in normalize_refs(meta.get("refs"))]
            if not any(ref_filter in item for item in all_refs):
                continue

        matched = collect_task_search_result(
            task_dir=child,
            meta=meta,
            terms=terms,
            include_legacy=not args.no_legacy,
            max_hits=args.max_hits,
            loc=loc,
        )
        if matched is not None:
            results.append(matched)

    def result_sort_key(item: TaskSearchResult) -> tuple[int, str, str]:
        """
        Orders search results by match priority, updated_at, and task ID descending.

        :param item: Aggregated task search result
        :returns: Sorting tuple
        """

        return (
            item.priority,
            str(item.meta.get("updated_at", "")),
            str(item.meta.get("id", "")),
        )

    results.sort(key=result_sort_key, reverse=True)
    print(f"MATCHES={len(results)}")
    for item in results:
        meta = item.meta
        dir_id = collapse_single_line(item.task_dir.name)
        title = collapse_single_line(str(meta.get("title", dir_id))) or dir_id
        status_key = str(meta.get("status", "in_progress"))
        status_label = collapse_single_line(str(loc["task_status"].get(status_key, status_key)))
        module_text = collapse_single_line(str(meta.get("module") or "")) or "-"
        updated_at = collapse_single_line(str(meta.get("updated_at") or "")) or "-"
        rel_task_doc = f"{TASKS_DIR_NAME}/{dir_id}/{TASK_DOC_NAME}"
        print(
            f"- [{status_label}] {dir_id} | {title} | "
            f"{loc['search_label_module']}:{module_text} | "
            f"{loc['search_label_updated']}:{updated_at} | {rel_task_doc}"
        )
        for hit in item.hits:
            location = f"{hit.source}:{hit.line_no}" if hit.line_no > 0 else hit.source
            print(f"    * {location} -> {collapse_single_line(hit.snippet)}")

    return 0


def cmd_doctor(args: argparse.Namespace) -> int:
    """
    Audits the entire archive root for malformed metadata, link risks, stale tasks, and lingering sessions.

    :param args: Parsed CLI arguments
    :returns: Process exit code (1 when --strict is set and findings exist, otherwise 0)
    """

    archive_root = resolve_archive_root(args.root)
    tasks_root = archive_root / TASKS_DIR_NAME
    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang)
    loc = get_locale_strings(archive_root, effective_lang)
    today_date = parse_strict_iso_date(parse_iso_date(args.today))

    findings: list[DoctorFinding] = []
    scanned_tasks = 0

    # Audit archive-level config.json before resolving stale_days from it
    config_path = archive_root / CONFIG_FILE_NAME
    if config_path.exists() or config_path.is_symlink():
        if not config_path.is_file():
            findings.append(
                DoctorFinding(
                    category="invalid_config",
                    task_id=CONFIG_FILE_NAME,
                    detail=loc["doctor_invalid_config"].format(error="path is not a regular file"),
                )
            )
            raw_cfg = None
        else:
            try:
                with config_path.open("r", encoding="utf-8-sig") as handle:
                    raw_cfg = json.load(handle)
            except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
                findings.append(
                    DoctorFinding(
                        category="invalid_config",
                        task_id=CONFIG_FILE_NAME,
                        detail=loc["doctor_invalid_config"].format(error=str(exc)),
                    )
                )
                raw_cfg = None

        if raw_cfg is not None and not isinstance(raw_cfg, dict):
            findings.append(
                DoctorFinding(
                    category="invalid_config",
                    task_id=CONFIG_FILE_NAME,
                    detail=loc["doctor_invalid_config"].format(error="root value must be a JSON object"),
                )
            )
        elif isinstance(raw_cfg, dict):
            if "stale_days" in raw_cfg:
                cfg_stale = raw_cfg["stale_days"]
                is_valid_stale = isinstance(cfg_stale, int) and not isinstance(cfg_stale, bool) and cfg_stale >= 0
                if not is_valid_stale:
                    findings.append(
                        DoctorFinding(
                            category="invalid_config",
                            task_id=CONFIG_FILE_NAME,
                            detail=loc["doctor_invalid_config"].format(
                                error=f"stale_days must be a non-negative integer, got {cfg_stale!r}"
                            ),
                        )
                    )

            if "lang" in raw_cfg:
                cfg_lang = raw_cfg["lang"]
                if not isinstance(cfg_lang, str) or not normalize_lang_code(cfg_lang):
                    findings.append(
                        DoctorFinding(
                            category="invalid_config",
                            task_id=CONFIG_FILE_NAME,
                            detail=loc["doctor_invalid_config"].format(
                                error=f"lang must be a valid language code string, got {cfg_lang!r}"
                            ),
                        )
                    )

            if "overrides" in raw_cfg:
                raw_overrides = raw_cfg["overrides"]
                if not isinstance(raw_overrides, dict):
                    findings.append(
                        DoctorFinding(
                            category="invalid_config",
                            task_id=CONFIG_FILE_NAME,
                            detail=loc["doctor_invalid_config"].format(
                                error="overrides must be a JSON object mapping language codes to override objects"
                            ),
                        )
                    )
                else:
                    base_catalog = LOCALES[DEFAULT_LANG]
                    formatter = string.Formatter()
                    for raw_lang_key, raw_override_map in raw_overrides.items():
                        if not isinstance(raw_lang_key, str) or not normalize_lang_code(raw_lang_key):
                            findings.append(
                                DoctorFinding(
                                    category="invalid_config",
                                    task_id=CONFIG_FILE_NAME,
                                    detail=loc["doctor_invalid_config"].format(
                                        error=f"overrides key must be a valid language code, got {raw_lang_key!r}"
                                    ),
                                )
                            )
                            continue

                        if not isinstance(raw_override_map, dict):
                            findings.append(
                                DoctorFinding(
                                    category="invalid_config",
                                    task_id=CONFIG_FILE_NAME,
                                    detail=loc["doctor_invalid_config"].format(
                                        error=f"overrides[{raw_lang_key!r}] must be a JSON object"
                                    ),
                                )
                            )
                            continue

                        for ov_key, ov_val in raw_override_map.items():
                            if ov_key not in base_catalog:
                                findings.append(
                                    DoctorFinding(
                                        category="invalid_config",
                                        task_id=CONFIG_FILE_NAME,
                                        detail=loc["doctor_invalid_config"].format(
                                            error=f"unknown override key '{ov_key}' in overrides[{raw_lang_key!r}]"
                                        ),
                                    )
                                )
                                continue

                            if ov_key in ("task_status", "session_status"):
                                is_valid_map = (
                                    isinstance(ov_val, dict) and
                                    all(
                                        isinstance(k, str) and isinstance(v, str) and k in base_catalog[ov_key]
                                        for k, v in ov_val.items()
                                    )
                                )
                                if not is_valid_map:
                                    findings.append(
                                        DoctorFinding(
                                            category="invalid_config",
                                            task_id=CONFIG_FILE_NAME,
                                            detail=loc["doctor_invalid_config"].format(
                                                error=f"overrides[{raw_lang_key!r}][{ov_key!r}] must map valid status keys to string labels"
                                            ),
                                        )
                                    )
                            elif ov_key in ("index_headers", "sessions_headers"):
                                is_valid_headers = (
                                    isinstance(ov_val, list) and
                                    len(ov_val) == 6 and
                                    all(isinstance(col, str) for col in ov_val)
                                )
                                if not is_valid_headers:
                                    findings.append(
                                        DoctorFinding(
                                            category="invalid_config",
                                            task_id=CONFIG_FILE_NAME,
                                            detail=loc["doctor_invalid_config"].format(
                                                error=f"overrides[{raw_lang_key!r}][{ov_key!r}] must be a 6-item list of strings"
                                            ),
                                        )
                                    )
                            else:
                                is_valid_template = (
                                    isinstance(ov_val, str) and
                                    validate_locale_override_template(base_catalog[ov_key], ov_val, formatter=formatter)
                                )
                                if not is_valid_template:
                                    findings.append(
                                        DoctorFinding(
                                            category="invalid_config",
                                            task_id=CONFIG_FILE_NAME,
                                            detail=loc["doctor_invalid_config"].format(
                                                error=f"invalid template override '{ov_key}' in overrides[{raw_lang_key!r}]"
                                            ),
                                        )
                                    )

    effective_stale_days = resolve_effective_stale_days(archive_root, args.stale_days)

    if tasks_root.is_dir():
        resolved_tasks_root = tasks_root.resolve()
        for child in sorted(tasks_root.iterdir(), key=lambda p: p.name):
            if not child.is_dir():
                continue

            dir_id = collapse_single_line(child.name)
            try:
                is_escaped_dir = child.is_symlink() or child.resolve().parent != resolved_tasks_root
            except (OSError, RuntimeError):
                is_escaped_dir = True

            if is_escaped_dir:
                findings.append(
                    DoctorFinding(
                        category="malformed_meta",
                        task_id=dir_id,
                        detail=loc["doctor_invalid_task_dir"].format(
                            error="task directory cannot be a symbolic link or escape tasks/"
                        ),
                    )
                )
                continue

            try:
                validate_safe_single_segment(child.name, "task id")
            except ValueError as exc:
                findings.append(
                    DoctorFinding(
                        category="malformed_meta",
                        task_id=dir_id,
                        detail=loc["doctor_invalid_task_dir"].format(error=str(exc)),
                    )
                )
                continue
            meta_path = child / META_FILE_NAME
            if not meta_path.is_file():
                findings.append(
                    DoctorFinding(
                        category="malformed_meta",
                        task_id=dir_id,
                        detail=loc["err_missing_meta"].format(meta_file=META_FILE_NAME),
                    )
                )
                continue

            try:
                with meta_path.open("r", encoding="utf-8-sig") as handle:
                    raw_meta = json.load(handle)
                meta = load_meta(child)
            except Exception as exc:
                findings.append(
                    DoctorFinding(
                        category="malformed_meta",
                        task_id=dir_id,
                        detail=loc["err_invalid_meta"].format(meta_file=META_FILE_NAME, error=str(exc)),
                    )
                )
                continue

            scanned_tasks += 1
            task_id = str(meta.get("id", child.name))
            status_key = str(meta.get("status", "in_progress"))
            created_raw = str(meta.get("created_at", ""))
            updated_raw = str(meta.get("updated_at", ""))

            # 0. Check folder-name consistency, field types, ISO dates, and session schema
            if task_id != child.name:
                findings.append(
                    DoctorFinding(
                        category="malformed_meta",
                        task_id=dir_id,
                        detail=loc["doctor_id_mismatch"].format(
                            meta_id=task_id,
                            folder_name=dir_id,
                        ),
                    )
                )

            if isinstance(raw_meta, dict):
                raw_tags = raw_meta.get("tags")
                has_bad_tags = raw_tags is not None and (
                    not isinstance(raw_tags, list) or
                    any(not isinstance(item, str) for item in raw_tags)
                )
                if has_bad_tags:
                    findings.append(
                        DoctorFinding(
                            category="malformed_meta",
                            task_id=dir_id,
                            detail=loc["doctor_invalid_field"].format(field="tags"),
                        )
                    )

                raw_refs = raw_meta.get("refs")
                has_bad_refs = False
                if raw_refs is not None:
                    if isinstance(raw_refs, list):
                        has_bad_refs = any(not isinstance(item, str) for item in raw_refs)
                    elif isinstance(raw_refs, dict):
                        for ref_vals in raw_refs.values():
                            if not isinstance(ref_vals, list) or any(not isinstance(item, str) for item in ref_vals):
                                has_bad_refs = True
                                break
                    else:
                        has_bad_refs = True

                if has_bad_refs:
                    findings.append(
                        DoctorFinding(
                            category="malformed_meta",
                            task_id=dir_id,
                            detail=loc["doctor_invalid_field"].format(field="refs"),
                        )
                    )

                for opt_str_field in ("module", "summary"):
                    opt_val = raw_meta.get(opt_str_field)
                    if opt_val is not None and not isinstance(opt_val, str):
                        findings.append(
                            DoctorFinding(
                                category="malformed_meta",
                                task_id=dir_id,
                                detail=loc["doctor_invalid_field"].format(field=opt_str_field),
                            )
                        )

                raw_task_lang = raw_meta.get("lang")
                if raw_task_lang is not None and (
                    not isinstance(raw_task_lang, str) or not normalize_lang_code(raw_task_lang)
                ):
                    findings.append(
                        DoctorFinding(
                            category="malformed_meta",
                            task_id=dir_id,
                            detail=loc["doctor_invalid_field"].format(field="lang"),
                        )
                    )

            parsed_dates: dict[str, date] = {}
            for date_field, date_value in (("created_at", created_raw), ("updated_at", updated_raw)):
                try:
                    parsed_dates[date_field] = parse_strict_iso_date(date_value)
                except ValueError:
                    findings.append(
                        DoctorFinding(
                            category="malformed_meta",
                            task_id=dir_id,
                            detail=loc["doctor_invalid_date"].format(
                                field=date_field,
                                value=date_value,
                            ),
                        )
                    )

            if "created_at" in parsed_dates and "updated_at" in parsed_dates:
                if parsed_dates["created_at"] > parsed_dates["updated_at"]:
                    findings.append(
                        DoctorFinding(
                            category="malformed_meta",
                            task_id=dir_id,
                            detail=loc["doctor_date_order"].format(
                                created_at=created_raw,
                                updated_at=updated_raw,
                            ),
                        )
                    )

            for idx, entry in enumerate(meta.get("sessions", []), start=1):
                entry_id = entry.get("session_id")
                entry_status = entry.get("status")
                has_valid_id = isinstance(entry_id, str) and bool(entry_id.strip())
                has_valid_status = isinstance(entry_status, str) and entry_status in SESSION_STATUSES
                if not has_valid_id or not has_valid_status:
                    findings.append(
                        DoctorFinding(
                            category="malformed_meta",
                            task_id=dir_id,
                            detail=loc["doctor_invalid_session"].format(
                                index=idx,
                                status=str(entry_status),
                            ),
                        )
                    )

                # Validate optional session timestamps and chronological order
                sess_started_raw = entry.get("started_at")
                sess_updated_raw = entry.get("updated_at")
                sess_started_dt: date | None = None
                sess_updated_dt: date | None = None
                sess_date_invalid = False
                if sess_started_raw is not None:
                    if isinstance(sess_started_raw, str):
                        try:
                            sess_started_dt = parse_strict_iso_date(sess_started_raw)
                        except ValueError:
                            sess_date_invalid = True
                    else:
                        sess_date_invalid = True

                if sess_updated_raw is not None:
                    if isinstance(sess_updated_raw, str):
                        try:
                            sess_updated_dt = parse_strict_iso_date(sess_updated_raw)
                        except ValueError:
                            sess_date_invalid = True
                    else:
                        sess_date_invalid = True

                if (
                    sess_date_invalid or
                    (sess_started_dt is not None and sess_updated_dt is not None and sess_started_dt > sess_updated_dt)
                ):
                    findings.append(
                        DoctorFinding(
                            category="malformed_meta",
                            task_id=dir_id,
                            detail=loc["doctor_invalid_session_date"].format(
                                index=idx,
                                started_at=str(sess_started_raw),
                                updated_at=str(sess_updated_raw),
                            ),
                        )
                    )

            # 1. Check stale active tasks (0 disables stale warnings)
            if effective_stale_days > 0 and status_key in STALE_CHECK_STATUSES:
                try:
                    idle_days = (today_date - parse_strict_iso_date(updated_raw)).days
                    if idle_days >= effective_stale_days:
                        findings.append(
                            DoctorFinding(
                                category="stale_task",
                                task_id=dir_id,
                                detail=loc["doctor_stale_task"].format(
                                    status=status_key,
                                    days=idle_days,
                                    updated_at=updated_raw,
                                ),
                            )
                        )
                except ValueError:
                    pass

            # 2. Check closed tasks with lingering active sessions
            if status_key in CLOSED_TASK_STATUSES:
                active_count = sum(
                    1 for entry in meta.get("sessions", [])
                    if isinstance(entry, dict) and entry.get("status") == "active"
                )
                if active_count > 0:
                    findings.append(
                        DoctorFinding(
                            category="lingering_session",
                            task_id=dir_id,
                            detail=loc["doctor_lingering_session"].format(
                                status=status_key,
                                count=active_count,
                            ),
                        )
                    )

            # 3. Check TASK.md presence and paired metadata header anchors
            task_doc_path = child / TASK_DOC_NAME
            if task_doc_path.is_symlink() or not task_doc_path.is_file():
                findings.append(
                    DoctorFinding(
                        category="malformed_doc",
                        task_id=dir_id,
                        detail=loc["doctor_missing_task_doc"].format(task_doc=TASK_DOC_NAME),
                    )
                )
            else:
                try:
                    task_doc_text = task_doc_path.read_text(encoding="utf-8-sig")
                except (UnicodeDecodeError, OSError):
                    task_doc_text = None

                if task_doc_text is not None:
                    hdr_start = find_marker_span(task_doc_text, TASK_HEADER_START, skip_fences=True)
                    hdr_end = (
                        find_marker_span(
                            task_doc_text,
                            TASK_HEADER_END,
                            start_pos=hdr_start[1],
                            skip_fences=True,
                        )
                        if hdr_start is not None
                        else None
                    )
                    if hdr_start is None or hdr_end is None:
                        findings.append(
                            DoctorFinding(
                                category="malformed_doc",
                                task_id=dir_id,
                                detail=loc["doctor_missing_header_anchors"].format(task_doc=TASK_DOC_NAME),
                            )
                        )

            # 4. Scan documents for temp paths, absolute paths, and broken relative links
            for issue in scan_task_link_issues(child, loc):
                findings.append(
                    DoctorFinding(
                        category="link_issue",
                        task_id=dir_id,
                        detail=(
                            f"[{issue.kind}] {issue.doc_name}:{issue.line_no} "
                            f"({issue.target}) - {issue.message}"
                        ),
                    )
                )

    print(f"SCANNED_TASKS={scanned_tasks}")
    print(f"FINDINGS={len(findings)}")
    for item in findings:
        print(f"- [{item.category}] {item.task_id}: {item.detail}")

    if args.strict and findings:
        return 1

    return 0


def build_rules_block(archive_root_label: str, loc: dict[str, Any]) -> str:
    """
    Renders the anchored 2-line cold-start recall rules block for project instructions.

    :param archive_root_label: Display archive directory name (for example .agent-archive)
    :param loc: Resolved localization string catalog
    :returns: Anchored Markdown rules block
    """

    clean_root = archive_root_label.rstrip("/\\") or DEFAULT_ARCHIVE_ROOT
    lines = [
        RULES_BLOCK_START,
        loc["rules_line_1"].format(root=clean_root),
        loc["rules_line_2"].format(root=clean_root),
        RULES_BLOCK_END,
    ]
    return "\n".join(lines)


def ensure_gitignore_entry(gitignore_path: Path, entry: str, dry_run: bool) -> str:
    """
    Idempotently appends an archive ignore pattern to .gitignore.

    :param gitignore_path: Path to the target .gitignore file
    :param entry: Ignore pattern to ensure (for example .agent-archive/)
    :param dry_run: When True, report planned action without writing disk
    :returns: Action status (unchanged / added / would_add)
    """

    if gitignore_path.exists() and gitignore_path.is_dir():
        raise ValueError(f".gitignore path exists and is a directory: {gitignore_path}")

    normalized_entry = entry.strip().rstrip("/") + "/"
    bare_entry = normalized_entry.rstrip("/")
    existing_bom = detect_file_bom(gitignore_path)
    existing_newline = detect_file_newline(gitignore_path)
    existing_text = ""
    if gitignore_path.is_file():
        existing_text = gitignore_path.read_text(encoding="utf-8-sig")
        equivalent_entries = (
            normalized_entry,
            bare_entry,
            "/" + normalized_entry,
            "/" + bare_entry,
            normalized_entry + "**",
            "/" + normalized_entry + "**",
        )
        for line in existing_text.splitlines():
            stripped = line.strip()
            if stripped in equivalent_entries:
                return "unchanged"

    if dry_run:
        return "would_add"

    prefix = existing_text.rstrip() + "\n\n" if existing_text.strip() else ""
    gitignore_path.parent.mkdir(parents=True, exist_ok=True)
    write_utf8_with_newline(
        gitignore_path,
        prefix + normalized_entry + "\n",
        existing_newline,
        bom=existing_bom,
    )
    return "added"


def infer_rules_project_base(target_path: Path) -> Path:
    """
    Infers the project root directory owning a target rules file.

    Treats <repo>/.cursor/rules/*.mdc and hidden client rule folders (.claude/, .github/,
    .codex/, .agents/) as owned by <repo> instead of the nested config directory.

    :param target_path: Resolved path to AGENTS.md, CLAUDE.md, or .mdc rules file
    :returns: Resolved project base directory
    """

    parent = target_path.parent
    if parent.name == "rules" and parent.parent.name in (".cursor", ".claude", ".agents"):
        return parent.parent.parent

    if parent.name in (".claude", ".github", ".codex", ".agents", ".cursor"):
        return parent.parent

    return parent


def normalize_archive_root_label(raw_root: str, base_dir: Path | None = None) -> str:
    """
    Normalizes the archive root path for display in project rules and .gitignore.

    Preserves nested relative paths (such as docs/.agent-archive) relative to the
    target project base directory instead of stripping parent directories.

    :param raw_root: Raw --root string supplied via CLI
    :param base_dir: Optional project root directory owning the target rules file
    :returns: Clean POSIX-style display path
    """

    cleaned = raw_root.strip().replace("\\", "/")
    while cleaned.startswith("./"):
        cleaned = cleaned[2:]

    cleaned = cleaned.rstrip("/")
    if not cleaned:
        return DEFAULT_ARCHIVE_ROOT

    resolved_base = (base_dir or Path.cwd()).resolve()
    path_obj = Path(raw_root).expanduser()
    if path_obj.is_absolute():
        resolved_root = path_obj.resolve()
    else:
        resolved_root = (resolved_base / path_obj).resolve()

    # Prefer the path relative to the target project root whenever the archive lives inside it
    try:
        rel = resolved_root.relative_to(resolved_base).as_posix()
        if rel and rel != ".":
            return rel
    except ValueError:
        pass

    if path_obj.is_absolute():
        return resolved_root.as_posix()

    return cleaned


def is_empty_generated_mdc(text: str) -> bool:
    """
    Returns True only when a .mdc file contains exclusively the auto-generated frontmatter shell.

    Preserves files starting with horizontal rules (----) or user-customized frontmatter fields.

    :param text: Remaining file content after removing the managed rules block
    :returns: True if only the tool-generated empty YAML frontmatter remains
    """

    stripped = text.strip()
    lines = stripped.splitlines()
    if len(lines) < 2 or lines[0].strip() != "---":
        return False

    # Find closing frontmatter delimiter and verify only tool-generated header lines remain
    for idx in range(1, len(lines)):
        if lines[idx].strip() == "---":
            remainder = "\n".join(lines[idx + 1 :]).strip()
            if remainder != "":
                return False

            fm_lines = [entry.strip() for entry in lines[1:idx] if entry.strip()]
            if not fm_lines:
                return False

            for fm_line in fm_lines:
                is_generated_desc = fm_line.startswith("description: Task archiving reminders for ")
                is_generated_apply = fm_line == "alwaysApply: true"
                if not (is_generated_desc or is_generated_apply):
                    return False

            return True

    return False


def cmd_setup_rules(args: argparse.Namespace) -> int:
    """
    Idempotently installs, updates, or removes the 2-line cold-start rules block in a project rules file.

    :param args: Parsed CLI arguments
    :returns: Process exit code (0 on success)
    """

    if args.remove and args.gitignore:
        raise ValueError("--gitignore cannot be combined with --remove.")

    raw_target = Path(args.target).expanduser()
    is_target_symlink = raw_target.is_symlink()
    if is_target_symlink and not raw_target.exists():
        raise ValueError(f"Target rules path is a broken symbolic link: {raw_target}")

    target_path = raw_target.resolve()
    if target_path.exists() and target_path.is_dir():
        raise ValueError(f"Target rules path exists and is a directory: {target_path}")

    # Infer project root from the caller-facing link location so symlinked rule files stay bound to this repo
    logical_target = raw_target.parent.resolve() / raw_target.name
    project_base = infer_rules_project_base(logical_target)
    if args.root is None:
        archive_root = (project_base / DEFAULT_ARCHIVE_ROOT).resolve()
        root_label = DEFAULT_ARCHIVE_ROOT
    else:
        raw_root_path = Path(args.root).expanduser()
        if raw_root_path.is_absolute():
            archive_root = raw_root_path.resolve()
        else:
            archive_root = (project_base / raw_root_path).resolve()

        if archive_root == project_base:
            raise ValueError("--root cannot point to the project root directory itself.")

        if args.gitignore:
            try:
                archive_root.relative_to(project_base)
            except ValueError as exc:
                raise ValueError(
                    "--gitignore cannot be used when --root points outside the target project directory."
                ) from exc

        root_label = normalize_archive_root_label(args.root, base_dir=project_base)

    effective_lang = resolve_effective_lang(archive_root, cli_lang=args.lang)
    loc = get_locale_strings(archive_root, effective_lang)
    block = build_rules_block(root_label, loc)

    existing_newline = detect_file_newline(target_path)
    existing_bom = detect_file_bom(target_path)
    existing_text = target_path.read_text(encoding="utf-8-sig") if target_path.is_file() else ""
    start_span = find_marker_span(existing_text, RULES_BLOCK_START, skip_fences=True)
    end_span = (
        find_marker_span(existing_text, RULES_BLOCK_END, start_pos=start_span[1], skip_fences=True)
        if start_span is not None
        else None
    )
    has_block = start_span is not None and end_span is not None

    if args.remove:
        if not has_block:
            print("RULES_ACTION=absent")
            print(f"TARGET={target_path}")
            return 0

        # Strip every managed rules block outside code fences so duplicated blocks are also cleaned up
        new_text = existing_text
        while True:
            rem_start_span = find_marker_span(new_text, RULES_BLOCK_START, skip_fences=True)
            if rem_start_span is None:
                break

            rem_end_span = find_marker_span(
                new_text,
                RULES_BLOCK_END,
                start_pos=rem_start_span[1],
                skip_fences=True,
            )
            if rem_end_span is None:
                break

            before = new_text[: rem_start_span[0]].rstrip()
            after = re.sub(r"^(?:[ \t]*\r?\n)+", "", new_text[rem_end_span[1] :])
            if before and after:
                new_text = before + "\n\n" + after
            elif before:
                new_text = before + "\n"
            elif after:
                new_text = after
            else:
                new_text = ""

        # Delete regular files when removing the managed block leaves them empty; keep symlink targets intact
        should_delete_file = (
            not is_target_symlink and (
                new_text.strip() == "" or
                (target_path.suffix.lower() == ".mdc" and is_empty_generated_mdc(new_text))
            )
        )
        if should_delete_file:
            if args.dry_run:
                print("RULES_ACTION=would_remove_file")
            else:
                target_path.unlink()
                print("RULES_ACTION=removed_file")
        else:
            if args.dry_run:
                print("RULES_ACTION=would_remove")
            else:
                write_utf8_with_newline(target_path, new_text, existing_newline, bom=existing_bom)
                print("RULES_ACTION=removed")

        print(f"TARGET={target_path}")
        return 0

    if has_block:
        assert start_span is not None and end_span is not None
        new_text = (
            existing_text[: start_span[0]]
            + block
            + existing_text[end_span[1] :]
        )
        action = "unchanged" if new_text == existing_text else ("would_update" if args.dry_run else "updated")
    elif existing_text.strip():
        new_text = existing_text.rstrip() + "\n\n" + block + "\n"
        action = "would_append" if args.dry_run else "appended"
    else:
        # Add Cursor alwaysApply frontmatter automatically for new .mdc rule files
        if target_path.suffix.lower() == ".mdc":
            frontmatter = (
                "---\n"
                f"description: Task archiving reminders for {root_label}/\n"
                "alwaysApply: true\n"
                "---\n\n"
            )
            new_text = frontmatter + block + "\n"
        else:
            new_text = block + "\n"

        action = "would_create" if args.dry_run else "created"

    gitignore_path: Path | None = None
    if args.gitignore:
        raw_gitignore = Path(args.gitignore_path).expanduser() if args.gitignore_path else (project_base / ".gitignore")
        if raw_gitignore.is_symlink() and not raw_gitignore.exists():
            raise ValueError(f".gitignore path is a broken symbolic link: {raw_gitignore}")

        gitignore_path = raw_gitignore.resolve()
        if gitignore_path.exists() and gitignore_path.is_dir():
            raise ValueError(f".gitignore path exists and is a directory: {gitignore_path}")

    if not args.dry_run and action != "unchanged":
        target_path.parent.mkdir(parents=True, exist_ok=True)
        write_utf8_with_newline(target_path, new_text, existing_newline, bom=existing_bom)

    print(f"RULES_ACTION={action}")
    print(f"TARGET={target_path}")

    if args.gitignore:
        assert gitignore_path is not None
        gi_action = ensure_gitignore_entry(gitignore_path, root_label, args.dry_run)
        print(f"GITIGNORE_ACTION={gi_action}")
        print(f"GITIGNORE_PATH={gitignore_path}")

    if args.dry_run:
        print("--- PREVIEW ---")
        print(block)

    return 0


# endregion


# region CLI Entrypoint


def build_parser() -> argparse.ArgumentParser:
    """
    Constructs the command-line argument parser and registers all subcommands.

    :returns: Configured ArgumentParser instance
    """

    parser = argparse.ArgumentParser(
        description=(
            "Checkpoint-first task archive CLI managing specs, iteration logs, "
            "session indexes, verification evidence, diagnostics, search, and root INDEX.md."
        )
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    # init subcommand
    init_parser = subparsers.add_parser("init", help="Create a new task folder and document skeletons")
    init_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    init_parser.add_argument("--slug", required=True, help="Short topic slug for folder naming")
    init_parser.add_argument("--title", required=True, help="Task title in the target language")
    builtin_langs_text = ", ".join(BUILTIN_LANGS)
    init_parser.add_argument(
        "--lang",
        default=None,
        help=f"Language code for generated docs (built-in: {builtin_langs_text}; custom codes via config.json)",
    )
    init_parser.add_argument(
        "--status",
        default="draft",
        choices=TASK_STATUSES,
        help="Initial task lifecycle status",
    )
    init_parser.add_argument("--module", default="", help="Subsystem or module name")
    init_parser.add_argument("--summary", default="", help="One-sentence goal and current outcome")
    init_parser.add_argument(
        "--ref",
        action="append",
        help="External reference ID (for example PR#42, JIRA-123, CL:12345), repeatable or comma-separated",
    )
    init_parser.add_argument("--tags", action="append", help="Tags, repeatable or comma-separated")
    init_parser.add_argument("--agent", default="Unknown", help="Agent platform name")
    init_parser.add_argument("--session-id", default="", help="Initial session ID (auto-generated if omitted with --agent/--auto-session)")
    init_parser.add_argument(
        "--session-status",
        default=None,
        choices=SESSION_STATUSES,
        help="Initial session status (defaults from --status: done/abandoned for closed tasks, active otherwise)",
    )
    init_parser.add_argument("--session-summary", default="", help="Initial session summary")
    init_parser.add_argument(
        "--auto-session",
        action="store_true",
        help="Generate and register a fallback session ID automatically",
    )
    init_parser.add_argument("--date", default=None, help="Override date YYYY-MM-DD (default: today)")
    init_parser.set_defaults(handler=cmd_init)

    # log-session subcommand
    session_parser = subparsers.add_parser("log-session", help="Register or update a session entry (safe to re-run)")
    session_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    session_parser.add_argument("--task", required=True, help="Task folder name (for example 20261204_slug)")
    session_parser.add_argument(
        "--session-id",
        default="",
        help="Unique session identifier (auto-generated and printed when omitted)",
    )
    session_parser.add_argument("--agent", default="Unknown", help="Agent platform name")
    session_parser.add_argument("--lang", default=None, help="Optional language override")
    session_parser.add_argument(
        "--status",
        default=None,
        choices=SESSION_STATUSES,
        help="Session lifecycle status (defaults from task status: done/abandoned for closed tasks, active otherwise)",
    )
    session_parser.add_argument("--summary", required=True, help="Goal or latest milestone summary for this session")
    session_parser.add_argument(
        "--supersede-active",
        action="store_true",
        help="Mark other currently active sessions as superseded during takeover",
    )
    session_parser.add_argument("--date", default=None, help="Override date YYYY-MM-DD (default: today)")
    session_parser.set_defaults(handler=cmd_log_session)

    # log-change subcommand
    change_parser = subparsers.add_parser("log-change", help="Append an iteration or review entry to CHANGELOG.md")
    change_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    change_parser.add_argument("--task", required=True, help="Task folder name")
    change_parser.add_argument("--title", required=True, help="Title of this iteration or review round")
    change_parser.add_argument("--summary", required=True, help="Summary of changes")
    change_parser.add_argument("--reason", default="", help="Reason and decision rationale")
    change_parser.add_argument("--verification", default="", help="Verification status for this round")
    change_parser.add_argument("--ref", action="append", help="Additional reference IDs, repeatable or comma-separated")
    change_parser.add_argument("--lang", default=None, help="Optional language override")
    change_parser.add_argument("--date", default=None, help="Override date YYYY-MM-DD (default: today)")
    change_parser.set_defaults(handler=cmd_log_change)

    # collect subcommand
    collect_parser = subparsers.add_parser("collect", help="Copy verification reports or screenshots into evidence/")
    collect_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    collect_parser.add_argument("--task", required=True, help="Task folder name")
    collect_parser.add_argument(
        "--from",
        dest="sources",
        action="append",
        required=True,
        help="Source file path, repeatable for multiple files",
    )
    collect_parser.add_argument(
        "--kind",
        default="auto",
        choices=("auto", "report", "screenshot"),
        help="Evidence bucket routing (default: auto by extension)",
    )
    collect_parser.add_argument("--name", default=None, help="Custom destination filename (single source only)")
    collect_parser.add_argument("--overwrite", action="store_true", help="Overwrite existing file with different content")
    collect_parser.add_argument("--lang", default=None, help="Optional language override")
    collect_parser.add_argument("--date", default=None, help="Override date YYYY-MM-DD (default: today)")
    collect_parser.set_defaults(handler=cmd_collect)

    # set-status subcommand
    status_parser = subparsers.add_parser("set-status", help="Update task status and run link health checks")
    status_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    status_parser.add_argument("--task", required=True, help="Task folder name")
    status_parser.add_argument(
        "--status",
        required=True,
        choices=TASK_STATUSES,
        help="Target task status",
    )
    status_parser.add_argument("--summary", default=None, help="Update one-sentence task summary")
    status_parser.add_argument("--ref", action="append", help="Additional reference IDs, repeatable or comma-separated")
    status_parser.add_argument("--lang", default=None, help="Optional language override")
    status_parser.add_argument(
        "--close-sessions",
        action="store_true",
        help="Transition active sessions to done or abandoned to match task status",
    )
    status_parser.add_argument(
        "--no-check-links",
        action="store_true",
        help="Skip link and temp-path health checks",
    )
    status_parser.add_argument("--date", default=None, help="Override date YYYY-MM-DD (default: today)")
    status_parser.set_defaults(handler=cmd_set_status)

    # checkpoint compound subcommand
    cp_parser = subparsers.add_parser(
        "checkpoint",
        help="Update status, changelog, session, evidence, header, and index in one call",
    )
    cp_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    cp_parser.add_argument("--task", required=True, help="Task folder name")
    cp_parser.add_argument("--status", default=None, choices=TASK_STATUSES, help="Optional new task status")
    cp_parser.add_argument("--module", default=None, help="Optional updated subsystem or module name")
    cp_parser.add_argument("--tags", action="append", help="Additional tags, repeatable or comma-separated")
    cp_parser.add_argument("--summary", default=None, help="Optional updated one-sentence task summary")
    cp_parser.add_argument("--ref", action="append", help="Additional reference IDs, repeatable or comma-separated")
    cp_parser.add_argument("--change-title", default=None, help="Optional changelog entry heading")
    cp_parser.add_argument("--change-summary", default=None, help="Changelog change summary (paired with --change-title)")
    cp_parser.add_argument("--reason", default="", help="Optional decision rationale for changelog entry")
    cp_parser.add_argument("--verification", default="", help="Optional verification note for changelog entry")
    cp_parser.add_argument("--agent", default="Unknown", help="Agent platform name for session update")
    cp_parser.add_argument("--session-id", default="", help="Session ID to update (auto-generated if omitted with --session-summary)")
    cp_parser.add_argument(
        "--session-status",
        default=None,
        choices=SESSION_STATUSES,
        help="Session status (defaults from target task status: done/abandoned for closed tasks, active otherwise)",
    )
    cp_parser.add_argument("--session-summary", default=None, help="Optional session summary to register or refresh")
    cp_parser.add_argument(
        "--supersede-active",
        action="store_true",
        help="Mark other currently active sessions as superseded",
    )
    cp_parser.add_argument(
        "--close-sessions",
        action="store_true",
        help="Transition active sessions to done or abandoned to match task status",
    )
    cp_parser.add_argument(
        "--from",
        dest="sources",
        action="append",
        help="Optional evidence source file path, repeatable",
    )
    cp_parser.add_argument(
        "--kind",
        default="auto",
        choices=("auto", "report", "screenshot"),
        help="Evidence bucket routing for --from files",
    )
    cp_parser.add_argument("--name", default=None, help="Custom destination filename (single --from source only)")
    cp_parser.add_argument("--overwrite", action="store_true", help="Overwrite differing evidence files")
    cp_parser.add_argument("--no-check-links", action="store_true", help="Skip link and temp-path health checks")
    cp_parser.add_argument("--lang", default=None, help="Optional language override")
    cp_parser.add_argument("--date", default=None, help="Override date YYYY-MM-DD (default: today)")
    cp_parser.set_defaults(handler=cmd_checkpoint)

    # index subcommand
    index_parser = subparsers.add_parser("index", help="Rescan tasks and regenerate INDEX.md")
    index_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    index_parser.add_argument("--lang", default=None, help="Language code for INDEX.md")
    index_parser.add_argument(
        "--save-config",
        action="store_true",
        help="Persist --lang and --stale-days into <root>/config.json",
    )
    index_parser.add_argument(
        "--stale-days",
        type=int,
        default=None,
        help="Idle-day threshold for marking active tasks as stale (0 disables stale warnings)",
    )
    index_parser.add_argument("--today", default=None, help="Override reference date YYYY-MM-DD")
    index_parser.set_defaults(handler=cmd_index)

    # search subcommand
    search_parser = subparsers.add_parser("search", help="Search archived tasks by keyword, module, status, or ref")
    search_parser.add_argument("query", nargs="*", help="Case-insensitive keywords (all must match)")
    search_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    search_parser.add_argument("--module", default="", help="Filter by module substring")
    search_parser.add_argument(
        "--status",
        default="",
        choices=("",) + TASK_STATUSES,
        help="Filter by task status",
    )
    search_parser.add_argument("--ref", default="", help="Filter by reference ID substring")
    search_parser.add_argument("--lang", default=None, help="Optional language override for output labels")
    search_parser.add_argument(
        "--max-hits",
        type=int,
        default=3,
        help="Maximum matching snippets displayed per task",
    )
    search_parser.add_argument(
        "--no-legacy",
        action="store_true",
        help="Skip legacy/ subdirectories and search only metadata and core docs",
    )
    search_parser.set_defaults(handler=cmd_search)

    # doctor subcommand
    doctor_parser = subparsers.add_parser(
        "doctor",
        help="Audit the entire archive for invalid config, malformed metadata, link risks, stale tasks, and lingering sessions",
    )
    doctor_parser.add_argument("--root", default=DEFAULT_ARCHIVE_ROOT, help="Archive root directory")
    doctor_parser.add_argument(
        "--stale-days",
        type=int,
        default=None,
        help="Override stale-day threshold (0 disables stale warnings)",
    )
    doctor_parser.add_argument("--today", default=None, help="Override reference date YYYY-MM-DD")
    doctor_parser.add_argument("--lang", default=None, help="Optional language override")
    doctor_parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit with code 1 if any diagnostic finding is reported",
    )
    doctor_parser.set_defaults(handler=cmd_doctor)

    # setup-rules subcommand
    rules_parser = subparsers.add_parser(
        "setup-rules",
        help="Install, update, or remove the 2-line startup recall rule in AGENTS.md / CLAUDE.md / .mdc",
    )
    rules_parser.add_argument(
        "--target",
        default="AGENTS.md",
        help="Target rules file path (for example AGENTS.md, CLAUDE.md, or .cursor/rules/task-archive.mdc)",
    )
    rules_parser.add_argument(
        "--root",
        default=None,
        help="Archive root directory (defaults to .agent-archive beside the target project root)",
    )
    rules_parser.add_argument(
        "--lang",
        default=None,
        help=f"Language code for the rules snippet ({builtin_langs_text}, or custom config.json code)",
    )
    rules_parser.add_argument(
        "--gitignore",
        action="store_true",
        help="Also ensure the archive root directory is listed in .gitignore",
    )
    rules_parser.add_argument(
        "--gitignore-path",
        default=None,
        help="Path to .gitignore when --gitignore is enabled (defaults to .gitignore beside the target project root)",
    )
    rules_parser.add_argument(
        "--remove",
        action="store_true",
        help="Remove the managed task-archive rules block from --target",
    )
    rules_parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview planned changes without modifying files",
    )
    rules_parser.set_defaults(handler=cmd_setup_rules)

    return parser


def main(argv: list[str] | None = None) -> int:
    """
    CLI entrypoint handling argument parsing, dispatch, and structured error reporting.

    :param argv: Optional argument list (defaults to sys.argv)
    :returns: Process exit code
    """

    # Ensure non-ASCII titles and search snippets never crash under Windows legacy codepages
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        return int(args.handler(args))
    except (FileNotFoundError, ValueError, OSError) as exc:
        log_error("main", "Command execution failed.", Error=str(exc))
        return 1


if __name__ == "__main__":
    sys.exit(main())
