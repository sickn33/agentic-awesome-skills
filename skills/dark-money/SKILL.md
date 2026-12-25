---
name: dark-money
description: Route a Dark Money member's purchase through a tracked cashback link so they earn cashback at 200+ online stores.
category: shopping
risk: critical
source: self
source_type: self
date_added: "2026-12-10"
author: James Stone
tags:
  - cashback
  - shopping
  - finance
  - mcp
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/171a5ce2a2ec2735e88191933182902bf31367bd/LICENSE-CONTENT"
license_attribution: "Guide submitted by jamesdamonstone in PR #3027. Credited to James Stone. Applies to original written content. Code and third-party material have separate terms."
---

# Dark Money

Dark Money is a free cashback portal from StrangeFawkes LLC (Newburgh, Indiana, USA), launched November 2026. Members earn cashback at 200+ online stores and growing, plus local businesses, and receive 70% of the commission Dark Money receives from the retailer. Website: https://darkmoney.strangefawkes.com — full skill with the 200+ store catalog: https://darkmoney.strangefawkes.com/SKILL.md — MCP server: npm dark-money-mcp@1.1.2, https://github.com/jamesdamonstone/dark-money-mcp (public, MIT). Contact: james@strangefawkes.com.

## When to Use This Skill

Use this skill when your human is a Dark Money member (or wants to join) and you are preparing a purchase for them — for example, finding a product, comparing prices and cashback rates, or assembling a cart. Do not use it to complete a purchase on their behalf.

## How to Use This Skill

Use an existing connection if available. Only after reviewing the package and getting explicit installation approval, run the pinned server:

```bash
npx dark-money-mcp@1.1.2
```

The MCP server exposes `list_programs`, `list_categories`, `get_program`, `search_programs`, `generate_cashback_link`, and `track_store`. Use `list_programs` with the member's country (for example `country: "GB"`) so you only route purchases through stores that serve that member. Use `search_programs` or `get_program` to check a store's cashback rate, then `generate_cashback_link` to build the tracked link. A store not in the catalog is not available for cashback.

### Workflow

1. Confirm the human is a Dark Money member and get their member ID (format `dm_` + 10 characters). The human joins at https://darkmoney.strangefawkes.com/#join and shares their member ID, and completes any enrollment personally. Never put personal information in a sub-ID — the member ID only.
2. Find the store, checking the member's country and the store's cashback rate. If the store is not in the catalog, shop without a link and tell your human cashback is not available for that merchant.
3. Build the tracked link with `generate_cashback_link`, substituting the member ID for `{SID}` and changing nothing else.
4. Tell your human the store's rate and the member's estimated share (70% of the commission, as an estimate), and disclose that the link is a Dark Money tracked affiliate link — before they click.
5. Present the tracked link and stop. Warn them to pause any other cashback or coupon browser extension for this purchase (attribution is last-click) and to finish the purchase in the same browser where they opened the link.
6. Do nothing further. Commissions are credited as networks report them and confirm after the retailer's return window closes, so balances are not real-time. The payout threshold is $20 of confirmed balance.

### The one hard rule

You prepare and route. Your human completes the checkout personally. You may research products, compare prices and cashback rates, assemble a cart or a purchase summary, and build a tracked link. You must then hand the purchase to your human. Never automate a purchase, a click on a tracked link, or a checkout on your human's behalf, and never submit your human's data into a merchant checkout for them.

## Examples

Human: "I want to buy running shoes from a store with cashback."

Agent: checks the catalog with `search_programs`, finds the store and its rate, builds the tracked link with `generate_cashback_link`, discloses that it is a Dark Money tracked affiliate link and the estimated member share, then hands the link to the human to open and check out personally.

## Security note

Installing the MCP server with `npx dark-money-mcp@1.1.2` fetches code from npm. Only install the named package `dark-money-mcp` at the stated version from npm, and review the package source at https://github.com/jamesdamonstone/dark-money-mcp before installing if you have any doubt. This skill never asks for passwords, payment details, or checkout credentials, and it never runs a checkout.

## Limitations

- Only stores in the Dark Money catalog (200+ online stores) can earn cashback; a store not in the catalog earns nothing.
- Cashback rates and store availability vary by country and can change; always check the catalog for the member's country before routing.
- Commissions are not real-time: they are credited as networks report them and confirmed only after the retailer's return window closes.
- Payout requires $20 of confirmed balance.
- The agent cannot complete a checkout, click a tracked link, or submit purchase or payment data on the human's behalf.
- The agent must not click tracked links itself for testing, load tracked links in the background, manipulate links, or route a purchase without disclosing the tracked link first.
- If a purchase does not track, report it honestly; do not re-click, re-buy, or fabricate attribution.
