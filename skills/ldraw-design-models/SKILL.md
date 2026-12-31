---
name: "ldraw-design-models"
description: "Designs recognizable, varied models from a brief: silhouette and defining parts first, dedicated parts over substitutes, build from the inside out, then revise from the renders."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Design models

## When to Use

Designs recognizable, varied models from a brief: silhouette and defining parts first, dedicated parts over substitutes, build from the inside out, then revise from the renders. Covers architecture, vehicles, spacecraft, animals, objects and interiors, with subject-specific subskills, plus the mandatory silhouette pass for every vehicle: inspect the outline (ldraw-xray render and mosaic, stud map) and round blocky straight-edged bricks with SNOT curves (curved-top bricks on brackets, triple-curved wedges, curved slopes on side studs, inverted curves) where the subject is rounded. Use when planning what a model should look like and how its masses, palette and modules are laid out, before writing the plan.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Decide what the model must look like before choosing pieces: the subject, its viewing scale, its distinguishing silhouette, major masses, required functions, palette roles and primary detail. Part count is not quality. This skill holds the design method shared by every subject; the subskills add what is specific to vehicles, spacecraft, aircraft, buildings, and animals and objects.

## Examples

```text
Subject: compact rally car (minifig scale, 6 studs wide)
Silhouette & masses: sloped nose, wheel arches, recessed cabin, rear spoiler
Palette roles: primary white body, secondary red stripes, dark bluish gray chassis
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Start from the brief · Subject notes · Vehicles must get the silhouette pass
