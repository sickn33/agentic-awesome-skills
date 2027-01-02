# ldraw-engines

## Crank-and-connecting-rod engines

The mechanical loop: fixed frame → crank bearing → offset crank pin → rod → piston → fixed cylinder guide. The rod has two moving endpoints and belongs neither to the crank's rigid group nor to the piston. One MPD cylinder-bank section can hold both moving parts and fixed heads.

The Chiron section `42083 - engine.ldr` has **223 physical parts, 16 pistons and three crankshafts arranged 8+4+4**, although its annotation says V8 with two crankshafts.

| Feature | Source construction | Preserve when adapting |
|---|---|---|
| Piston and rod | `2851.dat` and `2852.dat` | dedicated joints and the rod's pin-to-ball spacing |
| Crank throw | nominally 10 LDU (source ≈ 9.999701) | offset from the actual shaft line, not a bounding-box centre |
| Rod length | nominally 40 LDU | endpoints; never stretch a rod to reach a new cylinder |
| Stroke | ≈ 20 LDU for this centred arrangement | piston/cylinder envelope and room at both ends |
| Central bank | four shared pin stations at Z=50, 90, 130, 170 | two separate rods per station, each with its own cylinder direction |
| Lower banks | repeated sections at occurrences `84` and `85` | distinct occurrence transforms, crank supports and input gears |

- The lower banks point roughly (-0.8,-0.6,0) and (+0.8,-0.6,0): equal travel gives different world translations. Reuse proper rotations and the real opposite-side construction; never reflect or scale parts. Give both banks independent identity.
- The source pose encodes crank phase: some pistons start near a dead centre, others between. Preserve the rest rod/piston placements; a universal 0..20 displacement from the imported pose is wrong. The pattern is linkage geometry, not a firing order.
- Sizing intuition for a centred slider crank (throw `r`, rod `L`, angle `a`): the piston ball sits at `r*cos(a) + sqrt(L² - r²*sin²(a))` along the cylinder axis from the crank line, so travel is not a pure sine. Copying the studied pose beats inventing rod angles.
- For a compact engine stand, start from the piston/crank module or one W16 bank. Keep the crank/piston core, then design a new support frame, accessible input, head clearance and a restrained palette. Removing other banks removes their supports and drive: replace the bearings and mounts deliberately.

### Worked reference: single-cylinder piston and crank

From `42048-1.mpd` / `42048 - engine.ldr` (19 placements, 4 steps). Cylinder and mounting cross blocks are fixed; crankshaft pieces, rod and piston move; the input is an external geared shaft from the parent `42048 - Race Kart.ldr`. Keep crank, rod and piston together in their source phase. The cylinder is an **embedded DAT definition** that must travel with the assembly.

```sh
./ldraw-agent mechanism export piston-crank --outdir output/my-piston-crank
./ldraw-agent build output/my-piston-crank/scene.plan.json --contacts none --output output/my-piston-crank/my-piston-crank.mpd
```

### Worked reference: 42050 V8, crank train under the cylinder banks

From `42050-1.mpd` / `42050 - engine.ldr` (70 parts, 8 steps). Steps 1–2: a 5×3 Technic brick frame and the first bank of four cylinders. Step 3: the whole crank train (8 pistons, 8 rods, crankshaft ends and centres; 26 placements). Step 4: the second bank closes over it. Steps 5–8: frame brick, cross block, liftarms, a 16-tooth gear and a T-beam. The 8 heads are embedded `42050 - 2850b.dat` parts. The parent `42050 - Drag Racer.ldr` tilts it about 4° about X.

Build the crank train before closing the second bank. Export needs a current visual review:

```sh
./ldraw-agent manual export examples/42050-v8-engine --outdir output/my-03-42050-v8-engine
./ldraw-agent build output/my-03-42050-v8-engine/scene.plan.json --output output/my-03-42050-v8-engine/03-42050-v8-engine.mpd
./ldraw-xray board run examples/submodel-atlas/recipes/03-42050-v8-engine.json --output output/boards/03-42050-v8-engine
```

Its board's x-ray panel (everything outside step 3 trans-clear) shows the two banks in a V over one crank. Limits: the crank was not turned and piston clearance was not checked; how the parent drives the crank was not traced.

## Cam followers

The Defender inline-six uses liftarm cams lifting guided axle followers; it has no slider cranks. A drive shaft and idler feed the camshaft; cam eccentricity is 20 LDU and the assumed follower lift 0..10 (this example's cam and stop geometry).

- Phases differ along the bank and one follower starts 10 LDU raised: preserve that rest offset and the guides; do not set every follower to one height.
- The lift law is a surface-contact hypothesis: gravity return, continuous contact and full clearance were not established.
- Useful for a compact exposed engine or a row of pump heads. Keep guides and stops visible enough to explain the action. A different cam shape or follower end is a different construction.

## Appearance and integration

- Expose the parts that explain the mechanism: crank webs, rods and piston heads for a crank engine; cam lobes and guides for a follower engine. Put a quiet frame or removable casing around them. Repeated cylinders give rhythm without extra gears.
- The W16 preview (`examples/technic-studies/images/w16-cranks.png`) is a cutaway that hides the fixed heads and frame: add real mounts, keep the attribution, and review the complete engine bay as well as the exposed core.
- `mechanism export` / `manual export` write a `scene.plan.json` that places the module with a proper transform; `source_origin` is a positioning frame, not a connector. Read the manual and parent context first; edit the plan or the bundled `source.mpd`, then inspect the combined model.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/mechanism-patterns/engines.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/engines/references/docs-agent-guides-mechanism-patterns-engines.md)
- [examples/piston-crank/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/engines/references/examples-piston-crank-GUIDE.md)
- [examples/42050-v8-engine/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/engines/references/examples-42050-v8-engine-GUIDE.md)
