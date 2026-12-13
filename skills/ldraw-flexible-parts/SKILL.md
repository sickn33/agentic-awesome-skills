---
name: "ldraw-flexible-parts"
description: "Builds and repairs mounted flexible parts with LSynth: hoses, pneumatic tubes, cables, bands, chains and treads, routed between named rigid fittings or wrapped around mounted wheels."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/flexible-parts/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Flexible parts

## When to Use

Builds and repairs mounted flexible parts with LSynth: hoses, pneumatic tubes, cables, bands, chains and treads, routed between named rigid fittings or wrapped around mounted wheels. Covers flex guide TYPE, inline flex placements in plan steps, route kinds, flex diagnostics and local repairs, generated flexible assets, and worked references (flex basics, pneumatic press with three hoses, retained chain drive, workshop machine). Use when a model needs a hose, cable, chain, belt or tread, or when fixing a flex.* diagnostic.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/flexible-parts/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/flexible-parts). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build and repair mounted flexible parts with LSynth: pneumatic hoses, electrical leads, optical fibres, flexible axles, ribbed hoses, string, chains, rubber bands, belts and treads. You author constraints between real rigid fittings (or around mounted wheels); the toolkit checks the constraints, synthesizes the route, measures the result and embeds it in the MPD. Hoses go on last, after the rigid construction ([technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md)). `./setup.sh` installs the pinned **lsynth-nova 0.5.0** engine in `.venv` and the standalone CLI at `bin/lsynth`; `doctor` reports both.

```sh
./ldraw-agent flex types                                    # methods, product aliases, marker parts
./ldraw-agent flex guide TECHNIC_PNEUMATIC_HOSE_BEVELED     # installed definitions and family limits
```

## The working loop

1. **Pick the actual family and fittings.** Define the delivered poses and which properties must be checked. A curve, a fixed-length item and a moving circuit have different acceptance conditions.
2. **Place the rigid hardware** first: mounts, shafts, retainers, plugs. Read its interfaces with `part PART` or `connectors MODEL --occurrence N`. Reserve a passage and end approaches before adding nearby bodywork.
3. **Write visible constraints** for one route or interacting group, inline in the plan or as declared assets, with the needed geometric limits.
4. **Run `review PLAN`**: it checks constraints, synthesizes, measures and renders. Open the images.
5. **Repair the reported span or fitting**, then recheck nearby routes. If two corrections leave the same defect, change the passage, loop or hardware orientation. Keep the last accepted route; broad random parameter searches are not the normal method.

Constraints express geometric intent. They do not avoid obstacles, produce gravity sag, maintain physical length or create mechanical connections.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Hose between fittings (inline) · Loop around mounted wheels (inline) · Review
