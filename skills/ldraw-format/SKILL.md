---
name: "ldraw-format"
description: "LDraw records, transforms and specification sources: line types 0-5 syntax, transform matrices and coordinates, colours, MPD structure (0 FILE, 0 NOFILE), BFC and other metadata, dimensions and origins."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/ldraw-format/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# LDraw format

## When to Use

LDraw records, transforms and specification sources: line types 0-5 syntax, transform matrices and coordinates, colours, MPD structure (0 FILE, 0 NOFILE), BFC and other metadata, dimensions and origins, and where each rule is in the upstream specification PDF. Use when reading or checking an .ldr or .mpd file by hand or reasoning about rotations, colours or MPD sections.

## Limitations

Adapted 2026-12-31 and edited 2027-01-01 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/ldraw-format/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/ldraw-format). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

LDraw line records, transforms and coordinates, colours, MPD structure, BFC and headers, standard dimensions, and where each rule sits in the upstream specification ([`docs/ldraw-specs.pdf`](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/docs/ldraw-specs.pdf), 171 pages). New models are generated from plans ([write-plans](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/write-plans/SKILL.md)); use this when reading or writing LDraw lines by hand, checking a matrix, or answering a format question.

## Line records (PDF pp.63–68)

| Type | Syntax | Meaning |
|---|---|---|
| 0 | `0 // explanatory text` | comment; the first ordinary line of a section is its title, then headers |
| 1 | `1 colour x y z a b c d e f g h i filename` | place a referenced part or submodel |
| 2 | `2 colour x1 y1 z1 x2 y2 z2` | straight edge |
| 3 | `3 colour x1 y1 z1 x2 y2 z2 x3 y3 z3` | filled triangle |
| 4 | `4 colour x1 y1 z1 x2 y2 z2 x3 y3 z3 x4 y4 z4` | filled convex planar quad, vertices around the perimeter |
| 5 | same field count as type 4 | conditional edge: two endpoints, then two visibility control points (not surfaces or collision geometry) |

New model source normally needs only types 0 and 1. No collinear triangles; no concave, twisted, crossed (bow-tie) quads or quads with collinear corners: split them into valid triangles.

## Transforms and coordinates (PDF pp.62–65)

Right-handed, **negative Y is up**, translations in LDU.

```text
M = [[a,b,c], [d,e,f], [g,h,i]]
p_world = M @ p_local + [x,y,z]
M_world = M_parent @ M_child
t_world = M_parent @ t_child + t_parent
```

- Identity: `1 0 0 0 1 0 0 0 1`. `./ldraw-agent matrix y 90` returns `[[0,0,1],[0,1,0],[-1,0,0]]`: it sends local +X toward world -Z (an active rotation, not a camera angle).
- Order matters when composing: multiply matrices, never add Euler angles.
- Complete physical parts need proper rigid rotations. Scaling, shear and reflection may render but are not the physical part; the assembly profile rejects them on placements (they are allowed inside embedded DAT definitions). A negative determinant and BFC inversion mean different things: never insert `INVERTNEXT` to compensate for a mirrored part.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
