#!/usr/bin/env python3
"""Deduplicate paper metadata, build/merge exports/references.bib and <topic-slug>_matrix.md,
export RIS/CSV/PRISMA, check DOI/URL links, and verify reports & manuscript citations.

Uses only the Python 3 standard library. Supports canonical 3-layer topic layouts
(`paper-research/<topic-slug>/`) with safe incremental updates preserving cite_keys,
Source Scope tags, and analytical notes.
"""

from __future__ import annotations

import argparse
import csv
from dataclasses import dataclass, field
from datetime import datetime, timezone
import io
import json
from pathlib import Path
import re
import sys
from typing import Any, Callable
import urllib.error
import urllib.request

_SCRIPT_DIR = Path(__file__).resolve().parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))

from _common import (  # noqa: E402
    CACHE_SUBDIR,
    DEFAULT_OUT_DIR,
    TITLE_STOPWORDS,
    USER_AGENT_BASE,
    build_user_agent as _build_user_agent,
    discover_latest_topic_dir,
    extract_created_timestamp,
    extract_surname as _extract_surname,
    extract_title_keyword as _extract_title_keyword,
    format_bib_metadata_header,
    format_md_metadata_block,
    format_timestamp_hm,
    generate_cite_key_from_parts,
    infer_topic_slug,
    normalize_arxiv_id,
    normalize_doi,
    normalize_title,
    normalize_whitespace,
    resolve_topic_layout,
    resolve_topic_out_dir,
    to_ascii_slug,
    url_host_is,
    write_text as _write_text,
)
from _venue_rank import VALID_RANKS, is_valid_rank, rank_venue  # noqa: E402

ENTRY_TYPE_PRIORITY = {
    "article": 4,
    "inproceedings": 4,
    "book": 3,
    "misc": 1,
}

RIS_TYPE_MAP = {
    "article": "JOUR",
    "inproceedings": "CONF",
    "book": "BOOK",
    "misc": "GEN",
}

MATRIX_HEADER_EN = (
    "| Cite Key | Title | Authors (Year) | Venue & Metrics | DOI/URL | Source Scope | "
    "Topic/Tag | Summary / Notes |"
)
MATRIX_HEADER_VI = (
    "| Mã trích dẫn | Tiêu đề gốc | Tác giả (Năm) | Nguồn & Chỉ số | "
    "DOI/URL | Phạm vi nguồn | Chủ đề / Nhãn | Tóm tắt / Ghi chú |"
)
MATRIX_HEADER = MATRIX_HEADER_EN
MATRIX_SEPARATOR = (
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |"
)
DEFAULT_PLACEHOLDER_EN = "_Not analyzed yet_"
DEFAULT_PLACEHOLDER_VI = "_Chưa phân tích_"
DEFAULT_PLACEHOLDER = DEFAULT_PLACEHOLDER_EN
NO_ABSTRACT_PLACEHOLDER_EN = "_No open abstract from API (title/metadata only)_"
NO_ABSTRACT_PLACEHOLDER_VI = "_Không có abstract mở từ API (chỉ có tiêu đề/metadata)_"
SHORT_ABSTRACT_THRESHOLD = 250
SHORT_ABSTRACT_PREFIX = "[Inferred: Title + Snippet]"
NEEDS_FULLTEXT_TAG = "[NEEDS FULL-TEXT CHECK]"
UNTOUCHED_PLACEHOLDERS = {
    "_TBD_",
    DEFAULT_PLACEHOLDER_EN,
    DEFAULT_PLACEHOLDER_VI,
    NO_ABSTRACT_PLACEHOLDER_EN,
    NO_ABSTRACT_PLACEHOLDER_VI,
}
LANG_LABELS: dict[str, dict[str, str]] = {
    "en": {
        "matrix_heading": "# Literature Matrix",
        "matrix_header": MATRIX_HEADER_EN,
        "matrix_note": (
            "> Auto-maintained by `scripts/build_bib.py` (compact 8 columns). `Venue & Metrics` shows only "
            "verified CORE 2023 conference ranks or real OpenAlex journal metrics (`2yr-IF`, `h-index`). "
            "`Summary / Notes` auto-populates from real abstracts and preserves structured `--notes-json` notes."
        ),
        "placeholder": DEFAULT_PLACEHOLDER_EN,
        "no_abstract": NO_ABSTRACT_PLACEHOLDER_EN,
        "method_lbl": "Method",
        "limits_lbl": "Limits",
        "relevance_lbl": "Relevance",
        "prisma_heading": "# PRISMA 2020 Systematic Review Flow Summary",
        "prisma_heading_hybrid": "# PRISMA 2020 Systematic Review Flow Summary (Hybrid Search)",
        "prisma_diagram_heading": "## PRISMA 2020 Flow Diagram (ASCII)",
        "no_source_data": "No database counts recorded",
        "none_recorded": "  - (none recorded)",
    },
    "vi": {
        "matrix_heading": "# Ma trận Tổng quan Tài liệu",
        "matrix_header": MATRIX_HEADER_VI,
        "matrix_note": (
            "> Được cập nhật tự động bởi `scripts/build_bib.py` (8 cột gọn). Cột `Nguồn & Chỉ số` chỉ hiển thị "
            "xếp hạng CORE 2023 hoặc chỉ số OpenAlex thật (`2yr-IF`, `h-index`). Cột `Tóm tắt / Ghi chú` tự động "
            "trích từ abstract thật và ưu tiên ghi chú sâu từ `--notes-json` / `.cache/analysis_notes.json`."
        ),
        "placeholder": DEFAULT_PLACEHOLDER_VI,
        "no_abstract": NO_ABSTRACT_PLACEHOLDER_VI,
        "method_lbl": "Phương pháp",
        "limits_lbl": "Hạn chế",
        "relevance_lbl": "Liên quan",
        "prisma_heading": "# Tổng hợp Sàng lọc PRISMA 2020",
        "prisma_heading_hybrid": "# Tổng hợp Sàng lọc PRISMA 2020 (Tìm kiếm lai)",
        "prisma_diagram_heading": "## Sơ đồ Luồng PRISMA 2020 (ASCII)",
        "no_source_data": "Chưa có dữ liệu nguồn",
        "none_recorded": "  - (chưa ghi nhận)",
    },
}
VALID_SOURCE_SCOPES = {"full-text", "pdf-ready", "abstract-only"}
DEFAULT_SOURCE_SCOPE = "abstract-only"
VALID_LANGS = ("auto", "vi", "en")
SCREENING_STATS_FILE = "screening_stats.json"
ANALYSIS_NOTES_FILE = "analysis_notes.json"
PAPERS_STATE_FILE = "papers_state.json"
PRISMA_SUMMARY_FILE = "prisma_summary.md"
CSV_FILE = "papers.csv"
CSV_COLUMNS = (
    "cite_key",
    "title",
    "authors",
    "year",
    "venue",
    "rank_quartile",
    "doi",
    "url",
    "source_scope",
    "retracted",
    "discovery_method",
    "hop",
    "citations",
    "tag",
    "abstract",
    "ieee_reference",
)
SNOWBALL_SOURCES = {"openalex_backward", "openalex_forward"}
_NUMERIC_CSV_RE = re.compile(r"^-?\d+(?:\.\d+)?$")
NOTES_TEMPLATE_FILE = "notes_batch.json"
REPORT_FORBIDDEN_COLUMNS = {
    "datasets / benchmarks",
    "datasets / testbeds",
    "datasets",
    "benchmarks",
    "key metrics",
    "key metrics / findings",
    "metrics",
    "bộ dữ liệu",
    "bộ dữ liệu / benchmark",
    "chỉ số chính",
}
REPORT_EXPECTED_COL_COUNT = 7
UNTRANSLATED_VI_MARKER = "_[Chưa dịch sang tiếng Việt]_"
REPORT_SECTION_RE = re.compile(
    r"^#{2,3}\s+(?:\d+\.\s*)?(?:closest prior art|so sánh các bài gần nhất)",
    re.IGNORECASE,
)
REPORT_PLACEHOLDER_MARKERS = (
    "_TBD_",
    "_Not analyzed yet_",
    "_Chưa phân tích_",
    UNTRANSLATED_VI_MARKER,
)
RESEARCH_LOG_FILE = "research_log.md"
RETRACTED_COMMENT_RE = re.compile(r"^%\s*\[RETRACTED\](?:\s+(.*))?$", re.IGNORECASE)

VIETNAMESE_DIACRITIC_RE = re.compile(
    r"[ăâđêôơưĂÂĐÊÔƠƯàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩ"
    r"òóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]"
)
VIETNAMESE_HINT_WORDS = {
    "nghien", "cuu", "bai", "bao", "tai", "lieu", "phuong", "phap",
    "tong", "quan", "kiem", "tra", "trung", "y", "tuong", "trich", "dan",
}

LATEX_CITE_RE = re.compile(
    r"\\(?:cite|citep|citet|citealt|citealp|citeauthor|citeyear|"
    r"parencite|textcite|autocite|footcite|nocite)\*?"
    r"(?:\[[^\]]*\])?(?:\[[^\]]*\])?\{([^}]+)\}"
)
PANDOC_CITE_BLOCK_RE = re.compile(r"\[([^\]]*@[A-Za-z0-9_:-]+[^\]]*)\]")
PANDOC_KEY_RE = re.compile(r"(?<![A-Za-z0-9._%+-])@([A-Za-z0-9][A-Za-z0-9_:-]*)")


@dataclass
class BibEntry:
    """Normalized bibliography entry shared across JSON, BibTeX, RIS, and Markdown matrix."""

    cite_key: str = ""
    entry_type: str = "misc"
    title: str = ""
    authors: list[str] = field(default_factory=list)
    year: int | None = None
    venue: str = ""
    volume: str = ""
    number: str = ""
    pages: str = ""
    month: str = ""
    doi: str = ""
    arxiv_id: str = ""
    primary_category: str = ""
    url: str = ""
    abstract: str = ""
    citation_count: int | None = None
    source: str = ""
    source_scope: str = DEFAULT_SOURCE_SCOPE
    tag: str = ""
    local_pdf: str = ""
    retracted: bool = False
    retraction_reason: str | None = None
    abstract_status: str = ""
    discovery_method: str = ""
    hop: int | None = None
    seed_id: str = ""
    openalex_id: str = ""
    extra_fields: dict[str, str] = field(default_factory=dict)


def escape_latex(text: str) -> str:
    """Escape special LaTeX characters safely for BibTeX text fields."""
    if not text:
        return ""
    replacements = {
        "\\": r"\textbackslash{}",
        "{": r"\{",
        "}": r"\}",
        "&": r"\&",
        "%": r"\%",
        "$": r"\$",
        "#": r"\#",
        "_": r"\_",
        "~": r"\textasciitilde{}",
        "^": r"\textasciicircum{}",
    }
    return "".join(replacements.get(ch, ch) for ch in text)


def unescape_latex(text: str) -> str:
    """Reverse escape_latex so incremental BibTeX round-trips stay idempotent."""
    if not text:
        return ""
    result = text
    pairs = [
        (r"\textbackslash{}", "\x00BACKSLASH\x00"),
        (r"\textasciitilde{}", "~"),
        (r"\textasciicircum{}", "^"),
        (r"\{", "{"),
        (r"\}", "}"),
        (r"\&", "&"),
        (r"\%", "%"),
        (r"\$", "$"),
        (r"\#", "#"),
        (r"\_", "_"),
    ]
    for src, dst in pairs:
        result = result.replace(src, dst)
    return result.replace("\x00BACKSLASH\x00", "\\")


def sanitize_url_for_bib(value: str) -> str:
    """Keep URLs/DOIs valid for BibTeX while stripping stray braces/newlines."""
    return normalize_whitespace(value).replace("{", "").replace("}", "")


def generate_cite_key(entry: BibEntry, used_keys: set[str]) -> str:
    """Generate a deterministic, collision-free ASCII BibTeX cite_key."""
    return generate_cite_key_from_parts(
        authors=entry.authors,
        year=entry.year,
        title=entry.title,
        used_keys=used_keys,
    )


def _is_generic_venue(venue: str) -> bool:
    v = venue.strip().lower()
    return not v or v in {"arxiv", "arxiv preprint", "preprint"}


def _merge_tags(*raw_tags: str) -> str:
    """Merge comma-separated topic tags without duplicates, preserving order."""
    merged: list[str] = []
    seen: set[str] = set()
    for raw in raw_tags:
        for part in str(raw or "").split(","):
            token = normalize_whitespace(part)
            if not token or token == "-":
                continue
            low = token.lower()
            if low not in seen:
                seen.add(low)
                merged.append(token)
    return ", ".join(merged)


def _is_preprint_entry(entry: BibEntry) -> bool:
    has_published_doi = bool(entry.doi) and not entry.doi.startswith("10.48550/arxiv")
    return (entry.entry_type == "misc" or _is_generic_venue(entry.venue)) and not has_published_doi


def _is_published_entry(entry: BibEntry) -> bool:
    has_published_doi = bool(entry.doi) and not entry.doi.startswith("10.48550/arxiv")
    return entry.entry_type in {"article", "inproceedings", "book"} and (
        not _is_generic_venue(entry.venue) or has_published_doi
    )


def merge_entries(primary: BibEntry, incoming: BibEntry) -> BibEntry:
    """Merge duplicate entries, preserving primary cite_key and enriching metadata."""
    merged = BibEntry(
        cite_key=primary.cite_key or incoming.cite_key,
        entry_type=primary.entry_type,
        title=primary.title or incoming.title,
        authors=list(primary.authors),
        year=primary.year,
        venue=primary.venue,
        volume=primary.volume or incoming.volume,
        number=primary.number or incoming.number,
        pages=primary.pages or incoming.pages,
        month=primary.month or incoming.month,
        doi=primary.doi or incoming.doi,
        arxiv_id=primary.arxiv_id or incoming.arxiv_id,
        primary_category=primary.primary_category or incoming.primary_category,
        url=primary.url or incoming.url,
        abstract=primary.abstract,
        citation_count=primary.citation_count,
        source=primary.source or incoming.source,
        source_scope=max(
            (primary.source_scope, incoming.source_scope),
            key={"abstract-only": 0, "pdf-ready": 1, "full-text": 2}.get,
        ),
        tag=_merge_tags(primary.tag, incoming.tag),
        local_pdf=primary.local_pdf or incoming.local_pdf,
        retracted=bool(primary.retracted or incoming.retracted),
        retraction_reason=primary.retraction_reason or incoming.retraction_reason,
        abstract_status=primary.abstract_status or incoming.abstract_status,
        extra_fields={**incoming.extra_fields, **primary.extra_fields},
    )

    p_rank = ENTRY_TYPE_PRIORITY.get(primary.entry_type, 1)
    i_rank = ENTRY_TYPE_PRIORITY.get(incoming.entry_type, 1)
    if i_rank > p_rank:
        merged.entry_type = incoming.entry_type

    if _is_generic_venue(merged.venue) and not _is_generic_venue(incoming.venue):
        merged.venue = incoming.venue
    elif not merged.venue and incoming.venue:
        merged.venue = incoming.venue

    if len(incoming.authors) > len(merged.authors):
        merged.authors = list(incoming.authors)

    if merged.year is None and incoming.year is not None:
        merged.year = incoming.year
    elif i_rank > p_rank and incoming.year is not None:
        merged.year = incoming.year

    if merged.doi and (not merged.url or url_host_is(merged.url, "openalex.org")):
        merged.url = f"https://doi.org/{merged.doi}"
    elif not merged.url and incoming.url:
        merged.url = incoming.url

    if len(incoming.abstract) > len(merged.abstract):
        merged.abstract = incoming.abstract
    if merged.abstract:
        merged.abstract_status = classify_abstract_status(merged.abstract)
    elif primary.abstract_status == "missing" or incoming.abstract_status == "missing":
        merged.abstract_status = "missing"
    if incoming.citation_count is not None:
        if merged.citation_count is None or incoming.citation_count > merged.citation_count:
            merged.citation_count = incoming.citation_count

    if incoming.source and incoming.source not in merged.source.split(","):
        merged.source = f"{merged.source},{incoming.source}".strip(",")

    dm_primary = (primary.discovery_method or "").strip().lower()
    dm_incoming = (incoming.discovery_method or "").strip().lower()
    if dm_primary and dm_incoming and dm_primary != dm_incoming:
        merged.discovery_method = "both"
    elif dm_incoming and not dm_primary:
        merged.discovery_method = dm_incoming
    else:
        merged.discovery_method = dm_primary

    hops = [h for h in (primary.hop, incoming.hop) if h is not None]
    merged.hop = min(hops) if hops else None
    if not merged.seed_id and incoming.seed_id:
        merged.seed_id = incoming.seed_id
    if not merged.openalex_id and incoming.openalex_id:
        merged.openalex_id = incoming.openalex_id

    return merged


def _find_duplicate_index(
    entry: BibEntry,
    doi_index: dict[str, int],
    arxiv_index: dict[str, int],
    title_index: dict[str, int],
    short_title_author_index: dict[tuple[str, str], int] | None = None,
) -> int | None:
    if entry.doi and entry.doi in doi_index:
        return doi_index[entry.doi]
    if entry.arxiv_id and entry.arxiv_id in arxiv_index:
        return arxiv_index[entry.arxiv_id]
    norm_t = normalize_title(entry.title)
    if norm_t and len(norm_t) >= 8 and norm_t in title_index:
        return title_index[norm_t]
    if short_title_author_index and norm_t and len(norm_t) >= 4 and entry.authors:
        surname = _extract_surname(entry.authors[0])
        if surname and surname != "anon" and (norm_t, surname) in short_title_author_index:
            return short_title_author_index[(norm_t, surname)]
    return None


