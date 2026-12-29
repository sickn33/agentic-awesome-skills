---
name: marketscope-market-intel
description: Use when researching SaaS competitor pricing, digital product winners (Gumroad, AppSumo, Shopify, Framer, n8n), Apple App Store / Google Play opportunities, or Chrome Web Store extensions. Runs a zero-dependency Python CLI against the MarketScope REST API (free tier works with zero API key, 10 calls/day; optional MARKETSCOPE_API_KEY unlocks 50 rows, revenue estimates, pricing evidence, tech stack, and 1-star review pain-point extraction).
license: Apache-2.0
compatibility: Requires Python 3.9+ and outbound HTTPS access to https://marketscope.windseed.app. No API key required for Free tier.
metadata:
  author: WooodHead
  version: 1.0.1
  license: Apache-2.0
  source: https://github.com/WooodHead/marketscope-skill
  source_commit: 8ba7397caad06c621e75ead77aba9edce9d7c663
  source_paths: SKILL.md,scripts/marketscope_query.py,LICENSE
---

# MarketScope Market Intelligence

Query 5 live commercial databases directly from your coding or research agent without scraping scripts, proxies, or headless browsers:

- **259,000+ digital products** across 33+ international stores (Gumroad, AppSumo, Shopify, Framer, Webflow, JetBrains, n8n, WHMCS, etc.)
- **31,600+ commercial SaaS sites** with verified pricing pages, payment providers, ad pixels, and traffic ranks
- **5.3M Apple App Store apps** with ratings, IAP flags, and reviews
- **2.57M Google Play apps** with ratings, install bands, and IAP ranges
- **310,000+ Chrome Web Store extensions** with active users, growth signals, and 530k reviews

## When to Use

Use this skill when you need live commercial data for:

- Comparing SaaS pricing tiers, payment providers, and direct competitors by domain
- Finding top-selling digital products and daily movers across Gumroad, AppSumo, Shopify, Framer, Webflow, JetBrains, and n8n
- Researching Apple App Store, Google Play, or Chrome Web Store opportunities and user review pain points

Do not use this skill for private account analytics, scraping login-walled sites, or generating legal/financial advice.

## Quick Usage

Run the bundled zero-dependency script:

```bash
# Search SaaS pricing & competitors
python3 scripts/marketscope_query.py get_saas_competitors --domain ahrefs.com

# Search Gumroad / AppSumo / Shopify digital products
python3 scripts/marketscope_query.py search_digital_products --query "notion" --limit 5

# Daily trending digital movers
python3 scripts/marketscope_query.py get_trending_digital_products --limit 5

# Search Apple App Store or Google Play
python3 scripts/marketscope_query.py search_app_store_and_play --store apple --query "habit tracker" --limit 5
python3 scripts/marketscope_query.py search_app_store_and_play --store google_play --query "invoice" --limit 5

# Search Chrome Web Store extensions
python3 scripts/marketscope_query.py search_chrome_extensions --query "shopify" --limit 5
```

### Illustrative Expected Output (Free Tier)

Exit code `0` with structured JSON (illustrative shape — values are placeholders, not measured results):

```json
{
  "ok": true,
  "tier": "free",
  "tool": "search_digital_products",
  "remainingCallsToday": 9,
  "results": [
    {
      "title": "Example Notion Template",
      "platform": "gumroad",
      "priceUsd": 29,
      "url": "https://example.gumroad.com/l/example-template",
      "estRevenueUsd": "[Pro]",
      "commercialScore": "[Pro]"
    }
  ]
}
```

## Optional Pro API Key

The Free tier requires zero signup (10 calls/day, max 5 rows/call, core fields). Records that contain paid data clearly show `"[Pro]"` placeholders (never fabricated numbers).

To unlock **50 rows/call**, estimated revenue, commercial scores, pricing evidence snippets, payment/ad-pixel stack, 7-day extension growth signals, and 1-star review pain-point extraction:

```bash
export MARKETSCOPE_API_KEY="ms_live_..."
python3 scripts/marketscope_query.py search_digital_products --query "notion" --limit 25
```

Plans ($19 one-time 500-call Credit Pack or $19/mo for 2,000 calls): https://marketscope.windseed.app/#pricing

## Remote MCP Alternative

This same toolset is also available as a **Glama Grade A** remote Streamable HTTP MCP server:

```bash
claude mcp add --transport http marketscope https://marketscope.windseed.app/mcp
```

## Limitations

- Free tier is limited to 10 calls/day per IP and max 5 rows/call; paid fields appear as `"[Pro]"` placeholders rather than fabricated values.
- Review pain-point extraction requires an optional `MARKETSCOPE_API_KEY` (`--reviews-id` is Pro only).
- Cold Google Play queries can take up to 25 seconds on upstream cache misses.
- Outputs provide publicly observable pricing, rating, and catalog signals for research only — not financial, legal, or guaranteed revenue advice.

## Safety & Transparency

- Outbound network call: `POST https://marketscope.windseed.app/api/v1/query` only. HTTP redirects are refused so Bearer keys are never forwarded cross-host.
- Reads `MARKETSCOPE_API_KEY` if set (optional) and honors standard Python `urllib` proxy environment variables (`http_proxy`, `https_proxy`, `no_proxy`); never reads local files or credentials.
- Exit code is `0` only on HTTP `2xx` responses where JSON `ok` is not `false`.
- Outputs structured JSON so downstream agents can cite exact titles, URLs, prices, ratings, and sales counts without inventing numbers.
