# Editing an episode

Use a fresh working folder. Edit `story.json` as UTF-8 JSON with finite numbers and double quotes. The renderer takes this file and the chosen timing data into `build/preview.html`, which still needs the installed skill. The MP4 is portable. Keep the bundled examples intact.

## Choose the story format

Run one of these commands from the skill folder. Replace `EPISODE` with a fresh working folder. The default copies the [turtle example](../examples/turtle/story.json). The second command selects the [harbour example](../examples/harbour/story.json).

```sh
python scripts/new_story.py EPISODE
python scripts/new_story.py EPISODE --example harbour
```

For a story assembled from named objects, use `"subject": "blocks"`. Each shot selects an instance by its ID in `scene`. Use the [harbour story](../examples/harbour/story.json) for a complete example and [camera moves and captions](moves.md) for a short working example. Select views and options from [coastal scenes](coast.md), [people and transport](crew.md), [machines](machines.md) and [the clinic](clinic.md). A shot's optional `move` adjusts the selected view.

The rest of this guide applies to the dedicated turtle and parts formats.

## Start with the visible change

Sketch the beginning, the inside view and the outcome. For a new mechanism choose `"subject": "model"` and author a new `parts` array. Start with `"action": {}` and `"highlights": []`. Replace the sample's title, colours, height, rows, framing and timing. For a different view of the same kind of box turtle use `"subject": "turtle"` and the dedicated actions below.

| Field | How to write it |
| --- | --- |
| `title` | Use a nonempty string for the episode title. It stays off the picture. |
| `shots` | Begin at `at: 0`. Each row has an exclusive `end` in planned seconds. The next `at` must equal that end. The final end sets the planned duration. |
| `scene` | Each row selects `park` or `clinic`. Several rows can share a place. A single row can contain several camera moves. |
| `voice` | Give every row one nonempty English line. Its whitespace-separated words drive captions and action timing. Punctuation affects narration. |
| `groups` | Optional array of phrase lengths, each 1, 2 or 3. Their sum must equal the row's word count. The default groups mostly in pairs. Set `"caption": false` to hide one row's text. |
| `tail` | Use `0.6` for the planned breath after the last word. Leave room for it in the final row. The recording script adds 0.60 s independently. |
| `camera` | Supply at least two keys at strictly increasing planned times, starting at zero and covering the full plan. |

## Planned time and playback time

The camera, actions and part entrances use **planned seconds**. Stills requested with `--times` use **playback seconds**. A silent `--draft` spaces words evenly inside each planned row, reserving the final tail. Use the draft workflow to preview edits to your own episode.

After recording, `build/words.json` holds each word's text `w`, start `s`, end `e` and `estimated` flag. The clock maps each actual start to its planned position, then interpolates between adjacent starts and finally to the row end. A pause can slow one movement while leaving the next aligned. The last interval includes the tail.

For a zero-based word index `k` in a row of `n` words, its planned position is `at + (end - at - finalTail) * k / n`. Use zero for `finalTail` outside the last row. For example, `["wire", 3, 3]` targets the fourth word of the fourth row. Inspect that action at `shots[3].words[3].s` in the new recording.

Captions start on the group's first word. A gap can split a group when the next word would start 0.94 s or more after its first. A cue clears on a new cue, a row change or after 1.17 s. Check estimated starts and punctuation on the sheet. Adjust the script or grouping in the source data and rerun the voice step.

## Camera and joins

A key is `[second, width, x, y, z, yaw, elevation, roll, fov]`. The target is in world coordinates. The floor is y = 0, right is positive x and the camera starts on the positive z side at zero yaw. Positive elevation looks down. Angles use radians except the optional vertical field of view, which defaults to 49 degrees.

Width is the horizontal span at the focus plane. Reduce width for a closer view. Set the target on the contact point to bring it into focus. Keep yaw continuous through an orbit. Inspect halfway between keys as well as at them. Fast turns and pushes can trigger several shutter samples.

The turtle example uses fast camera moves to carry both changes of place. The example uses `"wipes": []` so each frame shows a single place. For a brief blend, list the exact start times of incoming rows in `action.wipes`.

The optional `action.rack` array holds the start and end in planned seconds followed by two focus offsets in scene units. Positive values push focus farther from the lens. The example shifts focus from the worker to the turtle and returns to the camera target over 45% of the shift duration. Omit this array to follow the target throughout.

## Build a new object

Set `height` to the centre of the moving rig above the floor, default 0.56. Allow for slight sway and tilt. Each part uses local coordinates.

