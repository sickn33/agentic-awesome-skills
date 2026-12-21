---
name: lightning-channel-factories
description: Technical reference on Lightning Network channel factories, multi-party channels, LSP architectures, and Bitcoin Layer 2 scaling without soft forks. Covers Decker-Wattenhofer, timeout trees, MuSig2 key aggregation, HTLC/PTLC forwarding, and watchtower breach detection.
risk: safe
source: community
date_added: '2026-03-03'
license: NOASSERTION
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/bfa3bb724cfef16e1e07632fee525055057f576d/skills/lightning-channel-factories/SKILL.md"
license_attribution: "Source lead: 8144225309/superscalar-mcp. Verify the exact source revision and terms for this guide. The project license alone does not establish a match."
---

# Lightning Channel Factories

## When to Use

Compare Lightning channel-factory designs using their funding, signing, update and unilateral-exit behavior.

## Workflow

1. Identify the design revision and describe how the shared funding output, factory state and individual channels relate.
2. Draw a transaction dependency tree showing each parent, signer set, timelock and intended spender. Annotate the cooperative path and the unilateral path independently.
3. For a participant going offline or a disputed state, identify which previously signed paths remain available and what fees and chain space are required. State assumptions about confirmation and signer availability.
4. Compare designs using the same participant count, chain conditions and failure cases. Keep protocol descriptions separate from deployment and wallet operations.

## Example

Compare two designs with eight participants. Diagram each unilateral exit and record the required confirmations and maximum on-chain transactions.

## Limitations

This workflow requires evidence for the system under review. Mark observations that remain unverified.

Protocol reference: [SuperScalar source](https://github.com/8144225309/SuperScalar).
