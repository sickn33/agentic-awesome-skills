---
name: "ldraw-format"
description: "LDraw records, transforms and specification sources: line types 0-5 syntax, transform matrices and coordinates, colours, MPD structure (0 FILE, 0 NOFILE), BFC and other metadata, dimensions and origins."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/ldraw-format/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# LDraw format

## When to Use

LDraw records, transforms and specification sources: line types 0-5 syntax, transform matrices and coordinates, colours, MPD structure (0 FILE, 0 NOFILE), BFC and other metadata, dimensions and origins, and where each rule is in the bundled specification PDF. Use when reading or checking an .ldr or .mpd file by hand or reasoning about rotations, colours or MPD sections.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/ldraw-format/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/ldraw-format). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

The LDraw facts an agent needs when reading or checking `.ldr`/`.mpd` output by hand: line records, transforms, colours, MPD structure, BFC and headers, standard dimensions, and where each rule lives in the bundled specification PDF. Plans normally generate all of this for you ([write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md)).

## Line records (PDF pp.63–68)

| Type | Syntax | Meaning |
|---|---|---|
| 0 | `0 // explanatory text` | Comment. The first ordinary line of a section is its title; follow with headers. |
| 1 | `1 colour x y z a b c d e f g h i filename` | Place referenced part or submodel. |
| 2 | `2 colour x1 y1 z1 x2 y2 z2` | Straight edge between endpoints. |
| 3 | `3 colour x1 y1 z1 x2 y2 z2 x3 y3 z3` | Filled triangle. |
| 4 | `4 colour x1 y1 z1 x2 y2 z2 x3 y3 z3 x4 y4 z4` | Filled convex planar quad, vertices ordered around perimeter. |
| 5 | Same field count as type 4 | Conditional edge: first two points are endpoints; last two are visibility control points, not surfaces or collision geometry. |

New model source normally needs only types 0 and 1. Triangles cannot have collinear vertices; quads cannot be concave, twisted, crossed or have collinear corners.

## Transforms (PDF pp.62–65)

Right-handed coordinates, **negative Y is up**, translations in LDU.

```text
M = [[a,b,c], [d,e,f], [g,h,i]]
p_world = M @ p_local + [x,y,z]
M_world = M_parent @ M_child
t_world = M_parent @ t_child + t_parent
```

- Identity is `1 0 0 0 1 0 0 0 1`.
- `./ldraw-agent matrix y 90` returns `[[0,0,1],[0,1,0],[-1,0,0]]`: it sends local +X toward world -Z. It is an active rotation, not a camera angle.
- Composed rotations: multiply matrices; never add Euler angles. Order matters.
- Physical parts need proper rigid rotations (determinant > 0). The assembly profile rejects scaling, shear and reflection on placements (they are allowed inside embedded DAT definitions). A negative determinant is not fixed with `INVERTNEXT`.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Colours (PDF pp.68–70, 84–87) · MPD structure (PDF pp.125–127) · BFC and headers (PDF pp.94–98)
