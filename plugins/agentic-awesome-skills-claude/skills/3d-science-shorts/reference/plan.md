# From spoken lines to shot references

Run these commands from the kit folder. Replace `PROJECT` with your own folder. Put plain English narration in `PROJECT/script.txt`, encoded as UTF-8. Each nonblank line is one spoken phrase. Line endings affect delivery. You can decide where the camera cuts later.

```sh
python scripts/voice_plan.py PROJECT
```

Local Kokoro writes `build/voice.wav`, `build/script.txt` and `build/words.json` inside the project. Each recording row contains words with spelling `w`, start `s` and end `e` in seconds. Review any estimated starts. The recording ends with 0.60 seconds of room for the last image. The default voice is `am_michael`. An explicit `--speed 0.96` or `--gap 0.18` disables automatic pace adjustment. For a second project with identical spoken lines, use `--reuse-from OLD_PROJECT` alone. This checks both the words and the recording hash.

## Start with the hardest moment

Put the camera close to the most extreme action, already under way. In a harbour rescue, open on water hitting hot rock and steam blowing past the hose operator. Save the wide view for later. Name the danger and the surprising act in the first few spoken words so the first caption carries the stakes.

Follow one person from the opening through the work to the result. Plan the final two shots before writing the middle. Show what physically changed, then return to the same person with the outcome still visible. For a harbour, show the stopped flow and open entrance from above, then show the operator overlooking boats passing through that gap.

For a moving picture-book look, use [living stills](alive.md) to add effects such as a streaming jet or drifting spray after checking the pictures. A person turning a crank needs a separate clip. You can film one or use an image-to-video tool. Check its price for the selected shots and approve the total before ordering any clips.

## Write the visual plan

For a four-shot exercise, use these lines in `script.txt`.

```text
Flooding? Mira opened the gate.
Her crank wound up the chain.
The water rushed into the spillway.
Mira watched the steps reappear.
```

Save this as `PROJECT/plan.json`.

```json
{
  "style": "Lifelike miniature, morning sidelight, textured materials, no text, letters, numbers, logos",
  "cutaway": "Slice through only the surface named in the shot, keeping a narrow cut rim, shaded interior and wet surroundings visible.",
  "cast": {
    "MIRA": {
      "description": "Adult lock keeper with cropped black curls, slate overalls and tan gloves.",
      "hero": true
    },
    "GATE": "Green timber sluice gate with a brass crank, an iron chain drum and a chip on its left edge."
  },
  "shots": [
    {
      "say": "Flooding? Mira opened the gate.",
      "image": "Tight low angle. Floodwater bursts under the rising green GATE on the right. MIRA leans into the crank on the left. Show her creased glove around the handle, a brass glint and spray flying at the lens.",
      "motion": "The wrist turns, the gate rises and spray crosses the lens.",
      "cast": ["MIRA", "GATE"],
      "cutaway": false,
      "move": "push"
    },
    {
      "say": "Her crank wound up the chain.",
      "image": "Side close-up of the GATE drum housing cut open on the wet bank. MIRA cranks on the left. At centre show the chain winding around the drum, oil on the axle and a water bead hanging from the iron lip.",
      "cast": ["MIRA", "GATE"],
      "cutaway": true
    },
    {
      "say": "The water rushed into the spillway.",
      "image": "High view. Slice the near stone bank beside the raised GATE. Show water dropping into the spillway on the right, a white foam curl below and the top step emerging on the left.",
      "cast": ["GATE"],
      "cutaway": true
    },
    {
      "say": "Mira watched the steps reappear.",
      "image": "From the same side, frame MIRA in profile on the left looking down at three exposed steps. The raised GATE stays on the right. Show damp treads, a dark tide mark and drops on her tan glove.",
      "cast": ["MIRA", "GATE"],
      "cutaway": false,
      "move": "pull"
    }
  ]
}
```

Keep all `say` words in exact order, including case and punctuation. Whitespace can change. Aim for 1.5 to 4 seconds per shot. Give each scene three details that a phone viewer can see. Keep hands in contact with tools and place the person, the machine and the point of action explicitly.

### Keep the cast recognisable

Each cast ID can have a plain description or an object containing `description` and an optional boolean `hero`. Mark at most one person with `"hero": true`. Older plans with only plain descriptions still work. The prompt writer warns if the marked person is absent from the first or last shot and suggests a middle appearance if needed. You decide the framing and list the IDs yourself.

Give every recurring person, machine and place a unique filename-safe ID. Reuse the same machine ID and tight crop every time that machine appears, including inserts. Keep a recognisable detail like a paint chip on the same side. Share the look through the written `style` line. Include a place ID **only when that place is visible**. A wide harbour view might use `["TOWN", "PIPE"]`. A close cutaway of the pipe against hot rock uses `["PIPE"]`. Attaching the town to every shot can repeat the skyline and angle.

For a shot with no recurring subject, use `"cast": []`. That prompt opens with `Make this shot:` and asks for a NEW shot without requiring any files.

### Show the science in place

Use `"cutaway": true` to slice open part of the actual scene. Keep the surrounding ground, light direction, scale and contact shadows. Aim for roughly 60% cutaways when they clarify the story. For a matched pair, copy the same angle and position into both `image` descriptions. For example, put the black pipe across a crack in the lava, with its cut face centred and the sea light coming from the right. Show the empty bore, buckled rim and reflected heat. In the next shot, keep the same crack and crop, then show the round rim, blue water inside and steam on the outside.

### Plan the edit

`motion` describes the desired action for optional clips. `alive` gives the local renderer the measured boxes and flow directions. Set `alive.move` to choose its camera. `move` controls the camera on a still. Omit it for the default rotation or choose `push`, `pull`, `drift-left`, `drift-right`, `drift-up`, `drift-down` or `still`.

Use optional `avoid` boxes to keep captions off faces, bodies and the key action. Older `faces` boxes work as an alias. Optional `overlays` can count a measured quantity over the shot. Leave lettering and numbers out of the picture itself. See the [editing guide](edit.md) for box coordinates, counters and clips.

## Prepare and crop references

```sh
python scripts/prompts.py PROJECT
```

Read the timing notes and adjust shot boundaries as needed. If a recording is missing, durations are rough estimates. Generate one reference sheet from `prompts/cast.txt` with a free image tool of your choice. Save it as `PROJECT/cast.png`. Skip this step if the cast is empty.

Measure each subject's own crop in displayed pixels from the top left. Use `[left, top, right, bottom]` with the right and bottom edges excluded. For example, on a 1600 by 800 sheet with two subjects, `PROJECT/boxes.json` might contain the following.

```json
{"MIRA": [25, 30, 770, 780], "GATE": [840, 30, 1575, 770]}
```

```sh
python scripts/prompts.py PROJECT crop --sheet PROJECT/cast.png --boxes PROJECT/boxes.json
```

Inspect each lowercased crop in `refs/`. Make a separate tight crop for each subject or place. Exclude neighbouring cells and sheet borders. For each numbered prompt, attach only the files in the matching `refs_for/sNN.txt`. Never attach the full sheet.

Each list contains one project-relative path per line, in shot cast order. Keep the final newline after the last path so parallel tools read every crop. For zero references the file is completely empty, with no paths or blank lines. Rebuild prompts after changes to the plan and use only the current shot numbers.
