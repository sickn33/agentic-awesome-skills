---
name: "ldraw-pivots-and-connections"
description: "Inspect brick connections and test candidate pivots with fixed-camera images at several angles."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/pivots-and-connections/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Pivots and connections

## When to Use

Finds rotation axes and checks connections: ldraw-xray axes (candidate point/direction from coaxial pins, axles and holes), board pivot (--point, --direction, --moving, --hardware, --angles, fixed shared camera), connections (contacts, connected groups, box-overlap candidates), and the recipe layers pose, axis, contacts, collisions and components, with their limits (Technic pin/axle mating not paired, boxes overestimate rotated parts, shadow library improves coverage). Use when showing how a part moves, locating a hinge axis, or checking whether parts touch, float or overlap.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/pivots-and-connections/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/pivots-and-connections). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Locate where a part could rotate, show it posed through a range of angles, and check which parts touch, which float and which may overlap. Commands: `axes`, `board pivot`, `connections`, plus the recipe layers `pose`, `axis`, `contacts`, `collisions` and `components`. Everything here is **evidence, not proof**: confirm visually before claiming a fit, a gap or a motion. Selectors and the JSON contract are in the root [ldraw-xray](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-xray/SKILL.md) skill.

## Find a rotation axis

```sh
ldraw-xray axes 8071.mpd --section '8071 - crane.ldr'
```

`axes` proposes rotation axes from coaxial connectors (pins, axles, holes), with `point` and `direction` ready to paste into `board pivot`. Coordinates are the section's own, in LDraw units, with −Y up. Axis records also include the axes transformed into each parent placement.

## Show the motion

```sh
ldraw-xray board pivot 8071.mpd --section '8071 - crane.ldr' --point 0 -100 30 --direction 0 1 0 \
  --moving '!ref:craneBase.ldr' --angles 0 45 90 --output out/pivot/
```

| Option | Meaning |
|---|---|
| `--point X Y Z` | a point on the axis, section coordinates (LDU) |
| `--direction X Y Z` | axis direction; nonzero |
| `--moving SEL` | the parts that rotate (quote the selector) |
| `--hardware SEL` | optional selector for the joint hardware |
| `--angles A ...` | pose angles in degrees, e.g. `0 45 90` |

- The board shows the neon-green axis marker, then each pose. Pivot boards share **one fixed camera**, so poses are comparable (other boards frame each view independently).
- More than 12 images need `--no-mosaic`.
- The parent is added automatically when unique; pass `--parent NAME` otherwise.
- Choose angles the mechanism can actually reach. A rendered pose does not establish clearance or allowable travel.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Check connections · Connection and motion layers (recipes) · Limits