def deduplicate_and_merge(
    existing_entries: list[BibEntry],
    new_entries: list[BibEntry],
    upgraded_log: list[str] | None = None,
) -> tuple[list[BibEntry], int, int]:
    """Deduplicate new entries against existing entries and each other.

    Returns (merged_entries, added_count, merged_duplicate_count).
    """
    entries: list[BibEntry] = []
    doi_index: dict[str, int] = {}
    arxiv_index: dict[str, int] = {}
    title_index: dict[str, int] = {}
    short_title_author_index: dict[tuple[str, str], int] = {}
    used_keys: set[str] = set()

    def _register_indices(idx: int, item: BibEntry) -> None:
        if item.doi:
            doi_index[item.doi] = idx
        if item.arxiv_id:
            arxiv_index[item.arxiv_id] = idx
        norm_t = normalize_title(item.title)
        if norm_t and len(norm_t) >= 8:
            title_index[norm_t] = idx
        if norm_t and len(norm_t) >= 4 and item.authors:
            surname = _extract_surname(item.authors[0])
            if surname and surname != "anon":
                short_title_author_index[(norm_t, surname)] = idx

    for item in existing_entries:
        if item.cite_key:
            used_keys.add(item.cite_key)
        idx = len(entries)
        entries.append(item)
        _register_indices(idx, item)

    added_count = 0
    duplicate_count = 0

    for item in new_entries:
        if not item.title and not item.doi:
            continue
        dup_idx = _find_duplicate_index(
            item,
            doi_index,
            arxiv_index,
            title_index,
            short_title_author_index,
        )
        if dup_idx is not None:
            before = entries[dup_idx]
            after = merge_entries(before, item)
            entries[dup_idx] = after
            _register_indices(dup_idx, after)
            duplicate_count += 1
            if upgraded_log is not None and _is_preprint_entry(before) and _is_published_entry(after):
                doi_suffix = f" (doi:{after.doi})" if after.doi else ""
                upgraded_log.append(
                    f"[upgraded preprint -> published] {after.cite_key}: "
                    f"{before.venue or 'arXiv preprint'} -> {after.venue or after.entry_type}{doi_suffix}"
                )
        else:
            if not item.cite_key or item.cite_key in used_keys:
                item.cite_key = generate_cite_key(item, used_keys)
            else:
                used_keys.add(item.cite_key)
            idx = len(entries)
            entries.append(item)
            _register_indices(idx, item)
            added_count += 1

    for item in entries:
        if not item.cite_key:
            item.cite_key = generate_cite_key(item, used_keys)

    return entries, added_count, duplicate_count


def _strip_outer_delimiters(raw: str) -> str:
    value = raw.strip()
    if len(value) >= 2 and value[0] == "{" and value[-1] == "}":
        value = value[1:-1]
    elif len(value) >= 2 and value[0] == '"' and value[-1] == '"':
        value = value[1:-1]
    return value.strip()


def parse_bibtex_text(text: str) -> list[BibEntry]:
    """Parse a BibTeX (.bib) string into BibEntry objects using stdlib only."""
    entries: list[BibEntry] = []
    pos = 0
    length = len(text)

    while pos < length:
        at_idx = text.find("@", pos)
        if at_idx == -1:
            break
        preceding = text[pos:at_idx]
        open_idx = text.find("{", at_idx)
        if open_idx == -1:
            break
        entry_type = text[at_idx + 1 : open_idx].strip().lower()
        if entry_type in {"comment", "preamble", "string"} or not entry_type.isalpha():
            pos = open_idx + 1
            continue

        retracted = False
        retraction_reason: str | None = None
        if preceding:
            pre_lines = preceding.splitlines()
            if pre_lines and not preceding.endswith(("\n", "\r")) and not pre_lines[-1].strip():
                pre_lines = pre_lines[:-1]
            for raw_pre in reversed(pre_lines):
                stripped = raw_pre.strip()
                if not stripped or not stripped.startswith("%"):
                    break
                match = RETRACTED_COMMENT_RE.match(stripped)
                if match:
                    retracted = True
                    reason_text = normalize_whitespace(match.group(1) or "")
                    retraction_reason = reason_text or None
                    break

        depth = 0
        end_idx = open_idx
        while end_idx < length:
            ch = text[end_idx]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    break
            end_idx += 1

        if depth != 0:
            break

        body = text[open_idx + 1 : end_idx].strip()
        pos = end_idx + 1

        comma_idx = body.find(",")
        if comma_idx == -1:
            continue
        cite_key = body[:comma_idx].strip()
        fields_str = body[comma_idx + 1 :]
        fields = _parse_bibtex_fields(fields_str)

        title = unescape_latex(fields.pop("title", ""))
        raw_authors = unescape_latex(fields.pop("author", ""))
        authors = [a.strip() for a in re.split(r"\s+and\s+", raw_authors) if a.strip()] if raw_authors else []

        year_raw = fields.pop("year", "")
        year_match = re.search(r"\d{4}", year_raw)
        year = int(year_match.group(0)) if year_match else None

        venue = unescape_latex(
            fields.pop("journal", "")
            or fields.pop("booktitle", "")
            or fields.pop("publisher", "")
            or fields.pop("howpublished", "")
        )
        volume = unescape_latex(fields.pop("volume", ""))
        number = unescape_latex(fields.pop("number", ""))
        pages = unescape_latex(fields.pop("pages", ""))
        month = unescape_latex(fields.pop("month", ""))
        doi = normalize_doi(fields.pop("doi", ""))
        eprint = normalize_arxiv_id(fields.pop("eprint", ""))
        archive_prefix = fields.pop("archiveprefix", "")
        primary_class = fields.pop("primaryclass", "")
        url = sanitize_url_for_bib(fields.pop("url", ""))
        if not eprint and url_host_is(url, "arxiv.org"):
            eprint = normalize_arxiv_id(url)
        if archive_prefix and archive_prefix.lower() != "arxiv":
            fields["archivePrefix"] = archive_prefix
        if not venue and eprint:
            venue = "arXiv preprint"

        entries.append(
            BibEntry(
                cite_key=cite_key,
                entry_type=entry_type if entry_type in ENTRY_TYPE_PRIORITY else "misc",
                title=title,
                authors=authors,
                year=year,
                venue=venue,
                volume=volume,
                number=number,
                pages=pages,
                month=month,
                doi=doi,
                arxiv_id=eprint,
                primary_category=primary_class,
                url=url,
                source="existing_bib",
                retracted=retracted,
                retraction_reason=retraction_reason,
                extra_fields=fields,
            )
        )
    return entries


def _parse_bibtex_fields(fields_str: str) -> dict[str, str]:
    fields: dict[str, str] = {}
    i = 0
    n = len(fields_str)

    while i < n:
        while i < n and fields_str[i] in " \t\r\n,":
            i += 1
        if i >= n:
            break

        eq_idx = fields_str.find("=", i)
        if eq_idx == -1:
            break
        key = fields_str[i:eq_idx].strip().lower()
        i = eq_idx + 1
        while i < n and fields_str[i] in " \t\r\n":
            i += 1
        if i >= n:
            break

        if fields_str[i] == "{":
            depth = 0
            start = i
            while i < n:
                if fields_str[i] == "{" and (i == 0 or fields_str[i - 1] != "\\"):
                    depth += 1
                elif fields_str[i] == "}" and (i == 0 or fields_str[i - 1] != "\\"):
                    depth -= 1
                    if depth == 0:
                        i += 1
                        break
                i += 1
            raw_val = fields_str[start:i]
        elif fields_str[i] == '"':
            start = i
            i += 1
            while i < n:
                if fields_str[i] == '"' and fields_str[i - 1] != "\\":
                    i += 1
                    break
                i += 1
            raw_val = fields_str[start:i]
        else:
            start = i
            while i < n and fields_str[i] not in ",\r\n":
                i += 1
            raw_val = fields_str[start:i]

        if key:
            fields[key] = normalize_whitespace(_strip_outer_delimiters(raw_val))

    return fields


def format_bibtex_entry(entry: BibEntry) -> str:
    """Render a single BibEntry as a clean, valid BibTeX block."""
    lines: list[str] = []
    if entry.retracted:
        reason = normalize_whitespace(entry.retraction_reason or "")
        lines.append(f"% [RETRACTED] {reason}" if reason else "% [RETRACTED]")
    lines.append(f"@{entry.entry_type}{{{entry.cite_key},")
    fields: list[tuple[str, str]] = []

    if entry.title:
        fields.append(("title", f"{{{escape_latex(entry.title)}}}"))
    if entry.authors:
        author_str = " and ".join(escape_latex(a) for a in entry.authors)
        fields.append(("author", f"{{{author_str}}}"))
    if entry.year is not None:
        fields.append(("year", f"{{{entry.year}}}"))

    if entry.entry_type == "article" and entry.venue:
        fields.append(("journal", f"{{{escape_latex(entry.venue)}}}"))
    elif entry.entry_type == "inproceedings" and entry.venue:
        fields.append(("booktitle", f"{{{escape_latex(entry.venue)}}}"))
    elif entry.entry_type == "book" and entry.venue:
        fields.append(("publisher", f"{{{escape_latex(entry.venue)}}}"))
    elif entry.venue and not _is_generic_venue(entry.venue):
        fields.append(("howpublished", f"{{{escape_latex(entry.venue)}}}"))

    if entry.volume:
        fields.append(("volume", f"{{{escape_latex(entry.volume)}}}"))
    if entry.number:
        fields.append(("number", f"{{{escape_latex(entry.number)}}}"))
    if entry.pages:
        fields.append(("pages", f"{{{escape_latex(entry.pages)}}}"))
    if entry.month:
        fields.append(("month", f"{{{escape_latex(entry.month)}}}"))

    if entry.doi:
        fields.append(("doi", f"{{{sanitize_url_for_bib(entry.doi)}}}"))
    if entry.arxiv_id:
        fields.append(("eprint", f"{{{sanitize_url_for_bib(entry.arxiv_id)}}}"))
        fields.append(("archivePrefix", "{arXiv}"))
        if entry.primary_category:
            fields.append(("primaryClass", f"{{{sanitize_url_for_bib(entry.primary_category)}}}"))
    if entry.url:
        fields.append(("url", f"{{{sanitize_url_for_bib(entry.url)}}}"))

    for extra_k, extra_v in sorted(entry.extra_fields.items()):
        if extra_v:
            fields.append((extra_k, f"{{{extra_v}}}"))

    for idx, (k, v) in enumerate(fields):
        comma = "," if idx < len(fields) - 1 else ""
        lines.append(f"  {k} = {v}{comma}")
    lines.append("}")
    return "\n".join(lines)


def render_bibtex(
    entries: list[BibEntry],
    topic_name: str = "",
    created_at: str = "",
    updated_at: str = "",
    lang: str = "en",
    sources: str = "",
) -> str:
    """Render all entries to a clean BibTeX document with optional metadata comment block."""
    header = format_bib_metadata_header(
        topic_name=topic_name,
        created_at=created_at,
        updated_at=updated_at,
        lang=lang,
        sources=sources,
    )
    if not entries:
        return header.rstrip("\n") + "\n% (no entries yet)\n"
    return header + "\n\n".join(format_bibtex_entry(e) for e in entries) + "\n"


def format_ris_entry(entry: BibEntry) -> str:
    """Render a single BibEntry in standard RIS format (Zotero / Mendeley compatible)."""
    ris_type = RIS_TYPE_MAP.get(entry.entry_type, "GEN")
    lines = [f"TY  - {ris_type}"]
    if entry.cite_key:
        lines.append(f"ID  - {entry.cite_key}")
    if entry.title:
        lines.append(f"TI  - {normalize_whitespace(entry.title)}")
    for author in entry.authors:
        cleaned_author = normalize_whitespace(author)
        if cleaned_author:
            lines.append(f"AU  - {cleaned_author}")
    if entry.year is not None:
        lines.append(f"PY  - {entry.year}")
    if entry.venue:
        if ris_type == "JOUR":
            lines.append(f"JO  - {normalize_whitespace(entry.venue)}")
        elif ris_type == "BOOK":
            lines.append(f"PB  - {normalize_whitespace(entry.venue)}")
        else:
            lines.append(f"T2  - {normalize_whitespace(entry.venue)}")
    if entry.volume:
        lines.append(f"VL  - {normalize_whitespace(entry.volume)}")
    if entry.number:
        lines.append(f"IS  - {normalize_whitespace(entry.number)}")
    if entry.pages:
        page_parts = re.split(r"[-–—]+", normalize_whitespace(entry.pages), maxsplit=1)
        if page_parts and page_parts[0]:
            lines.append(f"SP  - {page_parts[0].strip()}")
        if len(page_parts) > 1 and page_parts[1].strip():
            lines.append(f"EP  - {page_parts[1].strip()}")
    if entry.doi:
        lines.append(f"DO  - {entry.doi}")
    target_url = entry.url or (f"https://doi.org/{entry.doi}" if entry.doi else "")
    if target_url:
        lines.append(f"UR  - {target_url}")
    if entry.abstract:
        lines.append(f"AB  - {normalize_whitespace(entry.abstract)}")
    notes_parts = []
    if entry.cite_key:
        notes_parts.append(f"Cite Key: {entry.cite_key}")
    if entry.arxiv_id:
        notes_parts.append(f"arXiv:{entry.arxiv_id}")
    if notes_parts:
        lines.append("N1  - " + "; ".join(notes_parts))
    lines.append("ER  - ")
    return "\n".join(lines)


def render_ris(entries: list[BibEntry]) -> str:
    """Render all entries into a Zotero-compatible RIS file."""
    if not entries:
        return ""
    return "\n\n".join(format_ris_entry(e) for e in entries) + "\n"


def _format_ieee_author_name(name: str) -> str:
    """Format a single author name in IEEE style (e.g., 'J. García')."""
    cleaned = normalize_whitespace(name)
    if not cleaned:
        return ""
    if "," in cleaned:
        surname, given = [p.strip() for p in cleaned.split(",", 1)]
        given_tokens = [t for t in given.split() if t]
    else:
        tokens = cleaned.split()
        if len(tokens) == 1:
            return tokens[0]
        # Handle trailing single initial like 'Lalitha T.' gracefully.
        if len(tokens[-1].rstrip(".")) == 1:
            return cleaned
        surname = tokens[-1]
        given_tokens = tokens[:-1]

    initials = " ".join(f"{t[0]}." if not t.endswith(".") else t for t in given_tokens if t)
    return f"{initials} {surname}".strip() if initials else surname


def format_ieee_citation(entry: BibEntry, label: str | None = None) -> str:
    """Format a real-metadata-only IEEE-style reference string synchronized with cite_key.

    Pattern:
      [Key] Authors, "Title," Venue, vol. X, no. Y, pp. Z, Month Year.
    Missing fields (vol/no/pp/month/venue/year) are omitted cleanly — never fabricated.
    """
    tag = label or entry.cite_key or "ref"
    ieee_authors = [_format_ieee_author_name(a) for a in entry.authors if normalize_whitespace(a)]
    if not ieee_authors:
        author_part = "Unknown Author"
    elif len(ieee_authors) == 1:
        author_part = ieee_authors[0]
    elif len(ieee_authors) == 2:
        author_part = f"{ieee_authors[0]} and {ieee_authors[1]}"
    elif len(ieee_authors) <= 6:
        author_part = ", ".join(ieee_authors[:-1]) + f", and {ieee_authors[-1]}"
    else:
        author_part = f"{ieee_authors[0]} et al."

    title = normalize_whitespace(entry.title or "Untitled").rstrip(".")

    venue_part = normalize_whitespace(entry.venue)
    if _is_generic_venue(venue_part) and entry.arxiv_id:
        venue_part = f"arXiv preprint arXiv:{entry.arxiv_id}"
    elif _is_generic_venue(venue_part):
        venue_part = ""

    tail_parts: list[str] = []
    if venue_part:
        tail_parts.append(venue_part)
    if entry.volume:
        tail_parts.append(f"vol. {normalize_whitespace(entry.volume)}")
    if entry.number:
        tail_parts.append(f"no. {normalize_whitespace(entry.number)}")
    if entry.pages:
        tail_parts.append(f"pp. {normalize_whitespace(entry.pages)}")

    date_parts: list[str] = []
    if entry.month:
        date_parts.append(normalize_whitespace(entry.month))
    if entry.year is not None:
        date_parts.append(str(entry.year))
    if date_parts:
        tail_parts.append(" ".join(date_parts))

    if tail_parts:
        return f'[{tag}] {author_part}, "{title}," ' + ", ".join(tail_parts) + "."
    return f'[{tag}] {author_part}, "{title}."'


def format_reference(entry: BibEntry, style: str = "ieee") -> str:
    """Format a citation in a requested style using only present metadata."""
    if style == "ieee":
        return format_ieee_citation(entry)
    if style == "apa":
        authors = []
        for author in entry.authors:
            if "," in author:
                surname, given = [part.strip() for part in author.split(",", 1)]
            else:
                parts = author.split()
                surname, given = (parts[-1], " ".join(parts[:-1])) if parts else ("", "")
            initials = " ".join(f"{part[0]}." for part in given.split() if part)
            authors.append(f"{surname}, {initials}".strip(", "))
        author_text = ", ".join(authors[:19])
        if len(authors) > 19:
            author_text += ", ..."
        pieces = []
        if author_text:
            pieces.append(author_text)
        if entry.year is not None:
            pieces.append(f"({entry.year})")
        pieces.append(entry.title.rstrip(".") + ".")
        venue = entry.venue
        if venue:
            venue_text = venue
            if entry.volume:
                venue_text += f", {entry.volume}"
                if entry.number:
                    venue_text += f"({entry.number})"
            if entry.pages:
                venue_text += f", {entry.pages}"
            pieces.append(venue_text + ".")
        if entry.doi:
            pieces.append(f"https://doi.org/{entry.doi}")
        elif entry.url:
            pieces.append(entry.url)
        return " ".join(pieces)
    parts = []
    if entry.authors:
        parts.append(", ".join(entry.authors) + ".")
    if entry.year is not None:
        parts.append(f"{entry.year}.")
    if entry.title:
        parts.append(entry.title.rstrip(".") + ".")
    venue = entry.venue
    if venue and entry.volume:
        venue += f", vol. {entry.volume}"
        if entry.number:
            venue += f", no. {entry.number}"
        if entry.pages:
            venue += f", pp. {entry.pages}"
    if venue:
        parts.append(venue + ".")
    if entry.doi:
        parts.append(f"https://doi.org/{entry.doi}.")
    elif entry.url:
        parts.append(entry.url + ".")
    return " ".join(parts)


