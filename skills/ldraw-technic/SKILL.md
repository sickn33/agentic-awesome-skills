---
name: "ldraw-technic"
description: "Builds Technic models (beams, liftarms, pins, axles, gears, wheels) by naming ports: frame first, then shafts, gears and links, wheels, cladding."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Technic

## When to Use

Builds Technic models (beams, liftarms, pins, axles, gears, wheels) by naming ports: frame first, then shafts, gears and links, wheels, cladding. Covers technic parts, technic gears, part ports (hole-N, grip-N, shaft), on {to, hole, pin, side}, join {to, holes, side, pins}, the technic.* build checks, mechanism contracts and good mechanical practice. Use when a brief involves beams, pins, axles, gears, chassis or any mechanism; this replaces the SNOT default for Technic briefs.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Technic parts join through pins and axles in holes. Name the ports; the tool turns and positions each part, inserts pins for you and checks the result the way a Technic builder would. Everything is checked in the built pose; nothing is animated. Use this skill instead of the SNOT default for any brief with beams, pins, axles, gears or mechanisms. General plan fields: [write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md).

## Work in this order

1. **Frame**: beams joined at two holes per joint, or with an L-liftarm or a triangle. One pin per joint is a hinge.
2. **Shafts**: each axle in round holes of the frame, with a bush or keyed part on each side so it cannot slide out.
3. **Gears and links** at exact mesh distances; pivots on frictionless pins.
4. **Wheels**, then panels and System cladding; hoses last ([flexible-parts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/flexible-parts/SKILL.md)).

Before placing parts, write down the silhouette, main dimensions in studs, where loads go and where the body attaches. Design skeleton and visible body together: a body built first leaves no room for joints. Lay out shaft lines and gear pairs on the stud grid first. Put a repeated or left/right assembly in its own section and place it twice; the other side takes `"mirror": "x"`.

## Find parts and ports

```sh
./ldraw-agent technic parts --role member --top 25   # most used beams and connectors; also gear, connector, shaft, wheel
./ldraw-agent technic parts --query "liftarm bent"
./ldraw-agent part 32140 3648b 2780                   # ports of several parts in one call
./ldraw-agent technic gears 8 24                      # pitch radii and mesh distances
```

`part` lists `technic_ports`: holes `hole-N` (`pin_hole` or `axle_hole`), pin halves `grip-N` and axles `shaft`, each with centre, axis and length. About 1,600 Technic parts have ports. A by-role port table is in [ports-and-contracts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/ports-and-contracts/SKILL.md).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Place parts by their ports · Dimensions · What the build checks
