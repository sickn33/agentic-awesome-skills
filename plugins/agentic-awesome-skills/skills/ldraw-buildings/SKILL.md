---
name: "ldraw-buildings"
description: "Builds buildings and streetscapes: the Copper Lane parameterized bookshop and house (storeys, roofs, reusable windows, doors, awnings, generate.py with includes) and its visual review."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Buildings

## When to Use

Builds buildings and streetscapes: the Copper Lane parameterized bookshop and house (storeys, roofs, reusable windows, doors, awnings, generate.py with includes) and its visual review, plus how to study a complex real model such as the 10270 Bookshop with the study command before reusing its modules. Use when the subject is a house, shop, modular building, street or interior.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/buildings/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/buildings). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build houses, shops, modular buildings, streets and interiors: plan massing and storeys, compose floors and roofs as anchored modules, give façades a focal feature, and learn from a complex real model without inheriting its defects. Shared design principles (including the architecture checklist) are in [design-models](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/SKILL.md); anchors, includes and generators in [write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md).

## Plan the building

- Record massing, storey heights, entrance hierarchy, roof shapes, recessed glazing, supported projections and the street/landscape relationship. Keep quieter walls beside focal details.
- Start with the street/base, then separate each floor, façade detail, roof, interior and landscaping into modules. Keep the main section short enough to read in one screen.
- Reserve openings (window bays, doors, dormers) before adding fittings, and remove conflicting core geometry first.
- `design details` exports editable architectural fittings.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Copper Lane: a parameterized streetscape · Learn from a complex real model: the 10270 Bookshop · Source docs
