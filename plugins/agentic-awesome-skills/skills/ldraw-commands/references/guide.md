# ldraw-commands

## Shared options

Many checking commands share these:

| Option | Meaning |
|---|---|
| `--section NAME` | inspect only this FILE block and its dependency closure; indices become section-local |
| `--colour CODE` | explicit inherited colour for a selected subassembly |
| `--detail {summary,full}` | report detail (default summary; `inspect` defaults to full) |
| `--contacts {auto,all,none}` | auto computes contacts for at most 500 physical placements; scope larger models |
| `--limit` / `--offset` | rows shown (default 200) and first occurrence; never limits the checks |
| `--max-instances` | physical expansion budget (default 100000) |
| `--report FILE` | save the complete JSON report |
| `--full` / `--quiet` | print the complete report / one line (verdict, counts, first error) |
| `--force` | replace existing output |

## Core commands

| Command | Use | Key options |
|---|---|---|
| `build PLAN` | build a validated MPD from a JSON plan | `--output` (default NAME.mpd beside the plan), `--report`, `--force`, shared options |
| `review FILE` | build if needed, check, render and compare BOMs in one folder | `--outdir` (default SOURCE-review), `--no-render`, `--mujoco`, `--final`, `--draft`, `--views` (default home top front; `--final`: all seven), `--timeout` 90, `--force`, shared options |
| `finalize MODEL` | add the licence comment and AI keywords to `ai-NAME.mpd`, check delivery metadata | `--output` (default: in place) |
| `validate FILE` | check an MPD's source; `--geometry` adds assembly geometry | `--profile {assembly,syntax}`, `--geometry`, `--strict` (warnings fail), shared options |
| `render FILE` | render review views and export a LeoCAD BOM | `--outdir` (required), `--views`, `--timeout`, `--section`, `--colour` |
| `knowledge search QUERY` | rank lessons and guide sections | `--limit` 5, `--scope {default,construction,tutorial,inspiration,diagnostic,research,archive,hold,all,guidance}`, `--family`, `--subject`, `--technique`, `--diversify {source,none}`, `--full` |
| `knowledge show ID` | read a lesson (ID or qualified alias) or a guide section (`path#anchor`) | `--family`, `--full` |
| `examples [QUERY]` | curated examples across families | `--family`, `--details`, `--scale {minifigure,microscale}`, `--scope`, `--diversify`, `--limit` 5 |
| `search KIND QUERY` | search part descriptions or annotated models (`parts`, `models`, `submodels`) | `--field {part,description,both}`, `--match {terms,exact,like}`, `--dimensions`, `--min-size`, `--max-size`, `--limit` 10, `--offset` |
| `part CODE...` | origin, body, studs/sockets by face and Technic ports | `--full`, `--limit` 30 |
| `dimensions REFS...` | cached dimensions, no geometry loading | |
| `colours [QUERY]` | colour codes in the installed `LDConfig.ldr` | |
| `doctor` | dependencies and source paths | |
| `technic parts [CODE]` | Technic parts with ports, by role or words | `--role {member,connector,shaft,retainer,gear,wheel,equipment,bridge}`, `--query`, `--top` 40 |
| `technic gears [TEETH...]` | pitch radii and mesh centre distances | |
| `technic trace FILE` | rigid groups, turning joints, gear meshes; checks mechanism contracts | `--section` |
| `technic check FILE` | seated joints, restraints, required mounts, assembly order | `--contract`, `--report`, `--max-instances` 500, `--section`, `--colour` |
| `technic catalog [QUERY]` | mechanism parts inventory, aliases, availability, review gaps | `--family {actuator,bearing,…,worm}`, `--model`, `--connectors`, `--limit` 20, `--output` |
| `technic list` / `technic plan NAME` | structural recipes / export a plan and required-joint contract | `--levels` 2, `--colour` 71, `--accent` 14, `--output` |
| `vehicle list` / `wheels` / `details` / `plan` | vehicle starting points, wheel packs, fitting recipes, editable plan + brief | `--palette`, `--output` |
| `vehicle check FILE` | review supported vehicle interfaces | `--profile {road,motorcycle,watercraft,aircraft}`, `--recipe`, `--ground-y`, `--report` |
| `flex types` / `flex guide TYPE` | synthesis types, products, constraint parts; family guidance | |
| `flex hose` | author constraints from two outward endpoints | `--start`, `--start-direction`, `--end`, `--end-direction` (required), `--lead`, `--via`, `--up`, `--type` (default `TECHNIC_PNEUMATIC_HOSE_BEVELED`), `--colour` 4, `--output` |
| `flex check FILE` | diagnose constraints and optionally the synthesized asset | `--asset`, `--block`, `--min-radius`, `--max-turn`, `--tube-radius`, `--min-separation`, `--length`, `--length-tolerance` 1, `--obstacles`, `--obstacle-section`, `--report` |
| `flex build FILE` | check, synthesize and measure an MPD asset | the `flex check` limits, plus `--output`, `--namespace`, `--timeout` 90, `--no-cache`, `--force` |

