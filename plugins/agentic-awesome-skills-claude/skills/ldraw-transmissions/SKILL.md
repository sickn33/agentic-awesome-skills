---
name: "ldraw-transmissions"
description: "Design and check a Technic gear train, including shaft spacing, ratios and support for worm drives."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Technic transmissions

## When to Use

Technic transmission patterns: parallel gear trains, bevel trains and winches, worm-driven adjustment, differentials, Cardan shafts (U-joints), selectors and driving rings, with worked references (worm-drive support module, differential in an axle frame, 42075 differential rear axle mounted tilted). Use when transmitting or turning drive, building a gearbox, differential, winch or worm drive.

## Limitations

Adapted 2026-12-31 and edited 2027-01-01 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Choose and build a drive path: parallel gears, bevel corners and winches, worm adjustment, differentials, Cardan shafts and selector gearboxes. Port placement, mesh distances and the `technic.*` checks are in the parent [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md) skill. Start from the `technic-gear-pair` (8:24, 40 LDU apart) or `technic-worm-drive` recipe in [write-plans](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md).

Measurements below describe the studied arrangements (W16, Defender, Chiron, Mustang) in LDU: starting evidence, not universal constants or new checks.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Parallel gear trains · Bevel trains and winches · Worm-driven adjustment
