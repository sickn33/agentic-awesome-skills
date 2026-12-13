---
name: "ldraw-reference"
description: "Reference for the ldraw-nova command line and file formats: every ./ldraw-agent command and option, CLI output and artifact contracts, LDraw line records, transforms, colours and MPD structure, and connector evidence and snapping."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Reference

## When to Use

Reference for the ldraw-nova command line and file formats: every ./ldraw-agent command and option, CLI output and artifact contracts, LDraw line records, transforms, colours and MPD structure, and connector evidence and snapping. Use when looking up an exact command, flag, exit code, output file or LDraw format detail.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Look up exact details of the ldraw-nova command line and the LDraw format. Task skills tell you what to do; these pages tell you the precise flag, artifact, exit code or format rule when you need it.

| Need | Subskill |
|---|---|
| A command's flags, defaults and global options (`--library`, `--shadow`) | [commands](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/commands/SKILL.md) |
| What `build`/`review` write, exit codes, scripting, manuals, discovery and the Jev availability check | [cli-contracts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/cli-contracts/SKILL.md) |
| Line types, matrices, colours 16/24, MPD blocks, BFC, headers, spec page numbers | [ldraw-format](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/ldraw-format/SKILL.md) |
| Connector IDs, `connectors` and `snap`, collision result meanings, wheel packs | [connectors-and-snapping](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/connectors-and-snapping/SKILL.md) |

Exit codes everywhere: **0** selected checks passed, **1** a check failed, **2** input/dependency/execution failure. Read `diagnostics`, `coverage` and `physical_validity` (always `not_proven`), not only the exit code.

Other references live with their tasks: plan fields in [write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md), SNOT stud tables in [snot-construction](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/snot-construction/SKILL.md), Technic ports and contracts in [ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md), flex fields in [flexible-parts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/flexible-parts/SKILL.md), diagnostic codes in [fix-build-errors](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/fix-build-errors/SKILL.md).

## Subskills

Read the one that matches your task:

- [commands](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/commands/SKILL.md): Every ./ldraw-agent command with its options, generated from the argument parser: core commands (flex, review, examples, knowledge, technic, vehicle, doctor, search, dimensions, part, colours, finalize, build, validate, render) and specialist commands (discover, spaceship, manual, mechanism, catalog, design, part-board, index, spec, sections, study, extract, matrix, profiles, inspect, bom, compare-bom, snap, connectors, cad-check, glb). Use when looking up a command's exact flags or global options such as --library and --shadow.
- [cli-contracts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/cli-contracts/SKILL.md): CLI and output contracts: setup, review artifacts and failure behaviour, construction manuals (manual prepare/export), reviewed real-set submodels, mechanism studies, discovery and inspection, studying and extracting complex references, generating from a plan, individual checks and exports, the automation contract (JSON output, exit codes), knowledge retrieval and registering examples. Use when scripting the toolkit, interpreting a command's output files or exit codes, or using a specialist workflow beyond build and review.
- [ldraw-format](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/ldraw-format/SKILL.md): LDraw records, transforms and specification sources: line types 0-5 syntax, transform matrices and coordinates, colours, MPD structure (0 FILE, 0 NOFILE), BFC and other metadata, dimensions and origins, and where each rule is in the bundled specification PDF. Use when reading or checking an .ldr or .mpd file by hand or reasoning about rotations, colours or MPD sections.
- [connectors-and-snapping](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/connectors-and-snapping/SKILL.md): Connector evidence and snapping: LDCad shadow-library connectors loaded through pyldraw3, discovering and previewing connector IDs and occupancy, snap and connectors commands, applying a snap to an MPD copy, interpreting collisions, and measured wheel assemblies. Use when a placement needs a connector that on, under or join do not cover, or when diagnosing why parts do or do not connect.

## Examples

For a misplaced stud, consult the connector definitions before checking the model’s coordinate units.
