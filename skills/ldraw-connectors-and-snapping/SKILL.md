---
name: "ldraw-connectors-and-snapping"
description: "Connector evidence and snapping: LDCad shadow-library connectors loaded through pyldraw3, discovering and previewing connector IDs and occupancy, snap and connectors commands, applying a snap to an MPD copy."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/connectors-and-snapping/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Connectors and snapping

## When to Use

Connector evidence and snapping: LDCad shadow-library connectors loaded through pyldraw3, discovering and previewing connector IDs and occupancy, snap and connectors commands, applying a snap to an MPD copy, interpreting collisions, and measured wheel assemblies. Use when a placement needs a connector that on, under or join do not cover, or when diagnosing why parts do or do not connect.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/connectors-and-snapping/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/connectors-and-snapping). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Inspect connector evidence on placed parts and move a part or whole submodel onto a real connector when `on`, `under` and `join` do not cover the interface (hinges, clips, wheels, bars). The toolkit loads the LDCad shadow library in `data/offLibShadow/` automatically through pyldraw3. In a plan, the same search is the `snap` position mode ([write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md)).

## Configuration and coverage

```sh
./ldraw-agent doctor
./ldraw-agent part 3001 --limit 40
./ldraw-agent --no-shadow part 3001
./ldraw-agent --shadow ./data/offLibShadow --shadow ./my-shadow part 3001
```

- Default shadows: `LDRAW_SHADOW` (platform path separator) if set, else `data/offLibShadow/`. Repeated `--shadow` replaces the defaults in order (later sources can clear or replace features); `--no-shadow` or Python `get_parts(shadows=[])` disables them. Directories, ZIPs and CSLs work; a missing path fails. `doctor.shadow_sources` lists the selection.
- `connection_metadata` (on `part` and each inspected instance) reports coverage, sources, record counts and parse diagnostics. `complete` means metadata was consumed without gaps, **not** that every physical connection is modelled; `partial` and `none` mark weaker evidence.
- Reviewed Technic ports (`technic:`) replace raw inferences for Technic structures ([ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md)).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Discover and preview · Apply to an MPD copy · Collision interpretation
