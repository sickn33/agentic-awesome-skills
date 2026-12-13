# People, equipment and transport

Choose a block by its exact type and supply a unique id. Add each instance to `blocks` in `story.json`. The instance selected by `scene` supplies the shot camera. Add any supporting instances to `layers` and set their placement in `blocks`.

## Controls

| Type | Views in default order | Options at construction | Motion and placement |
| --- | --- | --- | --- |
| firefighters | team, lead, grip | count 1 to 3, coat, trousers, tape, helmet, helmets array, hoseColor, source, range, action | The lead stands at the origin pointing toward negative X. The others support the same line. Actions are brace, pull, hold and spray. The default source is a ground coupling. A custom [x,y,z] replaces it in block metres. Set y around 0.073 for a ground coupling. |
| fireTruck | cab, broadside, panel | paint, trim, roughness, beacon, distance | Starts centered, cab facing negative X. Travel in metres rotates the four wheels. Zero parks the truck. |
| hose | coupling, spray, side | color, metal, radius 0.024 to 0.067, height 0.23 to 2.4, reach 1.1 to 14, length 1.66 to 16, stand, action | Nozzle at x 0 and y height, aimed toward negative X. Canvas tail runs toward positive X. Length specifies horizontal run. Use dry or spray. Set stand false only when another prop supports the nozzle. |
| ship | broadside, bow, pump, deck | hull, stripe, roughness, distance, sea, jet, town, rocks, valve, worker, exhaust, action | Hull centered on the waterline, bow toward negative X. The default omits the sea and shore so it can share another water surface. Set sea true for local water and wake. Use sail, moor or pump. The pump view starts the jet. The deck view shows the valve even if it is hidden for wide shots. |
| valve | turn, fitting | wheel, flange, coat, glove, worker, travel 0.15 to 1.56 radians, action | The base sits at y 0 with a 0.184 m radius wheel at y 1.291 facing positive Z. Choose open or close. Set worker false for machinery alone. |
| plane | rear, nose, ramp | paint, belly, ramp, distance, spin, action | Nose toward negative Z, ramp toward positive Z. Choose park, spin or taxi. Spin is the propeller travel in radians per phase. Set ramp false when taxiing. |
| pumps | line, socket | count 1 to 13, casing, motor, distance, action | The first pump rolls toward positive Z. Choose park or roll. Remaining pumps wait in staggered rows to the sides. |
| airfield | apron, hangar, tanker | hangar, tanker, fence, handlers 0 to 2, town, roof, siding, surface | Includes pavement at y 0. Aircraft and pumps come from separate blocks. Surface tints the generated asphalt. Disabling the subject of a dedicated view falls back to the apron. |
| crew | haul, nozzle, wall, dredge, unload | count 1 to 3, coat, helmet, hoseColor, truckColor, town, handlers 0 to 2, pumpCount 1 to 13, second, hull, worker | The complete sequence setups, loaded as needed. The truck socket, crew line, valve reveal and aircraft ramp remain coupled within their respective views. Choose this preset to keep these contacts and their original camera moves. |

Use six-digit hex colour strings. Numeric colours are also accepted. Unset wardrobe or casing colours retain per-person or per-cart variation. Distances are in metres. The manifest exported as `blocks` gives the exact defaults for all nine types.

For each shot, `state.phase` overrides the automatic shot progress. `state.action` overrides the configured action on animated equipment. `state.pressure` sets the water launch fraction on the firefighters, hose and ship. `state.turn` sets progress along the selected valve direction. `state.beacon` switches the truck warning light. Pass fractions between 0 and 1. State is sampled anew at every pose. Use the same state when seeking back through a motion.

## Two example assemblies

A delivery at a wet airstrip uses three independent layers. These are block declarations only. Use each instance's `position` and `yaw` to keep the taxi path clear and the pump row beside the apron. Choose the plane nose for the approach and the pumps socket when the narration turns to the equipment.

```json
[
  {"id":"field","type":"airfield","options":{"roof":"#75372c","tanker":false,"handlers":1}},
  {"id":"arrival","type":"plane","options":{"paint":"#ddcd9c","action":"taxi","distance":11,"ramp":false}},
  {"id":"drainage","type":"pumps","options":{"count":4,"casing":"#358679","distance":3.1}}
]
```

A harbour test can use an existing sea surface. Choose `broadside` with `pressure` set to 0. Switch to `deck` and let the wheel animate automatically, then use `pump` with `pressure` and `turn` both set to 1. The valve is mounted on the vessel throughout. No scenery, firefighters or extra valve instance is needed.

```json
{"id":"harbourTest","type":"ship","options":{"hull":"#2d6171","stripe":"#e6d6a8","valve":true,"jet":true,"sea":false,"distance":2.5}}
```
