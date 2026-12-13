---
name: "ldraw-find-constructions-and-parts"
description: "Research before and during planning: find construction lessons with knowledge search and knowledge show, browse reviewed real-set examples (examples --family, --details), inspect a reference's evidence and adapt its principle."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Find constructions and parts

## When to Use

Research before and during planning: find construction lessons with knowledge search and knowledge show, browse reviewed real-set examples (examples --family, --details), inspect a reference's evidence and adapt its principle, and answer specific part questions (search parts, part CODE, dimensions, SQL, regex, lexical and semantic ranking, categories) without reading library .dat files. Use when choosing how to build a role in the brief, looking up a part number or its studs, sockets and size, or checking whether a part exists.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/find-constructions-and-parts). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Research before and during planning: find the construction lesson for each role in the brief, inspect a reference's evidence before reusing it, and answer specific part questions (number, variant, size, studs) without reading library files. **Construction knowledge comes first**: brief → retrieve guidance and examples → adapt their principles → build → inspect → repair → deliver. Part search answers specific questions inside that loop; it is not a way to design piece by piece.

**Never read, search or parse library `.dat` contents** (`data/ldraw/parts/`, `data/ldraw/p/`, or any external library), never follow `~Moved to...` chains by hand, and never reconstruct geometry from raw coordinates. Use the tools below and their reports.

## 1. Find a construction lesson

```sh
./ldraw-agent knowledge search 'sideways glazing attachment' --limit 5
./ldraw-agent knowledge show ID
./ldraw-agent examples 'retained chain' --family flex
./ldraw-agent knowledge search 'spacecraft silhouette' --scope inspiration
```

- Retrieve a few role-specific lessons, open their documentation and model source paths, and compare interfaces, scale and limits.
- Default search covers current guides, construction lessons and tutorials. Inspiration, diagnostics, holds, archives and research need an explicit `--scope`.
- **No match is useful information**: do not silently fill the list from a weaker source. Record the unresolved question and use raw discovery below.
- `--family spaceship` interleaves source models by default; compare principles against the brief ([spacecraft](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/spacecraft/SKILL.md)).
- Families include `recipe`, `snot`, `submodel`, `vehicle`, `spaceship`, `aircraft`, `technic`, `mechanism`, `flex`. `examples --family F --details [QUERY]` lists detail packages.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

2. Answer a specific part question · 3. Broader raw-source discovery · Read references critically
