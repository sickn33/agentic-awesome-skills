---
name: cutline-drops
description: "Verify live TikTok, Instagram Reels, and YouTube Shorts view counts, audit clip batches for suspicious engagement ratios, calculate clipping CPM ROI, and browse open 0%-creator-fee clipping drops via the remote Cutline MCP server and optional Base USDC x402 API."
category: media
risk: critical
source: community
source_repo: Robocular/cutline-mcp
source_type: official
author: Robocular
date_added: "2026-12-11"
tags: [video, tiktok, instagram-reels, youtube-shorts, clipping, view-verification, mcp, x402, creator-economy]
tools: [claude, codex, cursor, gemini]
license: "MIT"
license_source: "https://github.com/Robocular/cutline-mcp/blob/eade625df59f728256df93518c944199817ce3c7/LICENSE"
---

# Cutline Drops

## When to Use

Cutline Drops connects coding and research agents to the public, zero-authentication remote Cutline MCP server (`https://cutlinedrops.com/api/mcp`, official MCP Registry ID `com.cutlinedrops/cutline` v1.3.0) for live short-form social video verification and pay-per-view clipping operations.

Use this skill when a user wants to:
1. Verify live views, likes, engagement ratios, and handle ownership on a public TikTok, Instagram Reels, or YouTube Shorts URL without screenshots or browser scraping.
2. Audit batches of public clip URLs for fake-view anomalies and compute payout math at a target CPM.
3. Discover open 0%-creator-fee pay-per-view clipping drops or check clipper leaderboard payouts.
4. Estimate campaign budget and view targets with the CPM ROI calculator.

## Remote MCP Endpoint (Read-Only, Zero Auth)

- **Endpoint**: `https://cutlinedrops.com/api/mcp`
- **Transport**: Streamable HTTP (JSON-RPC 2.0)
- **Authentication**: None required for all 5 MCP tools (`verify_clip_post`, `audit_clip_batch`, `list_open_drops`, `get_clipper_leaderboard`, `calculate_clipping_roi`)
- **Upstream reference & CLI**: `https://github.com/Robocular/cutline-mcp` (pinned to `v1.3.0`, commit `eade625df59f728256df93518c944199817ce3c7`)

### MCP Client Configuration

```json
{
  "mcpServers": {
    "cutline": {
      "type": "http",
      "url": "https://cutlinedrops.com/api/mcp"
    }
  }
}
```

## Available MCP Tools

| Tool | Purpose | Inputs |
| --- | --- | --- |
| `verify_clip_post` | Fetch live views, likes, engagement ratio, and uploader handle match for one public TikTok, Reels, or Shorts URL | `url` (required), `expectedHandle` (optional), `cpmUsd` (optional) |
| `audit_clip_batch` | Audit up to 25 public clip URLs per free call (up to 250 via optional x402 API) with anomaly flags and payout math | `urls` (required array), `cpmUsd` (optional), `minViews` (optional) |
| `list_open_drops` | List active funded pay-per-view clipping campaigns with CPM rates and pool balances | none |
| `get_clipper_leaderboard` | Read public top clipper stats and verified views | none |
| `calculate_clipping_roi` | Compute projected views, creator payouts, and platform fee comparisons for a clipping budget | `budgetUsd`, `cpmUsd` |

## Optional Paid x402 v2 Endpoints (Explicit User Approval Required)

For high-volume automation beyond free MCP limits, Cutline exposes three Base Mainnet (`eip155:8453`) USDC x402 v2 endpoints:
- `POST https://cutlinedrops.com/api/x402/verify-post` ($0.01 USDC per verified clip receipt)
- `POST https://cutlinedrops.com/api/x402/audit-creator` ($0.02 USDC for up to 15 URLs + authenticity score)
- `POST https://cutlinedrops.com/api/x402/verify-batch` ($0.05 USDC for up to 250 URLs + CSV export)

**Boundary**: Never sign or submit any on-chain x402 USDC payment unless the user explicitly approves the wallet spend first. All 5 core MCP tools above remain free and read-only.

## Limitations

- **Network calls**: Sends only the public clip URLs and numeric CPM inputs supplied by the user to `https://cutlinedrops.com/api/mcp`.
- **No local writes or secrets**: Does not read local private files, credentials, or social media session cookies.
- **Public URLs only**: Private, deleted, or region-locked posts return structured verification errors rather than guessing view counts.

## Examples

For a public clip supplied by the user, check its reported views with the read-only tool. Return the observation time and any access error. Do not infer fraud from an unusual ratio or switch to paid verification without approval.
