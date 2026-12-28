#!/usr/bin/env python3
"""Multi-source academic paper search CLI (arXiv, OpenAlex, Crossref, OpenReview, Europe PMC).

Uses only the Python 3 standard library. No paid API keys required.
Outputs token-budgeted JSON and PRISMA screening telemetry into <out-dir>/.cache/, supports
configurable TTL caching, year/citation/retraction filtering, and optional Open Access PDF downloads.
"""

from __future__ import annotations

import argparse
import random
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
import hashlib
import html
from html.parser import HTMLParser
import json
import math
import os
from pathlib import Path
import re
import sys
import time
from typing import Any, Callable
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

_SCRIPT_DIR = Path(__file__).resolve().parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))

from _common import (  # noqa: E402
    CACHE_SUBDIR,
    DEFAULT_OUT_DIR,
    TITLE_STOPWORDS,
    USER_AGENT_BASE,
    build_user_agent,
    generate_cite_key_from_parts,
    normalize_arxiv_id,
    normalize_doi,
    normalize_whitespace,
    resolve_topic_out_dir,
    slugify_topic,
    to_ascii_slug as _to_ascii_slug,
    url_host_is,
    write_text as _write_text,
)
from _venue_rank import VALID_RANKS, conference_ranking, is_valid_rank, rank_venue  # noqa: E402

DEFAULT_ALL_SOURCES = ("arxiv", "openalex", "crossref")
VALID_SOURCES = ("arxiv", "openalex", "crossref", "openreview", "epmc")
RETRYABLE_HTTP_CODES = {429, 500, 502, 503, 504}
CROSSREF_RETRACTION_TYPES = {"retraction", "withdrawal"}
PDFS_SUBDIR = "pdfs"
MAX_PDF_BYTES = 50 * 1024 * 1024
FULLTEXT_SUBDIR = "fulltext"
RESEARCH_LOG_FILE = "research_log.md"
SCREENING_STATS_FILE = "screening_stats.json"
ANALYSIS_NOTES_FILE = "analysis_notes.json"
PAPERS_STATE_FILE = "papers_state.json"

ARXIV_API_URL = "https://export.arxiv.org/api/query"
OPENALEX_API_URL = "https://api.openalex.org/works"
CROSSREF_API_URL = "https://api.crossref.org/works"
OPENREVIEW_API_URL = "https://api2.openreview.net/notes/search"
EPMC_API_URL = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"

ARXIV_NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "arxiv": "http://arxiv.org/schemas/atom",
}

TAG_RE = re.compile(r"<[^>]+>")


@dataclass
class PaperRecord:
    """Compact, normalized scholarly paper metadata record."""

    title: str
    authors: list[str]
    year: int | None
    venue: str
    doi: str
    arxiv_id: str
    url: str
    abstract: str
    citation_count: int | None
    entry_type: str
    source: str
    primary_category: str = ""
    volume: str = ""
    number: str = ""
    pages: str = ""
    month: str = ""
    pdf_url: str = ""
    local_pdf: str = ""
    local_fulltext: str = ""
    source_scope: str = "abstract-only"
    suggested_source_scope: str = ""
    tag: str = ""
    issn: str = ""
    rank_quartile: str = "None"
    retracted: bool = False
    retraction_reason: str | None = None
    pmid: str = ""
    pmcid: str = ""
    is_open_access: bool | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def strip_jats_tags(text: str | None) -> str:
    """Strip JATS/HTML markup and decode HTML entities cleanly."""
    if not text:
        return ""
    cleaned = TAG_RE.sub(" ", text)
    cleaned = html.unescape(cleaned)
    return normalize_whitespace(cleaned)


def truncate_text(text: str, max_chars: int) -> str:
    """Truncate text cleanly at a word boundary when max_chars > 0."""
    if max_chars <= 0 or len(text) <= max_chars:
        return text
    if max_chars <= 3:
        return text[:max_chars]
    cutoff = text[: max_chars - 3].rsplit(" ", 1)[0].rstrip(" ,;:")
    if not cutoff or len(cutoff) < max_chars // 2:
        cutoff = text[: max_chars - 3].rstrip()
    return f"{cutoff}..."


def _provisional_cite_key(paper: dict[str, Any], used_keys: set[str]) -> str:
    """Generate a deterministic filename-safe cite_key shared with build_bib.py."""
    authors = [str(a) for a in (paper.get("authors") or [])]
    raw_year = paper.get("year")
    year = int(raw_year) if isinstance(raw_year, int) else None
    title = str(paper.get("title") or "")
    return generate_cite_key_from_parts(authors=authors, year=year, title=title, used_keys=used_keys)


def reconstruct_openalex_abstract(inverted_index: dict[str, list[int]] | None) -> str:
    """Reconstruct plain-text abstract from OpenAlex abstract_inverted_index."""
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    positioned: list[tuple[int, str]] = []
    for token, positions in inverted_index.items():
        if not isinstance(positions, list):
            continue
        for pos in positions:
            if isinstance(pos, int) and pos >= 0:
                positioned.append((pos, str(token)))
    if not positioned:
        return ""
    positioned.sort(key=lambda item: item[0])
    return normalize_whitespace(" ".join(word for _, word in positioned))


class PayloadTooLargeError(Exception):
    """Raised when a download body exceeds the configured byte cap."""


_PRIVATE_DOWNLOAD_HOST_RE = re.compile(
    r"^(?:localhost|0\.0\.0\.0|::1|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|"
    r"10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|"
    r"169\.254\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$",
    re.IGNORECASE,
)


def is_public_https_url(url: str) -> bool:
    """Return True only for public HTTPS URLs (rejects other schemes and private/loopback hosts)."""
    try:
        parsed = urllib.parse.urlparse(url)
    except ValueError:
        return False
    if parsed.scheme.lower() != "https":
        return False
    host = (parsed.hostname or "").strip().lower()
    if not host or _PRIVATE_DOWNLOAD_HOST_RE.match(host):
        return False
    return not host.endswith((".local", ".internal", ".localhost"))


def fetch_url(
    url: str,
    headers: dict[str, str] | None = None,
    timeout: int = 15,
    max_retries: int = 2,
    backoff_base: float = 1.5,
    sleep_fn: Callable[[float], None] | None = None,
    max_bytes: int | None = None,
) -> bytes:
    """Fetch raw bytes from a URL with retry and backoff on transient errors.

    When max_bytes is set, a declared Content-Length above the cap is rejected up
    front and the body is read in bounded chunks, raising PayloadTooLargeError.
    """
    sleep = sleep_fn or time.sleep
    req_headers = {"User-Agent": build_user_agent()}
    if headers:
        req_headers.update(headers)

    last_error: Exception | None = None
    for attempt in range(max_retries + 1):
        req = urllib.request.Request(url, headers=req_headers, method="GET")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                if max_bytes is None:
                    return resp.read()
                declared = resp.headers.get("Content-Length") if resp.headers else None
                if declared and declared.isdigit() and int(declared) > max_bytes:
                    raise PayloadTooLargeError(f"{url} declares {declared} bytes (cap {max_bytes})")
                chunks: list[bytes] = []
                total = 0
                while True:
                    chunk = resp.read(65536)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > max_bytes:
                        raise PayloadTooLargeError(f"{url} exceeds {max_bytes} bytes")
                    chunks.append(chunk)
                return b"".join(chunks)
        except urllib.error.HTTPError as exc:
            last_error = exc
            if exc.code not in RETRYABLE_HTTP_CODES or attempt >= max_retries:
                raise
            retry_after = exc.headers.get("Retry-After") if exc.headers else None
            delay = backoff_base * (2**attempt)
            if retry_after and retry_after.strip().isascii() and retry_after.strip().isdigit():
                delay = float(retry_after.strip())
                if delay > 15:
                    raise  # Leave a longer pause to the caller instead of retrying early.
            elif sleep_fn is None and exc.code == 429:
                delay += random.uniform(0.0, 0.5)
            sleep(delay)
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
            if attempt >= max_retries:
                raise
            sleep(backoff_base * (2**attempt))

    assert last_error is not None
    raise last_error


MONTH_NAMES = {
    1: "Jan.",
    2: "Feb.",
    3: "Mar.",
    4: "Apr.",
    5: "May",
    6: "Jun.",
    7: "Jul.",
    8: "Aug.",
    9: "Sep.",
    10: "Oct.",
    11: "Nov.",
    12: "Dec.",
}


def _extract_year(date_str: str | None) -> int | None:
    if not date_str:
        return None
    match = re.search(r"\b(1[5-9]\d{2}|20\d{2}|21\d{2})\b", str(date_str))
    return int(match.group(1)) if match else None


def _extract_month(date_str: str | None) -> str:
    if not date_str:
        return ""
    match = re.search(r"\b(?:1[5-9]\d{2}|20\d{2}|21\d{2})-(\d{1,2})\b", str(date_str))
    if not match:
        return ""
    month_num = int(match.group(1))
    return MONTH_NAMES.get(month_num, "")


def parse_arxiv_xml(xml_text: str, abstract_chars: int = 0) -> list[PaperRecord]:
    """Parse an arXiv Atom XML response into normalized PaperRecord objects."""
    if not xml_text.strip():
        return []
    root = ET.fromstring(xml_text)
    records: list[PaperRecord] = []

    for entry in root.findall("atom:entry", ARXIV_NS):
        raw_id = entry.findtext("atom:id", default="", namespaces=ARXIV_NS)
        title = normalize_whitespace(
            entry.findtext("atom:title", default="", namespaces=ARXIV_NS)
        )
        if not title or title.lower() == "error":
            continue

        authors: list[str] = []
        for author_el in entry.findall("atom:author", ARXIV_NS):
            name = normalize_whitespace(
                author_el.findtext("atom:name", default="", namespaces=ARXIV_NS)
            )
            if name:
                authors.append(name)

        published = entry.findtext("atom:published", default="", namespaces=ARXIV_NS)
        year = _extract_year(published)
        month = _extract_month(published)

        summary = normalize_whitespace(
            entry.findtext("atom:summary", default="", namespaces=ARXIV_NS)
        )
        abstract = truncate_text(summary, abstract_chars)

        doi = normalize_doi(
            entry.findtext("arxiv:doi", default="", namespaces=ARXIV_NS)
        )
        journal_ref = normalize_whitespace(
            entry.findtext("arxiv:journal_ref", default="", namespaces=ARXIV_NS)
        )
        primary_cat_el = entry.find("arxiv:primary_category", ARXIV_NS)
        primary_category = (
            primary_cat_el.attrib.get("term", "").strip()
            if primary_cat_el is not None
            else ""
        )

        arxiv_id = normalize_arxiv_id(raw_id)
        canonical_url = f"https://arxiv.org/abs/{arxiv_id}" if arxiv_id else raw_id.strip()
        pdf_url = f"https://arxiv.org/pdf/{arxiv_id}.pdf" if arxiv_id else ""
        venue = journal_ref if journal_ref else "arXiv preprint"
        if journal_ref:
            j_low = journal_ref.lower()
            if any(tok in j_low for tok in ("proceedings", "conference", "workshop", "symposium")):
                entry_type = "inproceedings"
            else:
                entry_type = "article"
        else:
            entry_type = "misc"

        records.append(
            PaperRecord(
                title=title,
                authors=authors,
                year=year,
                venue=venue,
                doi=doi,
                arxiv_id=arxiv_id,
                url=canonical_url,
                abstract=abstract,
                citation_count=None,
                entry_type=entry_type,
                source="arxiv",
                primary_category=primary_category,
                month=month,
                pdf_url=pdf_url,
            )
        )
    return records


def _map_openalex_entry_type(raw_type: str | None, venue: str) -> str:
    t = (raw_type or "").lower()
    if t in {"article", "journal-article", "review"}:
        return "article"
    if t in {"proceedings-article", "conference-paper"}:
        return "inproceedings"
    if t in {"book", "monograph", "edited-book", "book-chapter"}:
        return "book"
    if "proceedings" in venue.lower() or "conference" in venue.lower():
        return "inproceedings"
    return "misc"


