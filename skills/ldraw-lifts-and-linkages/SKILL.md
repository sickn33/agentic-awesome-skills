---
name: "ldraw-lifts-and-linkages"
description: "Technic lifts, links and indexed controls: orientation-preserving (parallelogram) lifts, paddles, pawls and indexing, and the surroundings a mechanism needs. Use when building a lifting arm, linkage, lever, ratchet or indexed control."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Technic lifts, links and indexed controls

## When to Use

Technic lifts, links and indexed controls: orientation-preserving (parallelogram) lifts, paddles, pawls and indexing, and the surroundings a mechanism needs. Use when building a lifting arm, linkage, lever, ratchet or indexed control.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/lifts-and-linkages). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build platforms, loaders, service hatches and control details from linkages: an orientation-preserving (parallelogram) lift, paddles and pawls, and the surroundings a mechanism needs. Source case: the Chiron studies in `examples/technic-studies/`. Port placement and checks are in the parent [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md) skill.

## Orientation-preserving lift

The Chiron wing study is a parallelogram: two fixed pivot axes, equal cranks, and a strut carrying the wing between the crank pins. The four sides are nominally **40 LDU in the linkage's YZ plane**, with revolute axes along X. The payload keeps its orientation as the arms rotate.

- **Measure in the motion plane.** One source check reports 72.111 LDU because its two points are also 60 LDU apart along X: that is not the crank radius. Measure from the axis in the motion plane before choosing beam lengths or moving a pivot.
- **It follows an arc.** At the source's 0.4-radian endpoint the platform moves about (0,-15.863,+0.984) LDU: it does not rise in a straight line. Design clearance for rise and sideways drift.
- Two rear rods of about 120 LDU close onto short links of about 40 LDU. Preserve those endpoint relationships and the assembly branch when changing a pose. Never stretch rods or flip the linkage across a toggle to fit a picture.
- The **upper pivot is assumed fixed** in the studied rig; the complete key-driven wing-tilt mechanism is not established. The clearance study (no crossings through 0.40 rad, crossings at 0.45) is source-specific, not a guaranteed range.

For a cargo platform: keep the linkage core, add a real frame that fixes both pivots, lateral support for a wider deck, and an accessible actuation interface. That is an adaptation needing its own build and review, not an exported recipe.

Declare the intended movement with a `mechanism` contract (`pivots`, `dof`) so `build` checks it in the built pose ([technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md)). A rectangle of single-pin joints folds: that is exactly what a lift wants and a frame does not.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
