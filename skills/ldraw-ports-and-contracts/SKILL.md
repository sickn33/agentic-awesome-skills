---
name: "ldraw-ports-and-contracts"
description: "Define mechanical interfaces for Technic modules and verify their joint contracts during assembly."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Technic ports and contracts

## When to Use

Reference for measured Technic interfaces: naming intended connections, measured ports and real lengths, checking mechanisms in the built pose, joint and restraint contracts, the automatic Technic checks, and a by-role table of the most used Technic parts with their hole, grip and shaft ports. Use when looking up a Technic part's ports, writing a section's structure or mechanism contract, or interpreting a technic.* diagnostic in depth.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use a new output path or a working copy. Confirm the exact target before replacing a file, recomputing a bundle or finalizing in place.

Reference for measured Technic interfaces: where ports come from, how seating is judged, how to write `structure` and `mechanism` contracts, what the automatic checks cover and where they stop, and the ports of the parts official sets use most. How to place by port and the check-code fixes are in the parent [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md) skill.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Structure contracts (inline, named) · Where ports come from · Seating rules
