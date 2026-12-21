---
name: lightning-architecture-review
description: Review Bitcoin Lightning Network protocol designs, compare channel factory approaches, and analyze Layer 2 scaling tradeoffs. Covers trust models, on-chain footprint, consensus requirements, HTLC/PTLC compatibility, liveness, and watchtower support.
risk: safe
source: community
date_added: '2026-03-03'
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/bfa3bb724cfef16e1e07632fee525055057f576d/skills/lightning-architecture-review/SKILL.md"
license_attribution: "Source lead: 8144225309/superscalar-mcp. Verify the exact source revision and terms for this guide. The project license alone does not establish a match."
---

# Lightning Architecture Review

## When to Use

Review a proposed Lightning channel-factory architecture against its stated safety and liveness assumptions.

## Workflow

1. Pin the protocol revision and identify funding ownership, participants, signing rounds and the exit contract.
2. Trace the happy path and three fault cases: an offline participant, a disputed update, and simultaneous exits. For each, identify who can act, what signed transaction is available, required deadlines and what happens if a transaction misses confirmation.
3. Compare custody, trust, online requirements and worst-case on-chain space under identical assumptions. Distinguish claims in the implementation from claims in related proposals.
4. Deliver a risk register with evidence, failure scenarios and open questions. Flag unknown consensus assumptions and missing tests. Keep the review read-only.

## Example

For a proposed four-party factory, trace a disputed update with one inactive participant and list the transactions participants can already broadcast.

## Limitations

This workflow requires evidence for the system under review. Mark observations that remain unverified.

Protocol reference: [SuperScalar source](https://github.com/8144225309/SuperScalar).
