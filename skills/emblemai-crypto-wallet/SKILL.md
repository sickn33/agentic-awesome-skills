---
name: emblemai-crypto-wallet
description: Inspect balances and portfolio holdings through a verified read-only EmblemAI tool or public chain explorer.
risk: critical
source: "EmblemCompany/Agent-skills (MIT)"
date_added: "2026-03-06"
license: MIT
license_source: "https://github.com/sickn33/agentic-awesome-skills/pull/210"
---

# EmblemAI Crypto Wallet

## When to Use

Use to inspect a wallet's holdings, check balance discrepancies, or decide which public chain data to verify.

## Workflow

1. Confirm the network, public wallet address and asset contract when applicable. Ask only for the public identifier. Check the address and network with the user before querying.
2. Inspect the configured EmblemAI integration and its current tool schema. Use a balance or portfolio operation only if its read-only scope is explicit. When no such tool is available, use the appropriate public chain explorer for the provided address.
3. Record network, asset identifier, quantity, data source, and observation time or block. Distinguish tokens with the same symbol by contract. If provider and explorer disagree, compare chain, block, token decimals and pending state before drawing a conclusion.
4. Report missing networks and stale observations separately. Keep sends, swaps, staking and approvals outside this workflow.

## Example

For a balance that differs between a wallet dashboard and a public explorer, verify the chain and the exact asset contract, then compare the latest confirmed balance with the dashboard's specific observation time.

## Limitations

This skill does not require seed phrases, private keys or wallet passwords. Use public identifiers privately where possible. If the configured account or tool cannot be verified, report the limitation and use a public source where appropriate.

The older Agent Hustle API routes are no longer used here. Current provider integration documentation is at https://emblemvault.ai/docs/mcp.
