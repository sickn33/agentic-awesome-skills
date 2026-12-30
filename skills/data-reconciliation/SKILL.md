---
name: data-reconciliation
description: "Use when you need to match two lists and account for exact, normalized, ambiguous, duplicate, and unmatched records."
category: agent-tooling
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["documents", "blackice", "agent-discipline"]
---
# Reconcile two lists

Use when matching two tables, rosters, or exports and locating duplicates or differences.

1. Read both inputs and check their row counts, key formats, and key uniqueness.
2. Match on a stable shared ID where possible. Normalize known formatting differences such as spaces or case and show one example.
3. Separate exact matches, normalized matches, ambiguous candidates, and unmatched rows.
4. Use secondary fields to resolve a collision only when those fields distinguish the records.
5. Account for every input row on both sides, including duplicates and unmatched rows.

Deliver the matched records and exceptions in the requested format, with the matching rule and counts. For partial exports, state which input is incomplete.

Example: two “Sam Lee” records share a name but have different email addresses. Keep them distinct unless another identifier connects them. If the key is insufficient, identify the additional field that would resolve the ambiguity and finish the reliable matches.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
