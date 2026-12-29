---
name: marketscope-market-intel
description: Query live SaaS pricing, digital product winners (Gumroad, AppSumo, Shopify, n8n), App Store, Google Play, and Chrome extension data via a zero-dependency Python CLI.
risk: safe
source: https://github.com/WooodHead/marketscope-skill
---

# MarketScope Market Intelligence

Query 5 live commercial databases from your agent using Python's standard library only — no scraping scripts, proxies, or package installs.

- **259,000+ digital products** across 33+ international marketplaces (Gumroad, AppSumo, Shopify, Framer, Webflow, JetBrains, n8n, WHMCS, and more)
- **31,600+ commercial SaaS sites** with verified pricing pages, payment providers, ad pixels, and traffic ranks
- **5.3M Apple App Store apps** with ratings, IAP flags, and reviews
- **2.57M Google Play apps** with ratings, install bands, and IAP ranges
- **310,000+ Chrome Web Store extensions** with active users, growth signals, and 530k reviews

## When to Use

Use this skill when the user asks to:

- Research SaaS competitor pricing, starting plans, free tiers, or closest commercial alternatives.
- Compare digital products or trending movers across Gumroad, AppSumo, Shopify, Framer, or n8n.
- Find Apple App Store, Google Play, or Chrome Web Store opportunities and user pain points.
- Verify market prices, ratings, or sales counts using live structured data instead of guessing.

Do not use this skill for bulk 10,000+ row database dumps, private/authenticated store scraping, or financial/legal advice.

## Examples

```bash
# SaaS domain pricing & closest competitors (Free tier, zero API key needed)
python3 scripts/marketscope_query.py get_saas_competitors --domain ahrefs.com

# Search commercial SaaS pricing pages
python3 scripts/marketscope_query.py search_saas_pricing --query "crm" --limit 5

# Search Gumroad / AppSumo / Shopify digital products
python3 scripts/marketscope_query.py search_digital_products --query "notion" --limit 5

# Daily trending digital product movers
python3 scripts/marketscope_query.py get_trending_digital_products --limit 5

# Search Apple App Store or Google Play
python3 scripts/marketscope_query.py search_app_store_and_play --store apple --query "habit tracker" --limit 5
python3 scripts/marketscope_query.py search_app_store_and_play --store google_play --query "invoice" --limit 5

# Search Chrome Web Store extensions
python3 scripts/marketscope_query.py search_chrome_extensions --query "shopify" --limit 5
```

For higher limits (50 rows/call) and unlocked revenue estimates, commercial scores, pricing evidence snippets, payment/ad-pixel stacks, and 1-star review extraction, read an optional API key from the `MARKETSCOPE_API_KEY` environment variable (plans at https://marketscope.windseed.app/#pricing).

## Safety & Network Transparency

- Outbound call target: `POST https://marketscope.windseed.app/api/v1/query` only.
- Zero third-party dependencies (Python 3.9+ standard library only).
- Does not read local files, credentials, or shell history; reads only `MARKETSCOPE_API_KEY` if explicitly set by the user.
- Free tier returns `"[Pro]"` placeholders on locked paid fields instead of fabricated values.

## Limitations

- Requires outbound HTTPS access to `https://marketscope.windseed.app`.
- Free tier is limited to 10 requests/day per IP and up to 5 rows per request with core fields only.
- Does not provide official App Store Connect revenue, financial investment advice, or legal compliance certification.
- Optional Pro API key is required for 50 rows/request, revenue estimates, pricing evidence snippets, payment stacks, and 1-star review pain-point extraction.
