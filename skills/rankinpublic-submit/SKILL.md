---
name: rankinpublic-submit
description: Submit a SaaS or web product to RankInPublic (DR 55 directory) programmatically with no account or API key. Supports instant nofollow, free permanent DR 55 dofollow (via homepage badge OR social media post), or $39 paid dofollow checkout. Use when a user asks to list their SaaS, get a DR 55 backlink, or submit to startup directories.
---

# RankInPublic Submission Skill (DR 55)

Submit any SaaS or web product to [RankInPublic](https://rankinpublic.xyz) (`https://rankinpublic.xyz/products/{domain}`) via public JSON API — **no account, no login, and no API key required**.

## Endpoints

- **Submit:** `POST https://rankinpublic.xyz/api/agent/submit`
- **Verify for Free DoFollow:** `POST https://rankinpublic.xyz/api/agent/verify-badge`
- **Docs & OpenAPI:** `https://agents.rankinpublic.xyz/llms.txt` · `https://agents.rankinpublic.xyz/openapi.json`

## 3 Submission Modes

### 1. Free Instant Nofollow (`mode: "nofollow"`)
Live immediately with a `rel="nofollow"` backlink. Icons, screenshots, and tags are auto-fetched if omitted.

```bash
curl -X POST https://rankinpublic.xyz/api/agent/submit \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://yourdomain.com",
    "name": "Your Product",
    "shortDescription": "One-line tagline (max 150 chars)",
    "longDescription": "Detailed description of what your product does (max 1000 chars).",
    "mode": "nofollow"
  }'
```

### 2. Free Permanent DR 55 DoFollow (`mode: "dofollow"`)
Complete **either** A **or** B (you do not need both):

- **Option A — Homepage Badge:** Add this HTML to `https://yourdomain.com/` (must not have `nofollow`, `sponsored`, or `ugc`):
  ```html
  <a href="https://rankinpublic.xyz/products/yourdomain.com" target="_blank"><img src="https://rankinpublic.xyz/api/badges/badge-featured.png?site=yourdomain.com" alt="Featured on RankInPublic" title="Featured on RankInPublic" width="250" height="80" /></a>
  ```
  Then call `POST /api/agent/submit` with `"mode": "dofollow"`, or upgrade later with `POST /api/agent/verify-badge` (`{ "domain": "yourdomain.com" }`).

- **Option B — Social Media Mention:** Publish a public post on **Reddit, X (Twitter), YouTube, TikTok, Instagram, or LinkedIn** mentioning both `rankinpublic.xyz` AND your submitted site's domain (`yourdomain.com`), then pass `"socialPostUrl"` to `POST /api/agent/submit` (`"mode": "dofollow"`) or `POST /api/agent/verify-badge`:
  ```bash
  curl -X POST https://rankinpublic.xyz/api/agent/verify-badge \
    -H "Content-Type: application/json" \
    -d '{
      "domain": "yourdomain.com",
      "socialPostUrl": "https://www.reddit.com/r/SideProject/comments/..."
    }'
  ```

### 3. Paid DR 55 DoFollow (`mode: "paid"`, $39 one-time)
Skip both the badge and social post. Pass `"mode": "paid"` and an optional `"email"` — the API returns a `checkoutUrl` pre-filled with that email, and the webhook upgrades the listing to dofollow as soon as payment succeeds.

```bash
curl -X POST https://rankinpublic.xyz/api/agent/submit \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://yourdomain.com",
    "name": "Your Product",
    "shortDescription": "One-line tagline (max 150 chars)",
    "longDescription": "Detailed description of what your product does (max 1000 chars).",
    "mode": "paid",
    "email": "founder@yourdomain.com"
  }'
```
