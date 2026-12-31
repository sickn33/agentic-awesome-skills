---
name: reverse-dcf
description: Work backwards from a stock price to the growth it implies, then stress-test that growth. Use when asked what expectations are priced into a stock or to run a reverse DCF / implied-growth analysis.
category: business
source: self
date_added: "2026-12-31"
author: valuedge-app
tags: [investing, valuation, dcf]
---

# Reverse DCF

## Overview

A forward DCF asks "what is this company worth given my growth forecast?" A reverse DCF inverts the question: "given the current price, what growth must the market be assuming?" That implied growth is then compared with history, guidance, and market size.

## When to Use

- "What growth is priced into this stock?"
- Sanity-checking whether a valuation looks demanding or undemanding.
- Comparing implied expectations across peers on a consistent basis.

## Prerequisites

- Current share price with its date, diluted shares outstanding, and net debt/cash.
- Latest revenue and/or free cash flow, operating margin, and tax rate.
- A discount rate (WACC) and terminal growth assumption, stated explicitly.
- No account, API key, or paid data source is required; public filings suffice.

## How to Use

1. **Collect dated inputs.** Record each input with source and date; never mix periods silently.
2. **State assumptions.** Forecast horizon (typically 5-10 years), discount rate with components, terminal growth below long-run nominal GDP growth.
3. **Solve for implied growth.** Hold other assumptions fixed and solve (bisection or Goal Seek) for the revenue/FCF CAGR that equates DCF value to market value (price x diluted shares + net debt). Report solver tolerance.
4. **Sensitivity.** Vary discount rate (+/- 1-2 pp), terminal growth (+/- 0.5-1 pp), and margins; present implied CAGR as a table.
5. **Compare.** Benchmark implied growth against historical CAGR, guidance, consensus, and TAM growth; name what must go right.
6. **End with questions.** List uncertainties and evidence that would change the conclusion. No buy/sell recommendation.

## Examples

Prompt: "At $100/share, 1bn diluted shares, $5bn net debt, $20bn revenue at 25% operating margin - what 10-year revenue CAGR is priced in at 9% WACC and 3% terminal growth?"

Output: dated inputs table -> $105bn enterprise value -> solved implied CAGR -> sensitivity table -> comparison -> open questions.

## Limitations

- Results are only as good as the inputs; small WACC changes move implied growth a lot.
- Poor fit for pre-revenue, deeply cyclical, or distressed companies without adjustments (mid-cycle margins, longer fade).
- A single implied CAGR hides the path: front-loaded and back-loaded growth can give the same value.

## Safety

Educational analysis only, not investment advice. Do not present outputs as price targets or recommendations, and flag stale or estimated inputs.

## Sources

- Company filings (10-K/10-Q) for shares, debt, revenue, and margins.
- Standard valuation references on DCF and implied expectations (e.g. Damodaran, McKinsey Valuation).
