"""Conservative venue ranking lookup using only the Python standard library."""

from __future__ import annotations

from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import time
import urllib.error
import urllib.parse
import urllib.request

from _common import build_user_agent

CORE_RANKING_VERSION = "CORE2023"
VALID_RANKS = frozenset(
    {"Q1", "Q2", "Q3", "Q4", "CORE A*", "CORE A", "CORE B", "CORE C", "None"}
)

CORE_RANKINGS = {
    "neurips": "CORE A*",
    "nips": "CORE A*",
    "neural information processing systems": "CORE A*",
    "icml": "CORE A*",
    "international conference on machine learning": "CORE A*",
    "iclr": "CORE A*",
    "international conference on learning representations": "CORE A*",
    "cvpr": "CORE A*",
    "computer vision and pattern recognition": "CORE A*",
    "acl": "CORE A*",
    "emnlp": "CORE A*",
    "empirical methods in natural language processing": "CORE A*",
    "sigir": "CORE A*",
    "international acm sigir conference on research and development in information retrieval": "CORE A*",
    "aaai": "CORE A*",
    "aaai conference on artificial intelligence": "CORE A*",
    "kdd": "CORE A*",
    "www": "CORE A*",
    "the web conference": "CORE A*",
    "international world wide web conference": "CORE A*",
    "eccv": "CORE A*",
    "iccv": "CORE A*",
    "naacl": "CORE A",
    "coling": "CORE B",
    "ecir": "CORE A",
    "european conference on information retrieval": "CORE A",
    "cikm": "CORE A",
    "acm international conference on information and knowledge management": "CORE A",
    "ctw": "CORE C",
    "cologne twente workshop on graphs and combinatorial optimization": "CORE C",
}

_ARXIV_RE = re.compile(r"\barxiv\b", re.IGNORECASE)
_NON_ACCEPTED_RE = re.compile(
    r"\b(?:arxiv|preprint|submitted|under\s+review|withdrawn|rejected|desk\s+rejected)\b",
    re.IGNORECASE,
)
_ISSN_RE = re.compile(r"^\d{4}-?\d{3}[\dX]$", re.IGNORECASE)
_METRIC_RANK_RE = re.compile(r"^(?:2yr-IF:\s*\d+(?:\.\d+)?(?:\s*\(h=\d+\))?|h=\d+)$")


def is_valid_rank(value: str | None) -> bool:
    """Return True if value is a verified CORE/quartile rank, OpenAlex venue metric, or None."""
    if not value:
        return False
    return value in VALID_RANKS or bool(_METRIC_RANK_RE.match(value.strip()))


def format_openalex_source_metrics(source: dict) -> str:
    """Format verified OpenAlex source metrics (2yr_mean_citedness, h_index) without inventing quartiles."""
    stats = source.get("summary_stats")
    if not isinstance(stats, dict):
        return "None"
    raw_cites = stats.get("2yr_mean_citedness")
    raw_h = stats.get("h_index")
    mean_cites = (
        float(raw_cites)
        if not isinstance(raw_cites, bool) and isinstance(raw_cites, (int, float)) and raw_cites > 0
        else None
    )
    h_index = (
        int(raw_h)
        if not isinstance(raw_h, bool) and isinstance(raw_h, int) and raw_h > 0
        else None
    )
    if mean_cites is not None and h_index is not None:
        return f"2yr-IF: {mean_cites:.1f} (h={h_index})"
    if mean_cites is not None:
        return f"2yr-IF: {mean_cites:.1f}"
    if h_index is not None:
        return f"h={h_index}"
    return "None"


def quartile_from_percentile(percentile: float | int | None) -> str:
    """Map a verified 0-100 percentile to a journal quartile; unknowns stay None."""
    if isinstance(percentile, bool) or not isinstance(percentile, (int, float)):
        return "None"
    if 0 < percentile < 1:
        return "None"
    if not 0 <= percentile <= 100:
        return "None"
    if percentile >= 75:
        return "Q1"
    if percentile >= 50:
        return "Q2"
    if percentile >= 25:
        return "Q3"
    return "Q4"


