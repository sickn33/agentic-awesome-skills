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

## Quick Setup

### Zero-Install Remote MCP

```bash
claude mcp add --transport http feraterra https://mcp.feraterra.app/mcp
```

### Local CLI & Stdio MCP (`$0` Hobby Tier)

```bash
pip install -U feraterra
claude mcp add feraterra -- uvx mcp-server-feraterra
feraterra doctor
```

## Key Commands

- **Starter Microstructure Benchmark:**
  ```bash
  feraterra benchmark --pack polymarket_news_shock --cancel-latency-ms 140 --html-out report.html
  ```
- **Historical Archive Import (Tardis.dev CSV / Hyperliquid S3 `l2Book`):**
  ```bash
  feraterra import --venue tardis --input book_snapshot_25.csv.gz --trades trades.csv.gz --out tape.trace.jsonl
  feraterra replay --trace tape.trace.jsonl --bot my_bot.py --cancel-latency-ms 120
  ```
- **Drop-In Local Shadow-CLOB Proxy (`127.0.0.1:8085`):**
  Point unmodified `py-clob-client`, `hyperliquid-python-sdk`, Rust, or Go bots at `http://127.0.0.1:8085` via `feraterra up`.

## References

- Documentation & Calculators: https://feraterra.app/llms.txt
- MCP Server: https://github.com/FeraTerra/mcp-server-feraterra
- Polymarket Starter: https://github.com/FeraTerra/polymarket-paper-trading
- Hyperliquid Starter: https://github.com/FeraTerra/hyperliquid-backtest-sim

### Zero-Install Node/Cursor MCP Wrapper

```bash
npx -y mcp-server-feraterra
```
