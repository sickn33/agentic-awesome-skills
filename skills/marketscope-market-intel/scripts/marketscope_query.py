#!/usr/bin/env python3
"""Zero-dependency CLI client for MarketScope live market intelligence API.

Only communicates with https://marketscope.windseed.app/api/v1/query.
Refuses HTTP redirects so Authorization headers can never be forwarded cross-host.
Reads optional MARKETSCOPE_API_KEY and standard proxy environment variables (http_proxy, https_proxy, no_proxy).
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from typing import Any, Callable

API_URL = "https://marketscope.windseed.app/api/v1/query"


class NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Refuse all HTTP redirects so bearer keys are never forwarded."""

    def redirect_request(self, req: Any, fp: Any, code: int, msg: str, headers: Any, newurl: str) -> None:
        return None


def _default_open(req: urllib.request.Request, timeout: int = 30) -> Any:
    opener = urllib.request.build_opener(NoRedirectHandler())
    return opener.open(req, timeout=timeout)
VALID_TOOLS = (
    "search_digital_products",
    "get_trending_digital_products",
    "search_saas_pricing",
    "get_saas_competitors",
    "search_app_store_and_play",
    "search_chrome_extensions",
)


def build_arguments(ns: argparse.Namespace) -> dict[str, Any]:
    """Build tool-specific request arguments from parsed CLI flags."""
    args: dict[str, Any] = {}
    if ns.tool == "get_saas_competitors":
        if not ns.domain:
            raise ValueError("--domain is required for get_saas_competitors")
        args["domain"] = ns.domain.strip()
        return args

    if ns.query:
        args["query"] = ns.query.strip()
    if ns.limit is not None:
        args["limit"] = max(1, min(50, int(ns.limit)))
    if ns.tool == "get_trending_digital_products":
        args["mode"] = ns.mode or ("niches" if ns.query else "movers")
        if ns.days is not None:
            args["days"] = max(1, min(90, int(ns.days)))
    elif ns.tool == "search_app_store_and_play":
        args["store"] = ns.store or "apple"
        if ns.storefront:
            args["storefront"] = ns.storefront.strip().lower()
        if ns.reviews_id:
            args["appIdForReviews"] = ns.reviews_id.strip()
    elif ns.tool == "search_chrome_extensions":
        if ns.reviews_id:
            args["extensionIdForReviews"] = ns.reviews_id.strip()
        if ns.min_users is not None:
            args["minUsers"] = max(0, int(ns.min_users))
    elif ns.tool == "search_saas_pricing":
        if ns.payment:
            args["payment"] = ns.payment.strip()
        if ns.max_price is not None:
            args["maxPrice"] = float(ns.max_price)
    elif ns.tool == "search_digital_products":
        if ns.platforms:
            args["platforms"] = [p.strip().lower() for p in ns.platforms.split(",") if p.strip()]
    return args


def query_marketscope(
    tool: str,
    arguments: dict[str, Any],
    api_key: str | None = None,
    timeout: int = 30,
    opener: Callable[..., Any] = _default_open,
    api_url: str = API_URL,
) -> tuple[int, dict[str, Any]]:
    """Send a single structured query to the MarketScope REST API."""
    if tool not in VALID_TOOLS:
        raise ValueError(f"Unsupported tool: {tool}")
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "marketscope-skill/1.0.1",
    }
    token = (api_key or "").strip()
    if token:
        if "\r" in token or "\n" in token:
            raise ValueError("MARKETSCOPE_API_KEY must not contain newline characters")
        headers["Authorization"] = f"Bearer {token}"

    payload = json.dumps({"tool": tool, "arguments": arguments}).encode("utf-8")
    req = urllib.request.Request(api_url, data=payload, headers=headers, method="POST")
    try:
        with opener(req, timeout=timeout) as resp:
            status = int(getattr(resp, "status", 200))
            data = json.loads(resp.read().decode("utf-8"))
            if not isinstance(data, dict):
                return 502, {"ok": False, "error": "Unexpected non-object JSON response from server"}
            return status, data
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8", errors="replace")
        try:
            data = json.loads(raw)
            if not isinstance(data, dict):
                data = {"ok": False, "error": raw[:400]}
        except json.JSONDecodeError:
            data = {"ok": False, "error": raw[:400]}
        return int(err.code), data


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Query MarketScope live market intelligence API.")
    parser.add_argument("tool", choices=VALID_TOOLS, help="Tool name to invoke")
    parser.add_argument("--query", default="", help="Search keyword")
    parser.add_argument("--domain", default="", help="SaaS domain (for get_saas_competitors)")
    parser.add_argument("--store", choices=("apple", "google_play"), default="apple")
    parser.add_argument("--storefront", default="us", help="Two-letter Apple storefront code")
    parser.add_argument("--mode", choices=("movers", "niches"), default="")
    parser.add_argument("--days", type=int, default=14)
    parser.add_argument("--platforms", default="", help="Comma-separated digital store slugs")
    parser.add_argument("--payment", default="", help="SaaS payment filter (e.g. stripe,paddle)")
    parser.add_argument("--max-price", type=float, default=None)
    parser.add_argument("--min-users", type=int, default=None)
    parser.add_argument("--reviews-id", default="", help="Pro only: Apple ID or Chrome extension ID")
    parser.add_argument("--limit", type=int, default=5, help="Max rows (Free 1-5, Pro 1-50)")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    ns = parse_args(argv)
    try:
        arguments = build_arguments(ns)
        status, data = query_marketscope(ns.tool, arguments, api_key=os.environ.get("MARKETSCOPE_API_KEY"))
    except ValueError as err:
        print(json.dumps({"ok": False, "error": str(err)}, indent=2))
        return 2
    except Exception as err:
        print(json.dumps({"ok": False, "error": f"Request failed: {err}"}, indent=2))
        return 1

    print(json.dumps(data, indent=2, ensure_ascii=False))
    return 0 if 200 <= status < 300 and data.get("ok", True) else 1


if __name__ == "__main__":
    raise SystemExit(main())
