# SEO Ownership Map & Decision Lock (Template)

Copy this file into your repository (e.g., `.claude/skills/seo/ownership-map.md` or `docs/seo-ownership.md`) when adopting the skill. Keep only project-specific facts here—link to existing code comments and ADRs rather than duplicating them.

Use the single 4-layer taxonomy throughout: **`edge`** (CDN, Gateway, Nginx, WAF, legacy host), **`be`** (Backend/API), **`fe`** (Frontend SSR), **`data`** (CMS/editorial data).

## 1. 4-Layer Ownership Map

| Surface / Signal | Owner (`edge` / `be` / `fe` / `data`) | Repo or System | Notes & Gotchas |
| --- | --- | --- | --- |
| Route split (new SSR app vs. legacy host) | `edge` | `<infra-repo>/gateway/*.yaml` | Watch regex prefixes (`(/.*)?`) shadowing static/legacy paths |
| HTTPS, apex→www, trailing-slash `301`/`308` | `edge` or `fe` (pick **one**) | `<nginx-or-middleware>` | Avoid duplicate redirects; remember SPA links bypass `edge` |
| CDN caching, `Vary`, `X-Robots-Tag`, `Link` headers | `edge` | `<cdn-or-ingress-config>` | Confirm 5xx/empty shells are never cached and prod never inherits `noindex` |
| `robots.txt` and XML sitemaps | `edge` | `<path-or-job>` | Confirm JS/CSS assets are allowed and sitemap URLs match canonical format |
| Listing / search dynamic meta & JSON-LD | `be` | `<backend-repo>` | Note any `fe` post-processing (e.g., canonical parameter filtering) |
| Editorial title / description templates | `data` | `<cms-api>` + `<var-replacer>` | List supported template variables and fallback chain |
| Detail-page canonical, JSON-LD, status codes, H1 | `fe` | `<modules-or-composables>` | |
| Backend-generated internal URLs | `be` | `<backend-repo>` | Must match canonical trailing-slash and query format |
| Bot protection, WAF, captcha gate, crawl rate limits | `edge` | `<waf-or-nginx>` | Document frontend constraints (e.g., Referer rules, staging bypass header, bot `429` allowlist) |

## 2. Canonical, Redirect & Crawl-Budget Matrix

| Page Type | Canonical Shape | Non-Canonical Handling | Indexability / Crawl Rule |
| --- | --- | --- | --- |
| Detail pages (e.g., `/products/:id/`) | Trailing slash: Yes / No | Single-hop `301`/`308` via `<layer>` | `index, follow` (missing → `404`/`410` + `noindex`) |
| Search / faceted listing pages | Trailing slash: Yes / No; stripped params: `<sort, utm, ...>` | Single-hop `301`/`308` via `<middleware>` | Define when multi-filter or user-input keyword URLs become `noindex` |
| Empty / error states | Omitted or self | `400`/`404`/`410` → `404`/`410`; genuine visitor auth/rate-limit → preserve `401`/`403`/`429` + headers (`WWW-Authenticate` / `Retry-After`); SSR service's own upstream credential/dependency failures (`408`/`5xx`/timeout or internal S2S `401`/`403`/`429` on valid public requests) → `503` + `Retry-After` | `noindex, follow` on error/empty views (no homepage metadata fallback) |

Known verbatim mismatches still pending cleanup (if any):
- Encoding differences (e.g., `,` vs. `%2C`): `<status>`
- Query parameter ordering (e.g., `a&b` vs. `b&a`): `<status>`

## 3. Page Type ↔ Code Entry Points

Keep updated during refactors. Always verify exact paths, line numbers, and commit hash with direct file reads before citing them in audit reports.

| Page Type | Route | SEO Entry File | Notes |
| --- | --- | --- | --- |
| Home | `/` | `<path>` | Note where the single `<h1>` lives |
| Detail | `/<entity>/[id]` | `<path>` | Not-found / status handler: `<path>` |
| Listing / Search | `/search` | `<path>` | Backend SEO payload + frontend canonical helper |
| Non-indexable / internal | `/preview`, `/internal/*` | N/A | Skip in SEO audits; verify `noindex` or auth |

## 4. Locked Cross-Team Decisions (Supersede Formally—Do Not Silently Revert)

When a locked decision must change, share the previous rationale with the requester **and** confirm with the existing owner, then update the row with the new owner/date/reason referencing the superseded entry.

| Topic | Locked Behavior | Owner, Basis & Date | Supersedes | Code / ADR Reference |
| --- | --- | --- | --- | --- |
| `<e.g., Schema description field>` | `<Shares editorial meta template>` | `<SEO PM, Ticket #..., YYYY-MM-DD>` | `—` | `<path/to/file>` |
| `<e.g., Breadcrumb hierarchy>` | `<Home → Parent → Detail>` | `<Product/SEO, Ticket #..., YYYY-MM-DD>` | `<prev ticket>` | `<path/to/file>` |
| `<e.g., Internal link rel>` | `<noopener only; no noreferrer>` | `<Infra, Bot detection rule, YYYY-MM-DD>` | `—` | `<path/to/lint-rule>` |
| `<e.g., Footer data-nosnippet>` | `<Scoped to detail routes; omitted on support pages>` | `<SEO/FE, Snippet fix, YYYY-MM-DD>` | `—` | `<path/to/footer>` |

## 5. Temporary Cross-Layer Patches (With Removal Conditions)

Track any temporary workaround added in a non-owning layer to stop active SEO damage so it gets removed cleanly once the permanent owner ships.

| Patch Location | Permanent Owner | Handoff Ticket | Removal / Sunset Condition | Added Date |
| --- | --- | --- | --- | --- |
| `<e.g., app/middleware/trailing-slash.ts>` | `edge` | `<INFRA-123>` | `<Remove after prod Nginx 301 is verified and SPA links audited>` | `<YYYY-MM-DD>` |

## 6. Verification Environment Settings

- **`BASE_URL` (local):** `http://localhost:3000`
- **`BASE_URL` (staging):** `<https://staging.example.com>`
- **`ALLOWED_HOSTS`:** `<staging.example.com!bypass>`
- **`DENY_HOSTS` (production):** `<www.example.com>`
- **`CANONICAL_ORIGIN`:** `<https://www.example.com>`
- **`BYPASS_HEADER_NAME`:** `<x-crawl-test-bypass>` (supply header value strictly via runtime environment variable; never commit it)
- **`HONEYPOT_MARKER` (optional):** `<marker-string>`
