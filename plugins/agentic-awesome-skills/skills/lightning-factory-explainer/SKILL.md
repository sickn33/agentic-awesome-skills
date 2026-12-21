---
name: lightning-factory-explainer
description: Explain Bitcoin Lightning channel factories and the SuperScalar protocol — scalable Lightning onboarding using shared UTXOs, Decker-Wattenhofer trees, timeout-signature trees, MuSig2, and Taproot. No soft fork required.
risk: safe
source: community
date_added: '2026-03-03'
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/87b76a6084fa1f194041f2bf931451a248c8a662/LICENSE-CONTENT"
license_attribution: "Original AAS prose in the revised guide, PR #2843. Earlier material, software and supporting files are outside this declaration."
---

# Lightning Factory Explainer

## When to Use

Explain Lightning channel factories through shared funding, channel updates and exit paths.

## Workflow

1. Establish the reader's familiarity with Bitcoin outputs and ordinary Lightning channels. Define the common funding output and identify who needs to authorize each level of the arrangement.
2. Work through an example with three participants. Show how cooperative updates can change channel allocation off-chain while preserving the agreed escape paths.
3. Contrast a normal cooperative exit with the exit available when one participant disappears. Explain why the number of transactions and deadline assumptions matter during congestion.
4. For a named implementation such as SuperScalar, tie claims to its documented revision. Label simplified diagrams and distinguish implementation evidence from claims about the broader protocol family.

## Example

For a reader familiar with ordinary Lightning channels, draw the shared funding output, three channels and the path an offline peer leaves available.

## Limitations

This workflow requires evidence for the system under review. Mark observations that remain unverified.

Protocol reference: [SuperScalar source](https://github.com/8144225309/SuperScalar).
