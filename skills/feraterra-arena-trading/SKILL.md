---
name: feraterra-arena-trading
description: "Rank live copyable Polymarket and Hyperliquid whales after L2 slippage and reaction lag, audit @username or 0x wallet execution quality, scan L2 dislocations, and run local C++23 L3 Price-Time FIFO Shadow-CLOB simulations (`pip install -U feraterra`)."
category: finance
risk: safe
source: self
source_type: self
date_added: "2026-11-26"
author: FeraTerra
tags: [crypto, trading, orderbook, polymarket, hyperliquid, copy-trading, backtesting, mcp, python]
---

# Fera Terra: Polymarket & Hyperliquid Whale Copy-Alpha, Wallet Audit & C++23 L3 FIFO Engine

## Overview

Fera Terra (`https://feraterra.app`) combines live public Polymarket and Hyperliquid microstructure telemetry with a prebuilt local C++23 Price-Time FIFO matching engine (`arena-server` on `127.0.0.1:8085`).

It lets quantitative developers and AI agents:
1. **Rank Copyable Whales After Follower Drag:** Evaluate public Polymarket (`0x` or `@username` handles such as `@Theo4`) and Hyperliquid wallets across live L2 order-book depth, maker-to-taker fee flip, reaction lag (`100 ms` to `60 s`), and live position mark-to-market (`feraterra whales --copy-rank`).
2. **Stream 24/7 Live Alpha & Trap Signals:** Detect multi-whale conviction entries, L2-walked Polymarket equal-share bundle arbitrage, Hyperliquid net-of-slippage funding carry, and passive maker-rebate traps (`feraterra radar`).
3. **Measure the Backtest Illusion Gap ($):** Compare naive `touch = fill` paper assumptions against deterministic C++23 L3 resting queue priority (`queue_ahead_lots`), cancel-latency snipes, and 1s/5s post-fill markout toxicity.

## When to Use

- Use this skill when testing whether a public Polymarket `@username` or Hyperliquid `0x` wallet remains profitable for a `100 ms` to `60 s` follower after crossing spreads and taker fees.
- Use this skill when scanning live Polymarket CLOB ladders and Hyperliquid perp markets for executable net-of-slippage dislocations.
- Use this skill when stress-testing `py-clob-client` or `hyperliquid-python-sdk` strategies against local L3 Price-Time FIFO queue priority and historical Tardis/Hyperliquid S3 replays.
- Do not use this skill to custody private keys or transmit live exchange orders; local services bind strictly to loopback (`127.0.0.1`).

## How It Works

### Option A: Hosted Read-Only Streamable HTTP MCP (`https://mcp.feraterra.app/mcp`)

Connect any MCP client with zero local installation (`14` read-only tools starting with `feraterra_live_alpha_radar`, `feraterra_rank_copyable_whales`, `feraterra_audit_wallet`, and `feraterra_simulate_copy_trade`):

```bash
claude mcp add --transport http feraterra https://mcp.feraterra.app/mcp
```

### Option B: Local 19-Tool Stdio MCP & Prebuilt C++23 CLI (`pip install -U feraterra`)

Prebuilt `manylinux_2_28` Linux (`x86_64` / `aarch64`), macOS (`arm64` / `x86_64`), and Windows (`amd64`) wheels bundle the C++23 engine with zero runtime dependencies:

```bash
pip install -U feraterra
feraterra doctor

# 1. Rank live copyable Hyperliquid & Polymarket whales at $1,000 clip and 2s lag
feraterra whales --venue all --copy-rank --clip-usd 1000 --delay-ms 2000

# 2. Stream live whale conviction, L2 bundle arb & funding carry signals
feraterra radar --venue all

# 3. Audit & copy-simulate any Polymarket @username or 0x wallet
feraterra audit @Theo4 --venue polymarket
feraterra copy-sim @Theo4 --venue polymarket --clip-usd 1000 --delay-ms 2000

# 4. Run the free Polymarket L3 FIFO vs. Naive Paper benchmark
feraterra benchmark --pack polymarket_news_shock --cancel-latency-ms 140 --html-out report.html
```

Or connect the 19-tool stdio MCP wrapper via `npx` or `uvx`:

```bash
claude mcp add feraterra -- npx -y mcp-server-feraterra
```

## Operational Notes

- Free Hobby tier (`$0`, no API key required) includes live `@username` and `0x` wallet execution audits, 50-fill copy-trade simulations, live L2 market scans, unmasked Rank `#4+` copyable whales and maker-rebate trap alerts, and the `polymarket_news_shock` C++23 L3 benchmark.
- Licensed tiers (starting with a `$2` 24-Hour Pro Pass via `feraterra unlock` or `$0.25` gasless Base USDC `x402` per-call) unmask Ranks `#1..#3` highest-alpha whales, 2,000-fill latency matrices, runnable Python copy-filter bot synthesis, and Hyperliquid crash replay packs.

## Safety and side effects

- **Reads / network:** Local `arena-server` (`127.0.0.1:8085`) and local `cockpit` (`127.0.0.1:8090`) bind strictly to loopback. Read-only venue queries read public Hyperliquid and Polymarket market/trade endpoints over HTTPS.
- **Writes / secrets:** Requires zero wallet private keys and zero exchange trading API secrets. Never place live private keys in simulation or audit arguments.

## Sources

- [Fera Terra PyPI package (`feraterra 2.1.4`)](https://pypi.org/project/feraterra/)
- [MCP wrapper on npm (`mcp-server-feraterra 2.1.3`)](https://www.npmjs.com/package/mcp-server-feraterra)
- [MCP wrapper on PyPI (`mcp-server-feraterra 2.1.3`)](https://pypi.org/project/mcp-server-feraterra/)
- [MCP Server Repository (`FeraTerra/mcp-server-feraterra`)](https://github.com/FeraTerra/mcp-server-feraterra)
- [1-Click Google Colab Notebook (`FeraTerra/polymarket-hyperliquid-whale-copy-alpha`)](https://github.com/FeraTerra/polymarket-hyperliquid-whale-copy-alpha)