## Specialist commands

Hidden from `--help`; their guides say when to use them.

| Command | Use | Key options |
|---|---|---|
| `discover index` | local typed index from the Jev fields and source headers | `--refresh` |
| `discover search KIND QUERY` | rank eligible references, inspect, diversify | `--engine {jev,fts}` (default jev), `--construction {system,all,technic-structure,mechanism}`, `--limit` 10, `--pool` 60, `--candidates` 500, `--min-parts` 2, `--max-parts`, `--max-technic-share` 0.5, `--parent-cap` 2, `--all-families`, `--yes`, `--no`, `--report` |
| `discover show ID` / `discover parts RESULTS` | identity, dependencies and BOM / actual parts from a saved search | `--limit` 20 |
| `discover prepare ID` / `discover catalog MANIFEST` | one reference card / a resumable visual catalog | `--outdir`, `--views` (home front right top), `--colour` 7, `--contacts` (default none), `--jobs {1..4}` |
| `discover review ID` | record your visual review | `--catalog`, `--decision {reuse,adapt,technique,reject}`, `--note`, `--viewed-views` (all required) |
| `discover example ID` | export a reviewed reference as an editable example | `--catalog`, `--output`, `--title`, `--lesson`, `--placement-notes` (required), `--scale` |
| `discover recipe [NAME]` | parameterized construction recipes | `--height`, `--colour`, `--accent`, `--output` |
| `spaceship list` / `details` | compare lessons across spacecraft sources | `--limit` 8, `--diversify` (default source) |
| `spaceship brief ARCHETYPE` / `export NAME` | define intent (`starfighter`, `freighter`, `capital-ship`) / export a selected construction | `--output` / `--outdir` |
| `manual prepare FILE` / `mechanism prepare FILE` | extract a source assembly and make attributed step manuals | `--section`, `--outdir` (required), `--title`, `--notes` / `--operation`, `--overview` (manual), `--views` (home back), `--no-render`, `--normalize-rotations`, `--repair-bfc-comments`, `--max-instances` 2000 |
| `manual review DIR` / `mechanism review DIR` | record the pages and previews actually opened | `--images`, `--note` (required) |
| `manual export REF` / `mechanism export REF` | copy a reviewed study and placement plan | `--outdir` (required); mechanism accepts a curated key |
| `mechanism list` | curated mechanism studies | |
| `catalog KIND [QUERY]` | categories, parts, colours | `--category`, `--limit` 12, `--max-size`, `--include-unavailable`, `--measure` |
| `design KIND [NAME]` | `palettes` or `details` | `--palette` (botanical-bookshop), `--output` |
| `part-board REFS...` | render a part shortlist | `--outdir` (required), `--colour` 19, `--timeout` |
| `sections FILE` / `study FILE` | list FILE blocks / hierarchy, counts, reachability, BOM | `--section` / `--report`, `--detail`, `--limit` 30 |
| `extract FILE` | dependency-closed attributed copy of a section | `--section`, `--namespace`, `--output` (required), `--repair-bfc-comments`, `--normalize-rotations` |
| `inspect FILE` | bounded geometry, contacts and overlaps | shared options |
| `bom FILE` / `compare-bom FILE` | BOM / compare with a LeoCAD CSV | `--csv` (required for compare-bom) |
| `connectors FILE` | connector features of one occurrence | `--occurrence` (required), `--limit` 50 |
| `snap FILE` | connector-based pose candidates; apply one to a new MPD | `--moving` (required), `--fixed`, `--moving-depth`, `--moving-feature`, `--fixed-feature`, `--max-candidates` 100, `--allow-occupied`, `--output`, `--candidate` |
| `matrix AXIS DEGREES` | a proper rotation matrix | |
| `profiles` | curated upright stacking profiles for `on` (ID) | |
| `spec QUERY` | search the LDraw specification text | `--page`, `--limit` 8 |
| `cad-check FILE` | test render through LeoCAD | `--timeout`, `--section` |
| `glb FILE` | export GLB (only on request) | `--output` (required), `--timeout` 180 |
| `index`, `export-parts-descriptions` | rebuild indexes; write the parts TSV snapshot | `--force` |

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/reference/commands.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/commands/references/docs-agent-reference-commands.md)
