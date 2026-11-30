---
name: edgrapi
description: "Query US government and SEC data through the Edgrapi MCP server or REST API: SAM.gov contracts, USAspending, Grants.gov, Congress trades, lobbying and EDGAR filings."
category: finance
risk: safe
source: self
source_type: self
date_added: "2026-11-30"
author: paperandbeyond23-gif
tags: [mcp, government-data, sec-filings, govcon, grants, insider-trading, 13f, congress-trades, rest-api]
tools: [claude, cursor, gemini]
---

# Edgrapi: US Government and SEC Data

## Overview

Edgrapi serves public US government data as normalized JSON on one key. It covers federal contract opportunities and awards (SAM.gov), federal spending (USAspending), grant opportunities (Grants.gov), US House STOCK Act trades, federal lobbying filings (LDA.gov) and SEC EDGAR (insider trades, 8-K events, 13F holdings, 13D/G stakes, XBRL fundamentals, full-text search). Every record links back to its official source.

The same data is available through a hosted MCP server with 23 read-only tools and a REST API. Existing finance skills such as `@equibles` and `@dealport-us-company-filings` focus on SEC company data; use this skill when the question also involves federal contracts, spending, grants, congressional trades or lobbying, or when one key should cover both.

## When to Use

- Use when the user wants open federal contract opportunities by NAICS code, set-aside, state or keyword.
- Use when the user asks who won federal awards, how much an agency spent, or which grants are open.
- Use when the user wants insider trades, 13F fund holdings, 13D/G activist stakes, 8-K events or financial statements for a US public company.
- Use when the user asks which members of the House traded a stock, or who lobbied on an issue.
- Use `@equibles` instead for earnings-call transcripts or daily prices, which Edgrapi does not provide.

## Prerequisites

- Network access to `api.edgrapi.com`.
- For tool calls and REST requests: an Edgrapi account. A free account gets 50 one-time credits with no card (https://edgrapi.com/app); paid plans start at $3/month.
- MCP discovery (`initialize`, `tools/list`) works without credentials. Every `tools/call` and every REST request needs OAuth 2.1 sign-in or an API key (`edgr_...`).
- Each call spends 1 to 5 credits depending on the endpoint (for example 2 for SAM.gov, USAspending, Grants.gov, Congress and lobbying; 5 for insider trades, 13F holdings and 13D/G stakes). Failed calls cost nothing.

## How It Works

### 1. Connect

Add the hosted server to the MCP client. Clients that support remote OAuth can connect with just the URL; the server is its own OAuth 2.1 provider with dynamic client registration.

```json
{
  "mcpServers": {
    "edgrapi": {
      "url": "https://api.edgrapi.com/mcp",
      "headers": { "Authorization": "Bearer ${EDGRAPI_API_KEY}" }
    }
  }
}
```

Keep the key in the client config or an environment variable, never in the prompt.

### 2. Pick the tool

| Need | Tools |
|---|---|
| Federal contracts | `get_opportunities` (open SAM.gov solicitations), `get_contract_awards` (awarded contracts) |
| Federal spending and grants | `get_awards` (USAspending), `get_grants` (Grants.gov) |
| Congress and lobbying | `get_congress` (House STOCK Act trades), `get_lobbying` (LDA filings) |
| Insiders and funds | `get_insider` (Form 4), `get_holdings` (13F), `get_activist` (13D/G), `get_form144`, `get_form_d` |
| Company data | `resolve_entity`, `get_company`, `get_filings`, `get_events` (8-K), `get_fundamentals`, `get_ratios`, `get_xbrl`, `get_shares`, `get_subsidiaries`, `get_sections` |
| Filing text | `search_filings` (EDGAR full-text search), `get_filing_document` |

Resolve a ticker, CIK or CUSIP with `resolve_entity` first when the user gives an ambiguous company name.

### 3. Keep calls small, then verify

Start with a small `limit`, since each call spends credits. Read the returned source links before stating a figure, and say which filing or record a number came from.

## Examples

Illustrative requests and the calls an agent would make (not measured outputs):

```text
User request: Find open DoD solicitations for drones and who tends to win similar work.
Calls: get_opportunities(naics="336411", ptype="o") then get_awards(keyword="drone", agency="Department of Defense")
Expected result: a short list of open solicitations with deadlines, plus the top award recipients with amounts and source links.
```

```text
User request: Which insiders bought NVDA in the last quarter, and which funds added it?
Calls: get_insider(ticker="NVDA") then get_holdings for the funds the user names
Expected result: insider purchases with dates, roles and share counts, and the fund position changes, each linked to its SEC filing.
```

REST equivalent of the first call:

```bash
curl -s "https://api.edgrapi.com/v1/opportunities?naics=336411&limit=5" \
  -H "X-API-Key: $EDGRAPI_API_KEY"
```

## Limitations

- US federal data only. No state or local procurement, and no non-US filings.
- Congressional trades cover the House only, report dollar ranges rather than exact amounts, and can lag up to 45 days by law.
- Data is only as fresh as each agency publishes it; SEC data follows EDGAR filing times.
- No earnings-call transcripts, intraday prices or investment advice. Do not present results as recommendations.
- An empty result means no matching records were returned for those filters, not that none exist; widen the filters before concluding.

## Safety and side effects

- All 23 tools are read-only. Nothing is written to the user's systems or to any third-party account.
- Requests and the API key go to `api.edgrapi.com`. Use a key scoped to this use and revoke it if exposed.
- Calls spend credits on the user's Edgrapi account; confirm before running large or repeated pulls.

## Sources and related skills

- [Edgrapi](https://edgrapi.com) and [agent setup docs](https://edgrapi.com/agents)
- [REST docs](https://edgrapi.com/docs) and [OpenAPI spec](https://edgrapi.com/openapi.json)
- [Public client repository](https://github.com/paperandbeyond23-gif/edgrapi-skills) (MCP config, agent skills, `server.json`)
- Related: `@equibles`, `@dealport-us-company-filings`
