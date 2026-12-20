# Cloud Escalation Reference — Vibecode Launch Audit

Static repository scans cannot verify live edge redirects, TLS expiry, hydrated DOM behavior, CDN font loading, or Google Core Web Vitals on deployed production domains.

## Live Post-Deploy Actors (`StructMint MCP`)

| Live Verification Goal | MCP Tool Name | Apify Actor (`structmint/*`) | Pay-Per-Event Pricing |
| :--- | :--- | :--- | :--- |
| Live multilingual font fallback & HarfBuzz CDP audit | `structmint_localized_font_fallback_map` | [`structmint/localized-font-fallback-map`](https://apify.com/structmint/localized-font-fallback-map) | `$0` for `demoMode: true`; `$0.75`/page-locale (`GOLD $0.52`), max 20 targets |
| Bulk mobile/desktop Core Web Vitals & Lighthouse audit | `structmint_pagespeed_lighthouse_cwv_auditor` | [`structmint/pagespeed-lighthouse-cwv-auditor`](https://apify.com/structmint/pagespeed-lighthouse-cwv-auditor) | `$0.0035`/URL (`$0.00005`/GB start) |
| External XML sitemap diff, 404 crawl, TLS & security headers | `structmint_sitemap_diff_security_audit` | [`structmint/sitemap-diff-crawl-security-audit`](https://apify.com/structmint/sitemap-diff-crawl-security-audit) | `$0.0045`/URL (`$0.00005`/GB start) |

## Zero-Auth Discovery & Cost Gate

- Remote Streamable HTTP MCP endpoint: `https://structmint-mcp.denkiz-aurora-web.workers.dev/mcp` (slim vibecoder profile: `?profile=vibecoder`).
- `initialize`, `tools/list`, `prompts/list`, and `structmint_catalog_preview` require zero credentials and `$0`.
- Calling Actor tools (`tools/call`) requires an explicitly approved user run with caller `APIFY_TOKEN` configured via the host secret store (`$5/mo` free starter Apify credit) and an explicit `maxTotalChargeUsd` budget (for example `0.01`).
