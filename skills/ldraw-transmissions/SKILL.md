---
name: "ldraw-transmissions"
description: "Design and check a Technic gear train, including shaft spacing, ratios and support for worm drives."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Technic transmissions

## When to Use

Technic transmission patterns: parallel gear trains, bevel trains and winches, worm-driven adjustment, differentials, Cardan shafts (U-joints), selectors and driving rings, with worked references (worm-drive support module, differential in an axle frame, 42075 differential rear axle mounted tilted). Use when transmitting or turning drive, building a gearbox, differential, winch or worm drive.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/transmissions). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Choose and build a drive path: parallel gears, bevel corners and winches, worm adjustment, differentials, Cardan shafts and selector gearboxes. Port placement, mesh distances and the `technic.*` checks are in the parent [technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md) skill. The measurements here come from real sets (W16, Defender, Chiron, Mustang studies in `examples/technic-studies/README.md`): they are starting evidence for construction, not universal constants or Nova checks.

Start from a checked recipe when one fits: `technic-gear-pair`, `technic-bevel-corner`, `technic-worm-drive` in `examples/recipes/` ([write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md)).

## Parallel gear trains

The W16 has three meshes: input 20T to central-crank 12T, then central 24T to each of two lower-crank 24T gears. The first pair uses double-bevel parts on **parallel shafts**: the part name alone does not determine the arrangement.

| Pair in `42083 - engine.ldr` | Centres in section coordinates | Plane | Spacing |
| --- | --- | --- | ---: |
| Input `83` to central `82` | (0,90,-40) to (0,50,-40) | Z=-40 | 40 |
| Central `68` to lower `84/16` | (0,50,200) to (-36,98,200) | Z=200 | 60 |
| Central `68` to lower `85/16` | (0,50,200) to (36,98,200) | Z=200 | 60 |

- The lower gears are 72 LDU apart, so they are not another 24T/24T mesh. Offsets of 36 and 48 LDU give the 60 LDU centre distance: a useful nonrectangular shaft arrangement. Keep the real support locations when adapting it.
- Pitch radius `1.25 * tooth_count` LDU is a shortlist calculation for the reviewed profiles. Then inspect the actual gear type, tooth plane, thickness, bushes and support stack. Do not apply it to every bevel, worm, rack or turntable.
- Before quoting a ratio, state axis conventions: raw discovery reports can reverse local axes and list gears in another order. About common +Z axes the W16 increments are -5/3 (input to central) and -1 (central to each lower).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Bevel trains and winches · Worm-driven adjustment · Differentials
