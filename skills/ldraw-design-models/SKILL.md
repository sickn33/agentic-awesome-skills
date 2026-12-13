---
name: "ldraw-design-models"
description: "Designs recognizable, varied models from a brief: silhouette and defining parts first, dedicated parts over substitutes, build from the inside out, then revise from the renders."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Design models

## When to Use

Designs recognizable, varied models from a brief: silhouette and defining parts first, dedicated parts over substitutes, build from the inside out, then revise from the renders. Covers architecture, vehicles, spacecraft, animals, objects and interiors, with subject-specific subskills, plus the mandatory silhouette pass for every vehicle: inspect the outline (ldraw-xray render and mosaic, stud map) and round blocky straight-edged bricks with SNOT curves (curved-top bricks on brackets, triple-curved wedges, curved slopes on side studs, inverted curves) where the subject is rounded. Use when planning what a model should look like and how its masses, palette and modules are laid out, before writing the plan.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Decide what a model should look like before writing the plan: its silhouette, masses, functions, palette and focal detail, and which construction lessons to adapt. This skill holds the design principles shared by every subject; the subskills add subject-specific layout, parts and references. How to research lessons and parts: [find-constructions-and-parts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md).

## Start from the brief

State, for the requested subject and viewing scale:

- the distinguishing **silhouette** and **major masses**;
- the **required functions** (opening doors, steering, folding wings…);
- the **palette roles** (body, trim, frame, glass, lamps…);
- the **primary detail** that makes it recognizable.

Resolve those choices before adding repeated surface decoration. **Part count is not quality.**

## Construction defaults

- Default to SNOT construction for new models: plan the core and visible surfaces around inspected sideways connections ([snot-construction](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/snot-construction/SKILL.md)).
- Combine conventional studs-up System, Technic ([technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md)) and flexible techniques ([flexible-parts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/flexible-parts/SKILL.md)) where form, structure or function needs them.
- Follow an explicit user construction preference when supplied. The SNOT default chooses an attachment approach; it does not prescribe a silhouette or a template.
- Retrieve construction lessons and examples **before** choosing individual pieces. Use part lookup only for specific details, variants, substitutes or dimensions; do not design by piece-by-piece search, and never inspect raw `.dat` files.
- Search by role, compare different constructions and inspect actual part dimensions. Use one example for a specific lesson; do not inherit its complete proportions or palette.
- Dedicated parts are useful when they fit the brief; brick-built alternatives when they do not. Review shape, support and interfaces together.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Axes and datums · Soften blocky vehicle silhouettes (mandatory) · Architecture
