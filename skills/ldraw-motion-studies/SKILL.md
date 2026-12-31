---
name: "ldraw-motion-studies"
description: "Mechanism relations and the optional motion study: interface graphs, partitioning by rigidity, choosing inputs, gear and joint relations in the correct frame, technic trace, and the separate ldraw-mecha animation project."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Technic motion studies

## When to Use

Mechanism relations and the optional motion study: interface graphs, partitioning by rigidity, choosing inputs, gear and joint relations in the correct frame, technic trace, and the separate ldraw-mecha animation project, with the supported gear drive starter. Use only when a brief asks to show or verify motion; static mechanisms are checked by the build.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/motion-studies). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Mechanisms are normally built and checked in their delivered pose (see [technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md)): place parts by ports, declare the section's `mechanism` contract and read `./ldraw-agent technic trace PLAN`. The build reports locked or uncoupled inputs, gears off their mesh distance, shafts without bearings and axles that can slide out. That is enough for a model that must be built correctly; it does not have to move. Use this skill only for the rarer study that must **show or verify motion**: its interface graph, gear and joint relations, and how to check them. Animated motion studies use the separate [ldraw-mecha](https://github.com/anteloc/ldraw-mecha/tree/v0.5.0) project, following that project's documentation.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Start · Starter: supported gear drive · Find parts and inspect occupied interfaces
