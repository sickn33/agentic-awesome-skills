---
name: lightning-architecture-review
description: Review Bitcoin Lightning Network protocol designs, compare channel factory approaches, and analyze Layer 2 scaling tradeoffs. Covers trust models, on-chain footprint, consensus requirements, HTLC/PTLC compatibility, liveness, and watchtower support.
risk: safe
source: community
date_added: '2026-03-03'
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/87b76a6084fa1f194041f2bf931451a248c8a662/LICENSE-CONTENT"
license_attribution: "Original AAS prose in the revised guide, PR #2843. Earlier material, software and supporting files are outside this declaration."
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
