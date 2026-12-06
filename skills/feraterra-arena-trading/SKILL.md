---
name: feraterra-arena-trading
description: "Audit Polymarket (py-clob-client) and Hyperliquid (hyperliquid-python-sdk) trading bots against a local C++23 Price-Time FIFO Shadow-CLOB (`pip install feraterra`), quantifying queue-ahead non-fills, cancel-latency snipes, and 1s/5s markout toxicity."
category: finance
risk: safe
source: self
source_type: self
date_added: "2026-11-26"
author: FeraTerra
tags: [crypto, trading, orderbook, polymarket, hyperliquid, backtesting, mcp, python]
---

# Fera Terra: C++23 L3 FIFO Order-Book Backtesting & Execution Audit

## Overview

Fera Terra (`https://feraterra.app`) runs a prebuilt C++23 Price-Time FIFO matching engine (`arena-server`) locally on `127.0.0.1:8085` alongside a parallel Naive Paper Tracker (`0 ms` / `touch = fill`) to measure the exact **Backtest Illusion Gap ($)** before deploying live capital on Polymarket or Hyperliquid.

Unlike candle-level or mid-price backtesters that assume instant zero-latency fills at touch, Fera Terra models L3 resting queue position ahead of your limit order, cancel-in-flight adverse sweeps during asymmetric cancel latency, post-only maker-rebate rejections, and 1s/5s post-fill markout toxicity.

## When to Use

- Use this skill when auditing a Polymarket (`py-clob-client`) or Hyperliquid (`hyperliquid-python-sdk`) market-making, arbitrage, or directional strategy before risking real capital.
- Use this skill when comparing naive mid-price / touch-fill paper PnL against deterministic L3 Price-Time FIFO queue priority, asymmetric cancel latency, and historical L2/L3 replay (`Hyperliquid S3 l2Book` or `Tardis.dev` ticks).
- Do not use this skill to route live production orders or manage real exchange private keys.

## How It Works

### Option A: Hosted Read-Only Streamable HTTP MCP (`https://mcp.feraterra.app/mcp`)

```json
{
  "mcpServers": {
    "feraterra": {
      "type": "streamable-http",
      "url": "https://mcp.feraterra.app/mcp"
    }
  }
}
```

### Option B: Zero-Install Local MCP Wrapper (`npx` or `uvx`)

```bash
npx -y mcp-server-feraterra
# or via Python uv:
uvx mcp-server-feraterra
```

### Option C: Local Python Drop-In Shims (`pip install feraterra`)

```python
import feraterra

# Drop-in replacement for py_clob_client.client.ClobClient or hyperliquid.exchange.Exchange:
report = feraterra.audit_polymarket_spread(spread_bps=40.0, cancel_latency_ms=150)
print("Naive PnL ($):", report["naive_pnl_usd"], "FIFO Shadow PnL ($):", report["shadow_pnl_usd"])
```

## Examples

- **Prompt:** "Run a 150ms cancel-latency audit on a 40 bps Polymarket spread strategy and compare naive paper PnL vs L3 FIFO queue PnL."
- **Expected output:** Side-by-side Naive Paper PnL vs Shadow-CLOB FIFO PnL, queue-missed fill count, toxic adverse-sweep fills during cancel flight, and 1s/5s markout bps.

## Limitations

- Simulates execution mechanics locally on `127.0.0.1:8085` or via synthetic/historical replay; it does not execute live trades on Polymarket or Hyperliquid mainnet.
- Historical replay accuracy depends on tick granularity (`Tardis.dev` L2/L3 incremental feeds provide tighter queue-position fidelity than coarse 1-minute snapshots).

## Safety and side effects

- **Reads / network:** Local `arena-server` binds strictly to loopback (`127.0.0.1:8085`). Hosted MCP (`https://mcp.feraterra.app/mcp`) accepts only simulation parameters over HTTPS.
- **Writes / secrets:** Requires zero wallet private keys or live exchange API secrets. Never pass live private keys into simulation configs.
