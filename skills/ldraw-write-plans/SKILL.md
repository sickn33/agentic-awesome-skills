---
name: "ldraw-write-plans"
description: "Writes model.plan.json (or a generate.py that emits it): sections, steps and placements with id, ref, colour and one position mode (at, on, on {to, face, stud, socket}, under, join, attach), plus orient, yaw, roll, repeat."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Write plans

## When to Use

Writes model.plan.json (or a generate.py that emits it): sections, steps and placements with id, ref, colour and one position mode (at, on, on {to, face, stud, socket}, under, join, attach), plus orient, yaw, roll, repeat, mirror, offset_studs, includes, module anchors and contracts. Includes the construction recipes (small checked plans for every placement mode) and how to split large models into modules with their own origins. Use when authoring or editing a plan, choosing how to position a part, stacking bricks and plates, repeating or mirroring structure, or organising a model into submodel sections.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

A plan is a JSON file of named placements; `build` turns it into an MPD. This skill covers the plan format, every position mode, orientation, repetition, mirroring, modules and generators, plus the checked recipes to copy from. The JSON schema at `ldraw_tools/data/plan.schema.json` is the complete contract: unknown keys, malformed vectors, mixed position modes, duplicate IDs, unresolved references, invalid colours and nonfinite numbers fail explicitly.

## The format

```json
{
  "version": 1,
  "author": "Your name",
  "sections": [{
    "name": "model.ldr",
    "description": "A red brick with a sideways tile",
    "steps": [
      [{"id": "base", "ref": "3001.dat", "colour": 4, "at": [0, 0, 0]}],
      [{"id": "top", "ref": "3022.dat", "colour": 1, "on": "base"}],
      [{"id": "lamp", "ref": "87087.dat", "colour": 15, "on": {"to": "top"}}],
      [{"id": "lens", "ref": "3070b.dat", "colour": 14, "on": {"to": "lamp", "face": "-Z"}}]
    ]
  }]
}
```

- A plan has `version: 1`, an accurate `author` and ordered `sections`. The first section is the scene main (the MPD root).
- Each section has a unique flat `.ldr` name, a `description` and `steps`: arrays of placements. It may declare `anchors` and its own `author`/`license`.
- A placement has a section-local unique `id`, a real `ref`, a `colour` and **exactly one** position mode. Add `purpose` when it explains something useful. A later placement may refer to an earlier one by `id`.
- `ref` is a part (`3003.dat`), a module (`pillar.ldr`) or a category symbol (`@arches.Arch1X6X2WithThickTopAndReinforcedUnderside`). `colour` is a code or a symbol such as `@colours.Tan`. Symbols resolve against the installed library without changing the plan.
- `includes` imports other JSON plans; `assets` imports MPDs or declares flexible sources. A section may link a `structure` contract. All paths are relative to the declaring plan.

**For a user model:** set `author` to the contributing agent/model names and versions, add `"license": "CC-BY-NC"`, and prefix the root section's `description` with `[AI-GENERATED] ` exactly once. Keep `name` and submodel references unchanged. There is no plan field for keywords or the licence comment: `finalize` adds them ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)). Plans and generators stay internal.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Choose a position · Repeat and mirror · Organise larger models
