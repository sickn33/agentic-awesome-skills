# ldraw-suspension-steering

AAS clarified the rack measurement on 2027-01-01.

## Suspension corners

The studied Defender has equal parallel upper/lower wishbones, an upright knuckle, guide links, a half-shaft and two shocks per corner.

| Source measurement | Construction implication |
|---|---|
| Inner pivot to outer ball: 100 LDU | the wheel corner follows an arc about the frame pivots |
| Inner coupler attachment: 80 LDU from pivot | the coupler moves less than the outer knuckle |
| Upper/lower pivot separation: ≈ 80 LDU | keep both the frame and knuckle spacing for this parallelogram |
| Half-shaft length: ≈ 100 LDU | match both joint centres (close to, not exactly, the wishbone vectors) |
| Shock eye-to-eye free length: 110.028 LDU | size from the attachment eyes, not the mesh extent or wheel travel |

- Equal parallel arms keep the knuckle orientation here, with vertical and lateral movement; they do not create an exact vertical slide. Shorter or unequal arms, or moved guide links, need a new geometric study.
- The saved source pose is **full droop**, not ride height. Its sampled front/rear rises (30.5/40.5 LDU) and early front stop (a tile/liftarm crossing at 31 LDU) are particular to that chassis: do not transfer them.
- Keep wheel, wishbones, guide links, half-shaft and shocks as **one corner envelope**. An arch that clears the tyre at droop can obstruct the raised position.
- Build and inspect one corner before making the opposite side and before skinning the body.

## Shocks and fixed mounts

- Wheel rise and shock compression differ (about 11.86/15.90 LDU of compression at the saved front/rear limits): attachment position and angle set the relation.
- Preserve both real shock eyes and their pin supports. Never use a shock as a telescoping decoration with unattached ends.
- Complete shortcuts `76537.dat` and `41838.dat` can stay whole in their authored pose. If you study the split components (rod `4254.dat`, cylinder `4255.dat`, spring `22977.dat` or `41837.dat`), keep the official child transforms and never count both the shortcut and its children in the BOM.
- **Never scale a spring** to show compression: physical transforms stay rigid. A shortened coil does not establish stroke or strength.
- A shock never lands on the stud grid by itself: the `technic-suspension-arm` recipe turns the arm to the angle the triangle needs (law of cosines; 74.41° for a 110 LDU shock with mount 80 and arm hole 100 from the pivot).
- The 259-part standalone Defender suspension (117 moving, 38 mounts, 104 frame parts) is not self-supporting: its front inner tie-rod pins have their rack/holders omitted and the input-side Cardan yokes are absent. Add real holders and complete the inputs before reusing a corner.

## Rack steering

Study the complete route: control/column → gear train → pinion → sliding rack → two tie rods → knuckle steering arms. Reference sections often lack part of it.

- The Defender has nominal 100-LDU tie rods and roughly 40-LDU steering arms. Each rod closes on its own knuckle, so wheel angles need not be equal. Let rod endpoints set placement; never guess equal wheel yaws and then stretch or detach links.
- Preserve rack guides, tooth alignment, ball joints, kingpin axes and stops.
- The Defender's ±18 LDU rack travel is not a default: measure the actual rack/pinion and reserve end travel before placing a bumper, differential or crossmember.
- Mirror the function using each side's actual axes and parts; check left/right control direction and corner clearance separately. Repeated submodel filenames do not make two occurrences interchangeable.

### Worked reference: steering rack carriage

From `9393-1.mpd` / `9393 - steering.ldr` (10 placements, 3 steps): the carrier beam and cross blocks are fixed; the toothed rack slides. **No pinion is included**: the parent `9393 - vehicle.ldr` supplies it with the vehicle mounts. Treat it as a rack carriage, not a steering system; include a matching pinion and supports, and keep the toothed side, axle stops and sliding space.

```sh
./ldraw-agent mechanism export steering-rack --outdir output/my-steering-rack
./ldraw-agent build output/my-steering-rack/scene.plan.json --contacts none --output output/my-steering-rack/my-steering-rack.mpd
```

### Worked reference: 8081 steerable front axle

From `8081-1.mpd` / `8081 - Front Axle.ldr` (29 parts). Step 6: suspension arms pivot on a 1×6 Technic brick, with towball ends. Step 9: the shock. Step 10: two hub children (steering arm, axle, bush). Step 11: the rack with towball and both 6L steering links. The parent `8081 - Frame.ldr` places it at `0 -10 -120` with identity, and places the **8T pinion `3647`** on the next line.

In axle coordinates the rack's toothed face is at y = −22 and the pinion at y = −30. The face-to-axis offset is 8 LDU. Check the rack pitch line separately against the 8T gear’s nominal 10 LDU pitch radius. Reuse it with its drive: copy the pinion and steering axle from the parent, or add an equivalent input. Keep the two hubs and links together; they set the steering geometry.

```sh
./ldraw-agent manual export examples/8081-front-axle --outdir output/my-01-8081-front-axle
./ldraw-agent build output/my-01-8081-front-axle/scene.plan.json --output output/my-01-8081-front-axle/01-8081-front-axle.mpd
./ldraw-xray board run examples/submodel-atlas/recipes/01-8081-front-axle.json --output output/boards/01-8081-front-axle
```

Export needs a current visual review. Limits: the coordinates describe placement only, and steering and suspension travel were not checked.

## Combining steering, suspension and drive

- The studied steering/drivetrain and suspension references are separate rigs (fixed steering in one, fixed ride height in the other); their success does not certify a combined axle.
- Give each shared hub, knuckle, arm and shaft **one** occurrence. Reconcile joint centres and bearing/steering roles before adding bodywork.
- Record whether the delivered corner should steer, articulate, drive or combine these; check the combined geometry at the chosen pose and declare what should move with a `mechanism` contract ([technic](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/SKILL.md)). Drive through U-joints: [transmissions](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/transmissions/SKILL.md).
- `source_origin` in an exported `scene.plan.json` is a positioning frame, not a connector. Read the manual and parent context before reuse.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/mechanism-patterns/suspension-steering.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/suspension-steering/references/docs-agent-guides-mechanism-patterns-suspension-steering.md)
- [examples/steering-rack/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/suspension-steering/references/examples-steering-rack-GUIDE.md)
- [examples/8081-front-axle/GUIDE.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/technic/suspension-steering/references/examples-8081-front-axle-GUIDE.md)
