---
name: otc-fund-holding-period-check
description: "Read-only holding-period and <7-day 1.5% punitive redemption-fee audit for China OTC mutual fund exports (no order execution or wallet access)."
category: data-science
risk: safe
source: https://github.com/Hithink-Tech-Org/ThsFund-Skill/tree/1492d0c6405b0d9f2ff5a0137e6eef9fc9ea507b
source_type: official
source_repo: Hithink-Tech-Org/ThsFund-Skill
license: MIT
license_source: https://github.com/Hithink-Tech-Org/ThsFund-Skill/blob/1492d0c6405b0d9f2ff5a0137e6eef9fc9ea507b/LICENSE
date_added: "2026-12-13"
author: HiThink-Tech
tags: [finance, mutual-funds, china-otc, redemption-fee, read-only]
---

# OTC Fund Holding-Period Check

## Overview

Perform a strictly read-only holding-period and punitive short-term redemption-fee audit for China off-exchange (OTC) mutual fund tranches supplied by the user. In China mainland CSRC liquidity-risk rules, redeeming non-money-market OTC mutual fund shares held for fewer than 7 calendar days generally incurs a punitive redemption fee of at least `1.5%` (credited back into fund assets).

This skill isolates only the read-only holding-period diagnostic workflow from [ThsFund-Skill](https://github.com/Hithink-Tech-Org/ThsFund-Skill). Order execution, wallet access, fund subscriptions/redemptions, and order cancellations are intentionally excluded.

## When to Use

- The user shares an anonymized or local holding export (CSV, JSON, or Markdown table) and asks which China OTC fund tranches are still within the `< 7 days` (`1.5%` punitive redemption fee) window.
- The user wants a FIFO tranche breakdown showing exact calendar days held and the earliest fee-free or lower-tier redemption date before manually deciding what to do in their own app.
- Do not use this skill to place trades, connect to wallets, sign in to brokerage sessions, or submit live orders.

## Prerequisites

- A user-provided, local or anonymized list of fund tranches containing:
  - Synthetic or public fund identifier (e.g., masked fund label or 6-digit public fund code)
  - Share confirmation date (`T_confirm`, format `YYYY-MM-DD`; note this is the TA confirmation date, not the order submission timestamp)
  - Target evaluation/redemption date (`T_eval`, format `YYYY-MM-DD`)
  - Optional tranche shares or cost basis (anonymized or normalized units are sufficient)
- No live brokerage credentials, wallet PINs, cookies, or outbound network calls are required.

## How It Works

### 1. Establish inputs and enforce data minimization

Inspect only the user-provided table or local file. Before generating any output:

- Strip or mask any personal account IDs, investor names, phone numbers, or session tokens (replace with synthetic labels such as `ACCT-MASKED-01`).
- Confirm `T_eval` (defaulting to the current calendar date stated by the user).
- Verify whether each entry uses share **confirmation date** (`T_confirm`) rather than **order placement time** (`T_order`). If only `T_order` is given, mark holding days as estimated (`requires TA confirmation date verification`).

### 2. Compute holding period and fee-tier flags (FIFO)

For each tranche, compute calendar days held:

```text
holding_days = (T_eval - T_confirm) in calendar days
```

Apply China OTC mutual fund holding-tier classification (FIFO order when multiple tranches belong to the same fund):

- **`holding_days < 7`**: Flag `HIGH FEE RISK (>= 1.5% punitive redemption fee)` and compute `safe_date = T_confirm + 7 days`.
- **`7 <= holding_days < 30`**: Flag `SHORT-TERM TIER` (many Share-A funds still charge `0.5%–0.75%`, whereas Share-C funds typically drop to `0%` at day 7; defer to the fund prospectus).
- **`30 <= holding_days < 365`**: Flag `STANDARD TIER` (check specific Share-A/Share-C schedule).
- **`holding_days >= 365`**: Flag `LONG-TERM TIER` (often lower or `0%` redemption fee depending on fund terms).

### 3. Present read-only diagnostic summary

Return a structured Markdown table separating high-risk (`< 7 days`) tranches from cleared tranches, including the earliest calendar date each locked tranche reaches day 7. Never emit live trading commands or suggest bypassing confirmation.

## Examples

Illustrative example using synthetic, anonymized sample inputs (not a measured live-account run):

```text
User request: Check which of my fund tranches would hit the 7-day 1.5% redemption fee if I redeem on 2026-12-13.
Inputs (anonymized):
- Account: ACCT-MASKED-01
- FUND-A (000001, Share A), lot 1: confirmed 2026-12-09, 1,000.00 units
- FUND-A (000001, Share A), lot 2: confirmed 2026-11-20, 2,000.00 units
- FUND-B (110002, Share C), lot 1: confirmed 2026-12-08, 1,500.00 units
- Evaluation date: 2026-12-13

Illustrative expected output:
- FUND-A lot 1: 4 days held (<7d) -> HIGH FEE RISK (1.5% punitive fee applies); reaches 7 days on 2026-12-16.
- FUND-A lot 2: 23 days held (7-29d tier) -> Cleared of 1.5% tier; confirm prospectus fee for <30d Share A.
- FUND-B lot 1: 5 days held (<7d) -> HIGH FEE RISK (1.5% punitive fee applies); reaches 7 days on 2026-12-15.
- Note: Under FIFO, redeeming >2,000.00 units of FUND-A before 2026-12-16 consumes lot 2 first and spills into lot 1 (1.5% penalty on spilled units).
```

## Limitations

- Exact redemption-fee breakpoints beyond the regulatory `< 7 days` (`>= 1.5%`) rule vary by fund Share Class (`A` vs `C`) and fund prospectus; always treat `7–29d` / `30–364d` labels as guidance rather than binding fee quotes.
- If the user provides order-submission dates instead of Transfer Agent (TA) confirmation dates (e.g., orders placed after `15:00 CST` or on non-trading days), calculated holding days can be off by `1–3` trading days.
- Money-market funds and certain short-term bond funds may follow different fee exemptions in their prospectuses.
- This skill does **not** fetch live brokerage holdings, access wallets, or execute orders.

## Safety and side effects

- **Strict read-only scope**: No order submission, subscription, redemption, cancellation, or wallet-balance operations are included or permitted.
- **Account data boundaries**: Operate solely on user-supplied text or local files. Never prompt for, read, log, or echo brokerage passwords, session cookies, wallet payment PINs, bank card numbers, or personal PII.
- **No external transmission**: Do not send portfolio holdings, fund codes, balances, or confirmation dates to any external API, webhook, or third-party server.
- **Anonymized outputs**: Always mask investor identifiers and remind users to redact sensitive account numbers before pasting data into chat.

## Sources and related skills

- **Upstream source**: [Hithink-Tech-Org/ThsFund-Skill](https://github.com/Hithink-Tech-Org/ThsFund-Skill) (pinned revision `1492d0c6405b0d9f2ff5a0137e6eef9fc9ea507b`), MIT License (`LICENSE` retained in this skill directory).
- **Scope notice**: Created as a focused read-only subset limited to holding-period and `<7-day 1.5%` redemption-fee checks per issue [#3112](https://github.com/sickn33/agentic-awesome-skills/issues/3112), omitting all live order execution and wallet access.
