"""Shared pure-stdlib normalization, User-Agent, and cite_key utilities for paper-research."""

from __future__ import annotations

import os
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlsplit

USER_AGENT_BASE = "paper-research/1.0 (+https://github.com/justluan1/paper-research)"
DEFAULT_OUT_DIR = "paper-research"
CACHE_SUBDIR = ".cache"

DOI_PREFIX_RE = re.compile(r"^(?:https?://(?:dx\.)?doi\.org/|doi:\s*)", re.IGNORECASE)
ARXIV_URL_RE = re.compile(r"arxiv\.org/(?:abs|pdf|html)/([^?#]+?)(?:\.pdf)?$", re.IGNORECASE)
ARXIV_VERSION_RE = re.compile(r"v\d+$", re.IGNORECASE)
WHITESPACE_RE = re.compile(r"\s+")
NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")

TITLE_STOPWORDS = {
    "a", "an", "the", "on", "of", "in", "for", "to", "with", "and", "or", "by",
    "from", "as", "at", "is", "are", "be", "this", "that", "via", "using",
    "toward", "towards", "into", "over", "under", "about", "new", "novel",
}


def write_text(path: Path, text: str, encoding: str = "utf-8", newline: str = "\n") -> None:
    """Write text with explicit newline handling on Python 3.10+."""
    with path.open("w", encoding=encoding, newline=newline) as stream:
        stream.write(text)


def normalize_whitespace(text: str | None) -> str:
    """Collapse internal whitespace and strip surrounding spaces."""
    if not text:
        return ""
    return WHITESPACE_RE.sub(" ", text).strip()


def normalize_doi(raw_doi: str | None) -> str:
    """Return a canonical lowercase DOI without URL prefixes."""
    if not raw_doi:
        return ""
    return DOI_PREFIX_RE.sub("", raw_doi.strip()).strip().lower()


def normalize_arxiv_id(raw_id: str | None) -> str:
    """Extract canonical arXiv identifier without URL prefix or version suffix."""
    if not raw_id:
        return ""
    value = raw_id.strip()
    match = ARXIV_URL_RE.search(value)
    if match:
        value = match.group(1)
    value = re.sub(r"^arxiv:\s*", "", value, flags=re.IGNORECASE).strip()
    return ARXIV_VERSION_RE.sub("", value)


def to_ascii_slug(text: str) -> str:
    """Convert Unicode text to lowercase ASCII alphanumeric string."""
    decomposed = unicodedata.normalize("NFKD", text)
    ascii_text = decomposed.encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]", "", ascii_text)


def normalize_title(title: str | None) -> str:
    """Normalize a paper title for cross-source deduplication."""
    if not title:
        return ""
    decomposed = unicodedata.normalize("NFKD", title)
    ascii_text = decomposed.encode("ascii", "ignore").decode("ascii").lower()
    return NON_ALNUM_RE.sub(" ", ascii_text).strip()


def extract_surname(author_name: str) -> str:
    """Extract ASCII lowercase surname from 'First Last' or 'Last, First' formats."""
    cleaned = normalize_whitespace(author_name)
    if not cleaned:
        return "anon"
    if "," in cleaned:
        surname_part = cleaned.split(",", 1)[0].strip()
    else:
        tokens = cleaned.split()
        if len(tokens) >= 2 and len(to_ascii_slug(tokens[-1])) <= 1:
            surname_part = tokens[0]
        else:
            surname_part = tokens[-1] if tokens else "anon"
    slug = to_ascii_slug(surname_part)
    return slug or "anon"


def extract_title_keyword(title: str) -> str:
    """Extract the first meaningful ASCII keyword from a paper title."""
    norm = normalize_title(title)
    if not norm:
        return "paper"
    words = norm.split()
    for word in words:
        if word not in TITLE_STOPWORDS and len(word) >= 3:
            return word[:16]
    return words[0][:16] if words else "paper"


def _suffix_sequence() -> list[str]:
    letters = "abcdefghijklmnopqrstuvwxyz"
    seq = list(letters)
    for first in letters:
        for second in letters:
            seq.append(f"{first}{second}")
    return seq


def generate_cite_key_from_parts(
    authors: list[str],
    year: int | None,
    title: str,
    used_keys: set[str],
) -> str:
    """Generate a deterministic, collision-free ASCII BibTeX cite_key."""
    surname = extract_surname(authors[0]) if authors else "anon"
    year_str = str(year) if year else "nd"
    keyword = extract_title_keyword(title)
    base = f"{surname}{year_str}{keyword}"

    if base not in used_keys:
        used_keys.add(base)
        return base

    for suffix in _suffix_sequence():
        candidate = f"{base}{suffix}"
        if candidate not in used_keys:
            used_keys.add(candidate)
            return candidate

    counter = 1
    while f"{base}{counter}" in used_keys:
        counter += 1
    candidate = f"{base}{counter}"
    used_keys.add(candidate)
    return candidate


def slugify_topic(raw: str | None, max_len: int = 48) -> str:
    """Convert a topic name into a safe, portable lowercase kebab-case folder slug."""
    if not raw:
        return ""
    text = raw.replace("đ", "d").replace("Đ", "D")
    decomposed = unicodedata.normalize("NFKD", text)
    ascii_only = decomposed.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_only).strip("-")
    if max_len > 0 and len(slug) > max_len:
        slug = slug[:max_len].rstrip("-")
    return slug


def resolve_topic_out_dir(out_dir: str | Path, topic: str | None = None) -> Path:
    """Resolve <out-dir>/<topic-slug> when topic is given, avoiding double-nesting."""
    base = Path(out_dir)
    slug = slugify_topic(topic)
    if not slug:
        return base
    if base.name.lower() == slug:
        return base
    return base / slug


def build_user_agent() -> str:
    """Build a polite HTTP User-Agent, optionally enriched with PAPER_RESEARCH_EMAIL."""
    email = os.environ.get("PAPER_RESEARCH_EMAIL", "").strip()
    if email:
        return f"{USER_AGENT_BASE} (mailto:{email})"
    return USER_AGENT_BASE


def url_host_is(url: str | None, domain: str) -> bool:
    """Return True when the URL host is exactly ``domain`` or one of its subdomains.

    Compares parsed hostnames instead of substring-matching the whole URL, so
    ``https://arxiv.org.evil.test/`` does not pass as ``arxiv.org``.
    """
    if not isinstance(url, str) or not url.strip():
        return False
    try:
        host = (urlsplit(url.strip()).hostname or "").lower().rstrip(".")
    except ValueError:
        return False
    target = (domain or "").strip().lower().rstrip(".")
    if not host or not target:
        return False
    return host == target or host.endswith("." + target)
