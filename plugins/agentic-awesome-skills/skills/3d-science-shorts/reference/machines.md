# Machine and cutaway blocks

Choose a subject from the table and set its options in `story.json`. Use `scene` to select the camera and `layers` to add supporting instances. The [camera guide](moves.md) includes a complete JSON example.

## Optional JavaScript API

The JavaScript snippets on this page are for custom Three.js hosts. They assume Three.js as `T` and a scene called `world`. Keep scripts outside the story file.

Import `blocks` and `createBlock` from `../renderer/blocks/machines.js`. Build each layer once with a dedicated Three r160 group. Keep that group in the world and animate it with the returned function. Unit distances use Y up. The machine drives along positive X, its axle runs along Z and the front face of the coupling looks along positive Z.

```js
import {blocks, createBlock} from '../renderer/blocks/machines.js';

const root = new T.Group();
world.add(root);
const drive = createBlock(T, root, {
  id: 'quarry',
  type: 'bulldozer',
  options: {paint: '#814e31', wheelbase: 3.03, shoeCount: 42, seed: 42}
});
const meta = drive('drive', u, seconds, camera, {travel: 1.75 - 2.3*u, bladeHeight: .18});
```

The example uses identity placement and the host's road and lighting. For other placements transform the hero camera and `keyTarget` from root space into world space once after calling pose. Scale `focus`, `span` and camera clipping distances by the uniform placement scale. Set the camera aspect before posing. Give supporting layers a separate scratch camera and ignore their metadata. Only the hero should supply the optional `background` hint. Use the world's default sky whenever that hint is absent.

Each block exposes `blocks[type].views` and `blocks[type].defaults`. The first view is the default. Unknown names throw. `options` apply at construction. The final pose argument supplies per-frame `state`. Explicitly supply the desired state on each call, including after a jump. Normalized `u` in [0,1] animates the camera and main action. Use `state.phase` for the continuous effect clock, or `state.clock = "seconds"` to derive it from editorial seconds. `state.speed` scales this effect clock and can be negative. `seed` selects repeatable procedural variation. Use CSS hex colors or Three color numbers.

## Select a subject

| Type | Views | Construction options | Per-frame controls |
| --- | --- | --- | --- |
| bulldozer | drive, carry, tighten, tow, parked | paint, wheelbase 2.6 to 3.36, shoeCount 38 to 52 per side, slope in radians, startX, distance, load, guides, terrain, steam, heat and the mount settings | travel in local units, distance, bladeHeight 0 to .67, load, guides 0 to 2, heat 0 to 1.35, hand, tool, turn |
| pipeMount | mount, tighten | metal, bracket, boltCount 6 to 16, boltIndex from 0, jacket, hand, turnRadians | turn 0 to 1, tool, hand |
| wrench | turn, tighten, loosen | coupling, bracket, jacket, hand, turnRadians, optional mount settings | turn 0 to 1, tool, hand |
| pipes | compare, flow, empty, single | casing, water, count 1 or 2, open, arrows 0 to 8, bubbles 0 to 180, damage, fill, terrain, steam, heat | damage 0 to 1, fill 0 to 1, count, heat 0 to 1.6 |
| coolingCutaway | cooling, section | core, sweep, steam, nozzle and the nozzle settings | growth 0 to 1, heat 0 to 1.8, nozzle, steam, hand, spray, pressure, twist |
| nozzle | spray, grip | brass, sleeve, hand, spray, pressure, steam | pressure 0 to 1.55, hand, twist in radians, spray, steam |
| steam | plume, smoke | count 1 to 96, size, color, wind, rise, heat, opacity | wind, rise, heat 0 to 1, opacity 0 to 1 |
| machines | cooling, carry, tighten, tow, compare, flow | Combined settings with the rock shelf, crew, sweep, steam and lighting | The selected view accepts its subject's controls. The preset follows the harbour sequence unless you specify travel. |

### Route and load

The default flat machine has no surrounding set, guide crew, steam or lava lighting. Keep the host surface at local Y = 0. Use `load: "auto"` to let carry and tighten show the mounted steel pipe, tow show the flexible main, and drive and parked run unloaded. Explicit modes are `"mounted"`, `"tow"` and `"none"`. Select a compatible camera for close work. The tracks, blade rods, bridle and guide gestures follow the pose. Use `travel` for absolute route position when joining different views. To keep the machine still during wrench contact use the same travel value throughout tighten. The terrain option includes the settlement, ridges and utility poles. Slope rotates the bank around Z. Add a matching incline on a host-built road.

### Maintenance on a cold bench

The pipeMount and free wrench origin is at the working socket. Place both groups on the same transform. One coupled wrench with `coupling: true` also works for a single-layer story.

```js
const settings = {boltCount: 9, boltIndex: 1, bracket: '#37679d', turnRadians: .74};
const pipe = createBlock(T, mountRoot, {id: 'joint', type: 'pipeMount', options: settings});
const tool = createBlock(T, toolRoot, {id: 'ratchet', type: 'wrench', options: settings});
const turn = u*u*(3 - 2*u);
pipe('mount', u, seconds, scratch, {turn});
const close = tool('turn', u, seconds, camera, {turn});
```

The nut center is .005 units forward of the socket origin along Z. The socket overlaps the stud along that axis. In turn and loosen the head stays engaged. In tighten it reaches, twists and withdraws. For high or low bolt indices check tool clearance against the rest of the set. The sleeve extends toward the camera. Hide it with `hand: false` for machinery-only examples.

### Flow and pressure

Compare presents two bores or a single intact one with `count: 1`. Single centers the intact barrel. Flow moves close to its mouth. Empty centers the damaged barrel. The intact and damaged barrels face positive Z. Fill specifies the fraction of internal height occupied by water, with a planar free surface at intermediate levels. Damage controls the scorched barrel's deformation. The scarred material remains visible at zero deformation. The fluid tint multiplies the blue caustic texture. The `open` switch controls the cut channel and its arrows.

```js
const reservoir = createBlock(T, waterRoot, {
  type: 'pipes', options: {count: 1, casing: '#693b2c', arrows: 5, bubbles: 16}
});
const view = reservoir('single', u, seconds, camera, {fill: .16 + .84*u, speed: -1});
```

The nozzle outlet is its local origin. The standard jet ends at [-1.75, -2.83, .41]. Pressure varies the jet radius without moving the anchors. For separate layers give both the same phase, twist and pressure. Place the nozzle at [1.59, 3.37, -.37] relative to the cooling cross section, with the same orientation and scale. The surface contact is [-.16, .54, .04]. Keep just one source of steam. The section view suppresses the built-in nozzle by default.

```js
const slab = createBlock(T, cutRoot, {type: 'coolingCutaway', options: {nozzle: false}});
const hose = createBlock(T, hoseRoot, {type: 'nozzle', options: {brass: '#92908b'}});
hoseRoot.position.set(1.59, 3.37, -.37); // Same parent and orientation as the identity cutRoot.
const slabMeta = slab('cooling', u, seconds, camera, {heat: .84, growth: u});
hose('spray', u, seconds, scratch, {pressure: .7 + .3*u});
```

Enable `steam` at construction to allocate local billows for water, machine and cutaway scenes. The separate steam block places a new emitter at the local origin. Negative wind moves left. Plume uses the configured color, while smoke uses charcoal. Use moderate opacity and a low heat setting when layering over bright materials.