def _escape_md_cell(text: str) -> str:
    return normalize_whitespace(text).replace("|", r"\|")


def _escape_md_note_cell(text: str) -> str:
    """Escape pipes and collapse newlines cleanly so analytical notes never break Markdown tables."""
    if not text:
        return ""
    lines = [normalize_whitespace(part) for part in str(text).replace("\r\n", "\n").replace("\r", "\n").split("\n")]
    joined = "<br>".join(part for part in lines if part)
    return re.sub(r"(?<!\\)\|", r"\|", joined)


def classify_abstract_status(abstract: str | None) -> str:
    """Classify an API abstract as 'missing', 'short' (<250 chars), or 'full'."""
    cleaned = normalize_whitespace(abstract)
    if not cleaned:
        return "missing"
    if len(cleaned) < SHORT_ABSTRACT_THRESHOLD:
        return "short"
    return "full"


def _normalize_analysis_note_record(raw: Any) -> dict[str, str] | None:
    """Normalize a single cite_key note object from --notes-json or .cache/analysis_notes.json."""
    if not isinstance(raw, dict):
        return None
    summary = _escape_md_note_cell(str(raw.get("summary") or ""))
    method = _escape_md_note_cell(str(raw.get("method") or raw.get("method_contribution") or ""))
    limitations = _escape_md_note_cell(str(raw.get("limitations") or raw.get("limitation") or ""))
    relevance = _escape_md_note_cell(
        str(raw.get("relevance") or raw.get("relevance_notes") or raw.get("novelty") or "")
    )
    scope_raw = normalize_whitespace(str(raw.get("source_scope") or "")).lower()
    scope = scope_raw if scope_raw in VALID_SOURCE_SCOPES else ""
    if not any((summary, method, limitations, relevance, scope)):
        return None
    rec: dict[str, str] = {}
    if summary:
        rec["summary"] = summary
    if method:
        rec["method"] = method
    if limitations:
        rec["limitations"] = limitations
    if relevance:
        rec["relevance"] = relevance
    if scope:
        rec["source_scope"] = scope
    return rec


def load_notes_json(path: Path) -> dict[str, dict[str, str]]:
    """Load analytical notes mapping {cite_key: {method, limitations, relevance}} from JSON."""
    if not path.exists():
        raise FileNotFoundError(f"Notes JSON file not found: {path}")
    raw_data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw_data, dict):
        raise ValueError(f"Notes JSON must be an object mapping cite_key -> note dict: {path}")
    container = raw_data.get("notes") if isinstance(raw_data.get("notes"), dict) and len(raw_data) <= 3 else raw_data
    if not isinstance(container, dict):
        raise ValueError(f"Notes JSON 'notes' field must be an object: {path}")

    normalized: dict[str, dict[str, str]] = {}
    for raw_key, raw_val in container.items():
        key = normalize_whitespace(str(raw_key)).strip("` ")
        if not key:
            continue
        rec = _normalize_analysis_note_record(raw_val)
        if rec:
            normalized[key] = rec
    return normalized


def load_cached_analysis_notes(out_dir: Path) -> dict[str, dict[str, str]]:
    """Load durable cached analytical notes from <out-dir>/.cache/analysis_notes.json."""
    cache_path = out_dir / CACHE_SUBDIR / ANALYSIS_NOTES_FILE
    if not cache_path.exists():
        return {}
    try:
        return load_notes_json(cache_path)
    except (OSError, ValueError, json.JSONDecodeError):
        return {}


