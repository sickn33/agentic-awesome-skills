---
name: "ldraw-xray"
description: "Inspect a brick model in LeoCAD with cutaways, stud maps, exploded views and pose comparisons."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-xray/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# ldraw-xray

## When to Use

Gives agents eyes on LDraw models (.ldr/.mpd): the ldraw-xray CLI renders a model or one of its sections with LeoCAD, with highlighting, ghosting, x-ray, build steps, stud maps, poses and cutaways, and lays images out on a labelled board (mosaic.png). Covers install and settings (LeoCAD, LDRAW_DIR, LDRAW_SHADOW, LDRAW_XRAY_CACHE, doctor), the JSON output contract and exit codes, the sections → overview → specific question workflow, the selector language (all, section, line:, step:, part:, colour:, ref:, |, !), rules that trip agents and how to read the images. Use when you need to look at, inspect or render an LDraw model or submodel, check how a section is mounted or built, or before running any ldraw-xray command (doctor, sections, render, board, axes, connections, palette, mosaic).

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-xray/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-xray). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

ldraw-xray gives you eyes on LDraw models (`.ldr` / `.mpd`). It renders a model, or one of its sections (submodels), with LeoCAD and adds what plain renders don't show: highlighting, ghosting, x-ray, the section in its parent, build steps, stud maps, axes, poses and cutaways. It lays the images out on a labelled inspection board (`mosaic.png`). **Then you open the PNGs and look.** Source files and the parts library are never modified.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Before you start · The contract · Workflow
