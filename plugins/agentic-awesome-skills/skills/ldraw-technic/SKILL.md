---
name: "ldraw-technic"
description: "Builds Technic models (beams, liftarms, pins, axles, gears, wheels) by naming ports: frame first, then shafts, gears and links, wheels, cladding."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Technic

## When to Use

Builds Technic models (beams, liftarms, pins, axles, gears, wheels) by naming ports: frame first, then shafts, gears and links, wheels, cladding. Covers technic parts, technic gears, part ports (hole-N, grip-N, shaft), on {to, hole, pin, side}, join {to, holes, side, pins}, the technic.* build checks, mechanism contracts and good mechanical practice. Use when a brief involves beams, pins, axles, gears, chassis or any mechanism; this replaces the SNOT default for Technic briefs.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use local knowledge search or explicitly choose `--engine fts` for discovery. The default Jev engine may send queries off-device and incur charges. Use it only with approval for the data and budget. Never print the API key.

Technic parts join through pins and axles in holes. Name the ports; the tool turns and positions each part, inserts pins for you and checks the result the way a Technic builder would. Everything is checked in the built pose; nothing is animated. Use this skill instead of the SNOT default for any brief with beams, pins, axles, gears or mechanisms. Plan basics are in [write-plans](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Work in this order · Find parts and ports · Place parts by their ports
