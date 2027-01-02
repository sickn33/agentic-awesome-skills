---
name: "ldraw-write-plans"
description: "Writes model.plan.json (or a generate.py that emits it): sections, steps and placements with id, ref, colour and one position mode (at, on, on {to, face, stud, socket}, under, join, attach), plus orient, yaw, roll, repeat."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Write plans

## When to Use

Writes model.plan.json (or a generate.py that emits it): sections, steps and placements with id, ref, colour and one position mode (at, on, on {to, face, stud, socket}, under, join, attach), plus orient, yaw, roll, repeat, mirror, offset_studs, includes, module anchors and contracts. Includes the construction recipes (small checked plans for every placement mode) and how to split large models into modules with their own origins. Use when authoring or editing a plan, choosing how to position a part, stacking bricks and plates, repeating or mirroring structure, or organising a model into submodel sections.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use a new output path or a working copy. Confirm the exact target before replacing a file, recomputing a bundle or finalizing in place.

A plan is a JSON file of named placements; `build` turns it into an MPD. This skill covers every placement mode, orientation, repetition, mirroring, modules and includes, the Python builder, and how to compose a large model from inspected modules. The complete contract is the JSON schema in `ldraw_tools/data/plan.schema.json`.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

The shape of a plan · Choose a placement · Orientation
