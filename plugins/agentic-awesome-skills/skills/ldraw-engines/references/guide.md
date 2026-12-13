# ldraw-engines

## Single-cylinder piston and crank

From 42048 Race Kart (`42048 - engine.ldr`, 19 placements, 4 steps). Cylinder and mounting cross blocks fix it to the chassis; crankshaft pieces, connecting rod and piston move; an external geared shaft from the kart drivetrain is the input; the piston at the cylinder opening is a display output.

- Keep crank, rod and piston together and preserve their phase.
- The cylinder is an **embedded DAT definition** that must travel with the assembly.
- Inspect the internal steps before mounting the whole engine.

```sh
./ldraw-agent mechanism export piston-crank --outdir output/my-piston-crank
./ldraw-agent build output/my-piston-crank/scene.plan.json --contacts none --output output/my-piston-crank/my-piston-crank.mpd
```

For a compact engine stand, start here or from one W16 bank: keep the crank/piston core, then design a new support frame, accessible input, head clearance and a restrained palette. Removing other banks also removes their supports and drive: replace bearings and mounts deliberately.

## 42050 V8: crank train hidden under the banks

70 parts in 8 steps, one section; source checks pass and BOMs match. Steps 1–2: 5×3 Technic brick frame and first bank of four cylinders. Step 3: the whole crank train (8 pistons, 8 rods, crankshaft ends and centres, 26 placements). Step 4: the second bank closes over it. Steps 5–8: frame brick, cross block, liftarms, a 16-tooth gear, a T-beam. The 8 heads are embedded `42050 - 2850b.dat` parts. The parent `42050 - Drag Racer.ldr` tilts it about 4° about X; how the parent drives the crank was not traced.

- Build the crank train before closing the second bank.
- Keep the embedded cylinder definition (the extracted `source.mpd` carries it).
- The crank was not turned and piston clearance was not checked.

```sh
./ldraw-agent manual export examples/42050-v8-engine --outdir output/my-03-42050-v8-engine
./ldraw-agent build output/my-03-42050-v8-engine/scene.plan.json --output output/my-03-42050-v8-engine/03-42050-v8-engine.mpd
```

Export needs a current visual review. Look it up with `./ldraw-agent discover show submodel-aafc08dae1dd1923fd248597`; replay its board (an x-ray copy shows both banks in a V over one crank) with `./ldraw-xray board run examples/submodel-atlas/recipes/03-42050-v8-engine.json --output output/boards/03-42050-v8-engine`.

## Cam followers

The Defender inline-six uses liftarm cams lifting guided axle followers, with no slider cranks. A drive shaft and idler feed the camshaft; cam eccentricity is 20 LDU and the assumed follower lift 0..10 (values for this example only).

- Phases differ along the bank and one follower starts 10 LDU raised: keep that rest offset and the guides; do not set every follower to the same height.
- The lift law is a surface-contact hypothesis: gravity return, continuous contact and clearance are not established.
- Good for a compact exposed engine or a row of pump heads. Keep guides and stops visible. A different cam shape or follower end is a different construction.

## Appearance and integration

- Expose the parts that explain the mechanism: crank webs, rods and piston heads for a crank engine; cam lobes and guides for a follower engine. Put a quiet frame or removable casing around them.
- Repeated cylinders give visual rhythm without arbitrary extra gears.
- The W16 preview hides fixed heads and frame: it is a cutaway, not a freestanding construction. Add real mounts, keep source attribution, and review the whole engine bay as well as the exposed core.

## Reusing an exported module

`mechanism export` / `manual export` write a `scene.plan.json` that places the module with a proper transform; `source_origin` is a positioning frame, not a connector. Read the manual and parent context first, edit the plan or the bundled `source.mpd`, and inspect the combined model. Operation notes are interpretations: no motion, load or physical operation is certified.

## Source docs

Verbatim copies, for details not covered above:

- [docs/agent/guides/mechanism-patterns/engines.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/engines/references/docs-agent-guides-mechanism-patterns-engines.md)
- [examples/piston-crank/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/engines/references/examples-piston-crank-GUIDE.md)
- [examples/42050-v8-engine/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/engines/references/examples-42050-v8-engine-GUIDE.md)
