---
name: "ldraw-buildings"
description: "Builds buildings and streetscapes: the Copper Lane parameterized bookshop and house (storeys, roofs, reusable windows, doors, awnings, generate.py with includes) and its visual review."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Buildings

## When to Use

Builds buildings and streetscapes: the Copper Lane parameterized bookshop and house (storeys, roofs, reusable windows, doors, awnings, generate.py with includes) and its visual review, plus how to study a complex real model such as the 10270 Bookshop with the study command before reusing its modules. Use when the subject is a house, shop, modular building, street or interior.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/buildings). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build houses, shops, modular buildings and streets as storeys, roofs and reusable details composed with anchors and includes, from a generator that emits ordinary plans. Worked example: the original Copper Lane streetscape. This skill also shows how to study a large real building model (the 10270 Bookshop) without inheriting its source problems. Composition at detail/module/scene scale is in [write-plans](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md); general design in [design-models](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/SKILL.md).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Architecture brief · Worked example: Copper Lane · Learn from a complex real model: the 10270 Bookshop
