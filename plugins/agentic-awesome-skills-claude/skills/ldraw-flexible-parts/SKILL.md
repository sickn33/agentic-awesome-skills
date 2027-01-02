---
name: "ldraw-flexible-parts"
description: "Builds and repairs mounted flexible parts with LSynth: hoses, pneumatic tubes, cables, bands, chains and treads, routed between named rigid fittings or wrapped around mounted wheels."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Flexible parts

## When to Use

Builds and repairs mounted flexible parts with LSynth: hoses, pneumatic tubes, cables, bands, chains and treads, routed between named rigid fittings or wrapped around mounted wheels. Covers flex guide TYPE, inline flex placements in plan steps, route kinds, flex diagnostics and local repairs, generated flexible assets, and worked references (flex basics, pneumatic press with three hoses, retained chain drive, workshop machine). Use when a model needs a hose, cable, chain, belt or tread, or when fixing a flex.* diagnostic.

## Limitations

Adapted 2026-12-31 and edited 2027-01-01 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/flexible-parts). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use a new output path or a working copy. Confirm the exact target before replacing a file, recomputing a bundle or finalizing in place.

Build mounted flexible parts with LSynth (the pinned lsynth-nova 0.5.0, already verified and installed in `.venv/` and as `bin/lsynth`). Write named endpoints or mounted wheels in the plan; `build` and `review` check the constraints, synthesize the route and measure it. Use `review` to render the assembly. Constraints express geometric intent: they do not avoid obstacles, produce gravity sag, keep a physical length or create mechanical connections.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

The working loop · Hose between two fittings · Loop around mounted wheels
