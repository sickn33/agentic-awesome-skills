# Exam room and turtle care

These four blocks share a table-centred origin. Positive Y points up. The walking turtle faces positive Z. Give the room, clinician and patient the same position, yaw and uniform scale to reproduce a clinic exam. Placement distances are in metres.

The clinic alone owns horizontal surfaces. The default table top sits at y 0 above an operating-room floor at y -0.55 m. The tabletop measures about 1.35 by 1.02 m. A table-free clinic moves the walking floor to y 0. Set floor false as well to use a host floor. The adult vet's feet are authored for the raised table. Use the keeper in ground-level care shots.

## Selection

| Type | Views | Construction options |
| --- | --- | --- |
| clinic | room, table, monitor, lamp, cart | table, floor, monitor, lamp, trolley and charts are booleans. tiles, surface and towels set colours. The cart view centres the instrument trolley. |
| vet | exam, hands, shoulder, wire | patient false by default. Set true for the integrated turtle. Choose role vet or keeper. Change coat, scrubs, mask, glove, cuff, trousers, polo, complexion or hair. The keeper uses the polo. |
| turtle | profile, face, walk, fracture, clasp, wheels, tracker | Choose shell, mark and skin colours. Set damage from 0 to 1. Use interior false for a separate anatomy overlay. Optional tracker and wheels accept booleans. Frame colours use frame, hub and accent. |
| organCutaway | section, heart, gut, rim | The default shows only the physical section. Set withShell true for a complete animal and opening. Colours include heart, lung, liver and intestine. Optional shell, mark and skin configure the surrounding turtle. |

In `story.json`, choose each instance's `type` and set its `options`. Colours may be six-digit hex strings or numbers. The default view is the first in the relevant list. Use the instance ID in `scene` to select the camera and add supporting instances to `layers`.

For a custom JavaScript host, call `createBlock(T,root,{id,type,options})` once for a dedicated group. Call the returned `pose(view,u,t,camera,state)` for each sample. It sets a local perspective camera and returns focus, span and keyTarget in metres. Only the hero camera is used. Give other layers their own scratch cameras. Apply the parent's transform to the hero camera and keyTarget, then scale distances uniformly. The host supplies key light, environment, background, grading and captions.

## Motion

The normalized phase u drives both motion and camera position. The host can seek to any phase, change duration, and sample the same frame at another editorial time t. A state.phase fraction overrides u. All per-frame state should be passed again on each sample.

- Set state.action to idle, lift, inspect, reveal, repair, thread, lower, walk, fit or track. Use lift, inspect, reveal, repair, thread or lower with the vet. Use idle, walk, fit and track on the turtle alone. The room always animates its instruments independently.
- For automatic selection, the vet's exam and hands views inspect, shoulder repairs, and wire threads. The turtle's fracture view inspects, clasp repairs, wheels builds the frame, walk moves and tracker shows the tracking device. The anatomy block starts fully open. Other views use idle.
- Set state.damage between 0 for intact shell and 1 for the fully sculpted split. The control affects both relief and pigmentation. The interior teaching model has a deliberately chipped rim. Its two crack highlights switch off at zero damage.
- Set state.open between 0 and 1 to expose the cavity through both shell layers. Reveal animates opening. A closed turtle can show the plates. Keep open at zero for repairs.
- Set state.flip between 0 and 1 to vary the amount of lift and rotation. Set state.repair between 0 and 1 within repair or thread to drive both clasp positions and wire travel directly. When a matched pose matters, pass identical action, phase, flip, repair and opening values to the vet and patient.
- Use state.gaze for the turtle's head turn in radians, clipped to ±0.58. Set state.look from -1 to 1 for the clinician's attention. state.blink and state.vetBlink use 0 for open and 1 for closed.
- The exposed model accepts state.breath and state.pulse as speed multipliers. state.highlight can name heart, lung, liver, stomach, intestine, bladder, hip, shoulder, porous bone or fracture. Highlights alter the existing material.
- Set state.distance in metres for walk, which advances toward positive Z. Default travel is 0.64 m. state.wheels and state.tracker show optional equipment. In a room use table false for walking. state.table can also switch the room surface at an edit.

## Examples

Use these three declarations in the `blocks` array to move from a shared view to a close-up.

```json
[
  {"id":"bay","type":"clinic","options":{"tiles":"#366c77"}},
  {"id":"staff","type":"vet","options":{"coat":"#c3d8d6","glove":"#457eb8"}},
  {"id":"case","type":"turtle","options":{"shell":"#46311f","damage":0.93}}
]
```

Choose the staff exam camera with action inspect on the staff and case, then use staff wire with action thread on both. Include the room as a supporting layer with the `table` view. For a simpler assembly use a vet with patient true and omit the separate turtle.

For a separate anatomy overlay, combine two layers at the same origin. Use action reveal on both and take the section camera. The outer turtle leaves a real aperture and the second layer supplies the visible interior.

```json
[
  {"id":"outer","type":"turtle","options":{"interior":false}},
  {"id":"detail","type":"organCutaway","options":{"highlight":"heart","pulse":0.82}}
]
```

For a single-layer cutaway, set `withShell` to `true` on `organCutaway`. Do not combine a full patient and another full turtle in the same position. An independent vet layer includes only an invisible contact guide for the clasp path. The turtle supplies visible plates and wire.