def parse_openalex_json(payload: dict[str, Any], abstract_chars: int = 0) -> list[PaperRecord]:
    """Parse an OpenAlex /works JSON payload into normalized PaperRecord objects."""
    results = payload.get("results", [])
    if not isinstance(results, list):
        return []

    records: list[PaperRecord] = []
    for item in results:
        if not isinstance(item, dict):
            continue
        title = normalize_whitespace(item.get("display_name") or item.get("title"))
        if not title:
            continue

        authors: list[str] = []
        for authorship in item.get("authorships") or []:
            if not isinstance(authorship, dict):
                continue
            author_obj = authorship.get("author") or {}
            name = normalize_whitespace(
                author_obj.get("display_name") or authorship.get("raw_author_name")
            )
            if name:
                authors.append(name)

        year_val = item.get("publication_year")
        year = int(year_val) if isinstance(year_val, int) else _extract_year(str(year_val or ""))
        month = _extract_month(item.get("publication_date"))

        biblio = item.get("biblio") or {}
        volume = normalize_whitespace(str(biblio.get("volume") or "")) if isinstance(biblio, dict) else ""
        number = normalize_whitespace(str(biblio.get("issue") or "")) if isinstance(biblio, dict) else ""
        first_page = normalize_whitespace(str(biblio.get("first_page") or "")) if isinstance(biblio, dict) else ""
        last_page = normalize_whitespace(str(biblio.get("last_page") or "")) if isinstance(biblio, dict) else ""
        if first_page and last_page and first_page != last_page:
            pages = f"{first_page}-{last_page}"
        else:
            pages = first_page or last_page

        primary_loc = item.get("primary_location") or {}
        best_oa_loc = item.get("best_oa_location") or {}
        source_obj = primary_loc.get("source") or {}
        venue = normalize_whitespace(source_obj.get("display_name"))
        raw_issns = source_obj.get("issn") or []
        issn_l = source_obj.get("issn_l")
        issn_value = issn_l or (raw_issns[0] if isinstance(raw_issns, list) and raw_issns else raw_issns)
        issn = normalize_whitespace(str(issn_value or ""))

        doi = normalize_doi(item.get("doi"))

        ids = item.get("ids") or {}
        arxiv_id = ""
        landing_url = primary_loc.get("landing_page_url") or ""
        if url_host_is(landing_url, "arxiv.org"):
            arxiv_id = normalize_arxiv_id(landing_url)
        elif isinstance(ids.get("arxiv"), str):
            arxiv_id = normalize_arxiv_id(ids.get("arxiv"))

        oa_obj = item.get("open_access") or {}
        oa_url = str(oa_obj.get("oa_url") or "")
        url = (
            landing_url
            or oa_url
            or (f"https://doi.org/{doi}" if doi else "")
            or str(item.get("id") or "")
        )

        pdf_url = (
            str(best_oa_loc.get("pdf_url") or "")
            or str(primary_loc.get("pdf_url") or "")
            or (f"https://arxiv.org/pdf/{arxiv_id}.pdf" if arxiv_id else "")
            or (oa_url if oa_url.lower().endswith(".pdf") else "")
        )

        abstract = reconstruct_openalex_abstract(item.get("abstract_inverted_index"))
        abstract = truncate_text(abstract, abstract_chars)

        cited_by = item.get("cited_by_count")
        citation_count = int(cited_by) if isinstance(cited_by, int) else None
        entry_type = _map_openalex_entry_type(item.get("type"), venue)
        retracted = bool(item.get("is_retracted") is True)
        retraction_reason = "OpenAlex is_retracted=true" if retracted else None

        records.append(
            PaperRecord(
                title=title,
                authors=authors,
                year=year,
                venue=venue,
                doi=doi,
                arxiv_id=arxiv_id,
                url=url,
                abstract=abstract,
                citation_count=citation_count,
                entry_type=entry_type,
                source="openalex",
                volume=volume,
                number=number,
                pages=pages,
                month=month,
                pdf_url=pdf_url,
                issn=issn,
                retracted=retracted,
                retraction_reason=retraction_reason,
            )
        )
    return records


def _map_crossref_entry_type(raw_type: str | None) -> str:
    t = (raw_type or "").lower()
    if t in {"journal-article", "article"}:
        return "article"
    if t in {"proceedings-article", "paper-conference"}:
        return "inproceedings"
    if t in {"book", "monograph", "edited-book", "book-chapter"}:
        return "book"
    return "misc"


def _extract_crossref_year_month(item: dict[str, Any]) -> tuple[int | None, str]:
    for field in ("published-print", "published-online", "issued", "created"):
        part = item.get(field)
        if isinstance(part, dict):
            date_parts = part.get("date-parts")
            if isinstance(date_parts, list) and date_parts and isinstance(date_parts[0], list):
                parts = date_parts[0]
                if parts and isinstance(parts[0], int):
                    year = parts[0]
                    month = MONTH_NAMES.get(parts[1], "") if len(parts) >= 2 and isinstance(parts[1], int) else ""
                    return year, month
    return None, ""


def _detect_crossref_retraction(item: dict[str, Any]) -> tuple[bool, str | None]:
    """Detect retracted works and retraction notices in Crossref without misclassifying errata."""
    updated_by = item.get("updated-by")
    if isinstance(updated_by, list):
        for upd in updated_by:
            if not isinstance(upd, dict):
                continue
            u_type = normalize_whitespace(str(upd.get("type") or "")).lower()
            if u_type in CROSSREF_RETRACTION_TYPES:
                notice_doi = normalize_doi(upd.get("DOI"))
                suffix = f" ({notice_doi})" if notice_doi else ""
                return True, f"Crossref updated-by:{u_type}{suffix}"

    relation = item.get("relation")
    if isinstance(relation, dict):
        retracted_by = relation.get("is-retracted-by")
        if isinstance(retracted_by, list) and len(retracted_by) > 0:
            first_id = ""
            if isinstance(retracted_by[0], dict):
                first_id = normalize_doi(retracted_by[0].get("id"))
            suffix = f" ({first_id})" if first_id else ""
            return True, f"Crossref relation:is-retracted-by{suffix}"

    update_to = item.get("update-to")
    if isinstance(update_to, list):
        for upd in update_to:
            if not isinstance(upd, dict):
                continue
            u_type = normalize_whitespace(str(upd.get("type") or "")).lower()
            if u_type in CROSSREF_RETRACTION_TYPES:
                target_doi = normalize_doi(upd.get("DOI"))
                suffix = f" ({target_doi})" if target_doi else ""
                return True, f"Crossref retraction notice (update-to:{u_type}){suffix}"

    raw_type = normalize_whitespace(str(item.get("type") or "")).lower()
    if raw_type == "retraction":
        return True, "Crossref type:retraction"

    return False, None


def parse_crossref_json(payload: dict[str, Any], abstract_chars: int = 0) -> list[PaperRecord]:
    """Parse a Crossref /works JSON payload into normalized PaperRecord objects."""
    message = payload.get("message") or {}
    items = message.get("items") or []
    if not isinstance(items, list):
        return []

    records: list[PaperRecord] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        titles = item.get("title") or []
        title = normalize_whitespace(titles[0] if isinstance(titles, list) and titles else str(titles or ""))
        if not title:
            continue

        authors: list[str] = []
        for author in item.get("author") or []:
            if not isinstance(author, dict):
                continue
            given = normalize_whitespace(author.get("given"))
            family = normalize_whitespace(author.get("family"))
            literal = normalize_whitespace(author.get("name"))
            full_name = f"{given} {family}".strip() if (given or family) else literal
            if full_name:
                authors.append(full_name)

        year, month = _extract_crossref_year_month(item)
        volume = normalize_whitespace(str(item.get("volume") or ""))
        number = normalize_whitespace(str(item.get("issue") or ""))
        pages = normalize_whitespace(str(item.get("page") or ""))

        containers = item.get("container-title") or []
        venue = normalize_whitespace(
            containers[0] if isinstance(containers, list) and containers else str(containers or "")
        )

        doi = normalize_doi(item.get("DOI"))
        url = normalize_whitespace(item.get("URL")) or (f"https://doi.org/{doi}" if doi else "")
        abstract = truncate_text(strip_jats_tags(item.get("abstract")), abstract_chars)

        pdf_url = ""
        for link in item.get("link") or []:
            if isinstance(link, dict) and "pdf" in str(link.get("content-type", "")).lower():
                candidate = normalize_whitespace(link.get("URL"))
                if candidate:
                    pdf_url = candidate
                    break

        cited = item.get("is-referenced-by-count")
        citation_count = int(cited) if isinstance(cited, int) else None
        entry_type = _map_crossref_entry_type(item.get("type"))
        raw_issns = item.get("ISSN") or []
        issn = normalize_whitespace(str(raw_issns[0] if isinstance(raw_issns, list) and raw_issns else ""))
        retracted, retraction_reason = _detect_crossref_retraction(item)

        records.append(
            PaperRecord(
                title=title,
                authors=authors,
                year=year,
                venue=venue,
                doi=doi,
                arxiv_id="",
                url=url,
                abstract=abstract,
                citation_count=citation_count,
                entry_type=entry_type,
                source="crossref",
                volume=volume,
                number=number,
                pages=pages,
                month=month,
                pdf_url=pdf_url,
                issn=issn,
                retracted=retracted,
                retraction_reason=retraction_reason,
            )
        )
    return records


def _unwrap_openreview_value(raw: Any) -> Any:
    """Unwrap OpenReview API v2 {'value': ...} content wrappers."""
    if isinstance(raw, dict) and "value" in raw:
        return raw["value"]
    return raw


def _timestamp_ms_to_year_month(ts: Any) -> tuple[int | None, str]:
    if isinstance(ts, bool) or not isinstance(ts, (int, float)) or ts <= 0:
        return None, ""
    try:
        dt = datetime.fromtimestamp(ts / 1000.0, tz=timezone.utc)
        return dt.year, MONTH_NAMES.get(dt.month, "")
    except (OverflowError, OSError, ValueError):
        return None, ""


