# Make a short with the local 3D renderer

Run commands from the skill folder that contains `SKILL.md`. Replace `EPISODE` with a quoted path to a fresh folder outside the installed skill. Reserve it for this version because repeated runs update the build files and MP4. Keep the originals and prior exports intact.

## 1. Check setup

Run `python scripts/setup.py` with Python 3.10 or later, preferably 3.11. Use the same interpreter throughout. For a first installation, explain the free packages and voice and timing downloads, then run `python scripts/setup.py --install` with permission in a project virtual environment. Check again for `READY`. Chrome or Edge must already be installed. Render headlessly and keep playback muted.

## 2. Choose a visible change

Read [the look guide](look.md) and [the story format](story_format.md). Decide what is moving at the start, which close view explains the problem and how a viewer can tell that something changed at the end.

- For the default [turtle story](../examples/turtle/story.json), run `python scripts/new_story.py EPISODE`. Read the [script](../examples/turtle/script.txt) and [sources](../examples/turtle/sources.md).
- For the [harbour and lava story](../examples/harbour/story.json), run `python scripts/new_story.py EPISODE --example harbour`. Read its [script](../examples/harbour/script.txt) and [sources](../examples/harbour/sources.md). Both commands copy the story, script and sources into the chosen folder.
- For a new story run `python scripts/new_story.py EPISODE --title "Working title"`. This creates a blank source table and a copy of the turtle data with the new title. Replace all sample content before the first draft render.

## 3. Verify the story before writing it

For an included example, keep the supplied narration and its source notes together. The notes identify which account supports each detail. For a new story or a changed claim, read two reliable English sources for **each claim**, including what a diagram shows. Prefer a primary account and separate technical or reported evidence. For each claim in `EPISODE/sources.md` record the links, relevant sections, dates checked and any disagreements or shared origin. Drop details that lack two sources. Label schematic details and compressed time. Keep people and place names in the ledger. Avoid medical instructions.

## 4. Author the pictures and words together

Write the script as `shots[].voice` in `EPISODE/story.json`. Start mid-action with a concrete event. Give each following verb a visible consequence. Introduce one obstacle, show the response and finish on the outcome. For about 30 seconds start with 85 to 90 words in English. Plan the last 0.6 seconds for the moving final picture.

For a new episode using the blocks below, start from the [harbour story](../examples/harbour/story.json) or copy the [airfield](apron.json) or [clinic](clinic.json) into a fresh working folder as `story.json`. Edit the copy. The two short fictional tests show how to place a crew and how to line up a vet, a turtle and a schematic organ view. The harbour sequence demonstrates the full edit. Verify any claims you plan to use. The original turtle story still uses its own camera keys. For a custom mechanism the parts format remains available under `"subject": "model"`. Keep designs original, props unmarked and sections schematic. Leave out logos, gore and downloaded art.

### Build a scene from reusable blocks

Choose from 30 scene and object types with 110 named views. Set `"subject": "blocks"` in `EPISODE/story.json`. Use plain JSON. Keep the title, narration and captions in English. Declare each object once in `blocks` with a unique string `id`, a `type` from the table and optional `options`. Placement uses `position: [x,y,z]`, Y up, `yaw` in radians and positive uniform `scale`. Use six-digit hex colors. Give a matched pair the same position, yaw and scale. Use the documented offsets for separate objects.

Each shot needs a unique `id`, contiguous `at` and `end` times in seconds starting at zero, `voice`, `scene` and a named `view`. Use sequential shot numbers from 1. Set `groups` to caption word counts of 1, 2 or 3 that add up to the narration length. Leave 0.6 seconds of motion at the end of the last shot and set `"tail": 0.6`. Use the usual draft and voice commands. Changing any story data invalidates the existing timed build.

The `scene` value selects the hero **instance ID**. Its view supplies the camera. Add visible supporting instances to `layers` as objects containing `id`, `view` and optional `state`. Show each instance at most once per shot. Omitted layers disappear. Options configure the object once. Set the desired state separately on each shot. The view animates automatically with shot progress. Name the view explicitly to keep the framing clear.

