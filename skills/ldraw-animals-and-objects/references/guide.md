# ldraw-animals-and-objects

## Tropical Parrot

| Reference | Pieces | Editable source |
|---|---:|---|
| Head: seven stages, one connected group | 14 | `examples/parrot/head.plan.json` |
| Complete bird: body, head, wings, tail, perch | 66 | `examples/parrot/parrot.plan.json` |

```sh
./ldraw-agent review examples/parrot/head.plan.json --outdir output/snot-head
./ldraw-agent review examples/parrot/parrot.plan.json --outdir output/snot-parrot
./ldraw-agent manual prepare output/snot-head/model.mpd \
  --section parrot-head.ldr --outdir output/snot-head-steps --views home back
```

A reviewed copy of the head's step pages is in `examples/parrot/head-steps/index.html`. The full plan includes the head plan, so head edits feed both models.

| Stage | Added construction |
|---|---|
| 1 | turntable top `3679` (the origin) |
| 2 | two opposing `67329` side-stud bricks |
| 3 | rear plate and staggered beak supports |
| 4 | two rear slopes |
| 5 | eyes on opposite side faces |
| 6 | crown and rear crown slope |
| 7 | curved beak on the two jumper studs |

- The body follows printed steps 1–11 with two tail subassemblies; each wing has five stages and an origin at its ball centre; the perch follows steps 21–24.
- Left and right wings use the correct **handed moulds**, not mirrored transforms.
- The tail rotates on handle/clip axes and the neck on a turntable: study these joints separately from the fixed SNOT head.
- Source `source.ldr` is credited to **marco9999** (no licence statement; none invented). `preparation.json` records every correction (largest 0.011462 LDU before a common -80 LDU X shift).
- Evidence: both reviews pass checks and match BOMs. The full bird reports **ten automatic connection groups** because the checker's extreme-box-face test misses recessed sockets (`3021` to `14704` socket plates, tail wedges to `29119`/`29120` tips, `2423` leaves to `11477` tips); `interface-evidence.json` records those twelve mating frames without overriding the checker.

## Cat: diagonal details and compact joints

| Study | Pieces | Editable source |
|---|---:|---|
| Face panel, eight stages | 16 | `examples/cat/head.plan.json` |
| Leg with hip socket and ankle clip | 3 | `examples/cat/leg.plan.json` |
| Complete cat, including both studies | 55 | `examples/cat/cat.plan.json` |

```sh
./ldraw-agent review examples/cat/head.plan.json --outdir output/snot-cat-head
./ldraw-agent review examples/cat/leg.plan.json --outdir output/snot-cat-leg
./ldraw-agent review examples/cat/cat.plan.json --outdir output/snot-cat-cat
./ldraw-agent manual prepare examples/cat/head.mpd \
  --section cat-head.ldr --outdir output/snot-cat-head-steps --views home bottom
```

A reviewed copy of the face's step pages is in `examples/cat/head-steps/index.html`.

### What transfers to another model

| Construction | Lesson | Possible use |
|---|---|---|
| `35480` round-ended plates, each attached at one end | rotate around the engaged socket; the free end leaves the grid | diagonal trim, eyebrows, small fins |
| `25269` quarter-round tiles | a single-stud tile can turn within its plane; check neighbouring clearance | noses, markings, curved corners |
| `15573` jumper over two `60897` clip plates | centre a detail between stud columns, layered in front | muzzles, badges, compact controls |
| `14418` socket plate, `60897` clip, `11477` curve | a repeatable rigid limb between two joint interfaces | small creatures, articulated figures |
| two `25214` elbows around a `32062` axle | a curved tube from real keyed parts | tails, pipe details |

### The face

- Built flat (-Y out of the face, +Z toward the ears, `3020` plate top as origin), then posed upright by the neck ball joint. Stages follow printed steps 11–18: rear inverted curve and neck ball plate; 2×4 face plate; brow bracket (`99781`, its side studs unused); corner-cut cheeks; round-ended ears and quarter-round tips; printed eyes covering the ear attachments; whisker clip plates; centred jumper muzzle and angled nose.
- Left ear: 45° local Y rotation; socket `[10,8,0]` on support stud `[-30,0,10]` gives origin `[-37.071067812,-8,17.071067812]` (`target - R*socket`). Never round these coordinates. As a seat: `"on": {"to": "face-base", "stud": 1, "socket": 1, "roll": 45}`.
- Nose: `yaw: 45`, origin `[0,-32,-30]`, its socket `[0,8,0]` on the jumper top `[0,-24,-30]`.
- Reuse: include the head plan and place `cat-head.ldr` as one module; its `neck` anchor is the ball centre `[0,12,-30]`. In the full cat a +90° X rotation faces the panel toward -Z.

### The leg and paw

`cat-leg.ldr` has its origin at the hip socket centre and its ankle clip centre at `[-60,-8,0]`. The full model places four copies with proper rotations, then places each `26047` paw at its ankle bar, so the paws point toward -Z on both sides. Rotating a whole leg-and-paw copy 180° would turn the paw backward. No part is mirrored. The tail is two elbows and an axle with a towball at each end.

### Design lessons from its review

- Large eyes make the face legible at small size; the orange/tan ear contrast clarifies a simple diagonal; the curved tail reads well from the side.
- Compromises: the face is thin against its broad front silhouette, grey hip joints dominate the small body, straight repeated legs look stiff. For a more organic model, plan head **depth** as well as width, shape the body to integrate joints while keeping articulation clearance, and review the stance from the side.
- For non-animal models, transfer the angled trim, layered focal detail and joint-based module placement.
- Evidence: all three reviews pass checks and match BOMs; the full cat reports four groups (recessed `14417` hip sockets; the tail axle crosses the reviewed Technic registry's boundary), explained in `interface-evidence.json`. Source `source.ldr` names LEGO Digital Designer 4.3 as author (software, not a person); no attribution or licence is invented.

## Objects

Define the object's characteristic proportions, readable controls and real seams. The boombox (panels on a supported shell, built studs-forward) is the worked object reference in [snot-construction](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/snot-construction/SKILL.md). `physical_validity` remains `not_proven` for every reference here: material clearance of irregular parts, retention strength, colours and articulation ranges are not certified.

## Source docs

Additional documentation in the pinned upstream tree:

- [examples/parrot/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/references/examples-parrot-README.md)
- [examples/parrot/visual-review.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/references/examples-parrot-visual-review.md)
- [examples/cat/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/references/examples-cat-README.md)
- [examples/cat/visual-review.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/design-models/animals-and-objects/references/examples-cat-visual-review.md)
