# Living stills

Use this free local step after [checking the stills](stills.md). Living stills have a picture-book look. They move texture already in the image. A jet can stream out of a hose while the hand stays planted on the coupling. For a changing grip, a turning wheel or a new viewpoint, supply a separate clip.

Run `python scripts/setup.py --stills --alive` from the skill folder to check the dependencies, including OpenCV. Replace `PROJECT` below with the project folder. No video service is needed.

## Mark one finished picture

1. Open the fitted `PROJECT/shots/s01.png` at full size. Pick the movement that explains the shot. Trace the jet from nozzle to impact and the steam rising above it. Keep the glove, nozzle, rock edge and their contact shadows fixed.
2. Measure each moving patch from the top left. Use `[left, top, right, bottom]` with each x divided by 1080 and each y by 1920. All four values must be between 0 and 1. Each box must cover at least one pixel in each direction. Split a diagonal stream into smaller boxes where it passes a person.
3. Add the `alive` field to the existing shot in your [shot plan](plan.md). Measure fresh boxes for each new picture. This example assumes a hose on the right, steam on the upper left and lava flowing down to the left.

```json
{
  "alive": {
    "spray": [{"box": [0.34, 0.39, 0.57, 0.45], "flow": [-1, 0.15]}],
    "steam": [[0.16, 0.18, 0.32, 0.37]],
    "lava": [{"box": [0.09, 0.44, 0.28, 0.61], "flow": [-0.3, 1]}],
    "ash": false,
    "move": "push"
  }
}
```

Read `flow` as `[dx, dy]` on screen. Positive x points right and positive y points down. Trace lava downhill, spray away from the nozzle and waves towards the shore. Use a nonzero vector about one unit long. Lava uses direction alone. For spray and waves, keep each component between -2 and 2. Longer vectors increase travel.

| Field | What to mark |
| --- | --- |
| `lava` | Give each glowing run a box and flow. Embers rise from the strongest selected areas. |
| `spray`, `waves` | Give each stream or swell a box and flow. Spray selects pale highlights. Waves move the whole patch. |
| `steam`, `smoke` | List boxes over white rising vapour or drifting grey smoke. Keep clear of reflective clothing. |
| `clouds`, `water` | List boxes over drifting sky or shimmering water. Leave rooftops, hulls and walls outside. |
| `churn`, `glow` | List boxes inside a liquid-filled pipe or along a hot seam. Keep the rim fixed. Glow pulses without shifting the seam. |
| `ash` | Set to `true` for falling particles across the entire picture. Omit for a clear view. |

For a matched comparison, set `alive.move` to `still` on both shots. Other choices are `push`, `pull`, `drift-left`, `drift-right`, `drift-up` and `drift-down`. The camera uses `alive.move` first, then the shot's `move`, then `push`.

## Check the masks first

```sh
python scripts/alive.py PROJECT --shot 1 --masks
```

This writes only a preview at `PROJECT/build/masks/s01.png` and works before recording narration. Compare the source with each labelled panel. White rectangles show the requested boxes, cyan shows the selected pixels and yellow arrows show flow. Check the camera and ash settings in the source header.

- If cyan touches a person, sign or house wall, shrink or split the box. Edges feather beyond the outline. Orange roofs can pass the lava test and a blue wall can shimmer like water. Leave a margin and check again.
- If a panel says `EMPTY`, inspect the colour inside the box. For lava, OpenCV selects hue 6 through 32, saturation above 110 and brightness above 150 in its 8-bit HSV scale. A 21 by 21 pixel dilation widens the hot selection before smoothing. Steam and spray need pale pixels. Move the box to the visible material or omit the effect.
- If the lava arrow points uphill, change the relevant sign in `flow`. Repeat the preview until fixed edges stay clear.

## Watch the clip before the full edit

```sh
python scripts/alive.py PROJECT --shot 1
python scripts/alive.py PROJECT
python scripts/edit.py PROJECT
```

Run the first command with the [recording and word timings](edit.md) ready. Inspect `PROJECT/clips/s01.mp4` at the start, middle and end. Check that the jet stays connected, the glove holds its shape and the steam lifts away from the rock. If a box needs changing, preview again, then use `--shot 1 --replace` to rebuild that clip. Replacement saves the old clip under `build/alive-*/`.

Once the first clip looks right, run `python scripts/alive.py PROJECT --masks` to check the remaining selections. The second command above processes all marked shots and skips existing clips. Each silent 1080 by 1920 clip runs at 30 fps for its narration span. With an external recording, pass the same `--wav narration.wav --words narration_words.json` pair to both clip generation and editing.

Keep `build/alive/sNN.json` with its matching clip. The editor checks the clip hash and uses the saved camera motion to track protected areas without repeating the move. Mark `avoid` boxes on the original still around faces and the full path of the key action. They protect against captions and counters. They do not mask motion effects.

Check the final edit at phone size. Captions should stay near the same lower-middle line, clear of the action. Watch each [counter](edit.md#animate-a-measured-value) reach its exact number above the label. For a word-timed counter, check the hold through any following cut. Use `python scripts/edit.py PROJECT --cuts hard` to remove whip blur. Add `--no-punch` to disable the mid-shot zoom too.

## Reuse a separate specification

An existing `PROJECT/spec.json` can hold settings keyed by shot number. Use `--spec FILE` to select another file.

```json
{
  "s02": {
    "water": [[0.12, 0.61, 0.45, 0.75]],
    "waves": [{"box": [0.56, 0.61, 0.88, 0.75], "flow": [-0.8, 0.6]}],
    "move": "still"
  }
}
```

An inline `alive` object replaces that shot's entire fallback entry. Set `"alive": {}` to skip generation for that shot. An existing MP4 still takes priority in the editor. Use `--stills-only` on the edit command to ignore all clips.
