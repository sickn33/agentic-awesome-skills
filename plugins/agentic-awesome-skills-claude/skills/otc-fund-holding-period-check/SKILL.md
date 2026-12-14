---
name: otc-fund-holding-period-check
description: "Read-only holding-period and prospectus-based redemption-fee audit for China OTC mutual fund exports (no order execution or wallet access)."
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

Compare local lot dates with a supplied fee schedule. Treat percentages in examples as hypothetical.

This skill isolates only the read-only holding-period diagnostic workflow from [ThsFund-Skill](https://github.com/Hithink-Tech-Org/ThsFund-Skill). Order execution, wallet access, fund subscriptions/redemptions, and order cancellations are intentionally excluded.

## When to Use

- Compare confirmed lots for a specific fund and share class, without placing an order.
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

### 2. Check each lot against the supplied schedule

Use the effective prospectus for the share class, including exceptions, counting convention, applicable redemption confirmation date and lot selection method. If any are unknown, report only calendar differences and mark the fee unresolved. Reject reversed dates and flag incomplete transfers or prior redemptions.

Where the schedule uses elapsed calendar days, subtract the purchase confirmation date from the redemption confirmation date. Apply FIFO only if specified. Sort remaining units oldest first and split a partial redemption at lot boundaries. Never describe a threshold as a guaranteed fee-free trade date.

### 3. Report the calculation

Show dates, remaining units, elapsed days, source clause and applicable tier per lot. Separate estimates from confirmed fees.

## Examples

Suppose a supplied example schedule uses FIFO, elapsed calendar days and a 1.5% tier below seven days. For a hypothetical confirmation on December 13, 2026, a November 20 lot of 2,000 units is 23 days old and a December 9 lot of 1,000 is four days old. A 2,100-unit request reaches 100 units in the short tier. The rate for the older units remains unknown without the rest of the schedule.

## Limitations

- Submission dates alone cannot establish holding periods. This check provides no trading recommendation.

## Safety and side effects

- **Strict read-only scope**: No order submission, subscription, redemption, cancellation, or wallet-balance operations are included or permitted.
- **Account data boundaries**: Operate solely on user-supplied text or local files. Never prompt for, read, log, or echo brokerage passwords, session cookies, wallet payment PINs, bank card numbers, or personal PII.
- **No external transmission**: Do not send portfolio holdings, fund codes, balances, or confirmation dates to any external API, webhook, or third-party server.
- **Anonymized outputs**: Always mask investor identifiers and remind users to redact sensitive account numbers before pasting data into chat.

## Sources and related skills

- **Upstream source**: [Hithink-Tech-Org/ThsFund-Skill](https://github.com/Hithink-Tech-Org/ThsFund-Skill) (pinned revision `1492d0c6405b0d9f2ff5a0137e6eef9fc9ea507b`), MIT License (`LICENSE` retained in this skill directory).
- **Scope notice**: Created as a focused read-only subset limited to holding-period and `<7-day 1.5%` redemption-fee checks per issue [#3112](https://github.com/sickn33/agentic-awesome-skills/issues/3112), omitting all live order execution and wallet access.
