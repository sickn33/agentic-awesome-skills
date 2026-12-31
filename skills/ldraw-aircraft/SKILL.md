---
name: "ldraw-aircraft"
description: "Builds aircraft in any style: brief and datums, choosing a style, airframe topology (fuselage, wings, tail), moving features such as hinged surfaces, doors and gear, build order with the mandatory silhouette pass."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Aircraft

## When to Use

Builds aircraft in any style: brief and datums, choosing a style, airframe topology (fuselage, wings, tail), moving features such as hinged surfaces, doors and gear, build order with the mandatory silhouette pass (round blocky fuselage, nose, nacelle and wing edges with SNOT curves) and review, using the aircraft family of reviewed real-set studies (examples --family aircraft). Use when the subject is a plane, jet, airliner, glider or other aircraft.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/aircraft). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build aircraft in any of six construction styles from reviewed real-set lessons: eight sets reviewed into the `aircraft` family, as seven whole-aircraft studies (proportions and module layout) and twenty-one detail packages (build pages and inspection boards). Retrieve them by role and open the package `GUIDE.md` before copying anything. The general method is in [design-models](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/SKILL.md); the silhouette pass is mandatory ([vehicles](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md)).

```sh
./ldraw-agent examples --family aircraft                     # whole-aircraft studies
./ldraw-agent examples --family aircraft --details 'wing'    # detail packages
./ldraw-agent knowledge search 'retracting nose gear' --family aircraft
./ldraw-agent knowledge show aircraft:7893-jet-nacelle
```

Default retrieval returns reusable `construction` packages. Whole-aircraft studies whose sources keep LDCad strings, LSynth segments, skewed parts or unclassified embedded parts are `inspiration` (`--scope inspiration`): read them for proportions and module split, then rebuild the technique with detail packages and your own interfaces.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Brief and datums · Choose a style · Airframe roles
