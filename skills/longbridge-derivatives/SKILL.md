---
description: "Read option chains, implied volatility and Greeks using Longbridge derivatives data."
name: longbridge-derivatives
license: MIT
metadata:
  author: longbridge
  version: 1.0.0
  risk_level: read_only
  requires_login: false
  default_install: true
  requires_mcp: false
  tier: read
source_repo: longbridge/skills
source_type: official
source: longbridge
date_added: '2026-09-21'
risk: critical
---

# Longbridge Derivatives

Options and warrants data for HK / US markets via the Longbridge CLI.

Use read-only data for education. Do not select trades for a person, issue entry or exit signals, place orders or modify an account. Examples may cover unbounded losses. Keep credentials with the account holder. Only use installed, authorized tools. References to login or installation are troubleshooting notes for the operator. Check the actual entitlement and delay on each response.

> **Response language**: match the user's input language — English / Simplified Chinese / Traditional Chinese.
> **RULE: Response language priority**: English is the default when language is ambiguous. If the user input is only a slash command, command name, ticker / symbol, or contains no natural-language language signal, you MUST respond in English. Do not infer Chinese from trigger keywords, skill metadata, or examples.

> **Tool path**: if Longbridge MCP tools are already available in this session (for example this skill was loaded from the Longbridge MCP server, or the client has no shell, as on claude.ai), call those MCP tools directly and skip the CLI steps below. Match tools by capability from the server's tool list; do not assume a fixed name prefix such as `mcp__longbridge__`, because each client names MCP tools differently. Otherwise use the `longbridge` CLI first and fall back to MCP as described below.

> **Data-source policy**. Use the approved Longbridge source for these examples, identify the provider and disclose gaps or constraints. Respect explicit source preferences and distinguish independent evidence from vendor claims.

> **ChatGPT usage**. Check the tools available in the current client. Never assume a connector is installed, grants access or has feature parity with the CLI.

## When to Use
Trigger when user asks about: options quotes, option chains, Greeks (Delta/Gamma/Theta/Vega), IV (implied volatility), options volume/open interest, HK warrants (窝轮/牛熊证), warrant issuers, or warrant lists.

## Sub-topic Routing

| User intent | Load references file |
|---|---|
| Option quote / chain / Greeks | references/option.md |
| HK warrants / CBBC | references/warrant.md |
| Options strategy framework | references/options-strategy.md |
| Options P&L / payoff diagram | references/options-pnl.md |
| Implied volatility / IV analysis | references/options-volatility.md |
| Advanced options (vol surface / skew) | references/options-advanced.md |

## CLI Commands

### `option` — option quotes, option chain, option volume statistics

Run `longbridge option --help` for subcommands (quote / chain / volume).

### `warrant` — warrant quotes, warrant list, issuer list

Run `longbridge warrant --help` for subcommands (quote / list / issuers).

## Auth requirements

- `option`, `warrant`: Check session requirements and product permissions, including US market access.

## Frameworks

### Options Strategy
Covered call, protective put, straddle, strangle, bull/bear spread selection. See [references/options-strategy.md].

### Options P&L Analysis
Payoff diagrams, breakeven, max profit/loss, Greeks sensitivity. See [references/options-pnl.md].

### Implied Volatility Analysis
IV vs HV, IV percentile rank, volatility smile and skew. See [references/options-volatility.md].

### Advanced Options
Volatility surface (SABR), dynamic delta hedging, calendar/diagonal spreads, skew trading. See [references/options-advanced.md].

## Error handling

| Situation | Response |
|---|---|
| `command not found: longbridge` | Report the missing CLI or use an approved connector |
| `not logged in` | Leave sign-in to the account holder |
| No options data | Confirm symbol has listed options (US stocks or HK with listed warrants) |

## MCP fallback

Use MCP server tools for options/warrant data if CLI unavailable. Discover tools at runtime.

## Related skills

| User wants | Use |
|---|---|
| Real-time underlying quote | `longbridge-market-data` |
| Quantitative volatility strategies (HV regime, straddle/condor) | `longbridge-quant` |

## File layout

```
longbridge-derivatives/
├── SKILL.md
└── references/
    ├── option.md · warrant.md
    ├── options-strategy.md · options-pnl.md
    └── options-volatility.md · options-advanced.md
```


## Examples

> Why do two option quotes with the same strike have different implied volatilities?

Compare the underlying, expiry, option side, timestamp and quote source. Show which fields differ and flag stale data before interpreting the values.

## Limitations

- Imported upstream skill; verify credentials, permissions, and safety boundaries before execution.
- Does not replace environment-specific validation, testing, or maintainer review.

## Contract and data limits

Use the instrument identifiers returned by the provider; OSI/OCC display conventions and adjusted contracts differ. Verify multiplier, deliverable, exercise style, settlement, expiry and currency rather than assuming every contract covers 100 shares. Warrants and CBBCs are distinct issuer products, not interchangeable calls/puts; CBBC mandatory-call events can terminate them before expiry. HK-listed products may reference overseas assets, so HK-only coverage does not prove HK-only underlyings.

Every quote needs source timestamp, entitlement/delay, bid/ask and liquidity context; a last price or missing Greek must not be invented as live/executable data. IV percentile needs historical IV of a comparable tenor/moneyness; IV/HV thresholds in the references are illustrative, not validated trade signals. Different-expiry calendars cannot be priced at one common expiry using intrinsic value for every leg. Scale Greeks by signed quantity/multiplier and identify provider units; a Black–Scholes estimate requires explicit inputs and model/exercise limitations. Covered calls still retain substantial stock downside; assignment, margin, dividends, gaps and transaction costs can alter modeled outcomes.

No CLI, MCP, ChatGPT connection or entitlement is supplied by this skill; discover actual tools and obtain approval before installing or connecting. Analysis permission does not authorize orders, hedges or credential changes. No market data was fetched and no trade or strategy performance was validated during this review.
