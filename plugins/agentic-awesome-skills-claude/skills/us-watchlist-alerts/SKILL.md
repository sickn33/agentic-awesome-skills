---
name: us-watchlist-alerts
description: "Evaluate a US equity watchlist against user-defined price thresholds and report timestamped observations."
category: data
risk: safe
source: community
source_repo: eli-alvarado/us-watchlist-alerts
source_type: community
date_added: "2026-10-21"
author: eli-alvarado
tags: [stocks, watchlist, price-alerts, market-brief, finance]
tools: [claude, cursor, gemini, codex]
license: "MIT"
license_source: "https://github.com/eli-alvarado/us-watchlist-alerts/blob/main/LICENSE"
---

# Us Watchlist Alerts

## When to Use

Evaluate a US equity watchlist against user-defined price thresholds and report timestamped observations.

## Workflow

1. Collect symbols, exchange, threshold and direction. Identify the data source and each quote's timestamp and session. Verify the trading calendar when session boundaries affect the evaluation.
2. Evaluate only quotes within the accepted freshness window. For a crossing alert use both the previous eligible observation and current one, and require a transition from the opposite side to the threshold or beyond. With a single quote report threshold status instead.
3. Return symbol, threshold, prior and current quotes, timestamp and result. Keep a local log if requested so an unchanged state does not emit another crossing. Report missing prices and time zone or adjustment differences.
4. The upstream toolkit offers optional automation. Inspect its chosen revision and scripts separately before use. This workflow does not place trades.

## Example

Given a prior eligible quote of 98 and a current quote of 100, record an upward crossing for a threshold of 100. Repeating the quote of 100 does not create another alert.

## Limitations

Provider-specific actions need the corresponding configured tool and authorization. Report any unavailable source or operation.

Upstream project: https://github.com/eli-alvarado/us-watchlist-alerts
