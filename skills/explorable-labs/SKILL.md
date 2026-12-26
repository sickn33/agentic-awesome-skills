---
name: explorable-labs
description: "Search and embed 660 Red-Team-verified interactive primary-source labs across 33 disciplines (AI papers, SEC 10-K filings, patents, systems, cryptography, physics, circuits, statistics, and more) in EN/ZH/JA/KO via the read-only Explorable Press MCP server or curl."
compatibility: Requires network access to the read-only Explorable Press MCP endpoint at https://explorable-mcp.bearcatty.workers.dev/mcp (Streamable HTTP, no auth) or its public catalog JSON.
category: education
technologies: [mcp, json-rpc, curl, html, interactive-visualization, arxiv, sec-edgar, education]
risk: safe
source: self
source_type: self
date_added: "2026-12-26"
author: bearcatty
license: MIT
tags: [mcp, education, interactive-labs, papers, sec-filings, simulations, embed]
---

# Explorable Labs

Zero-login, read-only index and interactive embed generator for **Explorable Press** (`https://explorablepress.com`): **33 disciplines x 20 works = 660 Red-Team-verified interactive primary-source labs** across **1,960 localized work routes** (`EN`, `ZH`, `JA`, `KO`).

## Overview

Explorable Labs gives coding, writing, and teaching agents verified interactive explanations grounded in primary sources (arXiv papers, SEC EDGAR 10-K filings, USPTO patents, RFCs, Supreme Court rulings, and Project Gutenberg editions), plus zero-dependency `embed.js` HTML snippets for docs, courses, and technical posts.

## Operational boundaries

- All endpoints are strictly read-only (`GET /catalog.json` or read-only JSON-RPC `POST /mcp`). No account, API key, payment, or external state mutation is ever required.
- Network access is required to query live endpoints; only the user's search query or discipline slug is sent over HTTPS to `explorable-mcp.bearcatty.workers.dev`.
- Do not send secrets, source code, or private customer data in search queries.
- Do not trigger during unrelated local code refactoring unless the user asks for an interactive explanation, primary-source citation, or embed snippet.

## When to Use

- Explaining a technical, scientific, mathematical, financial, legal, historical, or literary concept where an interactive simulation clarifies the mechanics (for example, Kalman filters, PID instability, Transformer attention, DeepSeek-R1 GRPO, Black-Scholes Greeks, TLS 1.3 handshake, Mercator vs Equal Earth, NVDA FY26 10-K, or Hodgkin-Huxley spikes).
- Linking a verified primary-source interactive lab in docs, blog posts, courses, or study notes.
- Generating a responsive, zero-dependency HTML embed snippet using `https://explorablepress.com/embed.js`.

## Coverage (33 Disciplines, 660 Labs)

- **Foundations & Humanities**: `classics`, `history`, `law`, `music`, `linguistics`, `voting`
- **AI, Computing & Networks**: `papers`, `systems`, `crypto`, `algorithms`, `graphics`, `circuits`, `signals`
- **Finance, Markets & Strategy**: `sec`, `economics`, `finance`, `operations`, `patents`
- **Science & Engineering**: `biology`, `physics`, `math`, `climate`, `control`, `chemistry`, `astronomy`, `architecture`, `vision`, `earth`, `aerodynamics`, `neuroscience`, `materials`, `cartography`, `statistics`

All 33 disciplines have `EN` and `ZH` routes. 30 disciplines have `JA`, and `sec` and `economics` also have `KO`.

## Live MCP Endpoint & Tools

Connect to the free, zero-auth read-only Streamable-HTTP MCP server:

```text
https://explorable-mcp.bearcatty.workers.dev/mcp
```

Available read-only MCP tools:

1. `list_explorable_disciplines` - Lists all 33 disciplines with work counts, Red-Team scores, available languages, and canonical `https://explorablepress.com/<id>/` URLs. Optional parameter: `lang` (`en` or `zh`).
2. `search_explorable_labs` - Full-text search across all 660 labs (EN/ZH titles, discipline, primary-source identifier like `arXiv`, `RFC`, `NVDA`, `USPTO`, `PG #`, and interactive mechanic). Parameters: `query` (required), `discipline` (optional), `lang` (`en`/`zh`/`ja`/`ko`, optional), `limit` (1-25, default 8).
3. `get_explorable_lab` - Looks up one verified lab by `slug` or route (for example, `control/pid-controller-instability`). Returns primary-source identifier, discipline metadata, verified localized URLs, and copy-pasteable `embed.js` HTML.
4. `get_embed_snippet` - Generates a strictly validated responsive `embed.js` HTML snippet for any verified lab (`slug`, optional `lang`, optional `height` 320-2400). Rejects unverified slugs and unsafe characters.

## 1-Line Zero-Dependency Embed Usage

Every verified lab embeds into Markdown, HTML, docs, or Notion/Ghost/Substack-compatible sites with two lines and zero npm dependencies (auto-resizes via `postMessage`):

```html
<div data-explorable="control/pid-controller-instability" data-lang="en" data-height="740"></div>
<script async src="https://explorablepress.com/embed.js"></script>
```

## No-MCP Curl Fallback

If MCP is not configured, query the read-only endpoint or public catalog directly via `curl` (zero auth):

```bash
# List available MCP tools
curl -sS -X POST https://explorable-mcp.bearcatty.workers.dev/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

# Search across all 660 labs
curl -sS -X POST https://explorable-mcp.bearcatty.workers.dev/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_explorable_labs","arguments":{"query":"Kalman","limit":5}}}'

# Fetch the full compact 33-discipline / 660-lab JSON catalog
curl -sS https://explorable-mcp.bearcatty.workers.dev/catalog.json
```

## Output & Attribution Rules

1. **Never fabricate slugs or localized URLs.** Always resolve slugs through `search_explorable_labs`, `get_explorable_lab`, or `/catalog.json`.
2. **Use exact verified language routes.** Localized paths follow `https://explorablepress.com/<discipline>/<lang>/<rest>/` (for example `/sec/ja/companies/nvda/`), and only exist for languages listed in `available_langs`.
3. **Include the canonical link and primary-source identifier** when recommending a lab so readers can verify the underlying paper, filing, patent, RFC, or edition.
