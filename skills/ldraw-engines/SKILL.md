---
name: "ldraw-engines"
description: "Model piston and crank motion in a brick engine and check alignment through a full cycle."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/engines/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Technic engines

## When to Use

Technic engines and reciprocating constructions: crank-and-connecting-rod engines, cam followers and how to integrate an engine's appearance, with worked references (single-cylinder piston and crank, 42050 V8 crank train under the cylinder banks). Use when building a piston engine, crankshaft, cam or any reciprocating mechanism.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/engines/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/engines). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build piston engines, crankshafts and cam followers, for an engine bay or reused as a pump, workshop exhibit or industrial machine. Port placement and checks are in the parent [technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md) skill. Source cases are the W16 and Defender studies (`examples/technic-studies/README.md`). Choose the actual construction before designing the bay around it.

## Crank-and-connecting-rod engines

The mechanical loop: fixed frame → crank bearing → offset crank pin → rod → piston → fixed cylinder guide. The rod has two moving endpoints and belongs neither to the crank's rigid group nor to the piston. One MPD cylinder-bank section can hold both moving parts and fixed heads.

The Chiron section `42083 - engine.ldr` has **223 physical parts, 16 pistons and three crankshafts arranged 8+4+4** (its annotation wrongly says V8/two crankshafts).

| Feature | Source construction | Preserve during adaptation |
| --- | --- | --- |
| Piston and rod | `2851.dat` and `2852.dat` | Dedicated joints and the rod's pin-to-ball spacing |
| Crank throw | Nominally 10 LDU; central source approximately 9.999701 | Offset from the actual shaft line, not from a part bounding-box centre |
| Rod length | Nominally 40 LDU | Endpoints; never stretch a rod to reach a new cylinder |
| Stroke | Approximately 20 LDU for this centred arrangement | Piston/cylinder envelope and room at both ends |
| Central bank | Four shared pin stations at Z=50,90,130,170 | Two separate rods per station and their individual cylinder directions |
| Lower banks | Repeated sections at occurrences `84` and `85` | Distinct occurrence transforms, crank supports and input gears |

- The lower banks point approximately (-0.8,-0.6,0) and (+0.8,-0.6,0), so equal travel gives different world translations. Reuse proper rotations and the actual opposite-side construction; never reflect or scale physical parts. Give each bank its own identity in a larger model.
- The source pose already encodes crank phase: some pistons start near a dead centre, others between. A universal 0..20 displacement from the imported pose is wrong. Preserve rest rod/piston placements when extracting a bank. The pattern is linkage geometry, not a firing order.
- Sizing intuition for a centred slider crank with throw `r`, rod `L` and angle `a`: the piston ball sits `r*cos(a) + sqrt(L² - r²*sin²(a))` from the crank line along the cylinder axis. Travel is not a sine wave. This is not a solver or a required check; copying the studied pose beats inventing rod angles.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Single-cylinder piston and crank · 42050 V8: crank train hidden under the banks · Cam followers
