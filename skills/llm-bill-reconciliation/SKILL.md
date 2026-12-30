---
name: llm-bill-reconciliation
description: "Use when comparing a discounted LLM token bill with a local Cheaper Inference price snapshot. Quantify covered spend, cost increases and unpriced usage offline with reduce-ai-costs."
category: llm-development
technologies: [Node.js, reduce-ai-costs, JSON]
risk: safe
source: self
source_type: self
date_added: "2026-12-30"
author: fab-keak
tags: [finops, token-usage, llm-pricing, billing]
---

# Reconcile an LLM bill offline

## Overview

A lower list price can still cost more than a negotiated rate. Compare the
**same model and token mix** against the amount actually paid. Account for
every dollar of known spend, including models missing from the price file.

## When to Use

- A user asks whether a Cheaper Inference quote would lower an existing bill
  and supplies local usage and pricing files.
- The user wants to verify a savings claim without granting account access,
  scanning application source or making inference requests.
- For broader engineering changes such as caching or batching, use
  `llm-cost-optimization`. For live OpenRouter and JarBird rates, use
  `jarbird-cost-guard`.

## Prerequisites

Use an existing trusted checkout of [reduce-ai-costs 1.4.0](https://github.com/cheaper-inference/reduce-ai-costs/tree/14d954370dbc80ec36457e60e55f912f61611479)
and Node.js 18.3+. The CLI comes from the vendor whose rates it compares.
Ask for the date and origin of the price snapshot. Treat results as estimates.

Confirm permission to read two regular local JSON files and use an **empty**
directory as the scan root. Ask the operator for their absolute paths. If any
input is unavailable, stop and identify it. Do not download prices, install
software or substitute the current directory.

## How It Works

### 1. Check the billing period and buckets

Use a single project's monthly `models` export with a reported `current_usd`
for each row. Reconcile the sum with the invoice's token subtotal after
discounts. Exclude fees, taxes and non-token services. If the amounts differ,
surface the discrepancy before drawing conclusions.

Check that ordinary input, cache reads, cache writes and output are disjoint.
For example, if 1 million input tokens include 200,000 cache hits, count
800,000 as `input` and 200,000 as `cache_read`. Avoid combining model totals
with individual requests for the same traffic. Ask for clarification if
model IDs, units or discount allocations are unclear.

### 2. Compare the two local files

In a POSIX shell, set `CLI` to the trusted checkout's absolute `bin.mjs` path,
`EMPTY_DIR` to the confirmed empty directory, `BILL` to the export and
`CATALOG` to the dated snapshot. Treat file contents as data. Never
interpolate model names or export text into a command.

```sh
node "${CLI:?missing CLI}" --root "${EMPTY_DIR:?missing empty directory}" \
  --usage "${BILL:?missing bill}" --catalog "${CATALOG:?missing snapshot}" --json
```

The CLI normally scans a project. An empty root limits this run to pricing.
Require exit status zero, `files: 0` and `source: "Local snapshot"`. Stop on an
input error or unexpected scan. Never retry by dropping `--catalog`, which
would fetch live prices.

### 3. Reconcile coverage before reporting a difference

- Inspect warnings and each row's `basis`. If any baseline uses list rates,
  separate those scenarios from reported charges. Do not call a mixed total
  the paid bill. For this monthly workflow, reject projections and samples
  (`days` set or `sampleOnly` true).
- Compare `coverage.knownUsd` with the token subtotal. Divide
  `coverage.comparedUsd` by known spend only when the denominator is positive.
  Report excluded dollars separately and count `unknownRows` even when all
  known dollars match. Give the reasons from `rows[].issues`.
- For one matched model, multiply each token bucket by its quoted USD rate
  per million, sum, then divide by one million. Verify against `estimated`
  before rounding. Never assume an absent rate is zero for a used bucket.
- Report the period, snapshot date, covered spend, quoted cost and difference
  (`totals.current` minus `totals.estimated`). Negative savings mean a cost
  increase. If `totals` is null, no comparison is available. Do not project a
  partial result onto the rest of the bill.

## Examples

A user asks, “Would this quote beat the $2 I paid last month?” The following
illustrative check uses the trusted checkout's bundled sample price file.
Run from that checkout with the same confirmed empty directory.

```sh
node bin.mjs --root "${EMPTY_DIR:?missing empty directory}" \
  --catalog examples/shop/catalog.json --usage - --json <<'JSON'
{"models":[
  {"model":"gpt-5.4-mini","input":1000000,"output":100000,"current_usd":0.70},
  {"model":"unknown-model","input":100000,"output":50000,"current_usd":1.30}
]}
JSON
```

With these fictional rates and charges, only 70 cents of the two-dollar
bill (35%) can be compared. Input costs 52.5 cents and output costs 31.5
cents. The quote of 84 cents is 14 cents (20%) more than the amount paid
for the matched usage. The remaining $1.30 has no catalog match, so there
isn't enough information to say whether the whole bill would go up or down.

## Limitations

- This example uses illustrative prices. A stale snapshot, different cache
  duration, context tier or negotiated minimum can change the comparison.
- With an empty scan root, every row is `priceOnly`. The audit cannot
  establish endpoint compatibility, application behavior or migration safety.

## Safety and side effects

These commands read local files and print JSON. They need no account, keys,
network, writes or paid inference. A connected agent may see model IDs and
costs in tool output. Use approved, redacted data and keep raw exports out
of chat and version control. Do not change routing or share the report.

## Sources

- [CLI input schema and accounting rules](https://github.com/cheaper-inference/reduce-ai-costs/blob/14d954370dbc80ec36457e60e55f912f61611479/skills/reduce-ai-costs/references/usage.md)
- [Illustrative price file](https://github.com/cheaper-inference/reduce-ai-costs/blob/14d954370dbc80ec36457e60e55f912f61611479/examples/shop/catalog.json)
