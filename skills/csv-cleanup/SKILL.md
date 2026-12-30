---
name: csv-cleanup
description: "Use when you need to parse and clean CSV rows, account for duplicates, and check counts and totals in the saved output."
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
# Clean and reconcile CSV data

Use when cleaning, normalizing, deduplicating, or combining CSV rows.

1. Read the input with a CSV parser that handles its delimiter, quoting, and embedded line breaks.
2. Identify the columns to change and any key used to match rows. Keep identifiers such as “00123” as text.
3. Apply the requested transformations. Resolve duplicate candidates from their fields; keep ambiguous cases available for review instead of choosing an arbitrary survivor.
4. Compare input and output row counts, distinct keys, and important totals. Account for each removed or combined row.
5. Save the requested output and reopen it with the parser.

Report what changed and any unresolved rows. A CSV contains values and text; it does not preserve workbook formulas, sheets, or formatting.

Example: trim spaces in customer IDs, but do not remove their leading zeroes. If two rows then share an ID with different addresses, report the collision.

If parsing fails, identify the row and quoting or delimiter problem, repair the smallest affected portion, and rerun the count checks.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `clarity-20261121`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