| Type | Views | Useful choices |
| --- | --- | --- |
| town | street, rooftops, facade | count, paint, roofs, windows, damage |
| harbour | quay, entrance, basin | count, beacon, wall, water, storm |
| volcano | cone, crater, slope | rockColor, glow, eruption, smoke |
| lavaFlow | edge, track, overhead | shape flow, surge or wall. Adjust heat, advance and steam |
| sea | surface, overhead, horizon | color and storm |
| waves | breakers, swell, overhead | storm, foam and wall |
| boat | broadside, bow, deck | travel, color, water and fisherman |
| fisherman | portrait, rail, full | coat, cap, deck, rail and head yaw in look |
| coast | approach, aerial, quay, surge, burial, cooling, entrance, basalt, breakers, sail, return, aftermath | Linked town and harbour. Adjust houses and boats |
| firefighters | team, lead, grip | count, coat, helmets. Actions brace, pull, hold or spray |
| fireTruck | cab, broadside, panel | paint, beacon and distance |
| hose | coupling, spray, side | height, reach, stand. Actions dry or spray |
| ship | broadside, bow, pump, deck | hull, sea, jet, worker. Actions sail, moor or pump |
| valve | turn, fitting | wheel, flange, worker. Actions open or close |
| plane | rear, nose, ramp | paint, ramp. Actions park, spin or taxi |
| pumps | line, socket | count, casing, distance. Actions roll or park |
| airfield | apron, hangar, tanker | surface, siding, roof, tanker, handlers |
| crew | haul, nozzle, wall, dredge, unload | Coupled equipment scenes with count, handlers and pumpCount |
| bulldozer | drive, carry, tighten, tow, parked | paint, terrain, guides. Load auto, mounted, tow or none |
| pipeMount | mount, tighten | bracket, boltCount, boltIndex and turnRadians |
| wrench | turn, tighten, loosen | coupling, hand and matching mount settings |
| pipes | compare, flow, empty, single | casing, count, damage, fill and bubbles |
| coolingCutaway | cooling, section | sweep, nozzle, steam, heat and growth |
| nozzle | spray, grip | brass, sleeve, hand, spray and pressure |
| steam | plume, smoke | count, color, wind, rise and opacity |
| machines | cooling, carry, tighten, tow, compare, flow | Combined machine and section views with terrain and guides |
| clinic | room, table, monitor, lamp, cart | table, floor, monitor, lamp, trolley and charts are booleans. tiles, surface and towels set colours. The cart view centres the instrument trolley. |
| vet | exam, hands, shoulder, wire | patient false by default. Set true for the integrated turtle. Choose role vet or keeper. Change coat, scrubs, mask, glove, cuff, trousers, polo, complexion or hair. The keeper uses the polo. |
| turtle | profile, face, walk, fracture, clasp, wheels, tracker | Choose shell, mark and skin colours. Set damage from 0 to 1. Use interior false for a separate anatomy overlay. Optional tracker and wheels accept booleans. Frame colours use frame, hub and accent. |
| organCutaway | section, heart, gut, rim | The default shows only the physical section. Set withShell true for a complete animal and opening. Colours include heart, lung, liver and intestine. Optional shell, mark and skin configure the surrounding turtle. |

### Two independent assemblies

Put a vessel in front of a distant island. The boat owns the water, so no additional sea layer is needed. The inactive cone uses the same local waterline. These entries go inside the story object.

```json
{
  "blocks": [
    {"id":"launch","type":"boat","options":{"water":true,"travel":4,"fisherman":true}},
    {"id":"island","type":"volcano","position":[-5,0,-36],"options":{"eruption":0}}
  ],
  "shots": [
    {"id":1,"at":0,"end":2.5,"voice":"The boat passed the island.","groups":[2,1,2],
     "scene":"launch","view":"broadside","state":{"storm":0.08},
     "layers":[{"id":"island","view":"cone"}],"move":{"push":[0,0.06]}}
  ]
}
```

For a separate wrench and mounting, set equal bolt counts, indices, rotations, scale and placement. Both use the same tightening motion. Hide the built-in tool on the mounting. The yard supplies the ground.