def _venue_key(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", name.lower()).strip()


def conference_ranking(venue: str) -> str:
    """Return a known static CORE ranking, never infer from venue wording."""
    if _NON_ACCEPTED_RE.search(venue):
        return "None"
    normalized = _venue_key(venue)
    if not normalized:
        return "None"
    markers = ("conference", "proceedings", "symposium", "workshop", "colloquium", "annual meeting")
    for acronym, ranking in CORE_RANKINGS.items():
        key = _venue_key(acronym)
        if normalized == key or normalized.startswith(key + " "):
            return ranking
        if len(key) > 5 and key in normalized and (
            " " + key + " " in " " + normalized + " "
            and any(marker in normalized for marker in markers)
        ):
            return ranking
        if len(key) <= 5 and (" " + key + " ") in (" " + normalized + " ") and any(
            marker in normalized for marker in markers
        ):
            return ranking
    return "None"


def _verified_percentile(source: dict) -> float | int | None:
    stats = source.get("summary_stats")
    if isinstance(stats, dict):
        for key in ("2yr_mean_citedness_percentile", "mean_citedness_percentile"):
            if key in stats:
                return stats[key]
    for topic in source.get("topics") or []:
        if isinstance(topic, dict) and "percentile" in topic:
            return topic["percentile"]
    return None


def journal_quartile(
    issn: str,
    cache_dir: Path | None = None,
    fetcher=None,
    timeout: int = 8,
    cache_ttl_days: float = 1,
) -> str:
    """Resolve a journal quartile only from an explicit OpenAlex percentile field."""
    canonical = re.sub(r"[^0-9X]", "", issn.upper())
    if not _ISSN_RE.match(issn.strip()):
        return "None"
    cache_path = cache_dir / f"venue_{canonical}.json" if cache_dir else None
    source = None
    if cache_path and cache_path.exists():
        try:
            payload = json.loads(cache_path.read_text(encoding="utf-8"))
            if isinstance(payload, dict) and isinstance(payload.get("source"), dict):
                cached_at = datetime.fromisoformat(str(payload.get("cached_at", "")))
                if cached_at.tzinfo is None:
                    cached_at = cached_at.replace(tzinfo=timezone.utc)
                age_days = (
                    datetime.now(timezone.utc) - cached_at.astimezone(timezone.utc)
                ).total_seconds() / 86400
                if age_days < cache_ttl_days:
                    source = payload["source"]
        except (OSError, TypeError, ValueError, json.JSONDecodeError):
            source = None
    if source is None:
        params = {}
        if os.environ.get("OPENALEX_API_KEY"):
            params["api_key"] = os.environ["OPENALEX_API_KEY"].strip()
        if os.environ.get("PAPER_RESEARCH_EMAIL"):
            params["mailto"] = os.environ["PAPER_RESEARCH_EMAIL"].strip()
        query = urllib.parse.urlencode(params)
        url = f"https://api.openalex.org/sources/issn:{urllib.parse.quote(issn.strip())}"
        if query:
            url += f"?{query}"
        headers = {"Accept": "application/json", "User-Agent": build_user_agent()}
        request = urllib.request.Request(url, headers=headers)
        for attempt in range(3):
            try:
                if fetcher:
                    raw = fetcher(url, headers=headers, timeout=timeout)
                else:
                    with urllib.request.urlopen(request, timeout=timeout) as response:
                        raw = response.read()
                source = json.loads(raw.decode("utf-8") if isinstance(raw, bytes) else raw)
                if not isinstance(source, dict):
                    return "None"
                if cache_path:
                    cache_path.parent.mkdir(parents=True, exist_ok=True)
                    cache_path.write_text(
                        json.dumps({"cached_at": datetime.now(timezone.utc).isoformat(), "source": source}),
                        encoding="utf-8",
                    )
                break
            except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError):
                if attempt < 2:
                    time.sleep(0.1 * (attempt + 1))
    percentile_rank = quartile_from_percentile(_verified_percentile(source or {}))
    if percentile_rank != "None":
        return percentile_rank
    return format_openalex_source_metrics(source or {})


def rank_venue(
    venue: str,
    issn: str = "",
    cache_dir: Path | None = None,
    fetcher=None,
    cache_ttl_days: float = 1,
) -> str:
    """Return verified journal quartile or known CORE conference ranking, else None."""
    if _NON_ACCEPTED_RE.search(venue):
        return "None"
    conference = conference_ranking(venue)
    if conference != "None":
        return conference
    if issn:
        return journal_quartile(
            issn, cache_dir=cache_dir, fetcher=fetcher, cache_ttl_days=cache_ttl_days
        )
    return "None"
