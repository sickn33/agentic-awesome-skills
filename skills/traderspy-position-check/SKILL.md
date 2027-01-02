---
name: traderspy-position-check
description: "Health-check crypto futures positions the user describes, with TraderSpy data: liquidation and stop distance, multi-timeframe read, funding and top-trader side. Reports only; never tells the user to close or add."
category: finance
risk: critical
source: "https://github.com/target1m/traderspy-mcp/tree/821420df30f9c4c3b8774323efa2b1ad681807e8/skills/position-check"
source_repo: target1m/traderspy-mcp
source_type: official
date_added: "2026-09-25"
author: target1m
tags: [traderspy, crypto, risk-management, futures, mcp]
tools: [claude, cursor, gemini]
license: MIT
license_source: "https://github.com/target1m/traderspy-mcp/blob/069aae5a84640d671f92705a2e3bc0b62efca1e0/LICENSE"
---

# TraderSpy Position Check

A position check answers, in order: how much room is left before this position is taken away
(liquidation), how much before the user's own plan says it is wrong (stop), what the chart and
the derivatives market are doing around it, and who else is positioned the same way. Report those
facts with numbers. The decision — hold, trim, close, add — belongs to the person whose money it
is.

## When to Use

- Use when the user asks "how's my position", "am I in trouble", "how far am I from liquidation", "should I hold or close" or "review my trades", or asks what you think of their long or short.
- Use when the user pastes or describes a position, for example "I'm long ETH from 2,400 at 10x".
- The skill reports and explains. It never tells the user to close, add, hedge or move a stop, and it cannot trade.

## Inputs

The position always comes from the user. TraderSpy has no account tool: it cannot read a balance
or an open position on any exchange, so never offer to "check the account".

Ask for whatever is missing among side, entry, leverage (and stop / target / the exchange's
liquidation price if they have them). Size is optional — the analysis works in percentages. Verify that the venue, quote units, contract multiplier and settlement instrument match. Distinguish the last price returned by an indicator from the current exchange mark. If the mark is unavailable, omit calculations that require it. Never request account credentials, private keys or identifying screenshots. Send only an approved public instrument and market parameters to the provider.

## Calls per position (keep it to what matters)

1. `get_technical_indicators` — `intervals: ["1h","4h","1d"]`, `indicators: ["rsi","macd","ema",
   "atr","adx","supertrend","levels"]`, and the coins as `symbols` (up to three in ONE call; each
   coin's read is its own entry in `data[]`). This gives the trend on three timeframes, ATR for
   stop sanity and the nearest levels.
2. `get_derivatives` — up to five coins in ONE call for all positions at once. Funding is a cost
   or an income for this position; the OI regime says whether the move is being funded.
3. `get_positions` — `symbol`, `status: "open"`, `limit: 20`. Optional; skip on a tight quota.
   Tells you whether tracked top traders are on the same side.

Three positions ≈ 1 + 1 (+3) calls. If the quota is tight, skip step 3: technicals and
derivatives for every position are still two calls.

## Product and approximation limits

Verify the actual instrument, venue, mark-price source and timestamp; symbol-name resemblance does not prove equivalent contracts. The leveraged linear P&L formula excludes fees/funding and does not apply unchanged to inverse contracts. Without an exchange-provided liquidation price, report liquidation distance as unknown. The displayed value can change with collateral, fees and other positions. Check the [exchange rules for the actual margin mode](https://www.bybit.com/help-center/article/FAQ-Order-Execution-and-Liquidation) on the relevant venue. The linked example describes Bybit only.

## The math (show it, briefly)

- For a linear contract with positive prices, price change in percent is `100 × (mark − entry) / entry`, sign-flipped for shorts. Multiplying by leverage gives a simplified initial-margin estimate only. Omit account returns without verified collateral and cost data.
- For a comparable current reference price, report `100 × |reference − mark| / mark` as a percentage gap. Label the reference, timestamp and margin mode. Never infer a liquidation threshold from leverage alone.
- Calculate stop distance in ATRs only for matching intervals and positive ATR. Historical range cannot establish stop safety.
- Verify funding units, settlement intervals and position side. Sum the applicable payments for the period. State assumptions when illustrating a constant rate.

## The report

ALWAYS use this template per position:

**<COIN> <SIDE> · <leverage>x · <marginMode>**

- Entry <entry> → mark <mark> (<±x.x%> on price, <optional initial-margin estimate>) · uPnL <$, when the size is known>
- Exchange liquidation reference <price and gap or unknown>
- Stop <stop or "none stated"> — <d%> / <n> ATR(4h) away · Target <if any>
- Chart: 1h <bias, RSI, trend> · 4h <…> · 1d <…> · confluence <aligned / mixed>
- Nearest levels: support <price (d%)>, resistance <price (d%)>
- Derivatives: funding <interval, units and direction>, OI <regime>, top
  traders <long %> (same side / opposite side)
- Thesis check: what the position needs to keep working, and the level or reading that would
  say it has stopped working
- Scenarios based on stated price levels, with missing inputs and uncertainty shown.

Explain that derivatives are high-risk. Never label a position safe based on a price gap, a chart signal or the behavior of other traders.

## Conduct

- Never tell the user to close, hold, add, hedge, move a stop or change leverage. Present
  distances, scenarios and the invalidation level; the decision is theirs. If they ask "should I
  close", lay out what supports staying in and what argues against, then hand it back.
- Distances and scenarios are arithmetic on current prices and levels the tools returned; they are
  not predictions of where price will go.
- Nothing in this connector trades — no order, close, transfer or withdrawal tool exists, by
  design. Say so when asked to act; the decision and any trade stay with the user.
- Position details the user shares stay in the conversation; do not restate them in later
  unrelated answers.
- Quote only tool results and what the user told you; if a coin is not tracked, say so.

Formulas and worked examples: `references/risk-math.md`.

## Examples

```text
I'm short SOL from 180 at 5x, liquidation around 214. How far is it, and what do the 1h/4h/1d indicators say?
I'm long ETH from 2,400 at 10x with a stop at 2,250. How does it look?
Am I in trouble on my SOL short?
```

## Limitations

- Needs the hosted TraderSpy MCP server connected in the client (`https://mcp.traderspy.app/mcp`, Streamable HTTP), authorized with OAuth or a personal key from https://traderspy.app/mcp. A free TraderSpy account is enough. Without the server the skill has no data to work from.
- Verify the current plan limits and obtain authorization before metered calls.
- Every tool is read-only. Nothing here places, closes or modifies an order, and there is no withdrawal or transfer tool.
- The output is market data and analysis for the user's own research, not investment advice.
- Use minimal, redacted inputs. Leave unavailable fields unknown.
- Without an exchange liquidation reference, the distance is unknown. A cross-margin reference can move as account equity changes.

## Related Skills

- `@traderspy-technical-analysis` - a full chart read on one of the coins
- `@traderspy-smart-money` - who else holds the same position
