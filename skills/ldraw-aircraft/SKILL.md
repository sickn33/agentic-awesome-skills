---
name: "ldraw-aircraft"
description: "Builds aircraft in any style: brief and datums, choosing a style, airframe topology (fuselage, wings, tail), moving features such as hinged surfaces, doors and gear, build order with the mandatory silhouette pass."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/aircraft/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Aircraft

## When to Use

Builds aircraft in any style: brief and datums, choosing a style, airframe topology (fuselage, wings, tail), moving features such as hinged surfaces, doors and gear, build order with the mandatory silhouette pass (round blocky fuselage, nose, nacelle and wing edges with SNOT curves) and review, using the aircraft family of reviewed real-set studies (examples --family aircraft). Use when the subject is a plane, jet, airliner, glider or other aircraft.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/aircraft/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/aircraft). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build aircraft in any style (airliner, business jet, fighter, prop plane, biplane, floatplane, trainer) from the `aircraft` family: seven whole-aircraft studies from eight real sets showing proportions and module layout, and twenty-one detail packages with build pages and inspection boards. Shared design principles are in [design-models](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/SKILL.md). Retrieve lessons by role, then open the package `GUIDE.md` before copying anything:

```sh
./ldraw-agent examples --family aircraft                     # whole-aircraft studies
./ldraw-agent examples --family aircraft --details 'wing'    # detail packages
./ldraw-agent knowledge search 'retracting nose gear' --family aircraft
./ldraw-agent knowledge show aircraft:7893-jet-nacelle
```

Default retrieval returns reusable (`construction`) packages. Whole-aircraft studies whose sources keep LDCad strings, LSynth segments, skewed parts or unclassified embedded parts are `inspiration` (`--scope inspiration`): read them for proportions and module split, then rebuild the technique with detail packages and your own interfaces.

## Brief and datums

| Decision | Establish before placing parts |
|---|---|
| Type | Airliner, business jet, fighter, general-aviation prop plane, biplane, floatplane, trainer. The type fixes wing position (low, mid, high, biplane), engine count and placement, tail form (conventional, T-tail, twin fin) and gear (tricycle, taildragger, floats). |
| Scale | Minifigure cabin (one window per two studs, 4–6 wide), display (10226 is 59 studs span at about 1:30), Technic (studless or studded frame, no interior scale). |
| Pose and datum | X across, −Z forward, −Y up. Parked: Y=0 is the ground and the gear height is part of the brief. In-flight display: Y=0 is the nose floor and the stand is a separate module. |
| Moving features | None, propeller spin, retracting gear, hinged control surfaces, opening roof or doors, tilting wings. Each needs its own package precedent and its own check. |
| Style | One of the six styles below; mixing is normal (5892 is a Technic spine under a System skin with a SNOT nose). |

Source models do not share the Nova frame: 10226 and 5892 run the fuselage along X; 10159 and 8855 point the nose to +Z. Every package records its parent matrix. LeoCAD's `front` and `right` views are named for the model's axes, not the aircraft's: read the board captions before trusting a view.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Choose a style · Airframe roles and packages · Moving features