def parse_openreview_json(payload: dict[str, Any], abstract_chars: int = 0) -> list[PaperRecord]:
    """Parse an OpenReview API v2 /notes/search JSON payload into root paper records only."""
    notes = payload.get("notes") or []
    if not isinstance(notes, list):
        return []

    records: list[PaperRecord] = []
    for note in notes:
        if not isinstance(note, dict):
            continue
        # Strictly exclude reviews, meta-reviews, comments, and rebuttals.
        if note.get("replyto") is not None:
            continue
        content = note.get("content")
        if not isinstance(content, dict):
            continue

        title = normalize_whitespace(str(_unwrap_openreview_value(content.get("title")) or ""))
        if not title:
            continue

        raw_authors = _unwrap_openreview_value(content.get("authors"))
        authors: list[str] = []
        if isinstance(raw_authors, list):
            for entry_author in raw_authors:
                if isinstance(entry_author, dict):
                    raw_name = (
                        entry_author.get("fullname")
                        or entry_author.get("fullName")
                        or entry_author.get("name")
                        or entry_author.get("display_name")
                        or ""
                    )
                    if not raw_name and entry_author.get("username"):
                        raw_name = re.sub(r"\d+$", "", str(entry_author["username"]).lstrip("~")).replace("_", " ")
                    name = normalize_whitespace(str(raw_name))
                else:
                    name = normalize_whitespace(str(entry_author))
                if name:
                    authors.append(name)
        elif isinstance(raw_authors, str):
            authors = [normalize_whitespace(a) for a in raw_authors.split(",") if normalize_whitespace(a)]

        raw_abstract = _unwrap_openreview_value(content.get("abstract"))
        abstract = truncate_text(normalize_whitespace(str(raw_abstract or "")), abstract_chars)

        venue = normalize_whitespace(str(_unwrap_openreview_value(content.get("venue")) or ""))
        venueid = normalize_whitespace(str(_unwrap_openreview_value(content.get("venueid")) or ""))
        if not venue:
            venue = venueid or "OpenReview"

        year, month = _timestamp_ms_to_year_month(
            note.get("pdate") or note.get("cdate") or note.get("tcdate")
        )
        if year is None:
            year = _extract_year(venue) or _extract_year(venueid)

        forum_id = normalize_whitespace(str(note.get("forum") or note.get("id") or ""))
        url = f"https://openreview.net/forum?id={forum_id}" if forum_id else ""

        raw_pdf = normalize_whitespace(str(_unwrap_openreview_value(content.get("pdf")) or ""))
        if raw_pdf.startswith("/"):
            pdf_url = f"https://openreview.net{raw_pdf}"
        else:
            pdf_url = raw_pdf

        arxiv_id = normalize_arxiv_id(pdf_url) if url_host_is(pdf_url, "arxiv.org") else ""
        doi = normalize_doi(str(_unwrap_openreview_value(content.get("doi")) or ""))
        v_low = venue.lower()
        conf_tokens = (
            "iclr", "neurips", "icml", "acl", "emnlp", "cvpr", "aaai",
            "conference", "workshop", "poster", "oral", "spotlight",
        )
        non_accepted_tokens = ("submitted", "under review", "withdrawn", "rejected")
        if any(tok in v_low for tok in conf_tokens) and not any(tok in v_low for tok in non_accepted_tokens):
            entry_type = "inproceedings"
        else:
            entry_type = "misc"

        records.append(
            PaperRecord(
                title=title,
                authors=authors,
                year=year,
                venue=venue,
                doi=doi,
                arxiv_id=arxiv_id,
                url=url,
                abstract=abstract,
                citation_count=None,
                entry_type=entry_type,
                source="openreview",
                month=month,
                pdf_url=pdf_url,
            )
        )
    return records


def parse_epmc_json(payload: dict[str, Any], abstract_chars: int = 0) -> list[PaperRecord]:
    """Parse a Europe PMC REST search JSON payload (resultType=core) into PaperRecord objects."""
    result_list = payload.get("resultList") or {}
    items = result_list.get("result") if isinstance(result_list, dict) else []
    if not isinstance(items, list):
        return []

    records: list[PaperRecord] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        title = strip_jats_tags(str(item.get("title") or "")).rstrip(".")
        if not title:
            continue

        authors: list[str] = []
        author_list = item.get("authorList") or {}
        raw_authors = author_list.get("author") if isinstance(author_list, dict) else []
        if isinstance(raw_authors, list):
            for author in raw_authors:
                if not isinstance(author, dict):
                    continue
                first = normalize_whitespace(str(author.get("firstName") or ""))
                last = normalize_whitespace(str(author.get("lastName") or ""))
                initials = normalize_whitespace(str(author.get("initials") or ""))
                raw_full = normalize_whitespace(str(author.get("fullName") or ""))
                if first and last:
                    # MEDLINE firstName is sometimes just initials (e.g. "AA"); format cleanly.
                    if first.isupper() and len(first) <= 4 and " " not in first and "." not in first:
                        formatted_init = " ".join(f"{ch}." for ch in first if ch.isalpha())
                        full_name = f"{formatted_init} {last}".strip() if formatted_init else f"{first} {last}"
                    else:
                        full_name = f"{first} {last}"
                elif last and initials:
                    formatted_init = " ".join(f"{ch}." for ch in initials if ch.isalpha())
                    full_name = f"{formatted_init} {last}".strip() if formatted_init else f"{last} {initials}"
                elif raw_full:
                    full_name = raw_full
                else:
                    full_name = normalize_whitespace(str(author.get("collectiveName") or last))
                if full_name:
                    authors.append(full_name)

        journal_info = item.get("journalInfo") if isinstance(item.get("journalInfo"), dict) else {}
        journal_obj = journal_info.get("journal") if isinstance(journal_info.get("journal"), dict) else {}
        venue = normalize_whitespace(
            str(journal_obj.get("title") or item.get("journalTitle") or "")
        )
        issn = normalize_whitespace(str(journal_obj.get("issn") or journal_obj.get("essn") or ""))
        volume = normalize_whitespace(str(journal_info.get("volume") or item.get("journalVolume") or ""))
        number = normalize_whitespace(str(journal_info.get("issue") or item.get("issue") or ""))
        pages = normalize_whitespace(str(item.get("pageInfo") or ""))

        year = _extract_year(str(item.get("pubYear") or journal_info.get("yearOfPublication") or ""))
        raw_month = journal_info.get("monthOfPublication")
        if isinstance(raw_month, int):
            month = MONTH_NAMES.get(raw_month, "")
        else:
            month = _extract_month(str(item.get("firstPublicationDate") or ""))

        pmid = normalize_whitespace(str(item.get("pmid") or ""))
        pmcid = normalize_whitespace(str(item.get("pmcid") or ""))
        doi = normalize_doi(item.get("doi"))
        is_oa_raw = normalize_whitespace(str(item.get("isOpenAccess") or "")).upper()
        is_open_access = True if is_oa_raw == "Y" else (False if is_oa_raw == "N" else None)

        pdf_url = ""
        fallback_url = ""
        ft_list = item.get("fullTextUrlList") or {}
        ft_urls = ft_list.get("fullTextUrl") if isinstance(ft_list, dict) else []
        if isinstance(ft_urls, list):
            for entry_link in ft_urls:
                if not isinstance(entry_link, dict):
                    continue
                link_url = normalize_whitespace(str(entry_link.get("url") or ""))
                if not link_url:
                    continue
                if not fallback_url:
                    fallback_url = link_url
                doc_style = normalize_whitespace(str(entry_link.get("documentStyle") or "")).lower()
                avail = normalize_whitespace(str(entry_link.get("availability") or "")).lower()
                if doc_style == "pdf" and (
                    is_open_access is True or "open access" in avail or "free" in avail
                ):
                    pdf_url = link_url
                    break

        if doi:
            url = f"https://doi.org/{doi}"
        elif pmid:
            url = f"https://europepmc.org/article/MED/{pmid}"
        elif pmcid:
            url = f"https://europepmc.org/article/PMC/{pmcid}"
        else:
            url = fallback_url

        abstract = truncate_text(strip_jats_tags(str(item.get("abstractText") or "")), abstract_chars)
        cited_raw = item.get("citedByCount")
        citation_count = int(cited_raw) if isinstance(cited_raw, int) else None

        pub_type_list = item.get("pubTypeList") or {}
        pub_types = pub_type_list.get("pubType") if isinstance(pub_type_list, dict) else []
        pub_types_low = {
            normalize_whitespace(str(pt)).lower() for pt in (pub_types if isinstance(pub_types, list) else [])
        }
        retracted = False
        retraction_reason: str | None = None
        if "retracted publication" in pub_types_low:
            retracted = True
            retraction_reason = "Europe PMC pubType:Retracted Publication"
        elif "retraction of publication" in pub_types_low:
            retracted = True
            retraction_reason = "Europe PMC pubType:Retraction of Publication"

        entry_type = "article" if venue else "misc"

        records.append(
            PaperRecord(
                title=title,
                authors=authors,
                year=year,
                venue=venue,
                doi=doi,
                arxiv_id="",
                url=url,
                abstract=abstract,
                citation_count=citation_count,
                entry_type=entry_type,
                source="epmc",
                volume=volume,
                number=number,
                pages=pages,
                month=month,
                pdf_url=pdf_url,
                issn=issn,
                retracted=retracted,
                retraction_reason=retraction_reason,
                pmid=pmid,
                pmcid=pmcid,
                is_open_access=is_open_access,
            )
        )
    return records


def _filter_records_with_stats(
    records: list[PaperRecord],
    limit: int,
    year_from: int | None = None,
    min_citations: int | None = None,
    exclude_retracted: bool = False,
    sort_by_citations: bool = False,
    stats: dict[str, int] | None = None,
) -> list[PaperRecord]:
    """Filter parsed records while tracking exact PRISMA screening counts."""
    raw_count = len(records)
    filtered = list(records)
    excluded_year = 0
    excluded_citations = 0
    excluded_retraction = 0

    if year_from is not None:
        kept = [r for r in filtered if r.year is not None and r.year >= year_from]
        excluded_year = len(filtered) - len(kept)
        filtered = kept

    if min_citations is not None and min_citations > 0:
        kept = [r for r in filtered if r.citation_count is None or r.citation_count >= min_citations]
        excluded_citations = len(filtered) - len(kept)
        filtered = kept
        if sort_by_citations:
            filtered.sort(key=lambda r: (r.citation_count is not None, r.citation_count or -1), reverse=True)

    if exclude_retracted:
        kept = [r for r in filtered if not r.retracted]
        excluded_retraction = len(filtered) - len(kept)
        filtered = kept

    limited = filtered[:limit]
    excluded_limit = len(filtered) - len(limited)

    if stats is not None:
        stats["identified"] = stats.get("identified", 0) + raw_count
        stats["excluded_by_year"] = stats.get("excluded_by_year", 0) + excluded_year
        stats["excluded_by_citations"] = stats.get("excluded_by_citations", 0) + excluded_citations
        stats["excluded_by_retraction"] = stats.get("excluded_by_retraction", 0) + excluded_retraction
        stats["excluded_by_limit"] = stats.get("excluded_by_limit", 0) + excluded_limit

    return limited


def search_arxiv(
    query: str,
    limit: int = 10,
    year_from: int | None = None,
    min_citations: int | None = None,
    abstract_chars: int = 0,
    timeout: int = 15,
    fetcher: Callable[..., bytes] | None = None,
    exclude_retracted: bool = False,
    stats: dict[str, int] | None = None,
) -> list[PaperRecord]:
    """Query the arXiv API and return normalized PaperRecord results."""
    _ = min_citations  # arXiv does not provide citation counts; retained for priority sorting.
    fetch = fetcher or fetch_url
    fetch_limit = min(max(limit * 2 if year_from else limit, limit), 100)
    params = urllib.parse.urlencode(
        {
            "search_query": f"all:{query}",
            "start": 0,
            "max_results": fetch_limit,
            "sortBy": "relevance",
            "sortOrder": "descending",
        }
    )
    url = f"{ARXIV_API_URL}?{params}"
    raw_bytes = fetch(url, headers={"Accept": "application/atom+xml"}, timeout=timeout)
    records = parse_arxiv_xml(raw_bytes.decode("utf-8", errors="replace"), abstract_chars=abstract_chars)
    return _filter_records_with_stats(
        records,
        limit=limit,
        year_from=year_from,
        min_citations=None,
        exclude_retracted=exclude_retracted,
        sort_by_citations=False,
        stats=stats,
    )


def search_openalex(
    query: str,
    limit: int = 10,
    year_from: int | None = None,
    min_citations: int | None = None,
    abstract_chars: int = 0,
    timeout: int = 15,
    fetcher: Callable[..., bytes] | None = None,
    exclude_retracted: bool = False,
    stats: dict[str, int] | None = None,
) -> list[PaperRecord]:
    """Query the OpenAlex /works API and return normalized PaperRecord results."""
    fetch = fetcher or fetch_url
    query_params: dict[str, Any] = {
        "search": query,
        "per-page": limit,
        "select": (
            "id,doi,display_name,publication_year,publication_date,type,cited_by_count,"
            "is_retracted,authorships,primary_location,best_oa_location,open_access,"
            "abstract_inverted_index,biblio,ids"
        ),
    }
    filters: list[str] = []
    if year_from is not None:
        filters.append(f"from_publication_date:{year_from}-01-01")
    if min_citations is not None and min_citations > 0:
        filters.append(f"cited_by_count:>{min_citations - 1}")
        query_params["sort"] = "cited_by_count:desc"
    if filters:
        query_params["filter"] = ",".join(filters)

    api_key = os.environ.get("OPENALEX_API_KEY", "").strip()
    if api_key:
        query_params["api_key"] = api_key
    email = os.environ.get("PAPER_RESEARCH_EMAIL", "").strip()
    if email:
        query_params["mailto"] = email

    url = f"{OPENALEX_API_URL}?{urllib.parse.urlencode(query_params)}"
    raw_bytes = fetch(url, headers={"Accept": "application/json"}, timeout=timeout)
    payload = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    records = parse_openalex_json(payload, abstract_chars=abstract_chars)
    return _filter_records_with_stats(
        records,
        limit=limit,
        year_from=year_from,
        min_citations=min_citations,
        exclude_retracted=exclude_retracted,
        sort_by_citations=True,
        stats=stats,
    )


