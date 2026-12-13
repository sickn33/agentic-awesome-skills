---
name: "ldraw-snot-construction"
description: "Builds sideways (SNOT, studs not on top), the default construction for new models: choose a support with side studs (87087, 30414, 52107, 67329, 99780, 4070, brackets, clips), seat parts."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/snot-construction/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# SNOT construction

## When to Use

Builds sideways (SNOT, studs not on top), the default construction for new models: choose a support with side studs (87087, 30414, 52107, 67329, 99780, 4070, brackets, clips), seat parts and whole upright-built panel modules on its studs with on {to, face, stud, socket, socket_at, roll}, hang parts underneath with under, round off blocky edges with curved parts on side studs (naming the socket of curved slopes), and cover exposed side studs. Includes the SNOT interface table of 43 parts with stud faces and indices, and the parrot head worked reference. Use when a surface must face outward, when building hull or body skins, or when fixing appearance.exposed_side_studs.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/snot-construction/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/snot-construction). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

SNOT (studs not on top) builds surfaces sideways: a part with studs on its side carries plates, tiles or whole panels that face outward. It is the default for new models. You choose the support, the stud and the part; the tool computes the rotation and position. Plan fields in general: [write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md).

## 1. Choose a support with side studs

| Part | Side studs (in the part's own frame) |
|---|---|
| `87087` brick 1 x 1 with stud on 1 side | 1 facing -Z |
| `30414` brick 1 x 4 with studs on side | 4 facing -Z |
| `52107` brick 1 x 2 with studs on sides | 2 facing -Z, 2 facing +Z |
| `67329` brick 1 x 2 x 1.667, 8 studs on 3 sides | 2 +X, 2 -X, 4 -Z |
| `99780` bracket 1 x 2 - 1 x 2 up | 2 facing -Z |
| `4070` headlight brick | 1 facing -Z, recessed 4 LDU |

More supports are in the [interface table](#snot-interface-table) below. `./ldraw-agent part CODE` lists any part's studs and sockets by face, in the order `on` counts them.

**Start from a real connection.** Rotating an ordinary part next to a wall does not attach it: a sideways part needs studs behind it. Locate the support's actual mating face before adding the visible surface.

## 2. Seat parts on its studs

```json
{"id": "core", "ref": "30414.dat", "colour": 71, "at": [0, -24, 0], "yaw": 90},
{"id": "panel", "ref": "3710.dat", "colour": 15, "on": {"to": "core", "face": "-Z", "stud": 0}}
```

- `face` and `stud` pick the support's stud. Faces are the support part's own faces as `part` lists them, so they stay correct however the support is turned. Without `face`, the part goes on top.
- `socket` picks the new part's socket (default 0). The tool turns the new part so that socket faces the stud and computes the origin `t - R*q` from the real connector positions.
- By default it uses the quarter turn that covers the most studs; `"roll": 90` overrides that. `--report` lists each seat with `mated`, the number of studs covered.
- When a part bridges two supports, the best quarter turn on one support is ambiguous: state `roll`.

Workflow: run `part` on the support and the attached part, seat it, then build and review this small connection before repeating it or covering it with decoration.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

3. Build surfaces as modules · 4. Hang parts underneath · 5. Round off blocky edges
