"""Small, read-only Exa client for the radar and the X context helper."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
import html
from http.client import HTTPException
import json
from pathlib import Path
import re
from urllib.error import HTTPError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[2]
CAPS = {"search": 512_000, "contents": 2_000_000}
PAGE = Decimal("0.001")
SEARCH = Decimal("0.010")


def config():
    return json.loads((ROOT / "tools/config/exa-radar-config.json").read_text(encoding="utf-8"))


def since(days):
    return (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ")


def dollars(value):
    try:
        amount = Decimal(str(value))
        if amount.is_finite() and 0 <= amount <= 1_000_000:
            return amount
    except InvalidOperation:
        pass
    raise ValueError("Expected a finite nonnegative USD amount")


def public_url(url):
    # DNS names only. Do not resolve untrusted hosts, even for validation.
    if (not isinstance(url, str) or not url.startswith("https://") or len(url) > 2048
            or not url.isascii() or re.search(r'[\s\x00-\x1f\x7f\\<>"`]|%(?![\da-fA-F]{2})', url)):
        return False
    try:
        parts = urlsplit(url)
        host = parts.hostname or ""
        if parts.port == 0 or parts.netloc.endswith(":") or "@" in parts.netloc:
            return False
    except ValueError:
        return False
    labels = host.split(".")
    return (len(host) <= 253 and len(labels) >= 2
            and not host.endswith((".localhost", ".local", ".internal", ".localdomain", ".home.arpa",
                                   ".lan", ".onion", ".invalid", ".example", ".test"))
            and bool(re.fullmatch(r"[a-z]{2,63}|xn--[a-z0-9-]+", labels[-1]))
            and all(re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
                    for label in labels))


def clean(value):
    return " ".join("".join(c if c.isprintable() else " " for c in str(value)).split())


def cell(value):
    escaped = html.escape(clean(value), quote=False)
    return re.sub(r"([\\|`\[\]*~_])", r"\\\1", escaped).replace("@", "&#64;")


def safe_link(url):
    return quote(url, safe=":/?%&=+#,.-_") if public_url(url) else ""


def excerpt(result, limit=240):
    highlights = result.get("highlights")
    parts = [result.get("summary"), *(highlights if isinstance(highlights, list) else []),
             result.get("text")]
    return clean(" ".join(v for v in parts if isinstance(v, str))[:limit])


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Exa:
    def __init__(self, key, limit, dry_run=False):
        self.key = (key or "").strip()
        self.enabled = bool(self.key) and not dry_run
        self.reason = "Dry run" if dry_run else "Enabled" if self.key else "EXA_API_KEY missing, disabled"
        self.limit = dollars(limit)
        self.spent = self.reported = Decimal(0)
        self.calls = self.errors = self.priced = 0
        self.stopped = False
        self.opener = build_opener(NoRedirect())
        self.begin_mode(self.limit)

    def begin_mode(self, limit):
        self.ceiling = min(self.limit, self.spent + dollars(limit))
        self.budget_blocked = False

    def remaining(self, unit):
        if not self.enabled or self.stopped or unit <= 0:
            return 0
        return max(0, int((self.ceiling - self.spent) // unit))

    def telemetry(self):
        return dict(exaEnabled=self.enabled, exaReason=self.reason, exaCalls=self.calls,
                    exaCostDollars=float(self.spent), exaMaxCostUsd=float(self.limit),
                    exaReportedDollars=float(self.reported), exaPricedCalls=self.priced,
                    exaErrors=self.errors, exaStopped=self.stopped, budgetBlocked=self.budget_blocked)

    def _post(self, endpoint, payload, reserve):
        if not self.enabled or self.stopped:
            return []
        if self.spent + reserve > self.ceiling:
            self.budget_blocked = True
            return []
        req = Request("https://api.exa.ai/" + endpoint, data=json.dumps(payload).encode(),
                      headers={"x-api-key": self.key, "Content-Type": "application/json"})
        self.calls += 1
        self.spent += reserve
        try:
            cap = CAPS[endpoint]
            with self.opener.open(req, timeout=15) as response:
                raw = response.read(cap + 1)
            if len(raw) > cap:
                raise ValueError
            data = json.loads(raw, parse_float=Decimal)
            if not isinstance(data, dict):
                raise ValueError
            cost = data.get("costDollars")
            if isinstance(cost, dict) and cost.get("total") is not None:
                total = dollars(cost["total"])
                self.reported += total
                self.priced += 1
                self.spent += max(Decimal(0), total - reserve)
            if not isinstance(data.get("results"), list):
                raise ValueError
            count = payload.get("numResults", len(payload.get("urls", [])))
            return [r for r in data["results"][:count] if isinstance(r, dict) and public_url(r.get("url"))]
        except HTTPError as exc:
            exc.close()
            self.stopped = exc.code in (401, 402, 403, 429)
            self.reason = f"HTTP {exc.code}" + (" — requests stopped" if self.stopped else "")
        except (OSError, ValueError, HTTPException, RecursionError, InvalidOperation):
            self.reason = "Request failed or invalid response"
        self.errors += 1
        return []

    def search(self, query, type="auto", num_results=10, start_published_date=None,
               include_domains=None, exclude_domains=None, category=None, contents=None):
        if not 1 <= num_results <= 100:
            raise ValueError("Invalid result count")
        payload = dict(query=query, type=type, numResults=num_results,
                       startPublishedDate=start_published_date, includeDomains=include_domains,
                       excludeDomains=exclude_domains, category=category, contents=contents)
        reserve = SEARCH + PAGE * max(0, num_results - 10)
        if contents:
            reserve += PAGE * num_results * sum(contents.get(k) not in (None, False)
                                                for k in ("text", "highlights", "summary"))
        return self._post("search", {k: v for k, v in payload.items() if v is not None}, reserve)

    def contents(self, urls, text=True, highlights=None, summary=None, max_age_hours=None):
        urls = list(dict.fromkeys(url for url in urls if public_url(url)))
        if not urls:
            return []
        payload = dict(urls=urls, text=text, highlights=highlights, summary=summary, maxAgeHours=max_age_hours)
        fields = sum(v is not None and v is not False for v in (text, highlights, summary))
        reserve = PAGE * len(urls) * max(1, fields)
        return self._post("contents", {k: v for k, v in payload.items() if v is not None}, reserve)