def search_crossref(
    query: str,
    limit: int = 10,
    year_from: int | None = None,
    min_citations: int | None = None,
    abstract_chars: int = 0,
    timeout: int = 15,
    fetcher: Callable[..., bytes] | None = None,
    exclude_retracted: bool = False,
    stats: dict[str, int] | None = None,
) -> list[PaperRecord]:
    """Query the Crossref /works API and return normalized PaperRecord results."""
    fetch = fetcher or fetch_url
    fetch_rows = min(max(limit * 2 if min_citations else limit, limit), 50)
    query_params: dict[str, Any] = {
        "query": query,
        "rows": fetch_rows,
        "select": (
            "DOI,title,author,issued,published-print,published-online,"
            "container-title,volume,issue,page,type,URL,abstract,is-referenced-by-count,"
            "link,ISSN,updated-by,update-to,relation"
        ),
    }
    if year_from is not None:
        query_params["filter"] = f"from-pub-date:{year_from}"
    email = os.environ.get("PAPER_RESEARCH_EMAIL", "").strip()
    if email:
        query_params["mailto"] = email

    url = f"{CROSSREF_API_URL}?{urllib.parse.urlencode(query_params)}"
    raw_bytes = fetch(url, headers={"Accept": "application/json"}, timeout=timeout)
    payload = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    records = parse_crossref_json(payload, abstract_chars=abstract_chars)
    return _filter_records_with_stats(
        records,
        limit=limit,
        year_from=year_from,
        min_citations=min_citations,
        exclude_retracted=exclude_retracted,
        sort_by_citations=True,
        stats=stats,
    )


def search_openreview(
    query: str,
    limit: int = 10,
    year_from: int | None = None,
    min_citations: int | None = None,
    abstract_chars: int = 0,
    timeout: int = 15,
    fetcher: Callable[..., bytes] | None = None,
    exclude_retracted: bool = False,
    stats: dict[str, int] | None = None,
) -> list[PaperRecord]:
    """Query OpenReview API v2 (/notes/search) for root ML/AI submissions with 429 retry/backoff."""
    _ = min_citations  # OpenReview does not expose citation counts.
    fetch_limit = min(max(limit * (3 if year_from else 2), limit), 100)
    query_params = {
        "term": query,
        "source": "forum",
        "limit": fetch_limit,
    }
    url = f"{OPENREVIEW_API_URL}?{urllib.parse.urlencode(query_params)}"
    if fetcher is not None:
        raw_bytes = fetcher(url, headers={"Accept": "application/json"}, timeout=timeout)
    else:
        raw_bytes = fetch_url(
            url,
            headers={"Accept": "application/json"},
            timeout=timeout,
            max_retries=3,
            backoff_base=2.0,
        )
    payload = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    records = parse_openreview_json(payload, abstract_chars=abstract_chars)
    return _filter_records_with_stats(
        records,
        limit=limit,
        year_from=year_from,
        min_citations=None,
        exclude_retracted=exclude_retracted,
        sort_by_citations=False,
        stats=stats,
    )


def search_epmc(
    query: str,
    limit: int = 10,
    year_from: int | None = None,
    min_citations: int | None = None,
    abstract_chars: int = 0,
    timeout: int = 15,
    fetcher: Callable[..., bytes] | None = None,
    exclude_retracted: bool = False,
    stats: dict[str, int] | None = None,
) -> list[PaperRecord]:
    """Query Europe PMC REST API with resultType=core&format=json for biomedical literature."""
    fetch = fetcher or fetch_url
    fetch_size = min(max(limit * 2 if (year_from or min_citations) else limit, limit), 100)
    query_expr = f"({query}) AND PUB_YEAR:[{year_from} TO 2100]" if year_from is not None else query
    query_params = {
        "query": query_expr,
        "resultType": "core",
        "format": "json",
        "pageSize": fetch_size,
    }
    url = f"{EPMC_API_URL}?{urllib.parse.urlencode(query_params)}"
    raw_bytes = fetch(url, headers={"Accept": "application/json"}, timeout=timeout)
    payload = json.loads(raw_bytes.decode("utf-8", errors="replace"))
    records = parse_epmc_json(payload, abstract_chars=abstract_chars)
    return _filter_records_with_stats(
        records,
        limit=limit,
        year_from=year_from,
        min_citations=min_citations,
        exclude_retracted=exclude_retracted,
        sort_by_citations=True,
        stats=stats,
    )


def parse_sources(source_arg: str) -> list[str]:
    """Parse --source argument ('all' -> default 3 core sources, or comma-separated subset)."""
    normalized = source_arg.strip().lower()
    if normalized == "all":
        return list(DEFAULT_ALL_SOURCES)
    chosen: list[str] = []
    for part in normalized.split(","):
        token = part.strip()
        if not token:
            continue
        if token not in VALID_SOURCES:
            raise ValueError(
                f"Unsupported source '{token}'. Valid options: all, {', '.join(VALID_SOURCES)}"
            )
        if token not in chosen:
            chosen.append(token)
    if not chosen:
        raise ValueError("At least one valid source must be specified.")
    return chosen


def compute_cache_path(
    cache_dir: Path,
    query: str,
    sources: list[str],
    limit: int,
    year_from: int | None,
    min_citations: int | None,
    abstract_chars: int,
    tag: str = "",
    snowball: str = "",
    exclude_retracted: bool = False,
) -> Path:
    """Compute a deterministic cache file path inside <out-dir>/.cache/."""
    payload = json.dumps(
        {
            "query": normalize_whitespace(query).lower(),
            "sources": sorted(sources),
            "limit": limit,
            "year_from": year_from,
            "min_citations": min_citations,
            "abstract_chars": abstract_chars,
            "tag": normalize_whitespace(tag),
            "snowball": normalize_whitespace(snowball).lower(),
            "exclude_retracted": bool(exclude_retracted),
        },
        sort_keys=True,
    )
    digest = hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]
    return cache_dir / f"query_{digest}.json"


