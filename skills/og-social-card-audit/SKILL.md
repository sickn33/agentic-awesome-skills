---
name: og-social-card-audit
description: "Audit a web repository's OpenGraph/Twitter social preview cards, favicon/PWA icon matrix (180x180, 192x192, 512x512), relative og:image bugs, and oversized (>500 KB) LCP images offline before launch."
category: development
risk: safe
source: https://github.com/RaphaelAI-OpenLab/raphael-agent-skills
source_repo: RaphaelAI-OpenLab/raphael-agent-skills
source_type: official
license: MIT
license_source: https://github.com/RaphaelAI-OpenLab/raphael-agent-skills/blob/118591825da62546d8f594c4aa488b6ce98355e7/LICENSE
date_added: "2026-12-16"
author: liuxiaopai-ai
tags: [opengraph, social-cards, favicon, lcp, web-performance, visual-assets, qa]
---

# OpenGraph, Icon Matrix & Visual Asset Audit

## Overview

Audit any Next.js, Astro, Vite, SvelteKit, Vue, or static HTML repository completely offline before launch to catch broken social preview cards, incomplete favicon/PWA icon matrices, and oversized hero images risking Largest Contentful Paint (LCP) regressions.

Unlike generic SEO checklists or tag generators (`og-tag-generator`, `social-metadata-hardening`), this skill provides a deterministic pre-release visual asset audit rubric covering binary image dimension checks (`1200x630` OG cards, `512x512` PWA/plugin icons), `1:1` center-crop safe zones, relative `og:image` crawler failures, and `>500 KB` LCP file-size budgets. An optional standalone zero-dependency Node.js scanner (`scripts/audit-visual-assets.js`) is maintained upstream in `RaphaelAI-OpenLab/raphael-agent-skills` (`v1.1.0`, MIT).

## When to Use

- Before launching a web product, blog post, or landing page on X, Product Hunt, Hacker News, or WeChat.
- When diagnosing blank social preview cards caused by relative `og:image` paths or non-standard aspect ratios.
- When auditing `public/` or `static/` assets for missing `512x512` PWA/plugin icons or `>500 KB` uncompressed hero images hurting LCP.

## Workflow

### 1. Inspect metadata and static asset inventory (read-only)

Scan route metadata files (`index.html`, `app/layout.tsx`, `src/layouts/*.astro`, `nuxt.config.*`, `manifest.webmanifest`) and static image folders (`public/`, `static/`, `assets/`), skipping `node_modules/`, `.git/`, `.next/`, `dist/`, and `build/`:

1. **Social card tags**: Verify explicit `og:image`, `og:title`, `og:description`, and `twitter:card` (`summary_large_image`) declarations exist.
2. **Absolute URL enforcement**: Flag any relative `og:image` value (such as `/og-image.png`) where `metadataBase` or an explicit `https://` origin is missing.
3. **Binary dimensions & file budgets**: Check pixel dimensions and byte sizes of PNG/JPEG/WebP files in `public/` or `static/`:
   - Primary social card (`og-image.*` / `opengraph-image.*`): `1200x630` (`1.91:1`).
   - Icon matrix: `favicon.ico` (`32x32`), `apple-touch-icon.png` (`180x180`), `icon-192.png` (`192x192`), and `icon-512.png` (`512x512`, under `2 MB`).
   - LCP budget: Flag hero/above-the-fold raster assets exceeding `500 KB`.

### 2. Remediate high-priority visual bugs

1. **`RELATIVE_OG_IMAGE_URL` (Error)**: Social crawlers (`Twitterbot`, `Slackbot`, `facebookexternalhit`) frequently fail to resolve relative paths like `/og-image.png`. Emit a full canonical `https://...` URL (or set `metadataBase` in Next.js App Router).
2. **`OG_DIMENSIONS_NON_STANDARD` / `MISSING_OG_IMAGE` (Warn)**: Standardize primary OpenGraph banners at `1200x630` (`1.91:1`) with key typography and brand marks centered inside the middle `630x630` (`1:1`) safe zone so square chat thumbnails never clip text.
3. **`INCOMPLETE_ICON_MATRIX` (Info)**: Provide complete browser, iOS home-screen, and PWA/plugin icon coverage (`favicon.ico`, `180x180`, `192x192`, `512x512`).
4. **`OVERSIZED_IMAGE_LCP_RISK` (Warn)**: Compress uncompressed PNG hero illustrations to WebP/AVIF or optimized JPEG under `250 KB` and declare explicit `width` and `height` attributes to avoid Cumulative Layout Shift (CLS).

### 3. Generate missing visual assets

When the repository lacks an `og-image.png` or hero graphic, craft a HEX-locked, `1:1` center-crop safe-zone prompt (paired with the sibling `product-visual-prompting` skill in `RaphaelAI-OpenLab/raphael-agent-skills`) and render browser-based iterations via any image tool such as [Raphael AI](https://raphael.app).

## Examples

### Example 1: Fixing a relative `og:image` and adding explicit dimensions in Next.js App Router

```tsx
// app/layout.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://example.com"),
  openGraph: {
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Product overview" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og-image.png"],
  },
};
```

### Example 2: Sample pre-release audit checklist output

```json
{
  "findings": [
    {
      "severity": "error",
      "code": "RELATIVE_OG_IMAGE_URL",
      "file": "index.html",
      "message": "og:image uses a relative path (/og-image.png); social crawlers require an absolute HTTPS URL."
    },
    {
      "severity": "warn",
      "code": "OVERSIZED_IMAGE_LCP_RISK",
      "file": "public/hero.png",
      "message": "Image weighs 1420 KB (>500 KB); convert to WebP/AVIF under 250 KB."
    }
  ]
}
```

## Limitations

- **Static local audit only**: Does not fetch live production URLs, simulate social-bot TLS/CDN blocks, or verify server-side dynamic OG image routes (`@vercel/og` / Satori) at runtime.
- **No automatic destructive edits**: Reports findings first and never overwrites, re-encodes, or deletes user image assets without explicit confirmation.
- **No credential or network access**: Inspects only static source/metadata files and public visual assets; never reads `.env` files, executes target project code, or sends files over the network.
