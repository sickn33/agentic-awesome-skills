---
name: "ldraw-nova"
description: "Build and visually check a brick model from a brief with LDraw Nova, including a parts list, assembly checks and the final MPD."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# ldraw-nova

## When to Use

Builds LEGO models as LDraw MPD files with the ldraw-nova toolkit (./ldraw-agent): write a JSON plan of named placements, build and check it, review the renders, then finalize and deliver ai-NAME.mpd (named after the model, e.g. ai-ford-mustang.mpd) with timing metrics in seconds and hh:mm:ss and visual evidence. Covers the end-to-end workflow, environment checks (./ldraw-agent doctor), LDraw basics (-Y up, 20 LDU stud pitch, 24 LDU brick, 8 LDU plate, colour 16/24), the mandatory silhouette pass that rounds blocky vehicles with SNOT curves, and the mandatory deliverables (metrics.md, xray mosaics, [AI-GENERATED] title, CC-BY-NC licence, AI keywords). Use when asked to design, build, generate or revise a LEGO or LDraw model in this repository, or before running any ./ldraw-agent command (build, review, knowledge, part, search parts, colours, finalize).

## Routing in AAS

Subskills use the `ldraw-` prefix. For example, resolve `design-models` as `ldraw-design-models` and `write-plans` as `ldraw-write-plans`. The upstream paths below follow the original nested layout.

## Limitations

Adapted 2026-12-31 and edited 2027-01-01 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use local knowledge search or explicitly choose `--engine fts` for discovery. The default Jev engine may send queries off-device and incur charges. Use it only with approval for the data and budget. Never print the API key.

ldraw-nova builds LEGO models from JSON plans with `./ldraw-agent`. You choose the subject, the parts and what connects to what; the tool computes positions from the parts' real studs and sockets and checks what you built. Run every command from the verified ldraw-nova root in a disposable working copy. Confirm the target before replacing or finalizing any output. Use the CC-BY-NC profile only when authorized by the rights holder.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Upstream project conventions · Setup · Build a model