def load_daily_cache(
    cache_path: Path,
    today_iso: str | None = None,
    cache_ttl_days: float = 1,
) -> dict[str, Any] | None:
    """Load a cached search result while its age is within the configured TTL."""
    if not cache_path.exists():
        return None
    today = today_iso or datetime.now(timezone.utc).date().isoformat()
    try:
        cached = json.loads(cache_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return None
    if not isinstance(cached, dict):
        return None
    if cache_ttl_days <= 0:
        return None
    try:
        now = (
            datetime.fromisoformat(f"{today}T00:00:00+00:00")
            if today_iso
            else datetime.now(timezone.utc)
        )
        cached_at = datetime.fromisoformat(str(cached.get("cached_at", "")))
        if cached_at.tzinfo is None:
            cached_at = cached_at.replace(tzinfo=timezone.utc)
        age_days = max((now - cached_at.astimezone(timezone.utc)).total_seconds(), 0) / 86400
    except (TypeError, ValueError):
        return None
    if age_days >= cache_ttl_days:
        return None
    result = cached.get("result")
    if not isinstance(result, dict) or not isinstance(result.get("papers"), list):
        return None
    meta = dict(result.get("metadata") or {})
    meta["cache_hit"] = True
    meta["cached_at"] = cached.get("cached_at", "")
    return {
        "metadata": meta,
        "source_status": result.get("source_status", {}),
        "papers": list(result.get("papers", [])),
    }


def write_daily_cache(
    cache_path: Path,
    result: dict[str, Any],
    now_dt: datetime | None = None,
) -> None:
    """Persist search result with timestamp for same-day reuse."""
    now = now_dt or datetime.now(timezone.utc)
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    wrapper = {
        "cached_at": now.isoformat(),
        "cache_date": now.date().isoformat(),
        "result": result,
    }
    _write_text(
        cache_path,
        json.dumps(wrapper, indent=2, ensure_ascii=False) + "\n",
    )


class _ArxivHTMLToMarkdown(HTMLParser):
    """Lightweight stdlib HTML5-to-Markdown parser tailored for arXiv LaTeXML pages."""

    SKIP_TAGS = {"script", "style", "nav", "header", "footer", "noscript", "svg", "button", "form"}
    HEADING_LEVELS = {"h1": 1, "h2": 2, "h3": 3, "h4": 4, "h5": 5, "h6": 6}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._skip_depth = 0
        self._math_depth = 0
        self._in_heading = 0
        self._in_li = False
        self._in_pre = False
        self._buf: list[str] = []
        self.blocks: list[str] = []

    def _flush(self) -> None:
        if not self._buf:
            return
        raw = "".join(self._buf)
        self._buf.clear()
        if self._in_pre:
            cleaned = raw.strip("\n")
            if cleaned:
                self.blocks.append(f"```\n{cleaned}\n```")
            return
        text = normalize_whitespace(raw)
        if not text:
            return
        if self._in_heading:
            hashes = "#" * min(max(self._in_heading, 1), 6)
            self.blocks.append(f"{hashes} {text}")
        elif self._in_li:
            self.blocks.append(f"- {text}")
        else:
            self.blocks.append(text)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t in self.SKIP_TAGS:
            self._skip_depth += 1
            return
        if self._skip_depth > 0:
            return
        if t == "math":
            if self._math_depth == 0:
                attr_map = dict(attrs)
                alt = normalize_whitespace(attr_map.get("alttext"))
                if alt:
                    self._buf.append(f" `{alt}` ")
            self._math_depth += 1
            return
        if self._math_depth > 0:
            return
        if t in self.HEADING_LEVELS:
            self._flush()
            self._in_heading = self.HEADING_LEVELS[t]
        elif t == "li":
            self._flush()
            self._in_li = True
        elif t == "pre":
            self._flush()
            self._in_pre = True
        elif t in {"p", "section", "article", "div", "blockquote", "tr"}:
            self._flush()
        elif t == "br":
            self._buf.append("\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in self.SKIP_TAGS:
            if self._skip_depth > 0:
                self._skip_depth -= 1
            return
        if self._skip_depth > 0:
            return
        if t == "math":
            if self._math_depth > 0:
                self._math_depth -= 1
            return
        if self._math_depth > 0:
            return
        if t in self.HEADING_LEVELS:
            self._flush()
            self._in_heading = 0
        elif t == "li":
            self._flush()
            self._in_li = False
        elif t == "pre":
            self._flush()
            self._in_pre = False
        elif t in {"p", "section", "article", "blockquote", "tr"}:
            self._flush()

    def handle_data(self, data: str) -> None:
        if self._skip_depth > 0 or self._math_depth > 0:
            return
        self._buf.append(data)

    def get_markdown(self) -> str:
        self._flush()
        return "\n\n".join(self.blocks)


def extract_markdown_from_arxiv_html(
    html_text: str,
    title: str = "",
    arxiv_id: str = "",
    cite_key: str = "",
) -> str:
    """Convert an arXiv HTML5 page into clean Markdown (stdlib only). Returns '' if unavailable."""
    if not html_text or len(html_text.strip()) < 200:
        return ""
    low = html_text.lower()
    if "html is not available" in low or "no html for" in low:
        return ""
    parser = _ArxivHTMLToMarkdown()
    parser.feed(html_text)
    parser.close()
    body = parser.get_markdown().strip()
    if len(body) < 150:
        return ""
    header_lines = [
        f"# {normalize_whitespace(title) or 'Untitled'}",
        "",
        f"> **Cite Key:** `{cite_key}` · **Source:** `https://arxiv.org/html/{arxiv_id}` (arXiv HTML5 full text)",
        "",
        "---",
        "",
    ]
    return "\n".join(header_lines) + body + "\n"


def fetch_arxiv_fulltext_markdown(
    papers: list[dict[str, Any]],
    out_dir: Path,
    timeout: int = 20,
    fetcher: Callable[..., bytes] | None = None,
) -> dict[str, Any]:
    """Fetch clean Markdown full text from arXiv HTML5 into <out-dir>/fulltext/<cite_key>.md."""
    fetch = fetcher or fetch_url
    ft_dir = out_dir / FULLTEXT_SUBDIR
    used_keys: set[str] = set()
    downloaded = 0
    skipped = 0
    failed = 0
    files: list[str] = []

    for paper in papers:
        arxiv_id = normalize_arxiv_id(str(paper.get("arxiv_id") or ""))
        if not arxiv_id:
            skipped += 1
            continue

        cite_key = _provisional_cite_key(paper, used_keys)
        ft_dir.mkdir(parents=True, exist_ok=True)
        dest = ft_dir / f"{cite_key}.md"
        rel_path = f"{out_dir.as_posix().rstrip('/')}/{FULLTEXT_SUBDIR}/{cite_key}.md"

        if dest.exists() and dest.stat().st_size >= 150:
            paper["local_fulltext"] = rel_path
            paper["suggested_source_scope"] = "full-text"
            paper["source_scope"] = "full-text"
            downloaded += 1
            files.append(str(dest))
            continue

        html_url = f"https://arxiv.org/html/{arxiv_id}"
        try:
            raw = fetch(html_url, headers={"Accept": "text/html"}, timeout=timeout)
            md_text = extract_markdown_from_arxiv_html(
                raw.decode("utf-8", errors="replace"),
                title=str(paper.get("title") or ""),
                arxiv_id=arxiv_id,
                cite_key=cite_key,
            )
            if not md_text:
                skipped += 1
                continue
            _write_text(dest, md_text)
            paper["local_fulltext"] = rel_path
            paper["suggested_source_scope"] = "full-text"
            paper["source_scope"] = "full-text"
            downloaded += 1
            files.append(str(dest))
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError):
            failed += 1

    return {
        "downloaded": downloaded,
        "skipped": skipped,
        "failed": failed,
        "files": files,
    }


def download_open_access_pdfs(
    papers: list[dict[str, Any]],
    out_dir: Path,
    timeout: int = 20,
    fetcher: Callable[..., bytes] | None = None,
) -> dict[str, Any]:
    """Download available Open Access PDFs into <out-dir>/pdfs/<cite_key>.pdf.

    Validates the %PDF magic header so HTML paywall/login pages are rejected cleanly.
    Only public HTTPS URLs are fetched, each download is capped at MAX_PDF_BYTES.
    Marks downloaded entries as pdf-ready; promote to full-text only after inspection.
    """
    fetch = fetcher or fetch_url
    pdf_dir = out_dir / PDFS_SUBDIR
    used_keys: set[str] = set()
    downloaded = 0
    skipped = 0
    failed = 0
    downloaded_files: list[str] = []

    for paper in papers:
        pdf_url = str(paper.get("pdf_url") or "").strip()
        if not pdf_url and paper.get("arxiv_id"):
            pdf_url = f"https://arxiv.org/pdf/{paper['arxiv_id']}.pdf"
            paper["pdf_url"] = pdf_url
        if not pdf_url:
            skipped += 1
            continue
        if not is_public_https_url(pdf_url):
            skipped += 1
            continue

        cite_key = _provisional_cite_key(paper, used_keys)
        pdf_dir.mkdir(parents=True, exist_ok=True)
        dest = pdf_dir / f"{cite_key}.pdf"
        rel_path = f"{out_dir.as_posix().rstrip('/')}/{PDFS_SUBDIR}/{cite_key}.pdf"

        if dest.exists() and dest.stat().st_size >= 4 and dest.read_bytes()[:4] == b"%PDF":
            paper["local_pdf"] = rel_path
            if paper.get("source_scope") != "full-text":
                paper["source_scope"] = "pdf-ready"
            paper["suggested_source_scope"] = "full-text"
            downloaded += 1
            downloaded_files.append(str(dest))
            continue

        try:
            fetch_kwargs: dict[str, Any] = {"headers": {"Accept": "application/pdf"}, "timeout": timeout}
            if fetch is fetch_url:
                fetch_kwargs["max_bytes"] = MAX_PDF_BYTES
            raw = fetch(pdf_url, **fetch_kwargs)
            if len(raw) > MAX_PDF_BYTES:
                skipped += 1
                continue
            if not raw.startswith(b"%PDF"):
                skipped += 1
                continue
            dest.write_bytes(raw)
            paper["local_pdf"] = rel_path
            if paper.get("source_scope") != "full-text":
                paper["source_scope"] = "pdf-ready"
            paper["suggested_source_scope"] = "full-text"
            downloaded += 1
            downloaded_files.append(str(dest))
        except PayloadTooLargeError:
            skipped += 1
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError):
            failed += 1

    return {
        "downloaded": downloaded,
        "skipped": skipped,
        "failed": failed,
        "files": downloaded_files,
    }


OPENALEX_WORK_ID_RE = re.compile(r"(?:https?://openalex\.org/)?(W\d+)$", re.IGNORECASE)
OPENALEX_FULL_SELECT = (
    "id,doi,display_name,publication_year,publication_date,type,cited_by_count,"
    "is_retracted,authorships,primary_location,best_oa_location,open_access,"
    "abstract_inverted_index,biblio,ids"
)


def normalize_snowball_target(raw: str) -> tuple[str, str]:
    """Normalize a seed to an OpenAlex ID, DOI, or arXiv identifier."""
    value = raw.strip()
    oa_match = OPENALEX_WORK_ID_RE.match(value)
    if oa_match:
        return ("openalex", oa_match.group(1).upper())
    arxiv_id = normalize_arxiv_id(value)
    if re.fullmatch(r"(?:\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?/\d{7})", arxiv_id, re.IGNORECASE):
        return ("arxiv", arxiv_id)
    doi = normalize_doi(value)
    if doi.startswith("10.") and "/" in doi:
        return ("doi", doi)
    raise ValueError(
        "Invalid --snowball target. Provide a DOI, OpenAlex ID, or arXiv ID (e.g. 2401.12345)."
    )


def _extract_openalex_short_id(raw_id: str | None) -> str:
    if not raw_id:
        return ""
    tail = raw_id.strip().rstrip("/").split("/")[-1]
    return tail.upper() if re.match(r"^W\d+$", tail, re.IGNORECASE) else ""


def _build_openalex_auth_params() -> dict[str, str]:
    params: dict[str, str] = {}
    api_key = os.environ.get("OPENALEX_API_KEY", "").strip()
    if api_key:
        params["api_key"] = api_key
    email = os.environ.get("PAPER_RESEARCH_EMAIL", "").strip()
    if email:
        params["mailto"] = email
    return params


