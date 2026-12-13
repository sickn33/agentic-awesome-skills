# Camera moves and captions

The story controls the timing and camera. Each shot selects a view from a named instance.

Copy this example into a fresh `story.json` to frame a coupling, follow a wrench and reveal a cutaway. The first two shots share one assembly.

```json
{
  "subject": "blocks",
  "title": "The pressure test",
  "tail": 0.6,
  "blocks": [
    {"id":"joint","type":"pipeMount","options":{"boltCount":9,"boltIndex":1}},
    {"id":"reservoir","type":"pipes","options":{"count":1,"arrows":4}}
  ],
  "shots": [
    {"id":1,"at":0,"end":1.7,"voice":"The coupling rests.","groups":[2,1],
     "scene":"joint","view":"mount","move":{"launch":true,"orbit":[-0.18,0]}},
    {"id":2,"at":1.7,"end":3.4,"voice":"A wrench tightens it.","groups":[2,2],
     "scene":"joint","view":"tighten","transition":{"type":"push","radius":0.1,"push":0.14},
     "move":{"push":0.08,"track":0.04,"focus":[1,0.98]}},
    {"id":3,"at":3.4,"end":5.5,"voice":"Water flows inside.","groups":[2,1],
     "scene":"reservoir","view":"flow","transition":{"type":"whip","out":-0.14,"in":0.15},
     "move":{"crane":[0.12,0],"orbit":-0.22,"ease":"smooth"}}
  ]
}
```

## Two clocks

For a custom JavaScript host, `createClock(story, clock)` returns `duration` and `sample(seconds)`. Times are clamped to the film. A sample contains `shot`, zero-based `index`, normalized `u`, editorial `t`, literal `seconds`, caption `text`, `previous` and `next` rows, and the playback `start`, `end` and `rate` for sampling the shutter. Pass the entire sample to `draw`.

- Shot `at` and `end` form contiguous editorial intervals beginning at zero. Camera and acting curves use normalized progress inside each interval.
- Recorded `clock.shots` has the same row count, with contiguous real intervals and `clock.duration` equal to the last end. Each row may carry `words` with `w` as the script token and `s` as the absolute spoken start. The runtime verifies the script and caption groups.
- Use `--draft` for silent stills. Rows without words estimate evenly spaced starts inside their actual intervals and reserve the story's final tail. Explicit `groups` count one to three words each and must cover the voice line. Without groups the clock forms brief pairs, singles and occasional triples. Set `caption: false` on a row to clear the line. Default maximum hold is 1.17 s. Set `story.timing.captionHold` to a positive duration in seconds. Use `null` to hold until the next cue.
- Shot `timing.clock` is `"editorial"` by default. Set it to `"seconds"` for motion tied to literal recording time. It changes the renderer's time argument while leaving shot phase and caption timing alone.
- Adjacent rows with the same nonempty `timing.path` name share one constant-speed camera timeline. This is useful for a pullback crossing narration lines of unequal length. Internal view changes occur when the camera reaches the planned boundary. Words still change at their actual starts. End the shared path before any unrelated cut.

## Moves

Set these under `shot.move`. Each numeric channel accepts a destination or `[start,end]`. All begin at zero except focus, which starts at one. Use equal endpoints for a constant offset. All directions refer to local space before block placement.

| Field | Effect |
| --- | --- |
| push | Dolly forward by a fraction of the block's focus distance. Negative pulls out. Positive values are capped at .95. |
| track | Move along the camera's right axis in local world units. |
| crane | Rise along the local vertical in world units. Focus compensates for camera pitch. |
| orbit | Yaw in radians around the supplied key target. Optional `pivot: [x,y,z]` overrides its center. |
| focus | Multiply the adjusted focal distance for a deliberate rack. The result stays inside the clipping range. |
| ease | `smooth` by default. Also supports `linear`, `in`, `out`. |
| launch | `true` enables a sampled push starting 8% wider, reaching 12% closer in .26 playback seconds and returning over .46 s. A custom object accepts `from`, `to`, `peak`, `settle`, `samples` and `shutter`. |

For a continuing move, use the same orbit pivot and matching endpoint offsets. For example, end a move at `orbit: [-0.1,0]` and continue with `orbit: [0,0.1]` on a matching camera. Choose linear easing with the same angular rate on each side.

## Transitions

Set `shot.transition` on the incoming row. Keep transition windows shorter than the available room on both sides. A shuttered whip takes precedence over an overlapping launch.

| type | Behavior and controls |
| --- | --- |
| cut | Immediate boundary, also the default. |
| match | Align the outgoing and incoming camera poses yourself. The clock smooths the rate across the boundary. For one linear path spanning multiple rows use `timing.path`. |
| swap | Overlap two registered images in place over .12 editorial seconds on each side. Set `radius` to change this half-width. Keep the subject aligned in both views. |
| pan | Same window, with `turn` in radians, default .15. Optional `push` adds a dolly. |
| push | Same window, with `push` as a focus fraction, default .16. Optional `turn` adds a pan. |
| whip | A hard cut with true camera samples on each side. Defaults are `out: -.16`, `in: .16` radians, `push: .026`, `radius: .108` playback seconds per side. Flip both signs to reverse direction. |

Shutters take a fresh set of equally weighted exposures entirely inside one shot. Default shutter width is 1/60 s. Optional `samples` chooses 2 to 16 samples. Adaptive defaults use 2, 4 or 8 samples for whips and 6, 3 or 2 during launch. Reserve `pan` and `swap` for aligned surfaces. Use `whip` when changing locations. A match joins timing, so the authored endpoints still need to line up.

