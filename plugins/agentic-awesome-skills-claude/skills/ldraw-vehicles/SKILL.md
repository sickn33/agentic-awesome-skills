---
name: "ldraw-vehicles"
description: "Plan an LDraw vehicle around the wheelbase and body outline, then review the proportions and dedicated fittings."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Vehicles

## When to Use

Builds System vehicles (cars, trucks, vans, buses, boats, motorcycles) with SNOT bodywork: master layout (X across, -Z forward, Y=0 at the road), wheels first, scale and stance decisions, dedicated fittings (vehicle list, vehicle wheels, vehicle details, vehicle plan), inside-out build order, the mandatory silhouette pass that rounds blocky edges with SNOT curves, render-driven revision, plus the Ferrari F40 reference with five small body studies. Use when the subject is a car, truck, boat, motorcycle or other System vehicle (for a Technic chassis see the technic skill).

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/vehicles). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Design cars, trucks, buses, motorcycles and boats that read as their subject: a master layout around the wheels, dedicated parts, a chassis built from the inside out, design revisions from renders, and the **mandatory silhouette pass** that rounds blocky outlines with SNOT curves (it applies to aircraft and spacecraft too). The general method is in [design-models](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/SKILL.md); SNOT seats in [snot-construction](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/SKILL.md).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Start with a silhouette and the defining parts · Choose dedicated parts before building substitutes · Build from the inside out
