# Coastal scenes

Choose a type in `story.json`. Eight standalone types can appear in any order. The `coast` preset combines the town, volcano, boats and water with linked camera moves. See the [harbour example](../examples/harbour/story.json) for a complete story.

## Placement and time

Set each instance's position, yaw and scale in `blocks`. Use the instance ID as the shot's `scene` to select its camera, then include supporting instances in `layers`. Each shot supplies its own state. The renderer handles lighting, placement and timing.

Coordinates are Y up, with street elevation near 0 and mean sea level at −0.437. Angles are radians. The boat's forward axis is +Z before its heading is applied. The fisherman stands at a local sole height of 0. The volcano, standalone sea and standalone lava wall are recentered by default. Pass `map: true` to preserve the shared town coordinates. The mapped crater is near [−5.541, 14.23, −40.2]. Use one terrain owner and one water owner. When combining a town with a harbour, set `map: true` on the town and `ground: false` on the harbour. This reserves the standalone town's road shoulder for the quay and water. A separate sea supplies background water only. For hull contact darkening, sampled buoyancy or a wake under a moving boat, use `boat` with `water: true`. For a mounted actor use `fisherman: true` on the boat. An independent fisherman does not inherit moving ship transforms.

## Selectable parts

The options on the left build geometry and set paint once. The last column names pose state values that may also be set in options. Colors are numeric Three colors or CSS hexadecimal strings. The seed varies deterministic placement and wear. Each standalone view accepts a positive `zoom` state multiplier. Values for damage, windows, advance, storm and sail are normalized from 0 to 1.

| Type and views | Build options | Pose controls |
| --- | --- | --- |
| town · street, rooftops, facade | count 0 to 35, paint and roofs arrays, houseColor, roofColor, streetColor, ground, seed | damage tips the two nearest houses, windows lights them, lamp scales the street light |
| harbour · quay, entrance, basin | count 0 to 5, beacon, water, waterColor, wall, ground, openWater, foam, colors, moorings, hero, fisherman | storm, sail, travel, course, bob, wake, look, visibleCrew, barrier, lamp |
| volcano · cone, crater, slope | rockColor, glow, water, map, hills | eruption controls incandescent vent and particles, smoke scales the plume, wind controls drift |
| lavaFlow · edge, track, overhead | shape 'flow' or 'surge' or 'wall', glow, crustColor, water, map | advance moves a front, height scales thickness, heat changes emission, steam and wind animate the plume, barrier shows the wall |
| sea · surface, overhead, horizon | color, openWater, foam, map | storm, default 0.055 |
| waves · breakers, swell, overhead | color, wall, openWater, foam, map | storm, default 0.93, barrier if a wall was built |
| boat · broadside, bow, deck | count 1 to 5, color, colors array, heading, moorings, hero, water, waterColor, fisherman, coat, cap, skin, trousers | sail, travel, course, bob, wake, look, visibleCrew, storm |
| fisherman · portrait, rail, full | coat, cap, skin, trousers, deck, rail | look is head yaw, visibleCrew shows the entire actor assembly |
| coast · approach, aerial, quay, surge, burial, cooling, entrance, basalt, breakers, sail, return, aftermath | town, harbour, water, volcano, hills, lava, wall, beacon, fisherman, houses 0 to 35, boats 0 to 5, material options from the rows above | harbour sequence when state is empty, with overrides for heat, eruption, damage, windows, advance, storm, sail, bob, look, visibleCrew, barrier and wind |

Use a nonempty array for palettes. A mooring entry is `[x,z,heading,scale]`. The zero-based `hero` chooses the moving hull and actor. The first boat is the standalone hero. On a boat, setting a nonzero travel distance drives the hero automatically as the shot progresses unless `sail` is supplied. Course overrides heading. Positive wind blows toward −X. A standalone 'wall' is cold with steam off unless overridden. For cold rock you can explicitly set `heat` and `steam` to zero. The mounted camera follows the hero's transform. The coast preset retains its original framing, so hiding that hero or moving its mooring can leave an empty view. Use standalone views for custom placement and the count ranges listed above.

## Optional JavaScript API

For a custom Three.js host, import `blocks` and `createBlock` from `../renderer/blocks/coast.js`. The catalog provides view names and defaults. The snippets below assume Three.js as `T` and a scene named `world`. Keep JavaScript outside `story.json`.

Give each layer a dedicated group. Call its pose with a view, normalized phase `u`, time `t` in seconds, a local perspective camera and optional state. The result contains `focus`, `span` and an XYZ `keyTarget`. Transform the hero camera and target by the parent once, scaling distances by the uniform scale. Use a scratch camera on supporting layers.

A departing boat at dawn with a distant inactive volcano. The vessel owns the water. Only the vessel supplies a camera to the renderer.

```js
import {createBlock} from '../renderer/blocks/coast.js'
const boatRoot = new T.Group()
const coneRoot = new T.Group()
world.add(boatRoot, coneRoot)
coneRoot.position.set(-5, 0, -36)
const launch = createBlock(T, boatRoot, {
  id: 'launch', type: 'boat',
  options: {water: true, color: '#743931', fisherman: true, travel: 6, coat: '#e39818'}
})
const island = createBlock(T, coneRoot, {
  id: 'island', type: 'volcano', options: {eruption: 0, rockColor: '#302d33'}
})
function depart(u, t, camera, scratch) {
  island('cone', u, t, scratch)
  return launch('broadside', u, t, camera, {storm: 0.08 + 0.23*u, look: -0.5 - u})
}
```

A two-house street with a separate incoming lava front and an unoccupied harbour. Initialize these layers at a common placement, then drive each phase independently.

```js
function layer(type, options) {
  const root = new T.Group()
  world.add(root)
  return createBlock(T, root, {id: type, type, options})
}
const street = layer('town', {map: true, count: 2, paint: ['#993d31', '#d2ad63']})
const inlet = layer('harbour', {ground: false, count: 0, storm: 0.15})
const front = layer('lavaFlow', {shape: 'surge', glow: '#ff7112'})
function arrive(u, t, camera, scratch) {
  inlet('quay', u, t, scratch)
  front('track', u, t, scratch, {advance: u, steam: 0.6})
  return street('street', u, t, camera, {damage: Math.max(0, 2*u - 1), windows: u})
}
```
