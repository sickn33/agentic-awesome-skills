---
name: "ldraw-animals-and-objects"
description: "Design recognizable LDraw animals and objects from silhouette, joint placement and distinctive small details."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/animals-and-objects/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Animals and objects

## When to Use

Builds animals and small organic subjects with SNOT details: the tropical parrot (SNOT head in seven stages, sideways eyes, jumper offsets, shaped beak) and the cat (diagonal details, compact joints, repeated legs with separately posed paws). Use when the subject is an animal, character or other organic shape.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/animals-and-objects/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/animals-and-objects). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build animals, characters and other organic shapes: a small SNOT core for the head, details angled around one stud, compact repeatable limbs and posed joints. Two prepared references teach it: the **tropical parrot** (fixed perpendicular SNOT head) and the **cat** (diagonal details and compact joints). Shared principles are in [design-models](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/design-models/SKILL.md); the parrot head's exact offsets and SNOT seats are worked through in [snot-construction](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/snot-construction/SKILL.md).

For an animal, establish silhouette, pose and expressive features at the chosen scale, and test articulation and support separately. For an object, define its proportions, readable controls and actual seams. Use the references' connections without inheriting their whole appearance.

## Tropical parrot: a SNOT head on a turntable

| Reference | Editable source | Pieces |
|---|---|---:|
| Head: seven stages, one connected group | `examples/parrot/head.plan.json` | 14 |
| Complete bird: body, head, wings, tail and perch | `examples/parrot/parrot.plan.json` | 66 |

```sh
./ldraw-agent review examples/parrot/head.plan.json --outdir output/snot-head
./ldraw-agent review examples/parrot/parrot.plan.json --outdir output/snot-parrot
./ldraw-agent manual prepare output/snot-head/model.mpd \
  --section parrot-head.ldr --outdir output/snot-head-steps --views home back
```

- Two opposing `67329` bricks on a `3679` turntable top form a core with studs up and toward four sides; eyes go on opposite side faces, a curved beak on two jumper studs.
- The full plan `includes` the head plan: place `parrot-head.ldr` as one rigid module and keep its author credit. Its palette is explicit, so a parent colour does not recolour it. The `neck` anchor is an authored positioning frame, not joint validation.
- The body follows printed steps 1–11 with two tail subassemblies; each wing has five stages and an origin at its ball centre; the perch follows steps 21–24. Left and right wings use the correct **handed moulds**, not mirrored transforms.
- The tail rotates on handle/clip axes and the neck on a turntable. Study these joints separately from the fixed SNOT head.
- Source `source.ldr` is credited to **marco9999** (no licence statement; none invented). `preparation.json` records every correction (largest 0.011462 LDU before a common -80 LDU X shift).
- Both reviews pass checks and match BOMs, but **the full bird reports ten automatic connection groups** because of recessed connections the checker misses; `interface-evidence.json` explains them.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Cat: diagonal details and compact joints · Lessons for any organic model · Source docs
