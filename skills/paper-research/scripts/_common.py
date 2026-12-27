"""Shared pure-stdlib normalization, User-Agent, and cite_key utilities for paper-research."""

from __future__ import annotations

from datetime import datetime, timezone
import os
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlsplit

USER_AGENT_BASE = "paper-research/1.0 (+https://github.com/justluan1/paper-research)"
DEFAULT_OUT_DIR = "paper-research"
CACHE_SUBDIR = ".cache"
EXPORTS_SUBDIR = "exports"
METADATA_CREATED_RE = re.compile(
    r"(?:Created|Ngày tạo):\**\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})",
    re.IGNORECASE,
)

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

TOPIC_STOPWORDS = TITLE_STOPWORDS | {
    "search", "find", "paper", "papers", "study", "studies", "review", "survey",
    "article", "articles", "recent", "latest", "research", "approach", "method",
    "tim", "kiem", "bai", "bao", "nghien", "cuu", "tai", "lieu", "ve", "cua",
    "cac", "cho", "va", "voi", "nhung", "trong", "tren", "mot", "moi", "nhat",
    "giup", "toi", "hay", "phan", "tich", "tong", "quan", "kiem", "tra",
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


def infer_topic_slug(
    query: str | None = "",
    snowball: str | None = "",
    tag: str | None = "",
    max_words: int = 4,
    max_len: int = 40,
) -> str:
    """Derive a concise, portable kebab-case topic slug from tag, query, or snowball seed."""
    if tag:
        tag_slug = slugify_topic(tag, max_len=max_len)
        if tag_slug:
            return tag_slug

    source_text = normalize_whitespace(query) or normalize_whitespace(snowball)
    if source_text:
        text = source_text.replace("đ", "d").replace("Đ", "D")
        decomposed = unicodedata.normalize("NFKD", text)
        ascii_only = decomposed.encode("ascii", "ignore").decode("ascii").lower()
        tokens = [
            tok for tok in re.findall(r"[a-z0-9]+", ascii_only)
            if len(tok) >= 2 and tok not in TOPIC_STOPWORDS
        ]
        if not tokens:
            tokens = [tok for tok in re.findall(r"[a-z0-9]+", ascii_only) if tok]
        if tokens:
            candidate = "-".join(tokens[:max_words])
            if max_len > 0 and len(candidate) > max_len:
                candidate = candidate[:max_len].rstrip("-")
            if candidate:
                return candidate
    return "general"


def resolve_topic_out_dir(
    out_dir: str | Path,
    topic: str | None = None,
    *,
    query: str | None = None,
    snowball: str | None = None,
    tag: str | None = None,
) -> Path:
    """Resolve <out-dir>/<topic-slug>, auto-inferring slug from query/snowball/tag when omitted."""
    base = Path(out_dir)
    slug = slugify_topic(topic)
    if not slug and (query or snowball or tag):
        slug = infer_topic_slug(query=query, snowball=snowball, tag=tag)
    if not slug:
        return base
    if base.name.lower() == slug:
        return base
    return base / slug


def discover_latest_topic_dir(root_dir: str | Path) -> tuple[Path, str] | None:
    """Return (subfolder_path, slug) for the most recently updated topic subfolder under root_dir."""
    root = Path(root_dir)
    if not root.exists() or not root.is_dir():
        return None
    candidates: list[tuple[float, Path, str]] = []
    for child in root.iterdir():
        if not child.is_dir() or child.name.startswith("."):
            continue
        cache_file = child / CACHE_SUBDIR / "search_results.json"
        bib_file = child / EXPORTS_SUBDIR / "references.bib"
        if cache_file.exists():
            candidates.append((cache_file.stat().st_mtime, child, child.name))
        elif bib_file.exists():
            candidates.append((bib_file.stat().st_mtime, child, child.name))
    if not candidates:
        return None
    candidates.sort(key=lambda item: item[0], reverse=True)
    _, best_dir, best_slug = candidates[0]
    return best_dir, best_slug


def resolve_topic_layout(out_dir: str | Path, topic: str | None = None) -> dict[str, Path]:
    """Return canonical 3-layer paths for a topic folder (or flat legacy paths without topic)."""
    base = Path(out_dir)
    slug = slugify_topic(topic)
    if slug:
        exports_dir = base / EXPORTS_SUBDIR
        return {
            "base": base,
            "exports_dir": exports_dir,
            "report_path": base / f"{slug}_report.md",
            "matrix_path": base / f"{slug}_matrix.md",
            "log_path": base / f"{slug}_log.md",
            "bib_path": exports_dir / "references.bib",
            "ris_path": exports_dir / "papers.ris",
            "csv_path": exports_dir / "papers.csv",
            "prisma_path": exports_dir / "prisma_summary.md",
            "submission_bib_path": exports_dir / "references_submission.bib",
        }
    return {
        "base": base,
        "exports_dir": base,
        "report_path": base / "novelty_report.md",
        "matrix_path": base / "literature_matrix.md",
        "log_path": base / "research_log.md",
        "bib_path": base / "references.bib",
        "ris_path": base / "papers.ris",
        "csv_path": base / "papers.csv",
        "prisma_path": base / "prisma_summary.md",
        "submission_bib_path": base / "references_submission.bib",
    }


def extract_created_timestamp(path: Path) -> str | None:
    """Extract existing YYYY-MM-DD HH:MM creation timestamp from a Markdown or BibTeX header."""
    if not path.exists():
        return None
    try:
        head = path.read_text(encoding="utf-8")[:1000]
    except OSError:
        return None
    match = METADATA_CREATED_RE.search(head)
    return match.group(1) if match else None


def format_timestamp_hm(now_dt: datetime | None = None) -> str:
    """Format a datetime as YYYY-MM-DD HH:MM (UTC when naive)."""
    dt = now_dt or datetime.now(timezone.utc)
    return dt.strftime("%Y-%m-%d %H:%M")


def format_md_metadata_block(
    topic_name: str,
    created_at: str,
    updated_at: str,
    lang: str = "en",
    sources: str = "",
) -> str:
    """Format a compact metadata block placed immediately below H1 in Markdown files."""
    clean_topic = normalize_whitespace(topic_name) or "General Research"
    clean_sources = normalize_whitespace(sources) or "-"
    if lang == "vi":
        return "\n".join(
            [
                f"- **Chủ đề:** {clean_topic}",
                f"- **Ngày tạo:** {created_at}",
                f"- **Cập nhật lần cuối:** {updated_at}",
                f"- **Ngôn ngữ:** Tiếng Việt (`vi`) · **Nguồn dữ liệu:** {clean_sources}",
            ]
        )
    return "\n".join(
        [
            f"- **Topic:** {clean_topic}",
            f"- **Created:** {created_at}",
            f"- **Last updated:** {updated_at}",
            f"- **Language:** English (`en`) · **Data sources:** {clean_sources}",
        ]
    )


def format_bib_metadata_header(
    topic_name: str = "",
    created_at: str = "",
    updated_at: str = "",
    lang: str = "en",
    sources: str = "",
) -> str:
    """Format a compact BibTeX % comment header block."""
    lines = ["% Generated and maintained by paper-research — do not fabricate citations."]
    if topic_name:
        lines.append(f"% Topic: {normalize_whitespace(topic_name)}")
    if created_at:
        lines.append(f"% Created: {created_at}")
    if updated_at:
        lines.append(f"% Last updated: {updated_at}")
    if topic_name or created_at or updated_at or sources:
        src_str = normalize_whitespace(sources) or "-"
        lines.append(f"% Language: {lang} | Sources: {src_str}")
    return "\n".join(lines) + "\n\n"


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
