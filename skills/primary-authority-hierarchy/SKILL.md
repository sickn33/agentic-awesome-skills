---
name: primary-authority-hierarchy
description: "Rank competing sources of truth when reconstructing, auditing, integrating with, or verifying any existing system, rule set, or factual claim, separating descriptive compatibility truth from..."
category: testing
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["verification", "blackice", "agent-discipline"]
---
# Primary-Authority Hierarchy

Use when accuracy depends on matching an authoritative source or real-world behavior rather than a commentary or secondary interpretation.

## When to Use

- Reconstructing, auditing, integrating with, or verifying any existing system, rule set, or factual claim.
- Resolving conflicts where secondary summaries, third-party interpretations, or written rules exist alongside primary records or direct observed behavior.

Do NOT use for purely creative or greenfield design where no external authority exists.

## Principles

1. Match the authority hierarchy to the type of truth required:

   - **Descriptive or compatibility truth** (how an existing system, market, or tool actually behaves): (1) direct observed behavior and real-world outputs, (2) primary source artifacts or authoritative tests, (3) official written specifications or manuals, (4) secondary summaries and third-party commentary.
   - **Normative or binding truth** (what is legally, contractually, or safely permitted): (1) binding law, signed agreements, safety limits, or explicit user constraints, (2) official implementing guidance, (3) observed practice (non-compliant real-world examples are violations, not a new rule), (4) secondary commentary.

2. Convenience is not authority. The easiest-to-read summary or third-party guide is useful for fast orientation, never as final ground truth on load-bearing points when primary evidence is reachable.
3. Written specs drift in descriptive domains. Manuals and technical docs routinely contain errata or version lag; when multiple independent primary outputs consistently contradict a descriptive spec, follow the observed behavior and document the discrepancy.
4. Bound the escalation. Do not spend disproportionate effort auditing primary archives to re-verify trivial, uncontested basics; escalate up the hierarchy when a point is load-bearing, ambiguous, or contradicted by real cases.

## Method

1. Classify the question first: are you establishing **descriptive/compatibility** behavior or **normative/binding** compliance?
2. Inventory reachable authorities before building, drafting, or concluding: live behavior, real-world outputs, primary records, official documents, and secondary commentary.
3. Use secondary sources only to orient quickly, tagging borrowed rules as provisional until verified against a higher authority.
4. For every load-bearing claim or rule, verify against the highest reachable authority in the appropriate hierarchy:

   - In descriptive domains, if official docs and real outputs disagree, check multiple independent primary cases (when more than one exists) to separate a documentation error from an anomalous outlier.
   - If an official source is dead or gated, check archives, official mirrors, or sibling primary publications before falling back to secondary guesses.

5. Record which authority settled each load-bearing decision and surface any unresolved conflicts explicitly.

## Warning Signs

- Calling a third-party summary or reimplementation "decisive" while primary records or live outputs are reachable.
- Treating common non-compliant practice as overriding a binding legal, contractual, or safety rule.
- Applying a descriptive manual verbatim without checking it against real outputs from the target system.
- Abandoning an official source after a single dead link without checking archives or primary repositories.

## Example

An analyst is checking how an agency or platform handles a specific filing rule, with a popular third-party blog, an official handbook, and recent real filings available.

- Wrong: Copy the third-party blog as ground truth, or assume that because several public filings ignored a statutory disclosure, the statute no longer applies.
- Right: Use the blog to orient, check the binding statute for normative compliance, and check multiple real accepted filings for descriptive formatting quirks, documenting any handbook errata explicitly.
- Boundary: For universally settled basics with zero observed conflicts, do not burn hours auditing primary archives.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `primary-authority-hierarchy-20261228`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