- `shape` can be `box`, `sphere` or `ring`. Set `at` to its centre and `size` to three positive values. Box sizes are full side lengths. Sphere sizes are radii, so unequal values make an ellipsoid. A ring scales a torus in the xy plane with centreline radius 1 and tube radius 0.17. Rotate it about x by 1.571 radians to lay it flat.
- Set `color` to a six-digit hex string and `gloss` to a positive shininess value. Use a higher value for a tighter reflection. A narrow second rim can catch the light beside a dull main surface.
- `rotation` is an xyz array in radians. `spin` adds radians per planned second to the part's own y rotation. A part turns about its own centre. Build a balanced rotor as one centred bar.
- `enter: [start, end]` scales a part up while moving it from `at + offset` to `at`. `offset` defaults to zero. A numeric `exit` hides the part at that planned second. To reveal a section, build the inner layers first and hide a separate outer cap on the reveal word.

### Four-second geometry check

This fictional test has no external factual claims. Copy the full block into a new working `story.json` and run the draft stills check. The blue crossbar should rotate on a fixed pin while the gold rim settles around it. Inspect the clearance halfway through the entrance and the rim's contact with the base at the end.

```json
{
  "title": "The spinning bar",
  "subject": "model",
  "height": 0.38,
  "tail": 0.6,
  "action": {},
  "highlights": [],
  "parts": [
    {"shape":"box", "at":[0,-0.23,0], "size":[2.42,0.34,2.42], "color":"#14394b", "gloss":15},
    {"shape":"box", "at":[0,-0.03,0], "size":[2.37,0.06,2.37], "color":"#3f6977", "gloss":42},
    {"shape":"sphere", "at":[0,0,0], "size":[0.83,0.075,0.83], "color":"#dceae8", "gloss":24},
    {"shape":"sphere", "at":[0,0.16,0], "size":[0.105,0.18,0.105], "color":"#c88a38", "gloss":80},
    {"shape":"box", "at":[0,0.21,0], "size":[1.35,0.10,0.20], "color":"#145bda", "gloss":56, "spin":2.1},
    {"shape":"sphere", "at":[0,0.31,0], "size":[0.145,0.075,0.145], "color":"#f2bd61", "gloss":80},
    {"shape":"ring", "at":[0,0.119,0], "size":[0.99,0.99,0.70], "rotation":[1.571,0,0], "color":"#ffb328", "gloss":66, "enter":[1.62,3.24], "offset":[0,2.1,0]}
  ],
  "camera": [
    [0,3.65,0,0.51,0,-0.68,0.57,-0.02,52],
    [0.8,2.44,0,0.55,0,-0.42,0.75,0,43],
    [1.6,1.93,0,0.61,0,0.16,0.94,0.01,40],
    [2.4,3.04,0,0.92,0,0.52,0.53,0.02,49],
    [3.15,2.39,0.16,0.56,0.17,0.87,0.34,0,42],
    [4,3.54,0,0.48,0,1.12,0.88,-0.01,50]
  ],
  "shots": [
    {"at":0, "end":1.6, "scene":"clinic", "voice":"The blue bar spins.", "groups":[3,1]},
    {"at":1.6, "end":4, "scene":"clinic", "voice":"A gold rim settles around it.", "groups":[3,3]}
  ]
}
```

For a different story, try a layered specimen with nested ellipsoids on a base. Remove the front cover with `exit`, then move the lens from a side profile to the newly exposed layer. For a moving mechanism, arrange concentric rings, a support and a turning bar around one shared centre. Choose a different path, scale and ending for each. Check the real geometry and motion against two sources before describing either as fact.

## Turtle controls

`colors` can override `skin`, `shell` and `mark`. These actions share one pose. Keep their order and the matching camera targets together.

| `action` field | Planned motion |
| --- | --- |
| `crack` | A single time for showing the underside detail. It defaults to zero. |
| `lift` | Four times for starting the lift, reaching the turned pose, beginning to lower and setting down. The handler reaches ahead of the lift. |
| `section` | Start and end of the schematic view. Frame the underside during the turn. |
| `repair` | Start and finish of the plate and wire work. Place it within the supported part of the lift. |
| `wheels` | Start of docking, completion and removal. Each side rolls in with its bricks already fitted. Leave time between assembly and the walk for the glove to press the putty. |
| `walk` | Start and end of travel. Ground motion, feet and wheels share the pace. |
| `tracker` | Time to show the radio. Align it with the unassisted return. |

Top-level `highlights` entries are `[name, rowIndex, wordIndex]`, both indices zero-based. Use each name once. The turtle's named light cues are `fracture`, `plate`, `wire`, `bricks`, `wheel`, `putty`, `foot` and `tracker`. The wheel and brick cues catch only the hub pins and coupling lips. Other cues tint the visible part and cast local light on neighbouring surfaces. The extra `park`, `lift` and `home` markers give timing references only. Changing a marker moves the light timing. Adjust the corresponding action and camera separately.

The custom parts format has no mesh tags, hand targets or independent joints. It cannot attach the turtle's local lights or gloves to a new shape by renaming it. Use material contrast, moving parts and focus for these models. Choose a simpler view if a scene needs motion the data cannot represent.
