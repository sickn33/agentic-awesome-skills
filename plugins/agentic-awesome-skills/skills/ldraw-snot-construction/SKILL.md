---
name: "ldraw-snot-construction"
description: "Builds sideways (SNOT, studs not on top), the default construction for new models: choose a support with side studs (87087, 30414, 52107, 67329, 99780, 4070, brackets, clips), seat parts."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# SNOT construction

## When to Use

Builds sideways (SNOT, studs not on top), the default construction for new models: choose a support with side studs (87087, 30414, 52107, 67329, 99780, 4070, brackets, clips), seat parts and whole upright-built panel modules on its studs with on {to, face, stud, socket, socket_at, roll}, hang parts underneath with under, round off blocky edges with curved parts on side studs (naming the socket of curved slopes), and cover exposed side studs. Includes the SNOT interface table of 43 parts with stud faces and indices, and the parrot head worked reference. Use when a surface must face outward, when building hull or body skins, or when fixing appearance.exposed_side_studs.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

SNOT (studs not on top) is ldraw-nova's default construction. A part with studs on its side carries plates, tiles or whole panels that face outward. You choose the support, the stud and the part; the tool computes the rotation and position. Plan fields are in [write-plans](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

1. Choose a support with side studs · 2. Seat parts on its studs · 3. Build surfaces as modules
