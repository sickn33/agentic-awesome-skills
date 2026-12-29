---
name: txguard
description: Pre-execution Web3 transaction safety firewall, token/contract risk auditor, and EIP-7702/ERC-4337 call simulator for AI agents across 12 EVM chains plus Solana (MCP, A2A, x402 v2).
category: blockchain
technologies: [EVM, Solana, MCP, A2A, x402]
risk: critical
source: https://github.com/idioma/txguard
source_repo: idioma/txguard
source_type: official
upstream_commit: f2fe4d15f4e62204d05155e0f468057025c3a4c6
date_added: "2026-12-29"
author: idioma
tags: [crypto, defi, security, evm, solana, mcp, a2a, x402, honeypot-detector, transaction-firewall]
license: MIT
license_source: https://github.com/idioma/txguard/blob/f2fe4d15f4e62204d05155e0f468057025c3a4c6/LICENSE
---

# TxGuard — Pre-Execution Web3 Transaction Safety Firewall

## Overview

TxGuard (https://github.com/idioma/txguard, hosted at https://txguard.aiutino-sfida.workers.dev) simulates the exact unsigned EVM transaction on live chain state before an agent signs it, returning ALLOW / WARN / BLOCK with reasons. It covers EVM transactions, EIP-7702 authorizations, ERC-4337 UserOps, tokens, approvals, swaps, and honeypot/tax detection across 12 EVM chains plus Solana. No account and no API key are required for free checks; paid x402 v2 forensic reports settle on Base USDC ($0.005–$1.00).

Exposed as MCP (Streamable HTTP at `https://txguard.aiutino-sfida.workers.dev/mcp`, 13 MCP tools), A2A JSON-RPC (`POST /a2a`, Agent Card at `/.well-known/agent-card.json`), and raw REST endpoints (`POST /v1/verdict`, `POST /v1/preflight`, `POST /v1/typed-data-check`, `POST /v1/guard`, `POST /v1/batch-guard`, `POST /v1/typed-data-report`, `POST /v1/guard-report`, `POST /v1/batch-guard-report`, `POST /v1/x402-report`, `POST /v1/address-check`, `POST /v1/token-check`, `POST /v1/token-verdict`, `POST /v1/batch-token-verdict`, `POST /v1/wallet-audit`, `POST /v1/safe-swap`, `POST /v1/pump-check`, `POST /v1/address-screen`).

## When to Use

- The user asks whether an unsigned EVM or Solana transaction is safe to sign.
- The user wants a pre-sign honeypot, hidden sell tax, unlimited approval, or drainer simulation on 12 EVM chains plus Solana.
- The user wants to audit an EIP-712 typed-data signature (Permit, Permit2, Seaport, SafeTx, EIP-3009) before signing.
- Do not use it to execute, broadcast, or settle transactions — TxGuard only simulates, audits, and returns unsigned reports.

## Prerequisites

- Outbound HTTPS to `https://txguard.aiutino-sfida.workers.dev` (or a self-hosted instance).
- For free endpoints: no account, no API key, no credentials.
- For paid x402 v2 forensic reports: Base USDC on `eip155:8453` (payments settle only after successful computation; never charged on failure). Get explicit user approval before making any paid call; disclose the cost range ($0.005–$1.00 per call) first.
- No private key or seed phrase is ever requested by this skill.

## How It Works

### 1. Establish the inputs

Get the unsigned transaction payload (chain, `from`, `to`, `data`, `value`) or token address to audit. For EIP-712 checks, supply the typed data and domain separator. Confirm the user wants a pre-sign safety check before calling any endpoint.

### 2. Perform the task

- Free simulation: call `POST /v1/verdict` with `{ chain, from, to, data, value }` to get `ALLOW` / `WARN` / `BLOCK` with reason codes and an EIP-191 signed `attestation`.
- EIP-7702 authorizations: include the full `authorizationList` (preserve every original authorization object and field, including chainId, address and nonce) in the transaction payload; omitting entries causes the check to fail.
- Honeypot / tax screen: call `POST /v1/token-check` (free) or `POST /v1/pump-check` ($0.005 x402) with `{ chain, token }` to measure buy/sell round-trip loss and exit liquidity (simulation-based, not blacklisted).
- Signature firewall: call `POST /v1/typed-data-check` for Permit/Permit2/Seaport/SafeTx/EIP-3009 signatures.
- Policy guard: call `POST /v1/guard` with a preset (`strict`, `balanced`, `defi-trader`) or custom policy.
- Paid forensic reports: call `POST /v1/preflight`, `POST /v1/token-verdict`, `POST /v1/guard-report`, `POST /v1/batch-guard-report`, `POST /v1/typed-data-report`, `POST /v1/batch-guard-report`, `POST /v1/x402-report` (charged after successful computation).
- MCP clients connect to `https://txguard.aiutino-sfida.workers.dev/mcp`; A2A clients use `POST /a2a` with the Agent Card at `/.well-known/agent-card.json`.

### 3. Verify the result

Read the `verdict`, `reason` codes, `riskScore` (0–100), `riskLevel` (LOW/MEDIUM/HIGH/CRITICAL), and `recommendedAction`. Use the response's `riskLevel` as the authoritative risk label; on `BLOCK`, do not sign — explain why and recommend remediation (for example `approve(0)` revoke calldata from `POST /v1/wallet-audit`). Every paid report carries an EIP-191 signed attestation; verify it at `https://txguard.aiutino-sfida.workers.dev/verify` or with `verify-attest.mjs` from the repo.

## Examples

User request: "Is this ETH→USDC swap on Base safe to sign?"
Inputs: `{"chain":"base","from":"0xSigner","to":"0xRouter","data":"0x...","value":"0"}`
Expected result: `{"verdict":"ALLOW","riskScore":12,"riskLevel":"LOW","recommendedAction":"PROCEED","attestation":"0x..."}`

User request: "Audit this SPL token on Solana for honeypot risk."
Inputs: `{"chain":"solana","token":"<mint>"}` — use the mint address and verify its decimals. Keep transaction fields out of this token check. Returns a token verdict covering mint/freeze authority, Token-2022 extensions, buy+sell-back round-trip loss, and exit liquidity.

## Limitations

- Simulation reflects current chain state; state can change before inclusion.
- Free endpoints return verdicts only; paid forensic reports cost Base USDC per call.
- Does not sign, broadcast, or execute any transaction. Never requests private keys.
- Solana token checks are quote-based (Jupiter buy/sell-back); nothing is signed on Solana either.
- Paid x402 v2 endpoints require Base USDC settlement and are optional; free checks remain available without payment.

## Safety and side effects

- Read-only simulation and auditing: no state changes, no signing, no broadcasting.
- Inputs (addresses, calldata, token mints, signatures) are sent to the TxGuard MCP/REST service for processing. Paid calls spend Base USDC credits on the user's account via x402 v2 on Base.
- Never ask for, accept, or store a private key or seed phrase. Never sign or send transactions from this skill.
- Do not buy x402 credit passes or USDC for the user.
- Attestation signer: `0xf28447Bc4609Bf319B5aFA9468C5Bd9EcC1f8A25` (EIP-191), not the payment wallet.

## Sources and related skills

- Upstream repository: https://github.com/idioma/txguard
- Hosted service: https://txguard.aiutino-sfida.workers.dev
- MCP endpoint: https://txguard.aiutino-sfida.workers.dev/mcp
- A2A Agent Card: https://txguard.aiutino-sfida.workers.dev/.well-known/agent-card.json
- Skill install: `npx skills add idioma/txguard`
- Related skill: `swaprail` (non-custodial DEX swap router; companion service)
- Upstream license: MIT, retained at https://github.com/idioma/txguard/blob/f2fe4d15f4e62204d05155e0f468057025c3a4c6/LICENSE