```json
{
  "blocks": [
    {"id":"yard","type":"airfield","options":{"tanker":false}},
    {"id":"joint","type":"pipeMount","position":[4.5,0.658,-1.53],"yaw":-0.22,"scale":0.82,
     "options":{"boltCount":10,"boltIndex":2,"turnRadians":0.76}},
    {"id":"socket","type":"wrench","position":[4.5,0.658,-1.53],"yaw":-0.22,"scale":0.82,
     "options":{"boltCount":10,"boltIndex":2,"turnRadians":0.76,"coupling":false}}
  ],
  "shots": [
    {"id":1,"at":0,"end":2.3,"voice":"A wrench tightened the coupling.","groups":[2,1,2],
     "scene":"joint","view":"tighten","state":{"tool":false},
     "layers":[{"id":"socket","view":"tighten"},{"id":"yard","view":"apron"}]}
  ]
}
```

### Camera and continuity

Use shot `move` for `push` as a fraction of focus distance, sideways `track`, vertical `crane`, `orbit` in radians and a `focus` multiplier. Each takes a number or a pair [start, end]. Use `ease` values linear, in, out or smooth. For a fast opening add `"launch": true` to the move. Choose an incoming `transition` with type cut, match, swap, pan, push or whip. Set a short positive radius for blends or whips. Pan uses turn, push uses push and whip uses out and in angles.

Use one ground and water owner. For a town and a separate harbour use `"map": true` in the town options and `"ground": false` in the harbour options. Preserve the same actor, wardrobe, scale and point of contact through a cut. Check three small details per shot at phone size, including grip or footing, material wear and a moving shadow or reflection. Inspect the first and final frames of every fast move.

For more control see the [camera and caption guide](moves.md), [coast](coast.md), [crew](crew.md), [machines](machines.md) and [clinic](clinic.md). A clinic exam uses one room for the floor and table. Use the same action and transform on the vet and turtle, or enable the vet's built-in patient. Use `withShell` on an isolated organ cutaway.

## 5. Check silent stills

```sh
python scripts/render.py EPISODE stills --draft
python scripts/check.py EPISODE --stills
```

Inspect `build/stills_sheet.jpg` at phone size and the source images at full size. The default sheet shows the opening frame and two samples per shot, at 29% and 81% of its duration. Each row fits five images. To inspect the opening more closely run `python scripts/render.py EPISODE stills --draft --times 0,0.25,0.5,1` and repeat the stills check. Each run replaces the active stills selection. Correct framing, contact and readability in the data.

## 6. Record locally and inspect the timed version

```sh
python scripts/voice.py EPISODE
python scripts/render.py EPISODE stills
python scripts/check.py EPISODE --stills
```

Kokoro uses `am_michael` at 0.96 by default. For at least 35 words outside 170 to 185 words per minute, the script can adjust tempo by up to 10% toward 182 before timing the words. Explicit `--speed` or `--gap` disables this adjustment. Review the printed pace, gaps, estimated words and 0.60 s tail. The gap limit is 0.45 s. Check the first and last word of each important action against `build/words.json` and the new sheet. If every start is estimated, restore the local tiny.en timer before judging sync.

After **any** story edit rerun the voice step and regenerate the frames. If the lines and row breaks are unchanged, `python scripts/voice.py EPISODE --reuse-from PRIOR_EPISODE` can use an earlier local recording offline. Supply the previous episode folder. The script checks Kokoro provenance, the words in each row and the WAV checksum. Omit other voice flags. Changed speech needs a fresh local recording.

## 7. Render and deliver

```sh
python scripts/render.py EPISODE frames
python scripts/check.py EPISODE
python scripts/encode.py EPISODE
```

The browser tries the default graphics path first and retries with SwiftShader. Add `--software` to a render command to select it directly. Review every warning, `build/frames_sheet.jpg` and individual frames around fast changes. Look at least every half second through the opening, joins, contact and ending. Verify three phone-visible details per shot. Correct the story and repeat the timed checks if needed.

Use voice only, with no background sound, music or effects. The encoder normalises by measured loudness and checks decoded audio again in the MP4. Confirm a successful exit and read `build/loudness.json` from that run. Require integrated loudness within 1 LU of -14 LUFS and true peak below -1 dBTP.

Deliver `out/short.mp4`, `story.json`, `build/script.txt` and `sources.md`. Report the measured levels and any checks still outstanding. Leave publication to the user.
