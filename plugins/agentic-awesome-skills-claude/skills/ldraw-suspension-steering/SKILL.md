---
name: "ldraw-suspension-steering"
description: "Check the motion of a brick steering rack or suspension through its range of travel."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Technic suspension and steering

## When to Use

Technic suspension and steering: suspension corners, shock absorbers and fixed mounts, rack-and-pinion steering, and combining steering, suspension and drive, with worked references (steering rack carriage, 8081 steerable front axle whose pinion lives in the parent). Use when building a vehicle chassis with steering, wishbones, swing arms or shocks.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/suspension-steering/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/suspension-steering). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Build wheel corners (wishbones, knuckles, shocks) and rack-and-pinion steering, and combine them with drive. Port placement and checks are in the parent [technic](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/technic/SKILL.md) skill. Choose a corner's parts and mounting geometry **before** fixing track, body width, arches or chassis height. Source cases: the Defender and standalone suspension studies (`examples/technic-studies/README.md`).

Checked starting plans in `examples/recipes/`: `technic-rack-steering` (kingpin hubs, L-liftarm arms, 1×7 rack, 1 degree of freedom) and `technic-suspension-arm` (swing arm on a frictionless pin with a 6.5L shock) — see [write-plans](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/write-plans/SKILL.md).

## Suspension corners

The Defender corner: equal parallel upper/lower wishbones, an upright knuckle, guide links, a half-shaft and two shocks.

| Source measurement | Construction implication |
| --- | --- |
| Inner pivot to outer ball: 100 LDU | Wheel corner follows an arc about the frame pivots |
| Inner coupler attachment: 80 LDU from pivot | The coupler follows a smaller displacement than the outer knuckle |
| Upper/lower pivot separation: approximately 80 LDU | Preserve both the frame and knuckle spacing for this parallelogram |
| Half-shaft length: approximately 100 LDU | Match both joint centres; source vectors are close to, but not exactly, the wishbone vectors |
| Shock eye-to-eye free length: 110.028 LDU in rounded source | Size from attachment eyes, not the mesh extent or wheel travel |

- Equal parallel arms keep the knuckle orientation, with vertical and lateral movement; they do not make an exact vertical slide. Shorter/unequal arms or relocated guide links need a new geometric study.
- The saved source pose is **full droop**, not ride height. Its front/rear rises of 30.5/40.5 LDU are particular sampled limits: do not transfer them to a new chassis.
- Treat wheel, wishbones, guide links, half-shaft and shocks as one corner envelope. An arch that clears the tyre at droop can block the raised position. Build and inspect one corner before the opposite side and before skinning the body.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Shocks and fixed mounts · Rack steering · Combining steering, suspension and drive