def run_snowball(
    seed: str,
    limit: int = 10,
    year_from: int | None = None,
    min_citations: int | None = None,
    tag: str = "",
    abstract_chars: int = 0,
    timeout: int = 15,
    fetcher: Callable[..., bytes] | None = None,
    cache_dir: Path | None = None,
    use_cache: bool = True,
    today_iso: str | None = None,
    cache_ttl_days: int = 1,
    exclude_retracted: bool = False,
) -> dict[str, Any]:
    """Expand backward references and forward citations from a seed DOI/OpenAlex ID."""
    seed_kind, seed_id = normalize_snowball_target(seed)
    clean_tag = normalize_whitespace(tag)

    cache_path: Path | None = None
    if cache_dir is not None:
        cache_path = compute_cache_path(
            cache_dir=cache_dir,
            query=f"snowball:{seed_id}",
            sources=["openalex_backward", "openalex_forward"],
            limit=limit,
            year_from=year_from,
            min_citations=min_citations,
            abstract_chars=abstract_chars,
            tag=clean_tag,
            snowball=seed_id,
            exclude_retracted=exclude_retracted,
        )
        if use_cache:
            cached_result = load_daily_cache(
                cache_path, today_iso=today_iso, cache_ttl_days=cache_ttl_days
            )
            if cached_result is not None:
                return cached_result

    fetch = fetcher or fetch_url
    auth_params = _build_openalex_auth_params()
    source_status: dict[str, dict[str, Any]] = {}

    if seed_kind == "openalex":
        seed_path = f"{OPENALEX_API_URL}/{seed_id}"
    elif seed_kind == "arxiv":
        seed_path = f"{OPENALEX_API_URL}/https://arxiv.org/abs/{urllib.parse.quote(seed_id, safe='.')}"
    else:
        quoted_doi = urllib.parse.quote(seed_id, safe="/")
        seed_path = f"{OPENALEX_API_URL}/https://doi.org/{quoted_doi}"
    seed_params = {"select": "id,doi,display_name,publication_year,referenced_works", **auth_params}
    seed_url = f"{seed_path}?{urllib.parse.urlencode(seed_params)}"

    try:
        seed_bytes = fetch(seed_url, headers={"Accept": "application/json"}, timeout=timeout)
        seed_payload = json.loads(seed_bytes.decode("utf-8", errors="replace"))
    except urllib.error.HTTPError as exc:
        source_status["openalex_seed"] = {
            "status": "error",
            "count": 0,
            "error": f"HTTP {exc.code}: {exc.reason}",
        }
        return {
            "metadata": {
                "query": f"snowball:{seed_id}",
                "snowball_seed": seed_id,
                "seed_title": "",
                "tag": clean_tag,
                "sources": ["openalex_backward", "openalex_forward"],
                "limit_per_source": limit,
                "year_from": year_from,
                "min_citations": min_citations,
                "retrieved_at": datetime.now(timezone.utc).isoformat(),
                "cache_hit": False,
                "total_retrieved": 0,
            },
            "source_status": source_status,
            "papers": [],
        }
    except (urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
        source_status["openalex_seed"] = {
            "status": "error",
            "count": 0,
            "error": str(exc),
        }
        return {
            "metadata": {
                "query": f"snowball:{seed_id}",
                "snowball_seed": seed_id,
                "seed_title": "",
                "tag": clean_tag,
                "sources": ["openalex_backward", "openalex_forward"],
                "limit_per_source": limit,
                "year_from": year_from,
                "min_citations": min_citations,
                "retrieved_at": datetime.now(timezone.utc).isoformat(),
                "cache_hit": False,
                "total_retrieved": 0,
            },
            "source_status": source_status,
            "papers": [],
        }

    seed_short_id = _extract_openalex_short_id(seed_payload.get("id")) or (
        seed_id if seed_kind == "openalex" else ""
    )
    seed_title = normalize_whitespace(seed_payload.get("display_name") or "")
    referenced_works = seed_payload.get("referenced_works") or []

    backward_records: list[PaperRecord] = []
    snowball_screening: dict[str, Any] = {
        "identified_by_source": {"openalex_backward": 0, "openalex_forward": 0},
        "excluded_by_year": 0,
        "excluded_by_citations": 0,
        "excluded_by_retraction": 0,
        "excluded_by_limit": 0,
        "duplicates_removed_in_search": 0,
    }
    ref_ids: list[str] = []
    max_refs = min(max(limit * 2, limit), 50)
    for raw_ref in referenced_works:
        short_ref = _extract_openalex_short_id(str(raw_ref))
        if short_ref and short_ref not in ref_ids:
            ref_ids.append(short_ref)
        if len(ref_ids) >= max_refs:
            break

    if not ref_ids:
        source_status["openalex_backward"] = {"status": "empty", "count": 0, "error": ""}
    else:
        back_filters = [f"openalex:{'|'.join(ref_ids)}"]
        if year_from is not None:
            back_filters.append(f"from_publication_date:{year_from}-01-01")
        if min_citations is not None and min_citations > 0:
            back_filters.append(f"cited_by_count:>{min_citations - 1}")
        back_params: dict[str, Any] = {
            "filter": ",".join(back_filters),
            "per-page": limit,
            "select": OPENALEX_FULL_SELECT,
            **auth_params,
        }
        if min_citations is not None and min_citations > 0:
            back_params["sort"] = "cited_by_count:desc"
        back_url = f"{OPENALEX_API_URL}?{urllib.parse.urlencode(back_params)}"
        try:
            back_bytes = fetch(back_url, headers={"Accept": "application/json"}, timeout=timeout)
            back_payload = json.loads(back_bytes.decode("utf-8", errors="replace"))
            parsed = parse_openalex_json(back_payload, abstract_chars=abstract_chars)
            back_stats: dict[str, int] = {}
            kept_back = _filter_records_with_stats(
                parsed,
                limit=limit,
                year_from=year_from,
                min_citations=min_citations,
                exclude_retracted=exclude_retracted,
                sort_by_citations=True,
                stats=back_stats,
            )
            snowball_screening["identified_by_source"]["openalex_backward"] = back_stats.get("identified", 0)
            for k in ("excluded_by_year", "excluded_by_citations", "excluded_by_retraction", "excluded_by_limit"):
                snowball_screening[k] += back_stats.get(k, 0)
            for r in kept_back:
                r.source = "openalex-backward"
                r.tag = clean_tag
                backward_records.append(r)
            source_status["openalex_backward"] = {
                "status": "ok" if backward_records else "empty",
                "count": len(backward_records),
                "error": "",
            }
        except urllib.error.HTTPError as exc:
            source_status["openalex_backward"] = {
                "status": "error",
                "count": 0,
                "error": f"HTTP {exc.code}: {exc.reason}",
            }
        except (urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
            source_status["openalex_backward"] = {"status": "error", "count": 0, "error": str(exc)}

    forward_records: list[PaperRecord] = []
    if not seed_short_id:
        source_status["openalex_forward"] = {"status": "empty", "count": 0, "error": ""}
    else:
        fwd_filters = [f"cites:{seed_short_id}"]
        if year_from is not None:
            fwd_filters.append(f"from_publication_date:{year_from}-01-01")
        if min_citations is not None and min_citations > 0:
            fwd_filters.append(f"cited_by_count:>{min_citations - 1}")
        fwd_params: dict[str, Any] = {
            "filter": ",".join(fwd_filters),
            "sort": "cited_by_count:desc",
            "per-page": limit,
            "select": OPENALEX_FULL_SELECT,
            **auth_params,
        }
        fwd_url = f"{OPENALEX_API_URL}?{urllib.parse.urlencode(fwd_params)}"
        try:
            fwd_bytes = fetch(fwd_url, headers={"Accept": "application/json"}, timeout=timeout)
            fwd_payload = json.loads(fwd_bytes.decode("utf-8", errors="replace"))
            parsed = parse_openalex_json(fwd_payload, abstract_chars=abstract_chars)
            fwd_stats: dict[str, int] = {}
            kept_fwd = _filter_records_with_stats(
                parsed,
                limit=limit,
                year_from=year_from,
                min_citations=min_citations,
                exclude_retracted=exclude_retracted,
                sort_by_citations=True,
                stats=fwd_stats,
            )
            snowball_screening["identified_by_source"]["openalex_forward"] = fwd_stats.get("identified", 0)
            for k in ("excluded_by_year", "excluded_by_citations", "excluded_by_retraction", "excluded_by_limit"):
                snowball_screening[k] += fwd_stats.get(k, 0)
            for r in kept_fwd:
                r.source = "openalex-forward"
                r.tag = clean_tag
                forward_records.append(r)
            source_status["openalex_forward"] = {
                "status": "ok" if forward_records else "empty",
                "count": len(forward_records),
                "error": "",
            }
        except urllib.error.HTTPError as exc:
            source_status["openalex_forward"] = {
                "status": "error",
                "count": 0,
                "error": f"HTTP {exc.code}: {exc.reason}",
            }
        except (urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
            source_status["openalex_forward"] = {"status": "error", "count": 0, "error": str(exc)}

    combined_papers: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    for rec in backward_records + forward_records:
        rec.rank_quartile = rank_venue(
            rec.venue,
            rec.issn,
            cache_dir=cache_dir,
            cache_ttl_days=cache_ttl_days,
        )
        dedupe_key = rec.doi or rec.url or rec.title.lower()
        if dedupe_key and dedupe_key in seen_ids:
            snowball_screening["duplicates_removed_in_search"] += 1
            continue
        if dedupe_key:
            seen_ids.add(dedupe_key)
        combined_papers.append(rec.to_dict())

    if min_citations is not None and min_citations > 0:
        combined_papers.sort(
            key=lambda p: (p.get("citation_count") is not None, p.get("citation_count") or -1),
            reverse=True,
        )

    snowball_screening["retained_after_search"] = len(combined_papers)
    result: dict[str, Any] = {
        "metadata": {
            "query": f"snowball:{seed_id}",
            "snowball_seed": seed_id,
            "seed_title": seed_title,
            "tag": clean_tag,
            "sources": ["openalex_backward", "openalex_forward"],
            "limit_per_source": limit,
            "year_from": year_from,
            "min_citations": min_citations,
            "exclude_retracted": exclude_retracted,
            "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "cache_hit": False,
            "total_retrieved": len(combined_papers),
            "screening": snowball_screening,
        },
        "source_status": source_status,
        "papers": combined_papers,
    }

    any_success = any(info["status"] != "error" for info in source_status.values())
    if cache_path is not None and any_success:
        now_dt = (
            datetime.fromisoformat(f"{today_iso}T00:00:00+00:00")
            if today_iso
            else datetime.now(timezone.utc)
        )
        write_daily_cache(cache_path, result, now_dt=now_dt)

    return result


def run_search(
    query: str,
    sources: list[str],
    limit: int = 10,
    year_from: int | None = None,
    min_citations: int | None = None,
    tag: str = "",
    abstract_chars: int = 0,
    timeout: int = 15,
    fetcher: Callable[..., bytes] | None = None,
    cache_dir: Path | None = None,
    use_cache: bool = True,
    today_iso: str | None = None,
    cache_ttl_days: int = 1,
    exclude_retracted: bool = False,
) -> dict[str, Any]:
    """Execute search across selected sources with same-day caching and error isolation."""
    clean_tag = normalize_whitespace(tag)
    cache_path: Path | None = None
    if cache_dir is not None:
        cache_path = compute_cache_path(
            cache_dir=cache_dir,
            query=query,
            sources=sources,
            limit=limit,
            year_from=year_from,
            min_citations=min_citations,
            abstract_chars=abstract_chars,
            tag=clean_tag,
            exclude_retracted=exclude_retracted,
        )
        if use_cache:
            cached_result = load_daily_cache(
                cache_path, today_iso=today_iso, cache_ttl_days=cache_ttl_days
            )
            if cached_result is not None:
                return cached_result

    dispatch = {
        "arxiv": search_arxiv,
        "openalex": search_openalex,
        "crossref": search_crossref,
        "openreview": search_openreview,
        "epmc": search_epmc,
    }
    all_papers: list[dict[str, Any]] = []
    source_status: dict[str, dict[str, Any]] = {}
    screening: dict[str, Any] = {
        "identified_by_source": {},
        "excluded_by_year": 0,
        "excluded_by_citations": 0,
        "excluded_by_retraction": 0,
        "excluded_by_limit": 0,
        "duplicates_removed_in_search": 0,
    }

    for src in sources:
        search_fn = dispatch[src]
        src_stats: dict[str, int] = {}
        try:
            records = search_fn(
                query=query,
                limit=limit,
                year_from=year_from,
                min_citations=min_citations,
                abstract_chars=abstract_chars,
                timeout=timeout,
                fetcher=fetcher,
                exclude_retracted=exclude_retracted,
                stats=src_stats,
            )
            serialized = []
            for r in records:
                r.tag = clean_tag
                r.rank_quartile = rank_venue(
                    r.venue,
                    r.issn,
                    cache_dir=cache_dir,
                    cache_ttl_days=cache_ttl_days,
                )
                serialized.append(r.to_dict())
            all_papers.extend(serialized)
            screening["identified_by_source"][src] = src_stats.get("identified", len(serialized))
            for k in ("excluded_by_year", "excluded_by_citations", "excluded_by_retraction", "excluded_by_limit"):
                screening[k] += src_stats.get(k, 0)
            source_status[src] = {
                "status": "ok" if serialized else "empty",
                "count": len(serialized),
                "error": "",
            }
        except urllib.error.HTTPError as exc:
            screening["identified_by_source"][src] = 0
            source_status[src] = {
                "status": "error",
                "count": 0,
                "error": f"HTTP {exc.code}: {exc.reason}",
            }
        except (urllib.error.URLError, TimeoutError, OSError, ET.ParseError, json.JSONDecodeError) as exc:
            screening["identified_by_source"][src] = 0
            source_status[src] = {
                "status": "error",
                "count": 0,
                "error": str(exc),
            }

    pre_bm25_count = len(all_papers)
    all_papers = rerank_bm25(query, all_papers)
    all_papers = all_papers[:limit]
    screening["excluded_by_limit"] += max(pre_bm25_count - len(all_papers), 0)
    screening["retained_after_search"] = len(all_papers)

    result: dict[str, Any] = {
        "metadata": {
            "query": query,
            "tag": clean_tag,
            "sources": sources,
            "limit_per_source": limit,
            "year_from": year_from,
            "min_citations": min_citations,
            "exclude_retracted": exclude_retracted,
            "retrieved_at": datetime.now(timezone.utc).isoformat(),
            "cache_hit": False,
            "total_retrieved": len(all_papers),
            "screening": screening,
        },
        "source_status": source_status,
        "papers": all_papers,
    }

    any_success = any(info["status"] != "error" for info in source_status.values())
    if cache_path is not None and any_success:
        now_dt = (
            datetime.fromisoformat(f"{today_iso}T00:00:00+00:00")
            if today_iso
            else datetime.now(timezone.utc)
        )
        write_daily_cache(cache_path, result, now_dt=now_dt)

    return result


def save_results(
    result: dict[str, Any],
    out_dir: Path,
    out_file: str = "search_results.json",
    append: bool = False,
) -> Path:
    """Save (or append) search results cleanly as UTF-8 JSON inside <out-dir>/.cache/."""
    cache_dir = out_dir / CACHE_SUBDIR
    cache_dir.mkdir(parents=True, exist_ok=True)
    target = cache_dir / out_file

    if append and target.exists():
        try:
            existing = json.loads(target.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            existing = {}
        prev_papers = existing.get("papers") if isinstance(existing.get("papers"), list) else []
        prev_runs = existing.get("runs") if isinstance(existing.get("runs"), list) else []
        if not prev_runs and isinstance(existing.get("metadata"), dict):
            prev_runs.append(
                {
                    "metadata": existing.get("metadata"),
                    "source_status": existing.get("source_status", {}),
                }
            )
        prev_runs.append(
            {
                "metadata": result["metadata"],
                "source_status": result["source_status"],
            }
        )
        merged_papers = prev_papers + result["papers"]
        combined = {
            "metadata": {
                **result["metadata"],
                "total_retrieved": len(merged_papers),
                "run_count": len(prev_runs),
            },
            "source_status": result["source_status"],
            "runs": prev_runs,
            "papers": merged_papers,
        }
        _write_text(
            target,
            json.dumps(combined, indent=2, ensure_ascii=False) + "\n",
        )
        return target

    _write_text(
        target,
        json.dumps(result, indent=2, ensure_ascii=False) + "\n",
    )
    return target


def save_screening_stats(
    result: dict[str, Any],
    out_dir: Path,
    append: bool = False,
    now_dt: datetime | None = None,
) -> Path:
    """Persist structured PRISMA 2020 screening counts into <out-dir>/.cache/screening_stats.json."""
    cache_dir = out_dir / CACHE_SUBDIR
    cache_dir.mkdir(parents=True, exist_ok=True)
    target = cache_dir / SCREENING_STATS_FILE
    now = now_dt or datetime.now(timezone.utc)

    meta = result.get("metadata") or {}
    screening = meta.get("screening") if isinstance(meta.get("screening"), dict) else None
    if screening is None:
        identified_by_source = {
            src: int(info.get("count", 0))
            for src, info in (result.get("source_status") or {}).items()
            if info.get("status") != "error"
        }
        screening = {
            "identified_by_source": identified_by_source,
            "excluded_by_year": 0,
            "excluded_by_citations": 0,
            "excluded_by_retraction": 0,
            "excluded_by_limit": 0,
            "duplicates_removed_in_search": 0,
            "retained_after_search": len(result.get("papers") or []),
        }

    run_entry = {
        "timestamp": now.isoformat(),
        "query": str(meta.get("query") or ""),
        "year_from": meta.get("year_from"),
        "min_citations": meta.get("min_citations"),
        "exclude_retracted": bool(meta.get("exclude_retracted", False)),
        "cache_hit": bool(meta.get("cache_hit", False)),
        "identified_by_source": {
            str(k): int(v) for k, v in (screening.get("identified_by_source") or {}).items()
        },
        "excluded_by_year": int(screening.get("excluded_by_year", 0)),
        "excluded_by_citations": int(screening.get("excluded_by_citations", 0)),
        "excluded_by_retraction": int(screening.get("excluded_by_retraction", 0)),
        "excluded_by_limit": int(screening.get("excluded_by_limit", 0)),
        "duplicates_removed_in_search": int(screening.get("duplicates_removed_in_search", 0)),
        "retained_after_search": int(
            screening.get("retained_after_search", len(result.get("papers") or []))
        ),
    }

    runs: list[dict[str, Any]] = []
    existing_build_summary: dict[str, Any] | None = None
    if append and target.exists():
        try:
            existing = json.loads(target.read_text(encoding="utf-8"))
            if isinstance(existing, dict):
                if isinstance(existing.get("runs"), list):
                    runs = [r for r in existing["runs"] if isinstance(r, dict)]
                if isinstance(existing.get("build_summary"), dict):
                    existing_build_summary = existing["build_summary"]
        except (json.JSONDecodeError, OSError):
            runs = []

    runs.append(run_entry)

    total_by_source: dict[str, int] = {}
    excluded_by_year = 0
    excluded_by_citations = 0
    excluded_by_retraction = 0
    excluded_by_limit = 0
    duplicates_in_search = 0
    retained_after_search = 0
    for r in runs:
        for src, cnt in (r.get("identified_by_source") or {}).items():
            total_by_source[src] = total_by_source.get(src, 0) + int(cnt)
        excluded_by_year += int(r.get("excluded_by_year", 0))
        excluded_by_citations += int(r.get("excluded_by_citations", 0))
        excluded_by_retraction += int(r.get("excluded_by_retraction", 0))
        excluded_by_limit += int(r.get("excluded_by_limit", 0))
        duplicates_in_search += int(r.get("duplicates_removed_in_search", 0))
        retained_after_search += int(r.get("retained_after_search", 0))

    payload: dict[str, Any] = {
        "updated_at": now.isoformat(),
        "runs": runs,
        "screening_totals": {
            "identified_by_source": total_by_source,
            "total_identified": sum(total_by_source.values()),
            "excluded_by_year": excluded_by_year,
            "excluded_by_citations": excluded_by_citations,
            "excluded_by_retraction": excluded_by_retraction,
            "excluded_by_limit": excluded_by_limit,
            "duplicates_removed_in_search": duplicates_in_search,
            "retained_after_search": retained_after_search,
        },
    }
    if existing_build_summary is not None:
        payload["build_summary"] = existing_build_summary

    _write_text(target, json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
    return target


def append_research_log(
    result: dict[str, Any],
    out_dir: Path,
    now_dt: datetime | None = None,
) -> Path:
    """Append a single concise search log entry to <out-dir>/research_log.md."""
    out_dir.mkdir(parents=True, exist_ok=True)
    log_path = out_dir / RESEARCH_LOG_FILE
    now = now_dt or datetime.now(timezone.utc)
    ts = now.strftime("%Y-%m-%d %H:%M:%SZ")

    meta = result.get("metadata") or {}
    query_cell = normalize_whitespace(str(meta.get("query") or "")).replace("|", r"\|")
    year_from = meta.get("year_from")
    year_cell = str(year_from) if year_from is not None else "-"
    tag_val = normalize_whitespace(str(meta.get("tag") or "")).replace("|", r"\|")
    tag_cell = tag_val if tag_val else "-"

    source_parts: list[str] = []
    for src, info in (result.get("source_status") or {}).items():
        if info.get("status") == "error":
            source_parts.append(f"{src}:ERR")
        else:
            source_parts.append(f"{src}:{info.get('count', 0)}")
    sources_cell = ", ".join(source_parts) or "-"
    kept_count = len(result.get("papers") or [])
    cache_suffix = " (cache)" if meta.get("cache_hit") else ""

    row = f"| {ts} | {query_cell} | {year_cell} | {tag_cell} | {sources_cell}{cache_suffix} | {kept_count} |\n"
    if not log_path.exists():
        header = (
            "# Research Log\n\n"
            "| Timestamp (UTC) | Query | Year From | Tag | Results by Source | Papers Kept |\n"
            "| :--- | :--- | :--- | :--- | :--- | :--- |\n"
        )
        _write_text(log_path, header + row)
    else:
        with log_path.open("a", encoding="utf-8", newline="\n") as fh:
            fh.write(row)
    return log_path


def _tokens(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", normalize_whitespace(text).lower())


def bm25_scores(query: str, papers: list[dict[str, Any]]) -> list[float]:
    """Score title and abstract text against query terms with a compact BM25 model."""
    query_terms = set(_tokens(query))
    docs = [_tokens(f"{p.get('title', '')} {p.get('abstract', '')}") for p in papers]
    if not query_terms or not docs:
        return [0.0] * len(docs)
    avg_len = sum(map(len, docs)) / len(docs) or 1.0
    scores = []
    for doc in docs:
        frequencies = {term: doc.count(term) for term in query_terms}
        score = 0.0
        for term, frequency in frequencies.items():
            if not frequency:
                continue
            doc_freq = sum(term in other for other in docs)
            inverse = max(0.0, math.log(1 + (len(docs) - doc_freq + 0.5) / (doc_freq + 0.5)))
            denominator = frequency + 1.2 * (1 - 0.75 + 0.75 * len(doc) / avg_len)
            score += inverse * frequency * 2.2 / denominator
        scores.append(score)
    return scores


def rerank_bm25(query: str, papers: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Return papers in descending BM25 relevance, preserving order for ties."""
    scores = bm25_scores(query, papers)
    return [paper for _, paper in sorted(enumerate(papers), key=lambda item: (-scores[item[0]], item[0]))]


def format_paper_summary_line(
    cite_key: str,
    paper: dict[str, Any],
    max_title_chars: int = 85,
) -> str:
    """Format a compact 1-line stdout summary: cite_key | year | citations | title | source | doi."""
    year = paper.get("year")
    year_str = str(year) if year else "n.d."
    cites = paper.get("citation_count")
    cites_str = str(cites) if cites is not None else "-"
    raw_title = normalize_whitespace(str(paper.get("title") or "Untitled"))
    is_retracted = bool(paper.get("retracted"))
    if is_retracted and not raw_title.upper().startswith("[RETRACTED]"):
        raw_title = f"[RETRACTED] {raw_title}"
    title = truncate_text(raw_title, max_title_chars)
    source = str(paper.get("source") or "?")

    doi = str(paper.get("doi") or "")
    arxiv_id = str(paper.get("arxiv_id") or "")
    pmid = str(paper.get("pmid") or "")
    if doi:
        ident = doi
    elif arxiv_id:
        ident = f"arXiv:{arxiv_id}"
    elif pmid:
        ident = f"PMID:{pmid}"
    else:
        ident = "-"

    tags: list[str] = []
    if is_retracted:
        tags.append("[RETRACTED]")
    if paper.get("local_fulltext"):
        tags.append("[FULLTEXT]")
    if paper.get("local_pdf"):
        tags.append("[PDF]")
    rank = str(paper.get("rank_quartile") or "None")
    tags.append(f"[{rank}]" if rank != "None" else "[Rank: None]")
    tag_suffix = (" " + " ".join(tags)) if tags else ""
    return f"{cite_key} | {year_str} | {cites_str} | {title} | {source} | {ident}{tag_suffix}"


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Search real academic papers from arXiv, OpenAlex, Crossref, OpenReview, and Europe PMC (stdlib only)."
    )
    parser.add_argument(
        "--query",
        default="",
        help="Academic search query string (optional if --snowball is specified).",
    )
    parser.add_argument(
        "--snowball",
        default=None,
        help="Seed DOI, OpenAlex work ID (e.g. W2741809807), or arXiv ID for citation snowballing.",
    )
    parser.add_argument(
        "--tag",
        default="",
        help="Topic/group tag attached to papers from this search run (e.g. 'rag-verification').",
    )
    parser.add_argument(
        "--source",
        default="all",
        help=(
            "Sources to query: 'all' (default: arxiv,openalex,crossref) or comma-separated "
            "subset of arxiv,openalex,crossref,openreview,epmc."
        ),
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=10,
        help="Maximum papers per source (1-50, default: 10).",
    )
    parser.add_argument(
        "--out-dir",
        default=DEFAULT_OUT_DIR,
        help="Root output directory for paper-research artifacts (default: paper-research).",
    )
    parser.add_argument(
        "--topic",
        default="",
        help=(
            "Optional topic subfolder slug inside --out-dir (e.g. 'pure-mpc' -> "
            "paper-research/pure-mpc/) to isolate multi-topic searches and prevent overwrites."
        ),
    )
    parser.add_argument(
        "--out-file",
        default="search_results.json",
        help="Output JSON filename inside <out-dir>/.cache/ (default: search_results.json).",
    )
    parser.add_argument(
        "--append",
        action="store_true",
        help="Append new search results to an existing --out-file instead of overwriting.",
    )
    parser.add_argument(
        "--year-from",
        type=int,
        default=None,
        help="Filter papers published from this year onward across arXiv, OpenAlex, and Crossref.",
    )
    parser.add_argument(
        "--min-citations",
        type=int,
        default=None,
        help=(
            "Filter and prioritize papers with at least N citations when citation metadata is "
            "available (OpenAlex/Crossref/Europe PMC); papers without citation metadata (e.g. arXiv) "
            "are retained after highly cited results."
        ),
    )
    parser.add_argument(
        "--exclude-retracted",
        action="store_true",
        help="Exclude retracted papers/notices during search and record exclusions in PRISMA stats.",
    )
    parser.add_argument(
        "--no-cache",
        action="store_true",
        help="Bypass same-day query cache in <out-dir>/.cache/ and fetch fresh API results.",
    )
    parser.add_argument(
        "--cache-ttl",
        type=float,
        default=1,
        help="Cache lifetime in days (default: 1; 0 disables cache reads).",
    )
    parser.add_argument(
        "--clear-cache",
        action="store_true",
        help="Remove this workspace's cached query results, then exit.",
    )
    parser.add_argument(
        "--doctor",
        action="store_true",
        help="Check Python, optional configuration, workspace access, and API connectivity.",
    )
    parser.add_argument(
        "--fetch-fulltext",
        action="store_true",
        help=(
            "Fetch clean full-text Markdown from arXiv HTML5 (https://arxiv.org/html/<id>) "
            "into <out-dir>/fulltext/<cite_key>.md using stdlib only (no pypdf needed)."
        ),
    )
    parser.add_argument(
        "--fetch-pdf",
        action="store_true",
        help=(
            "Download available Open Access PDFs (arXiv / OA links) into <out-dir>/pdfs/<cite_key>.pdf "
            "and mark them as candidates to upgrade source_scope to 'full-text' once read."
        ),
    )
    parser.add_argument(
        "--abstract-chars",
        type=int,
        default=0,
        help="Optional character limit for abstracts saved in JSON (0 = keep full abstract, default: 0).",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=15,
        help="HTTP timeout per request in seconds (default: 15).",
    )
    return parser


def run_doctor(workspace: Path, timeout: int = 5) -> list[tuple[str, bool, str]]:
    """Run lightweight environment and live endpoint diagnostics."""
    checks: list[tuple[str, bool, str]] = []
    py_ok = sys.version_info >= (3, 10)
    checks.append(("Python >= 3.10", py_ok, sys.version.split()[0]))
    checks.append(("PAPER_RESEARCH_EMAIL", True, "set" if os.environ.get("PAPER_RESEARCH_EMAIL") else "optional; not set"))
    checks.append(("OPENALEX_API_KEY", True, "set" if os.environ.get("OPENALEX_API_KEY") else "optional; not set"))
    try:
        workspace.mkdir(parents=True, exist_ok=True)
        probe = workspace / ".paper-research-doctor"
        probe.write_text("ok", encoding="utf-8")
        probe.unlink()
        checks.append(("Workspace writable", True, str(workspace)))
    except OSError as exc:
        checks.append(("Workspace writable", False, str(exc)))
    endpoints = {
        "arXiv": "https://export.arxiv.org/api/query?search_query=all:test&max_results=1",
        "OpenAlex": "https://api.openalex.org/works?per-page=1",
        "Crossref": "https://api.crossref.org/works?rows=1",
        "OpenReview": "https://api2.openreview.net/notes/search?term=test&source=forum&limit=1",
        "Europe PMC": "https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=test&resultType=core&format=json&pageSize=1",
    }
    for name, url in endpoints.items():
        started = time.monotonic()
        try:
            request = urllib.request.Request(url, headers={"User-Agent": build_user_agent()})
            with urllib.request.urlopen(request, timeout=timeout) as response:
                status = getattr(response, "status", 200)
            checks.append((name, 200 <= status < 400, f"{(time.monotonic() - started) * 1000:.0f} ms (HTTP {status})"))
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            checks.append((name, False, str(exc)))
    return checks


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    parser = build_arg_parser()
    args = parser.parse_args(argv)

    out_dir = resolve_topic_out_dir(args.out_dir, args.topic)
    if args.doctor:
        checks = run_doctor(out_dir)
        for name, ok, detail in checks:
            print(f"{'OK' if ok else 'FAIL'} {name}: {detail}")
        return 0 if all(ok for _, ok, _ in checks) else 1
    if args.clear_cache:
        cache_dir = out_dir / CACHE_SUBDIR
        removed = 0
        if cache_dir.exists():
            for path in (
                list(cache_dir.glob("query_*.json"))
                + list(cache_dir.glob("venue_*.json"))
                + [
                    cache_dir / "search_results.json",
                    cache_dir / SCREENING_STATS_FILE,
                    cache_dir / ANALYSIS_NOTES_FILE,
                    cache_dir / PAPERS_STATE_FILE,
                ]
            ):
                if path.is_file():
                    path.unlink()
                    removed += 1
        print(f"Removed {removed} cached file(s) from {cache_dir}")
        return 0
    if not math.isfinite(args.cache_ttl) or args.cache_ttl < 0:
        print("Error: --cache-ttl must be a finite number >= 0.", file=sys.stderr)
        return 2
    if not args.query.strip() and not (args.snowball and args.snowball.strip()):
        print("Error: Provide --query and/or --snowball.", file=sys.stderr)
        return 2

    if args.limit < 1 or args.limit > 50:
        print("Error: --limit must be between 1 and 50.", file=sys.stderr)
        return 2
    if args.min_citations is not None and args.min_citations < 0:
        print("Error: --min-citations must be >= 0.", file=sys.stderr)
        return 2

    try:
        sources = parse_sources(args.source)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    topic_slug = slugify_topic(args.topic)
    clean_tag = normalize_whitespace(args.tag) or topic_slug
    query_str = args.query.strip()
    snowball_str = args.snowball.strip() if args.snowball else ""

    search_result: dict[str, Any] | None = None
    snowball_result: dict[str, Any] | None = None

    if query_str:
        search_result = run_search(
            query=query_str,
            sources=sources,
            limit=args.limit,
            year_from=args.year_from,
            min_citations=args.min_citations,
            tag=clean_tag,
            abstract_chars=max(args.abstract_chars, 0),
            timeout=max(args.timeout, 1),
            cache_dir=out_dir / CACHE_SUBDIR,
            use_cache=not args.no_cache,
            cache_ttl_days=args.cache_ttl,
            exclude_retracted=args.exclude_retracted,
        )

    if snowball_str:
        try:
            snowball_result = run_snowball(
                seed=snowball_str,
                limit=args.limit,
                year_from=args.year_from,
                min_citations=args.min_citations,
                tag=clean_tag,
                abstract_chars=max(args.abstract_chars, 0),
                timeout=max(args.timeout, 1),
                cache_dir=out_dir / CACHE_SUBDIR,
                use_cache=not args.no_cache,
                cache_ttl_days=args.cache_ttl,
                exclude_retracted=args.exclude_retracted,
            )
        except ValueError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 2

    if search_result is not None and snowball_result is not None:
        combined_papers = list(search_result["papers"]) + list(snowball_result["papers"])
        combined_status = {**search_result["source_status"], **snowball_result["source_status"]}
        s_scr = dict(search_result["metadata"].get("screening") or {})
        sn_scr = dict(snowball_result["metadata"].get("screening") or {})
        merged_ident = dict(s_scr.get("identified_by_source") or {})
        for k, v in (sn_scr.get("identified_by_source") or {}).items():
            merged_ident[k] = merged_ident.get(k, 0) + int(v)
        combined_screening = {
            "identified_by_source": merged_ident,
            "excluded_by_year": int(s_scr.get("excluded_by_year", 0)) + int(sn_scr.get("excluded_by_year", 0)),
            "excluded_by_citations": int(s_scr.get("excluded_by_citations", 0)) + int(sn_scr.get("excluded_by_citations", 0)),
            "excluded_by_retraction": int(s_scr.get("excluded_by_retraction", 0)) + int(sn_scr.get("excluded_by_retraction", 0)),
            "excluded_by_limit": int(s_scr.get("excluded_by_limit", 0)) + int(sn_scr.get("excluded_by_limit", 0)),
            "duplicates_removed_in_search": int(s_scr.get("duplicates_removed_in_search", 0)) + int(sn_scr.get("duplicates_removed_in_search", 0)),
            "retained_after_search": len(combined_papers),
        }
        result = {
            "metadata": {
                **search_result["metadata"],
                "query": f"{query_str} + {snowball_result['metadata']['query']}",
                "snowball_seed": snowball_result["metadata"].get("snowball_seed", ""),
                "seed_title": snowball_result["metadata"].get("seed_title", ""),
                "cache_hit": bool(
                    search_result["metadata"].get("cache_hit")
                    and snowball_result["metadata"].get("cache_hit")
                ),
                "total_retrieved": len(combined_papers),
                "screening": combined_screening,
            },
            "source_status": combined_status,
            "papers": combined_papers,
        }
    else:
        assert (search_result or snowball_result) is not None
        result = search_result if search_result is not None else snowball_result  # type: ignore[assignment]

    if query_str:
        pre_limit_count = len(result["papers"])
        result["papers"] = rerank_bm25(query_str, result["papers"])[:args.limit]
        result["metadata"]["total_retrieved"] = len(result["papers"])
        if isinstance(result["metadata"].get("screening"), dict):
            result["metadata"]["screening"]["excluded_by_limit"] = (
                int(result["metadata"]["screening"].get("excluded_by_limit", 0))
                + max(pre_limit_count - len(result["papers"]), 0)
            )
            result["metadata"]["screening"]["retained_after_search"] = len(result["papers"])
    for paper in result["papers"]:
        venue = str(paper.get("venue") or "")
        is_preprint = bool(re.search(r"\barxiv\b", venue, re.IGNORECASE))
        if is_preprint:
            paper["rank_quartile"] = "None"
        elif not is_valid_rank(str(paper.get("rank_quartile") or "")):
            paper["rank_quartile"] = rank_venue(
                venue,
                str(paper.get("issn") or ""),
                cache_dir=out_dir / CACHE_SUBDIR,
                cache_ttl_days=args.cache_ttl,
            )
        if paper["rank_quartile"] in {"", "None", None}:
            paper["rank_quartile"] = conference_ranking(venue)
    fulltext_summary: dict[str, Any] | None = None
    if args.fetch_fulltext and result["papers"]:
        fulltext_summary = fetch_arxiv_fulltext_markdown(
            papers=result["papers"],
            out_dir=out_dir,
            timeout=max(args.timeout, 5),
        )
        result["metadata"]["fulltext_fetch"] = {
            "downloaded": fulltext_summary["downloaded"],
            "skipped": fulltext_summary["skipped"],
            "failed": fulltext_summary["failed"],
        }

    pdf_summary: dict[str, Any] | None = None
    if args.fetch_pdf and result["papers"]:
        pdf_summary = download_open_access_pdfs(
            papers=result["papers"],
            out_dir=out_dir,
            timeout=max(args.timeout, 5),
        )
        result["metadata"]["pdf_fetch"] = {
            "downloaded": pdf_summary["downloaded"],
            "skipped": pdf_summary["skipped"],
            "failed": pdf_summary["failed"],
        }

    out_path = save_results(
        result=result,
        out_dir=out_dir,
        out_file=args.out_file,
        append=args.append,
    )
    save_screening_stats(result=result, out_dir=out_dir, append=args.append)
    log_path = append_research_log(result=result, out_dir=out_dir)

    # Concise stdout summary (1 line/paper: cite_key | year | title | source | doi; abstracts stay in JSON).
    cache_tag = " [CACHE HIT]" if result["metadata"].get("cache_hit") else ""
    print(f"Query: {result['metadata']['query']}{cache_tag}")
    for src, info in result["source_status"].items():
        if info["status"] == "error":
            print(f"  - {src}: ERROR ({info['error']})")
        else:
            print(f"  - {src}: {info['status']} ({info['count']} papers)")
    if result["papers"]:
        used_keys: set[str] = set()
        for paper in result["papers"]:
            ckey = _provisional_cite_key(paper, used_keys)
            print(format_paper_summary_line(ckey, paper))
    if fulltext_summary is not None:
        print(
            f"Fulltext (arXiv HTML5): downloaded={fulltext_summary['downloaded']}, "
            f"skipped={fulltext_summary['skipped']}, failed={fulltext_summary['failed']} "
            f"(read extracted Markdown in {out_dir / FULLTEXT_SUBDIR} before upgrading Source Scope to 'full-text')"
        )
    if pdf_summary is not None:
        print(
            f"PDFs: downloaded={pdf_summary['downloaded']}, "
            f"skipped={pdf_summary['skipped']}, failed={pdf_summary['failed']} "
            f"(read downloaded PDFs before upgrading Source Scope to 'full-text')"
        )
    print(f"Saved {result['metadata']['total_retrieved']} paper(s) (full abstracts in JSON) -> {out_path}")
    print(f"Logged run -> {log_path}")

    all_failed = all(info["status"] == "error" for info in result["source_status"].values())
    return 1 if all_failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