def merge_and_save_analysis_notes(
    out_dir: Path,
    incoming_notes: dict[str, dict[str, str]],
    existing_notes: dict[str, dict[str, str]] | None = None,
    now_dt: datetime | None = None,
) -> dict[str, dict[str, str]]:
    """Merge incoming notes into <out-dir>/.cache/analysis_notes.json by cite_key and persist."""
    base = dict(existing_notes) if existing_notes is not None else load_cached_analysis_notes(out_dir)
    merged: dict[str, dict[str, str]] = {k: dict(v) for k, v in base.items()}
    for key, rec in incoming_notes.items():
        prev = dict(merged.get(key, {}))
        for field_name in ("summary", "method", "limitations", "relevance"):
            if rec.get(field_name):
                prev[field_name] = rec[field_name]
        if rec.get("source_scope"):
            prev_scope = prev.get("source_scope", "")
            scopes = (prev_scope, rec["source_scope"])
            prev["source_scope"] = (
                "full-text" if "full-text" in scopes
                else "pdf-ready" if "pdf-ready" in scopes
                else rec["source_scope"]
            )
        if prev:
            merged[key] = prev

    cache_dir = out_dir / CACHE_SUBDIR
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_path = cache_dir / ANALYSIS_NOTES_FILE
    now = now_dt or datetime.now(timezone.utc)
    payload = {
        "updated_at": now.isoformat(),
        "notes": merged,
    }
    _write_text(cache_path, json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
    return merged


def _apply_short_abstract_guardrail(
    method_col: str,
    limit_col: str,
    abstract_status: str,
    scope_val: str,
) -> tuple[str, str]:
    """Ensure snippet-inferred notes on short-abstract non-full-text entries retain an explicit caveat."""
    if abstract_status != "short" or scope_val == "full-text":
        return method_col, limit_col
    m_out = method_col
    l_out = limit_col
    if m_out and m_out not in UNTOUCHED_PLACEHOLDERS:
        if SHORT_ABSTRACT_PREFIX.lower() not in m_out.lower() and "[inferred" not in m_out.lower():
            m_out = f"{SHORT_ABSTRACT_PREFIX} {m_out}"
    if l_out and l_out not in UNTOUCHED_PLACEHOLDERS:
        if NEEDS_FULLTEXT_TAG.lower() not in l_out.lower():
            l_out = f"{l_out} {NEEDS_FULLTEXT_TAG}"
    return m_out, l_out


def load_papers_state(out_dir: Path) -> dict[str, dict[str, str]]:
    """Load durable per-paper scope/tag/rank state from <out-dir>/.cache/papers_state.json."""
    state_path = out_dir / CACHE_SUBDIR / PAPERS_STATE_FILE
    if not state_path.exists():
        return {}
    try:
        payload = json.loads(state_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}
    raw_entries = payload.get("entries") if isinstance(payload, dict) else payload
    if not isinstance(raw_entries, dict):
        return {}
    out: dict[str, dict[str, str]] = {}
    for key, val in raw_entries.items():
        if isinstance(val, dict):
            out[str(key)] = {
                "source_scope": _normalize_source_scope(str(val.get("source_scope") or "")),
                "tag": _merge_tags(str(val.get("tag") or "")),
                "rank_quartile": str(val.get("rank_quartile") or "None"),
            }
    return out


def save_papers_state(
    out_dir: Path,
    entries: list[BibEntry],
    existing_notes: dict[str, tuple[str, str, str, str, str]],
    analysis_notes: dict[str, dict[str, str]] | None = None,
    now_dt: datetime | None = None,
) -> Path:
    """Persist per-paper source_scope, tag, and verified venue metrics in .cache/papers_state.json."""
    notes_map = analysis_notes or {}
    prior_state = load_papers_state(out_dir)
    state_entries: dict[str, dict[str, str]] = {}
    for entry in entries:
        if not entry.cite_key:
            continue
        prev = existing_notes.get(entry.cite_key)
        prior = prior_state.get(entry.cite_key) or {}
        note_rec = notes_map.get(entry.cite_key) or {}
        scopes = (
            prev[0] if prev else "",
            prior.get("source_scope", ""),
            entry.source_scope,
            note_rec.get("source_scope", ""),
        )
        scope_val = (
            "full-text" if "full-text" in scopes
            else "pdf-ready" if "pdf-ready" in scopes
            else DEFAULT_SOURCE_SCOPE
        )
        tag_val = _merge_tags(prev[1] if prev else "", prior.get("tag", ""), entry.tag)
        rank_val = entry.extra_fields.get("rank_quartile") or prior.get("rank_quartile") or "None"
        state_entries[entry.cite_key] = {
            "source_scope": scope_val,
            "tag": tag_val,
            "rank_quartile": rank_val if is_valid_rank(rank_val) else "None",
        }
    cache_dir = out_dir / CACHE_SUBDIR
    cache_dir.mkdir(parents=True, exist_ok=True)
    target = cache_dir / PAPERS_STATE_FILE
    now = now_dt or datetime.now(timezone.utc)
    _write_text(
        target,
        json.dumps({"updated_at": now.isoformat(), "entries": state_entries}, indent=2, ensure_ascii=False) + "\n",
    )
    return target


def _extract_abstract_snippet(abstract: str | None, max_chars: int = 220) -> str:
    """Extract a clean, factual 1-2 sentence snippet directly from a real abstract."""
    cleaned = normalize_whitespace(abstract)
    if not cleaned:
        return ""
    if len(cleaned) <= max_chars:
        return _escape_md_note_cell(cleaned)
    # Prefer cutting cleanly at a sentence boundary if one falls in the latter half of budget.
    window = cleaned[: max_chars - 3]
    sent_end = max(window.rfind(". "), window.rfind("? "), window.rfind("! "))
    if sent_end >= max_chars // 2:
        return _escape_md_note_cell(window[: sent_end + 1].strip())
    cutoff = window.rsplit(" ", 1)[0].rstrip(" ,;:")
    if not cutoff or len(cutoff) < max_chars // 2:
        cutoff = window.rstrip()
    return _escape_md_note_cell(f"{cutoff}...")


def _compose_summary_cell(
    note_rec: dict[str, str],
    is_vi: bool,
    abstract_status: str,
    scope_val: str,
) -> str:
    """Render structured --notes-json fields into a single compact Markdown cell."""
    if not note_rec:
        return ""
    if note_rec.get("summary") and not any(note_rec.get(k) for k in ("method", "limitations", "relevance")):
        text = _escape_md_note_cell(note_rec["summary"])
        if abstract_status == "short" and scope_val != "full-text":
            if SHORT_ABSTRACT_PREFIX.lower() not in text.lower() and "[inferred" not in text.lower():
                text = f"{SHORT_ABSTRACT_PREFIX} {text}"
            if NEEDS_FULLTEXT_TAG.lower() not in text.lower():
                text = f"{text} {NEEDS_FULLTEXT_TAG}"
        return text

    method_col = _escape_md_note_cell(note_rec.get("method", ""))
    limit_col = _escape_md_note_cell(note_rec.get("limitations", ""))
    rel_col = _escape_md_note_cell(note_rec.get("relevance", ""))
    method_col, limit_col = _apply_short_abstract_guardrail(
        method_col, limit_col, abstract_status, scope_val
    )
    parts: list[str] = []
    if method_col:
        lbl = "Phương pháp" if is_vi else "Method"
        parts.append(f"**{lbl}:** {method_col}")
    if limit_col:
        lbl = "Hạn chế" if is_vi else "Limits"
        parts.append(f"**{lbl}:** {limit_col}")
    if rel_col:
        lbl = "Liên quan" if is_vi else "Relevance"
        parts.append(f"**{lbl}:** {rel_col}")
    return "<br>".join(parts)


def _hydrate_abstract_statuses_from_cache(
    entries: list[BibEntry],
    cache_results_path: Path | None,
) -> None:
    """Populate missing abstract text and abstract_status on entries from .cache/search_results.json."""
    if cache_results_path is None or not cache_results_path.exists():
        return
    try:
        payload = json.loads(cache_results_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return
    raw_papers = payload.get("papers") if isinstance(payload, dict) else payload
    if not isinstance(raw_papers, list):
        return

    by_doi: dict[str, tuple[str, str]] = {}
    by_arxiv: dict[str, tuple[str, str]] = {}
    by_title: dict[str, tuple[str, str]] = {}
    for item in raw_papers:
        if not isinstance(item, dict):
            continue
        raw_abs = normalize_whitespace(str(item.get("abstract") or ""))
        status = classify_abstract_status(raw_abs)
        doi = normalize_doi(str(item.get("doi") or ""))
        if doi:
            by_doi[doi] = (raw_abs, status)
        arxiv_id = normalize_arxiv_id(str(item.get("arxiv_id") or ""))
        if arxiv_id:
            by_arxiv[arxiv_id] = (raw_abs, status)
        norm_t = normalize_title(str(item.get("title") or ""))
        if norm_t and len(norm_t) >= 8:
            by_title[norm_t] = (raw_abs, status)

    for entry in entries:
        if entry.abstract and entry.abstract_status:
            continue
        if entry.abstract:
            entry.abstract_status = classify_abstract_status(entry.abstract)
            continue
        matched: tuple[str, str] | None = None
        if entry.doi and entry.doi in by_doi:
            matched = by_doi[entry.doi]
        elif entry.arxiv_id and entry.arxiv_id in by_arxiv:
            matched = by_arxiv[entry.arxiv_id]
        elif entry.title and normalize_title(entry.title) in by_title:
            matched = by_title[normalize_title(entry.title)]
        if matched is not None:
            entry.abstract, entry.abstract_status = matched


def _format_authors_short(authors: list[str]) -> str:
    if not authors:
        return "Unknown"
    if len(authors) <= 3:
        return ", ".join(authors)
    return f"{authors[0]} et al."


def _format_doi_or_url(entry: BibEntry) -> str:
    if entry.doi:
        return f"[doi:{entry.doi}](https://doi.org/{entry.doi})"
    if entry.arxiv_id:
        return f"[arXiv:{entry.arxiv_id}](https://arxiv.org/abs/{entry.arxiv_id})"
    if entry.url:
        return f"[Link]({entry.url})"
    return "-"


def _normalize_source_scope(raw: str | None) -> str:
    cleaned = normalize_whitespace(raw).strip("` ").lower()
    if cleaned in VALID_SOURCE_SCOPES:
        return cleaned
    return DEFAULT_SOURCE_SCOPE


def parse_existing_matrix_notes(matrix_path: Path) -> dict[str, tuple[str, str, str, str, str]]:
    """Read existing (Source Scope, Topic/Tag, Summary/Method, Limitations, Relevance) by cite_key.

    Supports both the compact 8-column matrix and legacy 9/10/11/12/13-column matrices.
    """
    if not matrix_path.exists():
        return {}
    notes: dict[str, tuple[str, str, str, str, str]] = {}
    has_rank_column = False
    is_compact_8col = False
    for raw_line in matrix_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line.startswith("|") or not line.endswith("|"):
            continue
        cells = [c.strip() for c in re.split(r"(?<!\\)\|", line[1:-1])]
        low_cells = [cell.lower() for cell in cells]
        if any("venue & metrics" in c or "nguồn & chỉ số" in c for c in low_cells):
            is_compact_8col = True
            continue
        if any("rank / quartile" in c or "xếp hạng / quartile" in c for c in low_cells):
            has_rank_column = True
            continue
        if len(cells) < 8:
            continue
        key_cell = cells[0].strip("` ")
        if not key_cell or key_cell.lower() == "cite key" or set(key_cell) <= {"-", ":"}:
            continue
        if (is_compact_8col or len(cells) == 8) and len(cells) == 8:
            scope = _normalize_source_scope(cells[5])
            tag_val = _merge_tags(cells[6])
            notes[key_cell] = (scope, tag_val, cells[7], "", "")
        elif has_rank_column and len(cells) >= 13:
            scope = _normalize_source_scope(cells[7])
            tag_val = _merge_tags(cells[8])
            notes[key_cell] = (scope, tag_val, cells[10], cells[11], cells[12])
        elif len(cells) >= 12:
            scope = _normalize_source_scope(cells[6])
            tag_val = _merge_tags(cells[7])
            notes[key_cell] = (scope, tag_val, cells[9], cells[10], cells[11])
        elif len(cells) == 11:
            scope = _normalize_source_scope(cells[6])
            notes[key_cell] = (scope, "", cells[8], cells[9], cells[10])
        elif len(cells) == 10:
            scope = _normalize_source_scope(cells[6])
            notes[key_cell] = (scope, "", cells[7], cells[8], cells[9])
        else:
            notes[key_cell] = (DEFAULT_SOURCE_SCOPE, "", cells[6], cells[7], cells[8])
    return notes


def detect_language(text: str | None) -> str:
    """Detect Vietnamese ('vi') vs English ('en') from prompt/query text (stdlib only)."""
    if not text:
        return "en"
    if VIETNAMESE_DIACRITIC_RE.search(text):
        return "vi"
    tokens = set(re.findall(r"[a-z]+", text.lower()))
    if len(tokens & VIETNAMESE_HINT_WORDS) >= 2:
        return "vi"
    return "en"


def detect_matrix_language(matrix_path: Path) -> str | None:
    """Detect the language of an existing literature_matrix.md if present."""
    if not matrix_path.exists():
        return None
    head = matrix_path.read_text(encoding="utf-8")[:400]
    if (
        "Ma trận Tổng quan Tài liệu" in head
        or "Tóm tắt / Ghi chú" in head
        or "Phương pháp / Đóng góp" in head
        or "Mã trích dẫn" in head
    ):
        return "vi"
    if "# Literature Matrix" in head or "Summary / Notes" in head or "Method/Contribution" in head:
        return "en"
    return None


def resolve_language(lang_arg: str, matrix_path: Path, query_texts: list[str]) -> str:
    """Resolve effective language ('vi' or 'en') from --lang, existing matrix, or queries."""
    normalized = (lang_arg or "auto").strip().lower()
    if normalized in {"vi", "en"}:
        return normalized
    existing_lang = detect_matrix_language(matrix_path)
    if existing_lang:
        return existing_lang
    combined = " ".join(q for q in query_texts if q)
    return detect_language(combined)


def _format_preserved_legacy_note(prev_method: str, prev_limit: str, prev_rel: str, is_vi: bool) -> str:
    """Preserve either a compact 8-col summary note or legacy 3-column analytical notes."""
    m = prev_method if prev_method not in UNTOUCHED_PLACEHOLDERS else ""
    l = prev_limit if prev_limit not in UNTOUCHED_PLACEHOLDERS else ""
    r = prev_rel if prev_rel not in UNTOUCHED_PLACEHOLDERS else ""
    if m and not l and not r:
        return m
    parts: list[str] = []
    if m:
        parts.append(f"**{'Phương pháp' if is_vi else 'Method'}:** {m}")
    if l:
        parts.append(f"**{'Hạn chế' if is_vi else 'Limits'}:** {l}")
    if r:
        parts.append(f"**{'Liên quan' if is_vi else 'Relevance'}:** {r}")
    return "<br>".join(parts)


def _entry_is_off_topic(entry: BibEntry, off_topic_map: dict[str, bool]) -> bool:
    """Resolve whether a BibEntry is flagged off_topic_suspect using cache metadata."""
    if not off_topic_map:
        return False
    for k_prefix, raw_val in (
        ("key", entry.cite_key),
        ("doi", entry.doi),
        ("arxiv", entry.arxiv_id),
        ("title", normalize_title(entry.title) if entry.title else ""),
    ):
        if raw_val and f"{k_prefix}:{raw_val}" in off_topic_map:
            return bool(off_topic_map[f"{k_prefix}:{raw_val}"])
    return False


def _matrix_priority_tier(entry: BibEntry, scope_val: str, off_topic_map: dict[str, bool]) -> int:
    """Sort tier for matrix rows: 0=on-topic full/fulltext, 1=short, 2=no abstract, 3=off-topic."""
    if _entry_is_off_topic(entry, off_topic_map):
        return 3
    status = entry.abstract_status or classify_abstract_status(entry.abstract)
    if scope_val == "full-text" or (entry.abstract and status == "full"):
        return 0
    if status == "short":
        return 1
    return 2


def render_literature_matrix(
    entries: list[BibEntry],
    existing_notes: dict[str, tuple[str, str, str, str, str]] | None = None,
    lang: str = "en",
    style: str = "ieee",
    analysis_notes: dict[str, dict[str, str]] | None = None,
    topic_name: str = "",
    created_at: str = "",
    updated_at: str = "",
    sources: str = "",
    allow_untranslated: bool = False,
    missing_vi_out: list[str] | None = None,
    off_topic_map: dict[str, bool] | None = None,
) -> str:
    """Render the compact 8-column Markdown matrix sorted with on-topic full-abstract rows first."""
    _ = style  # Reference styles remain printed cleanly to stdout and used in reports/drafts.
    preserved = existing_notes or {}
    cached_notes = analysis_notes or {}
    ot_map = off_topic_map or {}
    is_vi = lang == "vi"
    labels = LANG_LABELS["vi"] if is_vi else LANG_LABELS["en"]
    heading = labels["matrix_heading"]
    note_line = labels["matrix_note"]
    header = labels["matrix_header"]
    placeholder = labels["placeholder"]
    no_abstract_placeholder = labels["no_abstract"]

    def _resolve_scope_for_sort(e: BibEntry) -> str:
        prev = preserved.get(e.cite_key)
        note_rec = cached_notes.get(e.cite_key) or {}
        scopes = (prev[0] if prev else "", e.source_scope, note_rec.get("source_scope", ""))
        return (
            "full-text" if "full-text" in scopes
            else "pdf-ready" if "pdf-ready" in scopes
            else _normalize_source_scope(e.source_scope)
        )

    ordered_entries = sorted(
        entries,
        key=lambda e: _matrix_priority_tier(e, _resolve_scope_for_sort(e), ot_map),
    )

    lines = [heading, ""]
    if topic_name or created_at or updated_at:
        now_hm = format_timestamp_hm()
        meta_block = format_md_metadata_block(
            topic_name=topic_name or "General Research",
            created_at=created_at or now_hm,
            updated_at=updated_at or now_hm,
            lang="vi" if is_vi else "en",
            sources=sources,
        )
        lines.extend([meta_block, ""])
    lines.extend([note_line, "", header, MATRIX_SEPARATOR])
    for entry in ordered_entries:
        prev = preserved.get(entry.cite_key)
        note_rec = cached_notes.get(entry.cite_key) or {}
        if prev is not None:
            prev_scope, prev_tag, prev_m, prev_l, prev_r = prev
            scopes = (prev_scope, entry.source_scope, note_rec.get("source_scope", ""))
            scope_val = (
                "full-text" if "full-text" in scopes
                else "pdf-ready" if "pdf-ready" in scopes
                else DEFAULT_SOURCE_SCOPE
            )
            tag_val = _merge_tags(prev_tag, entry.tag)
            preserved_note = _format_preserved_legacy_note(prev_m, prev_l, prev_r, is_vi=is_vi)
        else:
            scopes = (entry.source_scope, note_rec.get("source_scope", ""))
            scope_val = (
                "full-text" if "full-text" in scopes
                else "pdf-ready" if "pdf-ready" in scopes
                else _normalize_source_scope(entry.source_scope)
            )
            tag_val = _merge_tags(entry.tag)
            preserved_note = ""

        summary_cell = _compose_summary_cell(
            note_rec, is_vi=is_vi, abstract_status=entry.abstract_status, scope_val=scope_val
        )
        if not summary_cell and preserved_note:
            summary_cell = preserved_note
        if not summary_cell and entry.abstract:
            snippet = _extract_abstract_snippet(entry.abstract)
            if is_vi and snippet and detect_language(entry.abstract) != "vi":
                if missing_vi_out is not None:
                    missing_vi_out.append(entry.cite_key)
                if allow_untranslated:
                    summary_cell = f"{UNTRANSLATED_VI_MARKER} {snippet}"
                else:
                    summary_cell = ""
            else:
                summary_cell = snippet
        if not summary_cell:
            summary_cell = (
                no_abstract_placeholder
                if entry.abstract_status == "missing" and scope_val != "full-text"
                else placeholder
            )

        if entry.arxiv_id and _is_generic_venue(entry.venue):
            rank_value = "None"
        else:
            cached_rank = entry.extra_fields.get("rank_quartile", "")
            if is_valid_rank(cached_rank) and cached_rank != "None":
                rank_value = cached_rank
            else:
                rank_value = rank_venue(entry.venue)

        venue_clean = normalize_whitespace(entry.venue)
        if venue_clean and rank_value != "None":
            venue_metrics = f"{venue_clean} · {rank_value}"
        elif venue_clean:
            venue_metrics = venue_clean
        elif rank_value != "None":
            venue_metrics = rank_value
        else:
            venue_metrics = "-"

        raw_title = entry.title or "Untitled"
        if entry.retracted and not raw_title.upper().startswith("[RETRACTED]"):
            display_title = f"[RETRACTED] {raw_title}"
        else:
            display_title = raw_title

        authors_year = f"{_format_authors_short(entry.authors)} ({entry.year if entry.year else 'n.d.'})"
        row = [
            f"`{entry.cite_key}`",
            _escape_md_cell(display_title),
            _escape_md_cell(authors_year),
            _escape_md_cell(venue_metrics),
            _format_doi_or_url(entry),
            f"`{scope_val}`",
            _escape_md_cell(tag_val) if tag_val else "-",
            summary_cell,
        ]
        lines.append("| " + " | ".join(row) + " |")
    return "\n".join(lines) + "\n"


def summarize_matrix_coverage(
    entries: list[BibEntry],
    matrix_text: str,
    incoming_note_keys: set[str] | None = None,
) -> dict[str, list[str]]:
    """Inspect rendered matrix and incoming notes to report unmatched, unanalyzed, missing, and short-abstract keys."""
    bib_keys = {e.cite_key for e in entries if e.cite_key}
    unmatched_note_keys = sorted(k for k in (incoming_note_keys or set()) if k not in bib_keys)

    unanalyzed_keys: list[str] = []
    no_abstract_keys: list[str] = []
    short_abstract_keys: list[str] = []
    untranslated_vi_keys: list[str] = []
    entry_by_key = {e.cite_key: e for e in entries if e.cite_key}

    for raw_line in matrix_text.splitlines():
        line = raw_line.strip()
        if not line.startswith("|") or not line.endswith("|"):
            continue
        cells = [c.strip() for c in re.split(r"(?<!\\)\|", line[1:-1])]
        if len(cells) < 8:
            continue
        key = cells[0].strip("` ")
        if key not in entry_by_key:
            continue
        if len(cells) == 8:
            scope = _normalize_source_scope(cells[5])
            analytical = (cells[7],)
        else:
            scope = _normalize_source_scope(cells[7])
            analytical = (cells[10], cells[11], cells[12]) if len(cells) >= 13 else (cells[-1],)
        if any(c in {DEFAULT_PLACEHOLDER_EN, DEFAULT_PLACEHOLDER_VI} for c in analytical):
            unanalyzed_keys.append(key)
        elif any(c in {NO_ABSTRACT_PLACEHOLDER_EN, NO_ABSTRACT_PLACEHOLDER_VI} for c in analytical):
            no_abstract_keys.append(key)
        elif any(UNTRANSLATED_VI_MARKER in c for c in analytical):
            untranslated_vi_keys.append(key)
        if entry_by_key[key].abstract_status == "short" and scope != "full-text":
            short_abstract_keys.append(key)

    return {
        "unmatched_note_keys": unmatched_note_keys,
        "unanalyzed_keys": unanalyzed_keys,
        "no_abstract_keys": no_abstract_keys,
        "short_abstract_keys": short_abstract_keys,
        "untranslated_vi_keys": untranslated_vi_keys,
    }


def load_papers_from_json(path: Path) -> list[BibEntry]:
    """Load PaperRecord dictionaries from a search_papers.py JSON output file."""
    data = json.loads(path.read_text(encoding="utf-8"))
    raw_papers = data.get("papers") if isinstance(data, dict) else data
    if not isinstance(raw_papers, list):
        return []

    entries: list[BibEntry] = []
    for item in raw_papers:
        if not isinstance(item, dict):
            continue
        raw_year = item.get("year")
        year = int(raw_year) if isinstance(raw_year, int) else None
        raw_authors = item.get("authors") or []
        authors = [normalize_whitespace(str(a)) for a in raw_authors if normalize_whitespace(str(a))]
        raw_citations = item.get("citation_count")
        citations = int(raw_citations) if isinstance(raw_citations, int) else None

        raw_hop = item.get("hop")
        hop_val = int(raw_hop) if isinstance(raw_hop, int) and not isinstance(raw_hop, bool) else None
        raw_dm = normalize_whitespace(str(item.get("discovery_method") or "")).lower()
        entries.append(
            BibEntry(
                entry_type=str(item.get("entry_type") or "misc").lower(),
                title=normalize_whitespace(str(item.get("title") or "")),
                authors=authors,
                year=year,
                venue=normalize_whitespace(str(item.get("venue") or "")),
                volume=normalize_whitespace(str(item.get("volume") or "")),
                number=normalize_whitespace(str(item.get("number") or "")),
                pages=normalize_whitespace(str(item.get("pages") or "")),
                month=normalize_whitespace(str(item.get("month") or "")),
                doi=normalize_doi(str(item.get("doi") or "")),
                arxiv_id=normalize_arxiv_id(str(item.get("arxiv_id") or "")),
                primary_category=normalize_whitespace(str(item.get("primary_category") or "")),
                url=sanitize_url_for_bib(str(item.get("url") or "")),
                abstract=normalize_whitespace(str(item.get("abstract") or "")),
                citation_count=citations,
                source=normalize_whitespace(str(item.get("source") or "")),
                source_scope=_normalize_source_scope(str(item.get("source_scope") or "")),
                tag=_merge_tags(str(item.get("tag") or "")),
                local_pdf=normalize_whitespace(str(item.get("local_pdf") or "")),
                retracted=bool(item.get("retracted")),
                retraction_reason=(
                    normalize_whitespace(str(item.get("retraction_reason"))) or None
                    if item.get("retraction_reason")
                    else None
                ),
                abstract_status=classify_abstract_status(str(item.get("abstract") or "")),
                discovery_method=raw_dm or "protocol",
                hop=hop_val,
                seed_id=normalize_whitespace(str(item.get("seed_id") or "")),
                openalex_id=normalize_whitespace(str(item.get("openalex_id") or "")),
                extra_fields={
                    key: str(item.get(key) or "")
                    for key in ("rank_quartile", "issn")
                    if item.get(key)
                },
            )
        )
    return entries


def load_query_hint_from_json(path: Path) -> str:
    """Extract metadata.query from a search_papers.py JSON file for auto language detection."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return ""
    if isinstance(data, dict) and isinstance(data.get("metadata"), dict):
        return str(data["metadata"].get("query") or "")
    return ""


def collect_input_files(inputs: list[str], out_dir: Path) -> list[Path]:
    """Resolve input JSON file(s) or directories (defaults to <out-dir>/.cache/search_results.json)."""
    if not inputs:
        cache_default = out_dir / CACHE_SUBDIR / "search_results.json"
        if cache_default.exists():
            return [cache_default]
        legacy_default = out_dir / "search_results.json"
        return [legacy_default] if legacy_default.exists() else []

    resolved: list[Path] = []
    for raw in inputs:
        p = Path(raw)
        if p.is_dir():
            resolved.extend(sorted(p.glob("*.json")))
        elif p.exists():
            resolved.append(p)
        else:
            raise FileNotFoundError(f"Input file not found: {p}")
    return resolved


def extract_draft_citations(draft_text: str) -> list[str]:
    """Extract unique citation keys referenced in a LaTeX or Markdown draft."""
    found: list[str] = []
    seen: set[str] = set()

    for match in LATEX_CITE_RE.finditer(draft_text):
        for part in match.group(1).split(","):
            key = part.strip()
            if key and key not in seen:
                seen.add(key)
                found.append(key)

    for block in PANDOC_CITE_BLOCK_RE.finditer(draft_text):
        for key_match in PANDOC_KEY_RE.finditer(block.group(1)):
            key = key_match.group(1).strip()
            if key and key not in seen:
                seen.add(key)
                found.append(key)

    return found


def prune_bib(draft_path: Path, bib_path: Path, output_path: Path) -> list[BibEntry]:
    """Write only bibliography entries cited by a draft to output_path."""
    if not draft_path.exists():
        raise FileNotFoundError(f"Draft file not found: {draft_path}")
    if not bib_path.exists():
        raise FileNotFoundError(f"BibTeX file not found: {bib_path}")
    cited = set(extract_draft_citations(draft_path.read_text(encoding="utf-8")))
    entries = [
        entry for entry in parse_bibtex_text(bib_path.read_text(encoding="utf-8"))
        if entry.cite_key in cited
    ]
    output_path.parent.mkdir(parents=True, exist_ok=True)
    _write_text(output_path, render_bibtex(entries))
    return entries


def verify_draft_citations(draft_path: Path, bib_path: Path) -> tuple[list[str], list[str]]:
    """Compare citations in draft_path against cite_keys in bib_path."""
    if not draft_path.exists():
        raise FileNotFoundError(f"Draft file not found: {draft_path}")
    if not bib_path.exists():
        raise FileNotFoundError(f"BibTeX file not found: {bib_path}")

    bib_entries = parse_bibtex_text(bib_path.read_text(encoding="utf-8"))
    valid_keys = {e.cite_key for e in bib_entries if e.cite_key}
    cited_keys = extract_draft_citations(draft_path.read_text(encoding="utf-8"))

    verified = [k for k in cited_keys if k in valid_keys]
    missing = [k for k in cited_keys if k not in valid_keys]
    return verified, missing


def _collect_retracted_bib_keys(
    bib_entries: list[BibEntry],
    cache_results_path: Path | None = None,
) -> set[str]:
    """Identify retracted cite_keys from references.bib (% [RETRACTED]) and .cache/search_results.json."""
    retracted_keys = {e.cite_key for e in bib_entries if e.cite_key and e.retracted}

    if cache_results_path is None or not cache_results_path.exists():
        return retracted_keys

    try:
        payload = json.loads(cache_results_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return retracted_keys

    raw_papers = payload.get("papers") if isinstance(payload, dict) else payload
    if not isinstance(raw_papers, list):
        return retracted_keys

    retracted_dois: set[str] = set()
    retracted_arxivs: set[str] = set()
    retracted_titles: set[str] = set()
    retracted_explicit_keys: set[str] = set()
    for item in raw_papers:
        if not isinstance(item, dict) or not item.get("retracted"):
            continue
        doi = normalize_doi(str(item.get("doi") or ""))
        if doi:
            retracted_dois.add(doi)
        arxiv_id = normalize_arxiv_id(str(item.get("arxiv_id") or ""))
        if arxiv_id:
            retracted_arxivs.add(arxiv_id)
        norm_title = normalize_title(str(item.get("title") or ""))
        if norm_title and len(norm_title) >= 8:
            retracted_titles.add(norm_title)
        explicit_key = normalize_whitespace(str(item.get("cite_key") or ""))
        if explicit_key:
            retracted_explicit_keys.add(explicit_key)

    for entry in bib_entries:
        if not entry.cite_key or entry.cite_key in retracted_keys:
            continue
        if (
            entry.cite_key in retracted_explicit_keys
            or (entry.doi and entry.doi in retracted_dois)
            or (entry.arxiv_id and entry.arxiv_id in retracted_arxivs)
            or (entry.title and normalize_title(entry.title) in retracted_titles)
        ):
            retracted_keys.add(entry.cite_key)

    return retracted_keys


def audit_draft_citations(
    draft_path: Path,
    bib_path: Path,
    matrix_path: Path | None = None,
    cache_results_path: Path | None = None,
) -> dict[str, list[str]]:
    """Verify draft citations and surface retracted, unread-scope, and unused-entry findings."""
    verified, missing = verify_draft_citations(draft_path, bib_path)
    bib_entries = parse_bibtex_text(bib_path.read_text(encoding="utf-8"))
    cited_set = set(verified)
    unused_bib_keys = [e.cite_key for e in bib_entries if e.cite_key and e.cite_key not in cited_set]

    resolved_cache_path = cache_results_path
    if resolved_cache_path is None:
        resolved_cache_path = bib_path.parent / CACHE_SUBDIR / "search_results.json"
    retracted_keys = _collect_retracted_bib_keys(bib_entries, cache_results_path=resolved_cache_path)
    retracted_cited = [key for key in verified if key in retracted_keys]

    abstract_only_cited: list[str] = []
    pdf_ready_cited: list[str] = []
    matrix_notes = parse_existing_matrix_notes(matrix_path) if (matrix_path is not None and matrix_path.exists()) else {}
    papers_state = load_papers_state(bib_path.parent)
    if matrix_notes or papers_state:
        for key in verified:
            row = matrix_notes.get(key)
            state_row = papers_state.get(key)
            scopes = [
                row[0] if row is not None else "",
                state_row.get("source_scope", "") if state_row is not None else "",
            ]
            scopes = [s for s in scopes if s]
            if not scopes:
                continue
            effective_scope = (
                "full-text" if "full-text" in scopes
                else "pdf-ready" if "pdf-ready" in scopes
                else "abstract-only"
            )
            if effective_scope == "abstract-only":
                abstract_only_cited.append(key)
            elif effective_scope == "pdf-ready":
                pdf_ready_cited.append(key)

    return {
        "verified": verified,
        "missing": missing,
        "retracted_cited": retracted_cited,
        "abstract_only_cited": abstract_only_cited,
        "pdf_ready_cited": pdf_ready_cited,
        "unused_bib_keys": unused_bib_keys,
    }


def probe_http_link(url: str, timeout: int = 10) -> tuple[bool, int | None, str]:
    """Perform a fast HTTP HEAD check (with 1-byte GET fallback on HTTP 405)."""
    headers = {"User-Agent": _build_user_agent()}
    req = urllib.request.Request(url, headers=headers, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            code = getattr(resp, "status", 200)
            return (200 <= code < 400, code, "OK")
    except urllib.error.HTTPError as exc:
        if exc.code == 405:
            get_headers = {**headers, "Range": "bytes=0-0"}
            get_req = urllib.request.Request(url, headers=get_headers, method="GET")
            try:
                with urllib.request.urlopen(get_req, timeout=timeout) as resp:
                    code = getattr(resp, "status", 200)
                    return (200 <= code < 400, code, "OK (GET fallback)")
            except urllib.error.HTTPError as get_exc:
                return (False, get_exc.code, f"HTTP {get_exc.code}: {get_exc.reason}")
            except (urllib.error.URLError, TimeoutError, OSError) as get_exc:
                return (False, None, str(get_exc))
        return (False, exc.code, f"HTTP {exc.code}: {exc.reason}")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        return (False, None, str(exc))


def check_bib_links(
    bib_path: Path,
    timeout: int = 10,
    probe_fn: Callable[[str, int], tuple[bool, int | None, str]] | None = None,
) -> dict[str, Any]:
    """Validate DOI/URL reachability for every entry in references.bib."""
    probe = probe_fn or probe_http_link
    if not bib_path.exists():
        raise FileNotFoundError(f"BibTeX file not found: {bib_path}")

    entries = parse_bibtex_text(bib_path.read_text(encoding="utf-8"))
    ok_items: list[dict[str, Any]] = []
    broken_items: list[dict[str, Any]] = []
    missing_items: list[dict[str, Any]] = []

    for entry in entries:
        target_url = ""
        if entry.doi:
            target_url = f"https://doi.org/{entry.doi}"
        elif entry.url:
            target_url = entry.url
        elif entry.arxiv_id:
            target_url = f"https://arxiv.org/abs/{entry.arxiv_id}"

        if not target_url:
            missing_items.append({"cite_key": entry.cite_key, "title": entry.title})
            continue

        is_ok, status_code, detail = probe(target_url, timeout)
        record = {
            "cite_key": entry.cite_key,
            "url": target_url,
            "status_code": status_code,
            "detail": detail,
        }
        if is_ok:
            ok_items.append(record)
        else:
            broken_items.append(record)

    return {
        "total": len(entries),
        "ok": ok_items,
        "broken": broken_items,
        "missing": missing_items,
    }


def _effective_entry_scope(
    entry: BibEntry,
    existing_notes: dict[str, tuple[str, str, str, str, str]],
) -> str:
    """Resolve effective 3-tier Source Scope honoring manual upgrades."""
    prev = existing_notes.get(entry.cite_key)
    scopes = (prev[0], entry.source_scope) if prev is not None else (entry.source_scope,)
    if "full-text" in scopes:
        return "full-text"
    if "pdf-ready" in scopes:
        return "pdf-ready"
    return DEFAULT_SOURCE_SCOPE


def update_screening_build_summary(
    out_dir: Path,
    merged_entries: list[BibEntry],
    existing_notes: dict[str, tuple[str, str, str, str, str]],
    records_assessed: int,
    duplicates_removed: int,
    preexisting_entries: int = 0,
    now_dt: datetime | None = None,
) -> Path:
    """Update build-stage PRISMA counts inside <out-dir>/.cache/screening_stats.json."""
    cache_dir = out_dir / CACHE_SUBDIR
    cache_dir.mkdir(parents=True, exist_ok=True)
    target = cache_dir / SCREENING_STATS_FILE
    now = now_dt or datetime.now(timezone.utc)

    payload: dict[str, Any] = {}
    if target.exists():
        try:
            loaded = json.loads(target.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                payload = loaded
        except (json.JSONDecodeError, OSError):
            payload = {}

    scope_counts = {"full-text": 0, "pdf-ready": 0, "abstract-only": 0}
    retracted_flagged = 0
    for entry in merged_entries:
        scope = _effective_entry_scope(entry, existing_notes)
        scope_counts[scope] = scope_counts.get(scope, 0) + 1
        if entry.retracted:
            retracted_flagged += 1

    payload["updated_at"] = now.isoformat()
    payload["build_summary"] = {
        "records_assessed": int(records_assessed),
        "preexisting_entries": int(preexisting_entries),
        "duplicates_removed": int(duplicates_removed),
        "retracted_flagged": int(retracted_flagged),
        "included_total": len(merged_entries),
        "included_by_scope": scope_counts,
    }
    _write_text(target, json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
    return target


def _parse_research_log_fallback(log_path: Path) -> dict[str, Any]:
    """Reconstruct approximate PRISMA identification counts from research_log.md when JSON stats are absent."""
    identified_by_source: dict[str, int] = {}
    retained_after_search = 0
    run_count = 0

    if not log_path.exists():
        return {
            "identified_by_source": identified_by_source,
            "retained_after_search": 0,
            "run_count": 0,
        }

    for raw_line in log_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line.startswith("|") or not line.endswith("|"):
            continue
        cells = [c.strip() for c in re.split(r"(?<!\\)\|", line[1:-1])]
        if len(cells) < 6:
            continue
        first_low = cells[0].lower()
        if first_low.startswith("timestamp") or set(cells[0]) <= {"-", ":", " "}:
            continue
        run_count += 1
        sources_cell = re.sub(r"\s*\(cache\)\s*$", "", cells[4], flags=re.IGNORECASE)
        for token in sources_cell.split(","):
            part = token.strip()
            if ":" not in part:
                continue
            src_name, count_raw = part.split(":", 1)
            src_name = src_name.strip()
            count_raw = count_raw.strip()
            if src_name and count_raw.isdigit():
                identified_by_source[src_name] = identified_by_source.get(src_name, 0) + int(count_raw)
        if cells[5].isdigit():
            retained_after_search += int(cells[5])

    return {
        "identified_by_source": identified_by_source,
        "retained_after_search": retained_after_search,
        "run_count": run_count,
    }


def sanitize_csv_cell(value: Any) -> str:
    """Convert value to text and neutralize spreadsheet formula injection."""
    if value is None:
        return ""
    text = str(value)
    if not text:
        return ""
    if text[0] in ("=", "+", "@", "\t", "\r"):
        return "'" + text
    if text[0] == "-" and not _NUMERIC_CSV_RE.match(text):
        return "'" + text
    return text


def _hydrate_entries_from_cache(entries: list[BibEntry], cache_results_path: Path | None) -> None:
    """Enrich BibEntry rows from .cache/search_results.json (abstract, citations, tracking, retraction)."""
    if cache_results_path is None or not cache_results_path.exists():
        return
    try:
        payload = json.loads(cache_results_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return
    raw_papers = payload.get("papers") if isinstance(payload, dict) else payload
    if not isinstance(raw_papers, list):
        return

    by_doi: dict[str, dict[str, Any]] = {}
    by_arxiv: dict[str, dict[str, Any]] = {}
    by_title: dict[str, dict[str, Any]] = {}
    by_key: dict[str, dict[str, Any]] = {}
    for item in raw_papers:
        if not isinstance(item, dict):
            continue
        doi = normalize_doi(str(item.get("doi") or ""))
        if doi:
            by_doi[doi] = item
        arxiv_id = normalize_arxiv_id(str(item.get("arxiv_id") or ""))
        if arxiv_id:
            by_arxiv[arxiv_id] = item
        norm_title = normalize_title(str(item.get("title") or ""))
        if norm_title and len(norm_title) >= 8:
            by_title[norm_title] = item
        explicit_key = normalize_whitespace(str(item.get("cite_key") or ""))
        if explicit_key:
            by_key[explicit_key] = item

    for entry in entries:
        match = (
            by_key.get(entry.cite_key)
            or (by_doi.get(entry.doi) if entry.doi else None)
            or (by_arxiv.get(entry.arxiv_id) if entry.arxiv_id else None)
            or (by_title.get(normalize_title(entry.title)) if entry.title else None)
        )
        if match is None:
            continue
        if not entry.abstract and match.get("abstract"):
            entry.abstract = normalize_whitespace(str(match["abstract"]))
            entry.abstract_status = classify_abstract_status(entry.abstract)
        if entry.citation_count is None and isinstance(match.get("citation_count"), int):
            entry.citation_count = match["citation_count"]
        if not entry.tag and match.get("tag"):
            entry.tag = _merge_tags(str(match["tag"]))
        if not entry.discovery_method and match.get("discovery_method"):
            entry.discovery_method = normalize_whitespace(str(match["discovery_method"])).lower()
        if entry.hop is None and isinstance(match.get("hop"), int) and not isinstance(match.get("hop"), bool):
            entry.hop = match["hop"]
        if not entry.seed_id and match.get("seed_id"):
            entry.seed_id = normalize_whitespace(str(match["seed_id"]))
        if not entry.openalex_id and match.get("openalex_id"):
            entry.openalex_id = normalize_whitespace(str(match["openalex_id"]))
        if match.get("retracted"):
            entry.retracted = True
            if not entry.retraction_reason and match.get("retraction_reason"):
                entry.retraction_reason = normalize_whitespace(str(match["retraction_reason"])) or None
        if not entry.extra_fields.get("rank_quartile") and match.get("rank_quartile"):
            entry.extra_fields["rank_quartile"] = str(match["rank_quartile"])


def render_csv(
    entries: list[BibEntry],
    existing_notes: dict[str, tuple[str, str, str, str, str]] | None = None,
    papers_state: dict[str, dict[str, str]] | None = None,
    style: str = "ieee",
) -> str:
    """Render Excel/Rayyan/ASReview-compatible CSV (RFC 4180) with formula-injection protection."""
    notes_map = existing_notes or {}
    state_map = papers_state or {}
    buf = io.StringIO(newline="")
    writer = csv.writer(buf, quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
    writer.writerow(CSV_COLUMNS)
    for entry in entries:
        note_row = notes_map.get(entry.cite_key)
        state_row = state_map.get(entry.cite_key) or {}
        scopes = (
            entry.source_scope,
            note_row[0] if note_row else "",
            state_row.get("source_scope", ""),
        )
        effective_scope = (
            "full-text" if "full-text" in scopes
            else "pdf-ready" if "pdf-ready" in scopes
            else DEFAULT_SOURCE_SCOPE
        )
        effective_tag = _merge_tags(
            entry.tag,
            note_row[1] if note_row else "",
            state_row.get("tag", ""),
        )
        rank_val = entry.extra_fields.get("rank_quartile") or state_row.get("rank_quartile") or "None"
        if not is_valid_rank(rank_val):
            rank_val = "None"
        if entry.retracted:
            retracted_val = f"RETRACTED: {entry.retraction_reason}" if entry.retraction_reason else "RETRACTED"
        else:
            retracted_val = "NO"
        url_val = entry.url or (f"https://doi.org/{entry.doi}" if entry.doi else "")
        row = [
            entry.cite_key,
            entry.title,
            "; ".join(entry.authors),
            entry.year if entry.year is not None else "",
            entry.venue,
            rank_val,
            entry.doi,
            url_val,
            effective_scope,
            retracted_val,
            entry.discovery_method or "protocol",
            entry.hop if entry.hop is not None else "",
            entry.citation_count if entry.citation_count is not None else "",
            effective_tag,
            entry.abstract,
            format_reference(entry, style),
        ]
        writer.writerow([sanitize_csv_cell(col) for col in row])
    return buf.getvalue()


def _write_csv_bom(path: Path, csv_text: str) -> None:
    """Write CSV with UTF-8 BOM (utf-8-sig) so Excel opens Vietnamese/Unicode cleanly."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as fh:
        fh.write(csv_text)


def collect_prisma_stats(
    out_dir: Path,
    bib_path: Path | None = None,
    matrix_path: Path | None = None,
) -> dict[str, Any]:
    """Collect structured PRISMA 2020 telemetry from .cache/screening_stats.json (or research_log.md fallback)."""
    resolved_bib = bib_path or (out_dir / "references.bib")
    resolved_matrix = matrix_path or (out_dir / "literature_matrix.md")
    stats_path = out_dir / CACHE_SUBDIR / SCREENING_STATS_FILE
    cache_results_path = out_dir / CACHE_SUBDIR / "search_results.json"
    log_path = out_dir / RESEARCH_LOG_FILE

    telemetry_source = ".cache/screening_stats.json"
    identified_by_source: dict[str, int] = {}
    protocol_by_source: dict[str, int] = {}
    snowball_by_source: dict[str, int] = {}
    snowball_seed_count = 0
    snowball_by_hop: dict[str, dict[str, int]] = {}
    snowball_overlap = 0
    snowball_unique: int | None = None
    excluded_by_year = 0
    excluded_by_citations = 0
    excluded_by_retraction = 0
    excluded_by_limit = 0
    duplicates_in_search = 0
    duplicates_in_bib = 0
    retained_after_search = 0
    preexisting_entries = 0
    run_count = 0
    updated_at = datetime.now(timezone.utc).isoformat()
    build_summary: dict[str, Any] = {}

    loaded_stats: dict[str, Any] | None = None
    if stats_path.exists():
        try:
            parsed = json.loads(stats_path.read_text(encoding="utf-8"))
            if isinstance(parsed, dict):
                loaded_stats = parsed
        except (json.JSONDecodeError, OSError):
            loaded_stats = None

    if loaded_stats is not None:
        updated_at = str(loaded_stats.get("updated_at") or updated_at)
        runs = loaded_stats.get("runs") if isinstance(loaded_stats.get("runs"), list) else []
        run_count = len(runs)
        totals = loaded_stats.get("screening_totals") if isinstance(loaded_stats.get("screening_totals"), dict) else {}
        identified_by_source = {
            str(k): int(v) for k, v in (totals.get("identified_by_source") or {}).items()
        }
        excluded_by_year = int(totals.get("excluded_by_year", 0))
        excluded_by_citations = int(totals.get("excluded_by_citations", 0))
        excluded_by_retraction = int(totals.get("excluded_by_retraction", 0))
        excluded_by_limit = int(totals.get("excluded_by_limit", 0))
        duplicates_in_search = int(totals.get("duplicates_removed_in_search", 0))
        retained_after_search = int(totals.get("retained_after_search", 0))
        proto_raw = loaded_stats.get("protocol_totals")
        if isinstance(proto_raw, dict):
            protocol_by_source = {
                str(k): int(v) for k, v in (proto_raw.get("identified_by_source") or {}).items()
            }
        snow_raw = loaded_stats.get("snowball_totals")
        if isinstance(snow_raw, dict):
            snowball_by_source = {
                str(k): int(v) for k, v in (snow_raw.get("identified_by_source") or {}).items()
            }
            snowball_seed_count = int(snow_raw.get("seed_count", 0))
            snowball_overlap = int(snow_raw.get("overlap_with_protocol", 0))
            if snow_raw.get("unique_from_snowball") is not None:
                snowball_unique = int(snow_raw["unique_from_snowball"])
            raw_hops = snow_raw.get("by_hop")
            if isinstance(raw_hops, dict):
                for hk, hv in raw_hops.items():
                    if isinstance(hv, dict):
                        snowball_by_hop[str(hk)] = {
                            mk: int(hv.get(mk, 0))
                            for mk in ("identified", "kept", "backward", "forward", "duplicates")
                        }
        if isinstance(loaded_stats.get("build_summary"), dict):
            build_summary = loaded_stats["build_summary"]
            duplicates_in_bib = int(build_summary.get("duplicates_removed", 0))
            preexisting_entries = int(build_summary.get("preexisting_entries", 0))
    elif log_path.exists():
        telemetry_source = "research_log.md (fallback)"
        fallback = _parse_research_log_fallback(log_path)
        identified_by_source = fallback["identified_by_source"]
        retained_after_search = fallback["retained_after_search"]
        run_count = fallback["run_count"]
    else:
        telemetry_source = "bibliography/cache (fallback)"

    # Split identified_by_source into dual branches if not explicitly persisted.
    if not protocol_by_source and not snowball_by_source and identified_by_source:
        for src, cnt in identified_by_source.items():
            if src in SNOWBALL_SOURCES:
                snowball_by_source[src] = snowball_by_source.get(src, 0) + cnt
            else:
                protocol_by_source[src] = protocol_by_source.get(src, 0) + cnt

    # Reconcile live protocol/snowball overlap & unique snowball discoveries from cache.
    if cache_results_path.exists():
        try:
            cache_payload = json.loads(cache_results_path.read_text(encoding="utf-8"))
            if isinstance(cache_payload, dict):
                papers = cache_payload.get("papers") if isinstance(cache_payload.get("papers"), list) else []
                if not identified_by_source:
                    for p in papers:
                        if isinstance(p, dict):
                            src = str(p.get("source") or "unknown")
                            identified_by_source[src] = identified_by_source.get(src, 0) + 1
                            if src in SNOWBALL_SOURCES or str(p.get("discovery_method") or "") == "snowball":
                                snowball_by_source[src] = snowball_by_source.get(src, 0) + 1
                            else:
                                protocol_by_source[src] = protocol_by_source.get(src, 0) + 1
                    retained_after_search = len(papers)
                live_both = 0
                live_snow_unique = 0
                for p in papers:
                    if isinstance(p, dict):
                        dm = str(p.get("discovery_method") or "protocol").lower()
                        if dm == "both":
                            live_both += 1
                        elif dm == "snowball":
                            live_snow_unique += 1
                if live_both > 0 or live_snow_unique > 0 or snowball_by_source:
                    snowball_overlap = max(snowball_overlap, live_both)
                    snowball_unique = live_snow_unique
        except (json.JSONDecodeError, OSError):
            pass

    # Live scope and retraction counts from references.bib + literature_matrix.md.
    included_by_scope = {"full-text": 0, "pdf-ready": 0, "abstract-only": 0}
    retracted_flagged = 0
    included_total = 0

    if resolved_bib.exists():
        bib_entries = parse_bibtex_text(resolved_bib.read_text(encoding="utf-8"))
        matrix_notes = parse_existing_matrix_notes(resolved_matrix)
        papers_state = load_papers_state(out_dir)
        retracted_keys = _collect_retracted_bib_keys(bib_entries, cache_results_path=cache_results_path)
        included_total = len(bib_entries)
        for entry in bib_entries:
            state_scope = (papers_state.get(entry.cite_key) or {}).get("source_scope", "")
            matrix_scope = matrix_notes[entry.cite_key][0] if entry.cite_key in matrix_notes else ""
            scopes = (entry.source_scope, matrix_scope, state_scope)
            scope = (
                "full-text" if "full-text" in scopes
                else "pdf-ready" if "pdf-ready" in scopes
                else DEFAULT_SOURCE_SCOPE
            )
            included_by_scope[scope] = included_by_scope.get(scope, 0) + 1
            if entry.cite_key in retracted_keys or entry.retracted:
                retracted_flagged += 1
        if telemetry_source != ".cache/screening_stats.json" and retained_after_search >= included_total:
            duplicates_in_bib = max(retained_after_search - included_total, 0)
    elif build_summary:
        included_total = int(build_summary.get("included_total", 0))
        retracted_flagged = int(build_summary.get("retracted_flagged", 0))
        raw_scopes = build_summary.get("included_by_scope") or {}
        for scope_key in ("full-text", "pdf-ready", "abstract-only"):
            included_by_scope[scope_key] = int(raw_scopes.get(scope_key, 0))
    elif cache_results_path.exists():
        try:
            cache_payload = json.loads(cache_results_path.read_text(encoding="utf-8"))
            papers = cache_payload.get("papers") if isinstance(cache_payload, dict) else []
            if isinstance(papers, list):
                included_total = len(papers)
                for p in papers:
                    if isinstance(p, dict):
                        scope = _normalize_source_scope(str(p.get("source_scope") or ""))
                        included_by_scope[scope] = included_by_scope.get(scope, 0) + 1
                        if p.get("retracted"):
                            retracted_flagged += 1
        except (json.JSONDecodeError, OSError):
            pass

    protocol_identified = sum(protocol_by_source.values())
    snowball_identified = sum(snowball_by_source.values())
    total_identified = protocol_identified + snowball_identified
    if total_identified == 0:
        total_identified = sum(identified_by_source.values())
    if total_identified == 0 and included_total > 0:
        total_identified = included_total
    if snowball_unique is None:
        snowball_kept = sum(v.get("kept", 0) for v in snowball_by_hop.values())
        snowball_unique = max(snowball_kept - snowball_overlap, 0)
    duplicates_removed = duplicates_in_search + duplicates_in_bib
    total_excluded = (
        excluded_by_year
        + excluded_by_citations
        + excluded_by_retraction
        + excluded_by_limit
    )
    records_screened = max(total_identified - duplicates_removed, 0)

    return {
        "telemetry_source": telemetry_source,
        "updated_at": updated_at,
        "run_count": run_count,
        "identified_by_source": identified_by_source,
        "protocol_by_source": protocol_by_source,
        "protocol_identified": protocol_identified,
        "snowball_by_source": snowball_by_source,
        "snowball_identified": snowball_identified,
        "snowball_seed_count": snowball_seed_count,
        "snowball_by_hop": snowball_by_hop,
        "snowball_overlap": snowball_overlap,
        "snowball_unique": snowball_unique,
        "total_identified": total_identified,
        "duplicates_removed": duplicates_removed,
        "records_screened": records_screened,
        "excluded_by_year": excluded_by_year,
        "excluded_by_citations": excluded_by_citations,
        "excluded_by_retraction": excluded_by_retraction,
        "excluded_by_limit": excluded_by_limit,
        "total_excluded": total_excluded,
        "preexisting_entries": preexisting_entries,
        "retracted_flagged": retracted_flagged,
        "included_total": included_total,
        "included_by_scope": included_by_scope,
    }


def _collect_entry_sources(entries: list[BibEntry]) -> str:
    """Collect a sorted comma-separated list of unique data sources across BibEntry objects."""
    found: set[str] = set()
    for entry in entries:
        for part in (entry.source or "").split(","):
            name = part.strip()
            if name and name != "existing_bib":
                found.add(name)
    return ", ".join(sorted(found)) if found else "-"


def render_prisma_summary(
    stats: dict[str, Any],
    lang: str = "en",
    topic_name: str = "",
    created_at: str = "",
    updated_at_hm: str = "",
    sources: str = "",
) -> str:
    """Render a publication-ready dual-branch PRISMA 2020 summary table and ASCII flow diagram."""
    is_vi = lang == "vi"
    by_source: dict[str, int] = stats.get("identified_by_source") or {}
    proto_by_source: dict[str, int] = stats.get("protocol_by_source") or {
        k: v for k, v in by_source.items() if k not in SNOWBALL_SOURCES
    }
    snow_by_source: dict[str, int] = stats.get("snowball_by_source") or {
        k: v for k, v in by_source.items() if k in SNOWBALL_SOURCES
    }
    proto_id = int(stats.get("protocol_identified", sum(proto_by_source.values())))
    snow_id = int(stats.get("snowball_identified", sum(snow_by_source.values())))
    snow_seeds = int(stats.get("snowball_seed_count", 0))
    snow_by_hop: dict[str, dict[str, int]] = stats.get("snowball_by_hop") or {}
    snow_overlap = int(stats.get("snowball_overlap", 0))
    snow_unique = int(stats.get("snowball_unique", 0))
    has_snowball = bool(snow_id or snow_seeds or snow_by_hop or snow_unique or snow_overlap)

    proto_breakdown = (
        ", ".join(f"{src}: {cnt}" for src, cnt in sorted(proto_by_source.items()))
        if proto_by_source
        else ("Chưa có dữ liệu nguồn" if is_vi else "No database counts recorded")
    )
    snow_breakdown = (
        ", ".join(f"{src}: {cnt}" for src, cnt in sorted(snow_by_source.items()))
        if snow_by_source
        else ("-" if not has_snowball else "0")
    )
    hop_parts = [
        f"{hk}: {int(hv.get('kept', hv.get('identified', 0)))}"
        for hk, hv in sorted(snow_by_hop.items())
    ]
    hop_summary = ", ".join(hop_parts) if hop_parts else "-"

    scopes: dict[str, int] = stats.get("included_by_scope") or {}
    ft_cnt = int(scopes.get("full-text", 0))
    pdf_cnt = int(scopes.get("pdf-ready", 0))
    abs_cnt = int(scopes.get("abstract-only", 0))

    total_id = int(stats.get("total_identified", proto_id + snow_id))
    dups = int(stats.get("duplicates_removed", 0))
    screened = int(stats.get("records_screened", 0))
    ex_year = int(stats.get("excluded_by_year", 0))
    ex_cite = int(stats.get("excluded_by_citations", 0))
    ex_ret = int(stats.get("excluded_by_retraction", 0))
    ex_lim = int(stats.get("excluded_by_limit", 0))
    total_ex = int(stats.get("total_excluded", 0))
    included = int(stats.get("included_total", 0))
    retracted_flagged = int(stats.get("retracted_flagged", 0))
    preexisting = int(stats.get("preexisting_entries", 0))
    telemetry_src = str(stats.get("telemetry_source") or ".cache/screening_stats.json")
    updated_at = str(stats.get("updated_at") or "")

    labels = LANG_LABELS["vi"] if is_vi else LANG_LABELS["en"]
    if is_vi:
        heading = labels["prisma_heading_hybrid"] if has_snowball else labels["prisma_heading"]
        meta_line = (
            f"> **Nguồn thống kê:** `{telemetry_src}` · **Cập nhật (UTC):** `{updated_at}` · "
            f"**Số lượt truy vấn:** `{stats.get('run_count', 0)}`"
        )
        if has_snowball:
            table_lines = [
                "| Giai đoạn PRISMA | Nhánh / Chỉ số | Số lượng | Chi tiết |",
                "| :--- | :--- | :---: | :--- |",
                f"| **Định danh (CSDL)** | Bản ghi từ tìm kiếm từ khóa | {proto_id} | {proto_breakdown} |",
                f"| **Định danh (Khác)** | Lần trích dẫn / snowball ({snow_seeds} hạt giống) | {snow_id} | {snow_breakdown}; tầng: {hop_summary} |",
                f"| **Định danh (Khác)** | Trùng với tập tìm kiếm từ khóa | {snow_overlap} | Đã có ở nhánh CSDL (không đếm trùng) |",
                f"| **Định danh (Khác)** | Bài mới duy nhất nhờ lần trích dẫn | {snow_unique} | Chỉ tìm được qua chuỗi trích dẫn |",
                f"| **Định danh (Tổng)** | Tổng bản ghi định danh | {total_id} | CSDL: {proto_id} + Trích dẫn: {snow_id} |",
            ]
        else:
            table_lines = [
                "| Giai đoạn PRISMA | Chỉ số | Số lượng | Chi tiết |",
                "| :--- | :--- | :---: | :--- |",
                f"| **Định danh** | Bản ghi thu thập từ các cơ sở dữ liệu | {total_id} | {proto_breakdown} |",
            ]
        table_lines.extend([
            f"| **Định danh** | Bản ghi trùng lặp đã loại bỏ | {dups} | Khử trùng lặp theo DOI / arXiv ID / tiêu đề chuẩn hóa |",
            f"| **Sàng lọc** | Bản ghi đưa vào sàng lọc | {screened} | Sau khi loại bỏ bản ghi trùng lặp |",
            f"| **Sàng lọc** | Loại theo bộ lọc năm (`--year-from`) | {ex_year} | Dưới mốc năm công bố yêu cầu |",
            f"| **Sàng lọc** | Loại theo ngưỡng trích dẫn (`--min-citations`) | {ex_cite} | Dưới ngưỡng số trích dẫn tối thiểu |",
            f"| **Sàng lọc** | Loại do bị rút bài (`--exclude-retracted`) | {ex_ret} | Bài đã rút hoặc thông báo rút bài |",
            f"| **Sàng lọc** | Loại do giới hạn xếp hạng BM25 / `--limit` | {ex_lim} | Ngoài top giới hạn truy vấn |",
            f"| **Giữ lại** | **Tổng tài liệu giữ lại trong thư mục** | **{included}** | `full-text`: {ft_cnt}, `pdf-ready`: {pdf_cnt}, `abstract-only`: {abs_cnt} |",
        ])
        if preexisting > 0:
            table_lines.append(
                f"| **Giữ lại** | Tài liệu kế thừa từ `references.bib` trước đó | +{preexisting} | Bảo toàn khi cập nhật cộng dồn |"
            )
        if retracted_flagged > 0:
            table_lines.append(
                f"| **Kiểm định** | Tài liệu giữ lại có gắn cờ `[RETRACTED]` | {retracted_flagged} | Bị chặn tự động bởi `--verify-draft` |"
            )
        diagram_heading = labels["prisma_diagram_heading"]
    else:
        heading = labels["prisma_heading_hybrid"] if has_snowball else labels["prisma_heading"]
        meta_line = (
            f"> **Telemetry Source:** `{telemetry_src}` · **Updated (UTC):** `{updated_at}` · "
            f"**Search Runs:** `{stats.get('run_count', 0)}`"
        )
        if has_snowball:
            table_lines = [
                "| PRISMA Stage | Branch / Metric | Count | Details |",
                "| :--- | :--- | :---: | :--- |",
                f"| **Identification (Databases)** | Records from databases & registers | {proto_id} | {proto_breakdown} |",
                f"| **Identification (Other methods)** | Citation searching / Snowballing ({snow_seeds} seed(s)) | {snow_id} | {snow_breakdown}; hops: {hop_summary} |",
                f"| **Identification (Other methods)** | Overlap with protocol search | {snow_overlap} | Already present in database branch (not double-counted) |",
                f"| **Identification (Other methods)** | Unique records from snowballing | {snow_unique} | Discovered exclusively via citation tracking |",
                f"| **Identification (Total)** | Total records identified | {total_id} | Databases: {proto_id} + Citation searching: {snow_id} |",
            ]
        else:
            table_lines = [
                "| PRISMA Stage | Metric | Count | Details |",
                "| :--- | :--- | :---: | :--- |",
                f"| **Identification** | Records identified from databases | {total_id} | {proto_breakdown} |",
            ]
        table_lines.extend([
            f"| **Identification** | Duplicate records removed | {dups} | Deduplicated by DOI / arXiv ID / normalized title |",
            f"| **Screening** | Records screened | {screened} | Records remaining after deduplication |",
            f"| **Screening** | Excluded by publication year (`--year-from`) | {ex_year} | Earlier than configured year cutoff |",
            f"| **Screening** | Excluded by citation count (`--min-citations`) | {ex_cite} | Below minimum citation threshold |",
            f"| **Screening** | Excluded as retracted (`--exclude-retracted`) | {ex_ret} | Retracted works or retraction notices |",
            f"| **Screening** | Excluded by relevance / limit (`--limit`) | {ex_lim} | Truncated beyond per-query BM25/limit cap |",
            f"| **Included** | **Final studies included** | **{included}** | `full-text`: {ft_cnt}, `pdf-ready`: {pdf_cnt}, `abstract-only`: {abs_cnt} |",
        ])
        if preexisting > 0:
            table_lines.append(
                f"| **Included** | Pre-existing entries retained from `references.bib` | +{preexisting} | Preserved across incremental updates |"
            )
        if retracted_flagged > 0:
            table_lines.append(
                f"| **Integrity** | Included records flagged `[RETRACTED]` | {retracted_flagged} | Blocked automatically by `--verify-draft` |"
            )
        diagram_heading = labels["prisma_diagram_heading"]

    db_lines = [f"  - {src}: n = {cnt}" for src, cnt in sorted(proto_by_source.items())] or [labels["none_recorded"]]
    if is_vi:
        if has_snowball:
            snow_lines = [
                f"  - Hạt giống: {snow_seeds} | {snow_breakdown}",
                f"  - Theo tầng: {hop_summary}",
                f"  - Trùng với CSDL: n = {snow_overlap} | Mới từ trích dẫn: n = {snow_unique}",
            ]
            id_block = [
                "+-------------------------------+   +-------------------------------+",
                "| ĐỊNH DANH (CSDL)              |   | ĐỊNH DANH (Trích dẫn)         |",
                f"|   Từ khóa (n = {proto_id:<5})         |   |   Snowball (n = {snow_id:<5})          |",
                "+-------------------------------+   +-------------------------------+",
                *db_lines,
                *snow_lines,
                f"                 Tổng định danh = {total_id} (không đếm trùng)",
            ]
        else:
            id_block = [
                "+------------------------------------------------------------------+",
                f"| ĐỊNH DANH: Bản ghi từ cơ sở dữ liệu (n = {total_id:<6})                 |",
                "+------------------------------------------------------------------+",
                *db_lines,
            ]
        ascii_lines = [
            "```text",
            *id_block,
            "                                 |",
            f"                                 +---> Trùng lặp đã loại (n = {dups})",
            "                                 v",
            "+------------------------------------------------------------------+",
            f"| SÀNG LỌC: Bản ghi đưa vào sàng lọc (n = {screened:<6})                 |",
            "+------------------------------------------------------------------+",
            "                                 |",
            f"                                 +---> Bản ghi loại bỏ (n = {total_ex})",
            f"                                 |       - Lọc năm: {ex_year}",
            f"                                 |       - Lọc trích dẫn: {ex_cite}",
            f"                                 |       - Lọc rút bài: {ex_ret}",
            f"                                 |       - Giới hạn xếp hạng: {ex_lim}",
            "                                 v",
            "+------------------------------------------------------------------+",
            f"| GIỮ LẠI: Tổng tài liệu giữ lại (n = {included:<6})                     |",
            f"|   full-text: {ft_cnt:<4} | pdf-ready: {pdf_cnt:<4} | abstract-only: {abs_cnt:<4}        |",
            "+------------------------------------------------------------------+",
            "```",
        ]
    else:
        if has_snowball:
            snow_lines = [
                f"  - Seeds: {snow_seeds} | {snow_breakdown}",
                f"  - By hop: {hop_summary}",
                f"  - Overlap w/ databases: n = {snow_overlap} | Unique snowball: n = {snow_unique}",
            ]
            id_block = [
                "+-------------------------------+   +-------------------------------+",
                "| IDENTIFICATION (Databases)    |   | IDENTIFICATION (Other/Cite)   |",
                f"|   Protocol search (n = {proto_id:<5}) |   |   Snowballing (n = {snow_id:<5})       |",
                "+-------------------------------+   +-------------------------------+",
                *db_lines,
                *snow_lines,
                f"                 Total identified = {total_id} (deduped across branches)",
            ]
        else:
            id_block = [
                "+------------------------------------------------------------------+",
                f"| IDENTIFICATION: Records identified from databases (n = {total_id:<6})   |",
                "+------------------------------------------------------------------+",
                *db_lines,
            ]
        ascii_lines = [
            "```text",
            *id_block,
            "                                 |",
            f"                                 +---> Duplicates removed (n = {dups})",
            "                                 v",
            "+------------------------------------------------------------------+",
            f"| SCREENING: Records screened (n = {screened:<6})                         |",
            "+------------------------------------------------------------------+",
            "                                 |",
            f"                                 +---> Records excluded (n = {total_ex})",
            f"                                 |       - Year filter: {ex_year}",
            f"                                 |       - Citation filter: {ex_cite}",
            f"                                 |       - Retraction filter: {ex_ret}",
            f"                                 |       - Relevance/Limit cap: {ex_lim}",
            "                                 v",
            "+------------------------------------------------------------------+",
            f"| INCLUDED: Final studies included in review (n = {included:<6})          |",
            f"|   full-text: {ft_cnt:<4} | pdf-ready: {pdf_cnt:<4} | abstract-only: {abs_cnt:<4}        |",
            "+------------------------------------------------------------------+",
            "```",
        ]

    lines = [heading, ""]
    if topic_name or created_at or updated_at_hm:
        now_hm = format_timestamp_hm()
        src_summary = sources or ", ".join(sorted(by_source.keys())) or "-"
        lines.extend(
            [
                format_md_metadata_block(
                    topic_name=topic_name or "General Research",
                    created_at=created_at or now_hm,
                    updated_at=updated_at_hm or now_hm,
                    lang="vi" if is_vi else "en",
                    sources=src_summary,
                ),
                "",
            ]
        )
    lines.extend(
        [
            meta_line,
            "",
            *table_lines,
            "",
            diagram_heading,
            "",
            *ascii_lines,
            "",
        ]
    )
    return "\n".join(lines)


def _load_cache_off_topic_map(cache_results_path: Path | None) -> dict[str, bool]:
    """Read off_topic_suspect flags from .cache/search_results.json keyed by DOI/arXiv/title/cite_key."""
    mapping: dict[str, bool] = {}
    if cache_results_path is None or not cache_results_path.exists():
        return mapping
    try:
        payload = json.loads(cache_results_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return mapping
    raw_papers = payload.get("papers") if isinstance(payload, dict) else payload
    if not isinstance(raw_papers, list):
        return mapping
    for item in raw_papers:
        if not isinstance(item, dict) or "off_topic_suspect" not in item:
            continue
        flag = bool(item.get("off_topic_suspect"))
        for k_prefix, raw_val in (
            ("doi", normalize_doi(str(item.get("doi") or ""))),
            ("arxiv", normalize_arxiv_id(str(item.get("arxiv_id") or ""))),
            ("title", normalize_title(str(item.get("title") or ""))),
            ("key", normalize_whitespace(str(item.get("cite_key") or ""))),
        ):
            if raw_val:
                mapping[f"{k_prefix}:{raw_val}"] = flag
    return mapping


def dump_notes_template(
    entries: list[BibEntry],
    out_dir: Path,
    existing_notes: dict[str, dict[str, str]] | None = None,
    cache_results_path: Path | None = None,
    template_path: Path | None = None,
) -> Path:
    """Write <out-dir>/.cache/notes_batch.json pre-filled with every cite_key for fast agent completion."""
    cache_dir = out_dir / CACHE_SUBDIR
    cache_dir.mkdir(parents=True, exist_ok=True)
    target = template_path or (cache_dir / NOTES_TEMPLATE_FILE)
    preserved = existing_notes or {}
    off_topic_map = _load_cache_off_topic_map(cache_results_path)

    template: dict[str, dict[str, Any]] = {}
    for entry in entries:
        if not entry.cite_key:
            continue
        prev = preserved.get(entry.cite_key) or {}
        off_topic = (
            off_topic_map.get(f"key:{entry.cite_key}")
            if f"key:{entry.cite_key}" in off_topic_map
            else off_topic_map.get(f"doi:{entry.doi}")
            if entry.doi and f"doi:{entry.doi}" in off_topic_map
            else off_topic_map.get(f"arxiv:{entry.arxiv_id}")
            if entry.arxiv_id and f"arxiv:{entry.arxiv_id}" in off_topic_map
            else off_topic_map.get(f"title:{normalize_title(entry.title)}")
            if entry.title and f"title:{normalize_title(entry.title)}" in off_topic_map
            else False
        )
        template[entry.cite_key] = {
            "title": entry.title or "Untitled",
            "year": entry.year,
            "source_scope": entry.source_scope,
            "abstract_status": entry.abstract_status or classify_abstract_status(entry.abstract),
            "abstract": entry.abstract if entry.abstract else "NO_ABSTRACT",
            "off_topic_suspect": bool(off_topic),
            "method": prev.get("method", ""),
            "limitations": prev.get("limitations", ""),
            "relevance": prev.get("relevance", ""),
        }

    _write_text(target, json.dumps(template, indent=2, ensure_ascii=False) + "\n")
    return target


def verify_report(
    report_path: Path,
    bib_path: Path,
    cache_results_path: Path | None = None,
) -> dict[str, Any]:
    """Validate Closest Prior Art table schema (exact 7 cols), cell hygiene, and cited keys."""
    if not report_path.exists():
        raise FileNotFoundError(f"Report file not found: {report_path}")
    if not bib_path.exists():
        raise FileNotFoundError(f"BibTeX file not found: {bib_path}")

    report_text = report_path.read_text(encoding="utf-8")
    bib_entries = parse_bibtex_text(bib_path.read_text(encoding="utf-8"))
    bib_keys = {e.cite_key for e in bib_entries if e.cite_key}
    retracted_keys = _collect_retracted_bib_keys(bib_entries, cache_results_path=cache_results_path)

    lines = report_text.splitlines()
    in_section = False
    table_lines: list[str] = []
    for raw in lines:
        stripped = raw.strip()
        if stripped.startswith("#"):
            if in_section and table_lines:
                break
            in_section = bool(REPORT_SECTION_RE.match(stripped))
            continue
        if in_section:
            if stripped.startswith("|") and stripped.endswith("|"):
                table_lines.append(stripped)
            elif table_lines and not stripped:
                break

    errors: list[str] = []
    forbidden_headers: list[str] = []
    table_keys: list[str] = []
    fulltext_spam_cells = 0
    placeholder_hits: list[str] = []

    if not table_lines:
        errors.append("Missing 'Closest Prior Art Comparison' Markdown table.")
    else:
        headers = [c.strip() for c in re.split(r"(?<!\\)\|", table_lines[0][1:-1])]
        for h in headers:
            if h.lower() in REPORT_FORBIDDEN_COLUMNS:
                forbidden_headers.append(h)
        if forbidden_headers:
            errors.append(
                "Forbidden column(s) found in Closest Prior Art table: "
                + ", ".join(forbidden_headers)
            )
        if len(headers) != REPORT_EXPECTED_COL_COUNT:
            errors.append(
                f"Expected exact {REPORT_EXPECTED_COL_COUNT} columns in Closest Prior Art table, "
                f"found {len(headers)}: {headers}"
            )

        body_rows = [
            ln for ln in table_lines[1:]
            if not set(ln.replace("|", "").replace(":", "").replace("-", "").strip()) == set()
        ]
        for row_line in body_rows:
            cells = [c.strip() for c in re.split(r"(?<!\\)\|", row_line[1:-1])]
            if not cells:
                continue
            key_candidate = cells[0].strip("` ")
            if key_candidate and re.match(r"^[A-Za-z0-9][A-Za-z0-9_:-]*$", key_candidate):
                table_keys.append(key_candidate)
            for cell in cells:
                if NEEDS_FULLTEXT_TAG.lower() in cell.lower():
                    fulltext_spam_cells += 1
                for marker in REPORT_PLACEHOLDER_MARKERS:
                    if marker in cell:
                        placeholder_hits.append(f"{key_candidate}: {marker}")

        if fulltext_spam_cells > 0:
            errors.append(
                f"Found {fulltext_spam_cells} '{NEEDS_FULLTEXT_TAG}' cell(s) in Closest Prior Art table "
                "(keep table strictly to verified 7 columns; omit unverified metrics)."
            )
        if placeholder_hits:
            errors.append(
                "Unfinished placeholder(s) found in Closest Prior Art table: "
                + ", ".join(placeholder_hits[:10])
            )

    inline_keys = extract_draft_citations(report_text)
    all_keys = list(dict.fromkeys(table_keys + inline_keys))
    missing_keys = [k for k in all_keys if k not in bib_keys]
    retracted_cited = [k for k in all_keys if k in retracted_keys]
    if missing_keys:
        errors.append("Cited key(s) missing from references.bib: " + ", ".join(missing_keys))
    if retracted_cited:
        errors.append("Cited RETRACTED key(s): " + ", ".join(retracted_cited))

    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "forbidden_headers": forbidden_headers,
        "fulltext_spam_cells": fulltext_spam_cells,
        "placeholder_hits": placeholder_hits,
        "table_keys": table_keys,
        "missing_keys": missing_keys,
        "retracted_cited": retracted_cited,
    }


def _print_matrix_coverage_warnings(
    entries: list[BibEntry],
    matrix_text: str,
    incoming_note_keys: set[str] | None = None,
) -> dict[str, list[str]]:
    """Print clear stdout warnings for unmatched --notes-json keys and remaining unanalyzed entries."""
    coverage = summarize_matrix_coverage(
        entries, matrix_text, incoming_note_keys=incoming_note_keys
    )
    if coverage["unmatched_note_keys"]:
        print(
            f"  - [WARNING] Unmatched keys in --notes-json (not in references.bib) "
            f"({len(coverage['unmatched_note_keys'])}): "
            + ", ".join(coverage["unmatched_note_keys"])
        )
    if coverage["unanalyzed_keys"]:
        print(
            f"  - [WARNING] Unanalyzed entries still needing --notes-json "
            f"({len(coverage['unanalyzed_keys'])}): "
            + ", ".join(coverage["unanalyzed_keys"])
        )
    if coverage["untranslated_vi_keys"]:
        print(
            f"  - [WARNING] Vietnamese matrix (--lang vi) still has raw English abstract snippet(s) — "
            f"summarize in Vietnamese via --notes-json before replying "
            f"({len(coverage['untranslated_vi_keys'])}): "
            + ", ".join(coverage["untranslated_vi_keys"])
        )
    if coverage["no_abstract_keys"]:
        print(
            f"  - [INFO] Entries with no open abstract from API "
            f"({len(coverage['no_abstract_keys'])}): "
            + ", ".join(coverage["no_abstract_keys"])
        )
    if coverage["short_abstract_keys"]:
        print(
            f"  - [INFO] Short-abstract entries (<{SHORT_ABSTRACT_THRESHOLD} chars — "
            f"keep {SHORT_ABSTRACT_PREFIX} / {NEEDS_FULLTEXT_TAG}) "
            f"({len(coverage['short_abstract_keys'])}): "
            + ", ".join(coverage["short_abstract_keys"])
        )
    return coverage


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "Build/merge paper-research/<topic-slug>/exports/references.bib and <topic-slug>_matrix.md, "
            "export RIS/CSV/PRISMA, check DOI/URL links, and verify reports or draft citations."
        )
    )
    parser.add_argument(
        "--input",
        nargs="*",
        default=[],
        help=(
            "Input JSON file(s) or directory from search_papers.py "
            "(default: <out-dir>/.cache/search_results.json)."
        ),
    )
    parser.add_argument(
        "--out-dir",
        default=DEFAULT_OUT_DIR,
        help="Target paper-research directory (default: paper-research).",
    )
    parser.add_argument(
        "--topic",
        default="",
        help=(
            "Optional topic subfolder slug inside --out-dir (e.g. 'pure-mpc' -> "
            "paper-research/pure-mpc/) matching search_papers.py --topic."
        ),
    )
    parser.add_argument(
        "--bib-file",
        default="references.bib",
        help="BibTeX filename inside --out-dir (default: references.bib).",
    )
    parser.add_argument(
        "--matrix-file",
        default="literature_matrix.md",
        help="Literature matrix filename inside --out-dir (default: literature_matrix.md).",
    )
    parser.add_argument(
        "--ris-file",
        default="papers.ris",
        help="RIS filename inside --out-dir when --export-ris is set (default: papers.ris).",
    )
    parser.add_argument(
        "--export-matrix",
        action="store_true",
        help="Explicitly export/refresh <out-dir>/literature_matrix.md (works standalone from references.bib).",
    )
    parser.add_argument(
        "--no-matrix",
        action="store_true",
        help="Skip writing literature_matrix.md (keeps references.bib and durable .cache/papers_state.json).",
    )
    parser.add_argument(
        "--export-ris",
        action="store_true",
        help="Export Zotero-compatible RIS file (<out-dir>/papers.ris).",
    )
    parser.add_argument(
        "--export-prisma",
        action="store_true",
        help="Export PRISMA 2020 summary table and ASCII flow diagram (<out-dir>/prisma_summary.md).",
    )
    parser.add_argument(
        "--prisma-file",
        default=PRISMA_SUMMARY_FILE,
        help="PRISMA summary filename inside --out-dir when --export-prisma is set (default: prisma_summary.md).",
    )
    parser.add_argument(
        "--export-csv",
        action="store_true",
        help="Export UTF-8 BOM CSV for Excel/Rayyan/ASReview (<out-dir>/papers.csv).",
    )
    parser.add_argument(
        "--csv-file",
        default=CSV_FILE,
        help="CSV filename inside --out-dir when --export-csv is set (default: papers.csv).",
    )
    parser.add_argument(
        "--check-links",
        action="store_true",
        help="Run HTTP HEAD link checks on every DOI/URL in <out-dir>/references.bib.",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=10,
        help="HTTP timeout in seconds for --check-links (default: 10).",
    )
    parser.add_argument(
        "--lang",
        choices=VALID_LANGS,
        default="en",
        help=(
            "Output language for literature_matrix.md and prisma_summary.md: "
            "'en' (default), 'vi', or 'auto' (references.bib and papers.ris stay canonical)."
        ),
    )
    parser.add_argument(
        "--verify-draft",
        default=None,
        help="Verify that all LaTeX/Markdown citations in the given draft file exist in references.bib.",
    )
    parser.add_argument(
        "--prune-bib",
        default=None,
        metavar="DRAFT",
        help="Export cited entries only to <out-dir>/references_submission.bib.",
    )
    parser.add_argument(
        "--style",
        choices=("ieee", "apa", "acm"),
        default="ieee",
        help="Reference style for literature_matrix.md and console citation output (default: ieee).",
    )
    parser.add_argument(
        "--notes-json",
        default=None,
        metavar="PATH",
        help=(
            "Path to a JSON file mapping {cite_key: {method, limitations, relevance}} to populate "
            "<topic-slug>_matrix.md analytical notes cleanly and persist in .cache/analysis_notes.json."
        ),
    )
    parser.add_argument(
        "--dump-notes-template",
        action="store_true",
        help=(
            "Write paper-research/<topic-slug>/.cache/notes_batch.json pre-filled with every cite_key, "
            "title, abstract (or NO_ABSTRACT), and off_topic_suspect flag."
        ),
    )
    parser.add_argument(
        "--allow-untranslated",
        action="store_true",
        help=(
            "Opt out of the default strict --lang vi gate (allows writing "
            "_[Chưa dịch sang tiếng Việt]_ fallback snippets with exit code 0)."
        ),
    )
    parser.add_argument(
        "--strict-notes",
        action="store_true",
        help=(
            "Exit with code 1 if any unanalyzed rows or untranslated raw English snippets "
            "remain (now enabled automatically for --lang vi unless --allow-untranslated is passed)."
        ),
    )
    parser.add_argument(
        "--verify-report",
        default=None,
        metavar="REPORT",
        help=(
            "Validate a <topic-slug>_report.md Closest Prior Art table (exact 7 columns, no forbidden "
            "benchmark/metrics columns, no placeholder spam, all cite_keys present in references.bib)."
        ),
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    parser = build_arg_parser()
    args = parser.parse_args(argv)

    base_dir = Path(args.out_dir)
    effective_topic = args.topic
    if effective_topic:
        out_dir = resolve_topic_out_dir(base_dir, effective_topic)
    elif (
        (base_dir / CACHE_SUBDIR / "search_results.json").exists()
        or (base_dir / "references.bib").exists()
        or (base_dir / "literature_matrix.md").exists()
    ):
        # Preserve legacy flat workspace when files already live directly under --out-dir.
        out_dir = base_dir
    elif args.input:
        # Infer topic subfolder from the first input JSON's metadata so outputs never spill to root.
        first_input = Path(args.input[0])
        inferred_slug = ""
        if first_input.is_file():
            try:
                meta = (json.loads(first_input.read_text(encoding="utf-8")).get("metadata") or {})
                inferred_slug = infer_topic_slug(
                    query=str(meta.get("query") or ""),
                    snowball=str(meta.get("snowball_seed") or ""),
                    tag=str(meta.get("tag") or ""),
                )
            except (json.JSONDecodeError, OSError):
                inferred_slug = "general"
        effective_topic = inferred_slug or "general"
        out_dir = resolve_topic_out_dir(base_dir, effective_topic)
    else:
        discovered = discover_latest_topic_dir(base_dir)
        if discovered is not None:
            out_dir, effective_topic = discovered
        else:
            out_dir = base_dir

    layout = resolve_topic_layout(out_dir, topic=effective_topic)
    bib_path = layout["bib_path"] if args.bib_file == "references.bib" else (out_dir / args.bib_file)
    matrix_path = layout["matrix_path"] if args.matrix_file == "literature_matrix.md" else (out_dir / args.matrix_file)
    ris_path = layout["ris_path"] if args.ris_file == "papers.ris" else (layout["exports_dir"] / args.ris_file)
    prisma_path = layout["prisma_path"] if args.prisma_file == PRISMA_SUMMARY_FILE else (layout["exports_dir"] / args.prisma_file)
    csv_path = layout["csv_path"] if args.csv_file == CSV_FILE else (layout["exports_dir"] / args.csv_file)
    submission_bib_path = layout["submission_bib_path"]

    # Read fallback for legacy flat workspaces when exports/references.bib doesn't exist yet.
    read_bib_path = bib_path
    if not read_bib_path.exists() and (out_dir / "references.bib").exists():
        read_bib_path = out_dir / "references.bib"
    read_matrix_path = matrix_path
    if not read_matrix_path.exists() and (out_dir / "literature_matrix.md").exists():
        read_matrix_path = out_dir / "literature_matrix.md"
    topic_label = normalize_whitespace(effective_topic) or out_dir.name
    now_hm = format_timestamp_hm()

    if args.prune_bib:
        try:
            submission_bib_path.parent.mkdir(parents=True, exist_ok=True)
            selected = prune_bib(
                Path(args.prune_bib),
                read_bib_path,
                submission_bib_path,
            )
        except FileNotFoundError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 2
        print(f"Exported {len(selected)} cited reference(s) -> {submission_bib_path}")
        return 0

    if args.verify_report:
        try:
            report_check = verify_report(
                Path(args.verify_report),
                read_bib_path,
                cache_results_path=out_dir / CACHE_SUBDIR / "search_results.json",
            )
        except FileNotFoundError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 2

        print(f"Report Verification for {args.verify_report} against {read_bib_path}:")
        print(f"  - Table cite_keys checked: {len(report_check['table_keys'])}")
        for err_msg in report_check["errors"]:
            print(f"  - [FAIL] {err_msg}")
        if report_check["ok"]:
            print("Status: PASS (7-column schema clean and all citations verified)")
            return 0
        print("Status: FAIL (report schema or citation errors detected)")
        return 1

    if args.verify_draft:
        try:
            audit = audit_draft_citations(
                Path(args.verify_draft),
                read_bib_path,
                matrix_path=read_matrix_path,
                cache_results_path=out_dir / CACHE_SUBDIR / "search_results.json",
            )
        except FileNotFoundError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 2

        verified = audit["verified"]
        missing = audit["missing"]
        retracted_cited = audit["retracted_cited"]
        abstract_only = audit["abstract_only_cited"]
        pdf_ready = audit["pdf_ready_cited"]
        unused = audit["unused_bib_keys"]
        total = len(verified) + len(missing)

        print(f"Citation Verification for {args.verify_draft} against {read_bib_path}:")
        print(f"  - Total unique keys cited: {total}")
        print(f"  - Verified in references.bib: {len(verified)}")
        print(f"  - Missing / unverified: {len(missing)}")
        print(f"  - Retracted cited: {len(retracted_cited)}")
        if missing:
            print("  - Missing keys: " + ", ".join(missing))
        if retracted_cited:
            print(
                f"  - [CRITICAL WARNING] Cited RETRACTED paper(s) ({len(retracted_cited)}) "
                "— remove or explicitly justify as retracted: "
                + ", ".join(retracted_cited)
            )
        if abstract_only:
            print(
                f"  - [WARNING] Cited abstract-only papers ({len(abstract_only)}) "
                "— verify no experimental numbers were extrapolated: "
                + ", ".join(abstract_only)
            )
        if pdf_ready:
            print(
                f"  - [WARNING] PDF-ready papers not confirmed read ({len(pdf_ready)}): "
                + ", ".join(pdf_ready)
            )
        if unused:
            print(f"  - [INFO] Unused entries in references.bib ({len(unused)}): " + ", ".join(unused))
        if missing or retracted_cited:
            print("Status: FAIL (missing or retracted citations detected)")
            return 1
        print("Status: PASS (all citations verified)")
        return 0

    if args.check_links:
        try:
            report = check_bib_links(read_bib_path, timeout=max(args.timeout, 1))
        except FileNotFoundError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 2

        print(f"Link Check for {read_bib_path}:")
        print(f"  - Total entries: {report['total']}")
        print(f"  - OK links: {len(report['ok'])}")
        print(f"  - Broken links: {len(report['broken'])}")
        print(f"  - Missing both DOI and URL: {len(report['missing'])}")
        for item in report["broken"]:
            print(f"    [BROKEN] {item['cite_key']} -> {item['url']} ({item['detail']})")
        for item in report["missing"]:
            print(f"    [MISSING] {item['cite_key']} ({item['title'] or 'Untitled'})")
        has_issues = bool(report["broken"] or report["missing"])
        print("Status: FAIL" if has_issues else "Status: PASS (all links reachable)")
        return 1 if has_issues else 0

    try:
        input_files = collect_input_files(args.input, out_dir)
    except FileNotFoundError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    existing_entries: list[BibEntry] = []
    if read_bib_path.exists():
        existing_entries = parse_bibtex_text(read_bib_path.read_text(encoding="utf-8"))

    cached_analysis_notes = load_cached_analysis_notes(out_dir)
    incoming_note_keys: set[str] = set()
    if args.notes_json:
        try:
            incoming_notes = load_notes_json(Path(args.notes_json))
        except (FileNotFoundError, ValueError, json.JSONDecodeError, OSError) as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 2
        incoming_note_keys = set(incoming_notes.keys())
        cached_analysis_notes = merge_and_save_analysis_notes(
            out_dir=out_dir,
            incoming_notes=incoming_notes,
            existing_notes=cached_analysis_notes,
        )

    # Allow standalone `--dump-notes-template`, `--notes-json`, `--export-matrix`, `--export-ris`, `--export-csv`, `--export-prisma`.
    if not input_files:
        handled_standalone = False
        standalone_strict_failed = False
        if args.dump_notes_template and existing_entries:
            _hydrate_entries_from_cache(
                existing_entries, out_dir / CACHE_SUBDIR / "search_results.json"
            )
            tpl_path = dump_notes_template(
                entries=existing_entries,
                out_dir=out_dir,
                existing_notes=cached_analysis_notes,
                cache_results_path=out_dir / CACHE_SUBDIR / "search_results.json",
            )
            print(f"Wrote notes template ({len(existing_entries)} entries) -> {tpl_path}")
            handled_standalone = True
        if (args.notes_json or args.export_matrix) and existing_entries:
            out_dir.mkdir(parents=True, exist_ok=True)
            _hydrate_abstract_statuses_from_cache(
                existing_entries, out_dir / CACHE_SUBDIR / "search_results.json"
            )
            existing_matrix_notes = parse_existing_matrix_notes(read_matrix_path)
            effective_lang = resolve_language(args.lang, read_matrix_path, [])
            strict_vi_default = effective_lang == "vi" and not args.allow_untranslated
            missing_vi_keys: list[str] = []
            matrix_text = render_literature_matrix(
                existing_entries,
                existing_notes=existing_matrix_notes,
                lang=effective_lang,
                style=args.style,
                analysis_notes=cached_analysis_notes,
                topic_name=topic_label,
                created_at=extract_created_timestamp(read_matrix_path) or now_hm,
                updated_at=now_hm,
                sources=_collect_entry_sources(existing_entries),
                allow_untranslated=args.allow_untranslated,
                missing_vi_out=missing_vi_keys,
                off_topic_map=_load_cache_off_topic_map(out_dir / CACHE_SUBDIR / "search_results.json"),
            )
            if strict_vi_default and missing_vi_keys:
                print(
                    f"  - [ERROR] Vietnamese matrix (--lang vi) blocked: {len(missing_vi_keys)} row(s) "
                    "still lack Vietnamese summaries (no raw English snippet written): "
                    + ", ".join(missing_vi_keys)
                )
                print(
                    f"  - [HINT] Run with --dump-notes-template, fill Vietnamese notes in "
                    f"{out_dir / CACHE_SUBDIR / NOTES_TEMPLATE_FILE}, then pass --notes-json."
                )
                standalone_strict_failed = True
            else:
                _write_text(matrix_path, matrix_text)
                save_papers_state(
                    out_dir=out_dir,
                    entries=existing_entries,
                    existing_notes=parse_existing_matrix_notes(matrix_path),
                    analysis_notes=cached_analysis_notes,
                )
                print(f"Updated literature matrix -> {matrix_path}")
                standalone_cov = _print_matrix_coverage_warnings(
                    existing_entries, matrix_text, incoming_note_keys=incoming_note_keys
                )
                if (args.strict_notes or strict_vi_default) and (
                    standalone_cov["unanalyzed_keys"] or standalone_cov["untranslated_vi_keys"]
                ):
                    standalone_strict_failed = True
            handled_standalone = True
        if args.export_ris and existing_entries:
            ris_path.parent.mkdir(parents=True, exist_ok=True)
            _write_text(ris_path, render_ris(existing_entries))
            print(f"Exported {len(existing_entries)} RIS record(s) -> {ris_path}")
            handled_standalone = True
        if args.export_csv and existing_entries:
            csv_path.parent.mkdir(parents=True, exist_ok=True)
            _hydrate_entries_from_cache(
                existing_entries, out_dir / CACHE_SUBDIR / "search_results.json"
            )
            csv_text = render_csv(
                existing_entries,
                existing_notes=parse_existing_matrix_notes(read_matrix_path),
                papers_state=load_papers_state(out_dir),
                style=args.style,
            )
            _write_csv_bom(csv_path, csv_text)
            print(f"Exported {len(existing_entries)} CSV record(s) -> {csv_path}")
            handled_standalone = True
        if args.export_prisma:
            has_prisma_inputs = (
                (out_dir / CACHE_SUBDIR / SCREENING_STATS_FILE).exists()
                or layout["log_path"].exists()
                or (out_dir / RESEARCH_LOG_FILE).exists()
                or read_bib_path.exists()
            )
            if has_prisma_inputs:
                prisma_path.parent.mkdir(parents=True, exist_ok=True)
                prisma_lang = resolve_language(args.lang, read_matrix_path, [])
                prisma_stats = collect_prisma_stats(
                    out_dir=out_dir, bib_path=read_bib_path, matrix_path=read_matrix_path
                )
                _write_text(
                    prisma_path,
                    render_prisma_summary(
                        prisma_stats,
                        lang=prisma_lang,
                        topic_name=topic_label,
                        created_at=extract_created_timestamp(prisma_path) or now_hm,
                        updated_at_hm=now_hm,
                    ),
                )
                print(f"Exported PRISMA 2020 summary -> {prisma_path}")
                handled_standalone = True
        if handled_standalone:
            if standalone_strict_failed:
                print(
                    "Status: FAIL (--strict-notes: unanalyzed or untranslated Vietnamese matrix rows remain)"
                )
                return 1
            return 0
        print(
            f"Error: No input JSON files found (expected {out_dir / CACHE_SUBDIR / 'search_results.json'} or pass --input).",
            file=sys.stderr,
        )
        return 2

    incoming_entries: list[BibEntry] = []
    query_hints: list[str] = []
    for json_path in input_files:
        incoming_entries.extend(load_papers_from_json(json_path))
        query_hints.append(load_query_hint_from_json(json_path))

    upgraded_log: list[str] = []
    merged_entries, added_count, dup_count = deduplicate_and_merge(
        existing_entries=existing_entries,
        new_entries=incoming_entries,
        upgraded_log=upgraded_log,
    )

    out_dir.mkdir(parents=True, exist_ok=True)
    _hydrate_abstract_statuses_from_cache(
        merged_entries, out_dir / CACHE_SUBDIR / "search_results.json"
    )
    for entry in merged_entries:
        stored_rank = entry.extra_fields.get("rank_quartile", "")
        if not (is_valid_rank(stored_rank) and stored_rank != "None"):
            entry.extra_fields["rank_quartile"] = rank_venue(
                entry.venue,
                entry.extra_fields.get("issn", ""),
                cache_dir=out_dir / CACHE_SUBDIR,
            )
    existing_notes = parse_existing_matrix_notes(read_matrix_path)
    effective_lang = resolve_language(args.lang, read_matrix_path, query_hints)
    sources_summary = _collect_entry_sources(merged_entries)

    bib_path.parent.mkdir(parents=True, exist_ok=True)
    _write_text(
        bib_path,
        render_bibtex(
            merged_entries,
            topic_name=topic_label,
            created_at=extract_created_timestamp(read_bib_path) or now_hm,
            updated_at=now_hm,
            lang=effective_lang,
            sources=sources_summary,
        ),
    )
    save_papers_state(
        out_dir=out_dir,
        entries=merged_entries,
        existing_notes=existing_notes,
        analysis_notes=cached_analysis_notes,
    )
    strict_vi_default = effective_lang == "vi" and not args.allow_untranslated
    missing_vi_keys: list[str] = []
    matrix_text = ""
    matrix_blocked = False
    if not args.no_matrix or args.export_matrix:
        matrix_text = render_literature_matrix(
            merged_entries,
            existing_notes=existing_notes,
            lang=effective_lang,
            style=args.style,
            analysis_notes=cached_analysis_notes,
            topic_name=topic_label,
            created_at=extract_created_timestamp(read_matrix_path) or now_hm,
            updated_at=now_hm,
            sources=sources_summary,
            allow_untranslated=args.allow_untranslated,
            missing_vi_out=missing_vi_keys,
            off_topic_map=_load_cache_off_topic_map(out_dir / CACHE_SUBDIR / "search_results.json"),
        )
        if strict_vi_default and missing_vi_keys:
            matrix_blocked = True
            papers_state = load_papers_state(out_dir)
            updated_matrix_notes = {
                k: (v["source_scope"], v["tag"], "", "", "")
                for k, v in papers_state.items()
            }
        else:
            _write_text(matrix_path, matrix_text)
            updated_matrix_notes = parse_existing_matrix_notes(matrix_path)
    else:
        papers_state = load_papers_state(out_dir)
        updated_matrix_notes = {
            k: (v["source_scope"], v["tag"], "", "", "")
            for k, v in papers_state.items()
        }
    if args.dump_notes_template:
        tpl_path = dump_notes_template(
            entries=merged_entries,
            out_dir=out_dir,
            existing_notes=cached_analysis_notes,
            cache_results_path=out_dir / CACHE_SUBDIR / "search_results.json",
        )
        print(f"Wrote notes template ({len(merged_entries)} entries) -> {tpl_path}")
    update_screening_build_summary(
        out_dir=out_dir,
        merged_entries=merged_entries,
        existing_notes=updated_matrix_notes,
        records_assessed=len(incoming_entries),
        duplicates_removed=dup_count,
        preexisting_entries=len(existing_entries),
    )

    print(f"Processed {len(incoming_entries)} input record(s) from {len(input_files)} file(s).")
    print(f"  - Added new entries: {added_count}")
    print(f"  - Merged duplicates: {dup_count}")
    print(f"  - Total unique entries: {len(merged_entries)}")
    print(f"  - Matrix language: {effective_lang}")
    for upg_msg in upgraded_log:
        print(f"  {upg_msg}")
    print(f"Updated: {bib_path}")
    combined_strict_failed = False
    if matrix_blocked:
        print(
            f"  - [ERROR] Vietnamese matrix (--lang vi) blocked: {len(missing_vi_keys)} row(s) "
            "still lack Vietnamese summaries (no raw English snippet written): "
            + ", ".join(missing_vi_keys)
        )
        print(
            f"  - [HINT] Run with --dump-notes-template, fill Vietnamese notes in "
            f"{out_dir / CACHE_SUBDIR / NOTES_TEMPLATE_FILE}, then pass --notes-json."
        )
        combined_strict_failed = True
    elif matrix_text:
        print(f"Updated: {matrix_path}")
        combined_cov = _print_matrix_coverage_warnings(
            merged_entries, matrix_text, incoming_note_keys=incoming_note_keys
        )
        if (args.strict_notes or strict_vi_default) and (
            combined_cov["unanalyzed_keys"] or combined_cov["untranslated_vi_keys"]
        ):
            combined_strict_failed = True
    for entry in merged_entries:
        print(format_reference(entry, args.style))

    if args.export_ris:
        ris_path.parent.mkdir(parents=True, exist_ok=True)
        _write_text(ris_path, render_ris(merged_entries))
        print(f"Exported RIS: {ris_path}")

    if args.export_csv:
        csv_path.parent.mkdir(parents=True, exist_ok=True)
        csv_text = render_csv(
            merged_entries,
            existing_notes=updated_matrix_notes,
            papers_state=load_papers_state(out_dir),
            style=args.style,
        )
        _write_csv_bom(csv_path, csv_text)
        print(f"Exported CSV: {csv_path}")

    if args.export_prisma:
        prisma_path.parent.mkdir(parents=True, exist_ok=True)
        prisma_stats = collect_prisma_stats(
            out_dir=out_dir, bib_path=bib_path, matrix_path=matrix_path
        )
        _write_text(
            prisma_path,
            render_prisma_summary(
                prisma_stats,
                lang=effective_lang,
                topic_name=topic_label,
                created_at=extract_created_timestamp(prisma_path) or now_hm,
                updated_at_hm=now_hm,
                sources=sources_summary,
            ),
        )
        print(f"Exported PRISMA 2020 summary: {prisma_path}")

    pdf_ready = [e.cite_key for e in merged_entries if e.local_pdf and e.source_scope != "full-text"]
    if pdf_ready:
        print(
            "PDFs downloaded (read full text before upgrading Source Scope to 'full-text'): "
            + ", ".join(pdf_ready)
        )
    if combined_strict_failed:
        print(
            "Status: FAIL (unanalyzed or untranslated Vietnamese matrix rows remain; pass --allow-untranslated to opt out)"
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
