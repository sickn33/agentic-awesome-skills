---
name: "ldraw-connectors-and-snapping"
description: "Connector evidence and snapping: LDCad shadow-library connectors loaded through pyldraw3, discovering and previewing connector IDs and occupancy, snap and connectors commands, applying a snap to an MPD copy."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/connectors-and-snapping/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Connectors and snapping

## When to Use

Connector evidence and snapping: LDCad shadow-library connectors loaded through pyldraw3, discovering and previewing connector IDs and occupancy, snap and connectors commands, applying a snap to an MPD copy, interpreting collisions, and measured wheel assemblies. Use when a placement needs a connector that on, under or join do not cover, or when diagnosing why parts do or do not connect.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/connectors-and-snapping/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/connectors-and-snapping). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use a new output path or a working copy. Confirm the exact target before replacing a file, recomputing a bundle or finalizing in place.

The toolkit loads the supplied LDCad shadow connectors (`data/offLibShadow/`) automatically. Inspect connector IDs and occupancy, search checked placements, move a whole submodel through one of its leaf connectors, apply a pose to an MPD copy, and store snaps in plans (`snap` placements: [write-plans](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md)). Reviewed Technic ports replace raw mechanical inferences for Technic interfaces ([ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md)).

**Where connectors come from.** `./ldraw-agent part CODE --full` gives each connector's `source`: `ldcad_shadow` (the shadow library), `ldcad_inline` (metadata inside the part file) or `primitive` (inferred from the stud and socket primitives in the geometry). The shadow adds what the primitives miss: with `--no-shadow`, `3001` keeps its 8 studs and 11 sockets, but `87087` loses its bottom socket and its pin hole. The LDCad shadow guide and meta reference (`docs/LDCad-Shadow-library.pdf`, `docs/LDCad-metas.pdf`) and `docs/pyldraw3-README.md` describe metadata loading, profiles, source precedence, contacts and snapping.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Configuration and coverage · Discover and preview · Apply to an MPD copy
