---
name: 3d-science-shorts
risk: critical
source: https://theoardley.com/r/3d-science-shorts/
source_type: community
license_source: https://theoardley.com/dl/3d-science-shorts.zip
license: MIT
date_added: "2026-12-13"
description: "Create vertical science explainers with living stills or local procedural 3D, timed English narration and captions."
---

# 3D Science Shorts

## When to Use

Use this for a short vertical explainer where timing, narration and a visible physical change have to agree. Choose the illustrated route for existing artwork or the procedural route for a repeatable camera and scene.

## Examples

Ask for a shot plan comparing two pipes exposed to lava, or a local storyboard of a turtle swimming. Use the supplied examples as starting points and verify the claims before delivery.

Start with the change the viewer should be able to see. In the [harbour story](examples/harbour/plan.json), an empty pipe collapses on hot rock. A water-filled pipe keeps its shape. Use the same angle and scale for the pair so the audience can tell what made the difference.

Living stills give the film a moving picture-book look. The free pass can lift steam, roll waves and move lava. It cannot turn a head or make a machine lift a pipe. For subject action, supply a clip of the action or use the optional image-to-video step. Price each paid clip before ordering.

**Choose a route first.** For illustrated stills, follow the steps below. The default prints prompts for an image app the reader chooses. It needs no image API key. Use [the local 3D workflow](reference/procedural.md) for a video made entirely from scene code and local speech. That route uses `story.json`. The two routes have different build files, so give each a fresh project folder.

## Prepare a project

Run commands from this skill's directory with Python 3.11 in a project virtual environment. Replace `PROJECT` with a quoted path to a fresh folder outside this skill. Keep earlier versions and raw media. Run `python scripts/setup.py --stills --alive` for living stills. Omit `--alive` if you only need camera moves or supplied clips. If dependencies are missing, explain the free Python packages, Kokoro files and English word timer. Living stills use OpenCV and can reuse an existing `cv2` installation. With permission, run the same setup command with `--install` and repeat the check for `READY`.

For the harbour clip example, copy the [plan](examples/harbour/plan.json) and [sources](examples/harbour/sources.md) into the project. Save the [clip narration](examples/harbour/clip-script.txt) as `script.txt`. Name clips by position, starting with `clips/s01.mp4` for the hose strike. Set `clip_start` in seconds to select consecutive frames from a longer clip. Check the credit cost before generating any optional clips.

## 1. Write the script

Read two reliable English sources for each new factual claim. Prefer a primary account and an independent explanation. Record the links, sections, date checked, uncertainty and any shared reporting in `sources.md`. When the sources disagree, retain only the detail they support. Label schematic views and compressed time. Keep real names in the source notes when they add nothing on screen.

Write `script.txt` as plain UTF-8 English, one spoken phrase per line. Use this sequence where the story supports it.

1. Open close to the most extreme moment, with the action already happening. Let the first caption name the danger. Put the surprising response in the same opening line. Save the establishing view for later.
2. Show someone trying it. A sceptic can give the viewer a reason to doubt the outcome.
3. Use “But” for a setback the camera can show. Make the viewer see the failure before explaining it.
4. Use “You see” to explain the cause with an everyday comparison. A section through a moving part can carry this beat.
5. Use “So” to show the fix. If a second complication follows, pair it with the next attempt.
6. Ground “That’s why” in a verified fact. Plan two final shots. Show the physical result, then return to the same view to show what changed over time. End on the person who did the work with the result still visible.

## 2. Record narration before setting cuts

Run `python scripts/voice_plan.py PROJECT`. Review estimated word starts and the longest gap. This produces the local Kokoro recording, its script and `build/words.json`. Timing follows the recorded speech. If the script changes, re-record and recheck all shot boundaries. Leave music and generated sound effects out.

## 3. Plan the images

Follow the [plan and crop guide](reference/plan.md). Write one style line ending in `no text, letters, numbers, logos`, a cutaway description and a dictionary of recurring people, places and props. Give each a stable ID. Mark one person with "hero": true alongside their description in the cast entry. Show that person in the first shot, working in the middle and seeing the outcome at the end. Repeat the same physical description across views. Keep characters original, clothing and props unbranded, and anatomy schematic.

In each shot, put the exact spoken words in `say`, describe the new camera angle and positions in `image`, and write a physical action for an optional clip in `motion`. Use a place reference only when that setting is visible. Slice open the scene in place for a cutaway. Keep the same machine crop whenever it reappears. List the visible IDs in `cast` once each and set `cutaway` to true or false. Specify who stands where, which hand touches the prop, where the light comes from and how the background gives scale. Keep faces and the important action away from the caption area around 69% of the image height.

Aim for 1.5 to 4 seconds per image. For a mechanism, roughly 60% sectional views can help. Use a section when it reveals a cause. Use the other views to establish location, scale and consequences.

Run `python scripts/prompts.py PROJECT`. Fix any mismatch between the joined shot narration and the script, including punctuation. Check the timing and hero warnings. Move words between shots to improve the cut while preserving every word in order.

## 4. Generate the cast sheet and isolate the references

Use `prompts/cast.txt` once in the chosen image app. Save the sheet as `cast.png`. Measure tight pixel boxes around each individual and put them in `boxes.json`. Skip this step if the cast is empty.

```sh
python scripts/prompts.py PROJECT crop --sheet PROJECT/cast.png --boxes PROJECT/boxes.json
```

Open every crop. Reject fragments of adjacent people, a second object or a sheet border. **Never send the whole sheet as a shot reference.** Its grid can reappear in the final picture.

## 5. Make the stills

Run `python scripts/stills.py PROJECT` for the numbered prompts, separate crop lists and destinations. Start each as a NEW shot. Carry over appearance from the crops and let the shot description determine the framing. Attach only the files in the matching `refs_for/sNN.txt`. Save clean 1080 by 1920 PNGs starting at `shots/s01.png`. Keep lettering, labels and captions out of the pictures.

Default to manual generation. The [stills guide](reference/stills.md) explains fitting files and the optional paid providers. For a paid request, quote the cost and identify the files that would leave the machine. Only the reader can approve it interactively. Keep credentials out of prompts and project files.

## 6. Check the pictures together

Run `python scripts/stills.py PROJECT check`. Review the newest sheet in `build/` at phone size and each source at full resolution. Check that the cast, light, horizon and contact points agree through cuts. Look for three legible details per frame, such as a dented fitting, a wet cuff and a shadow falling across the deck. Correct missed references, shifted faces, accidental writing and ambiguous sections before editing.

## 7. Make living stills locally

Open each finished PNG. Follow [living stills](reference/alive.md) to add an `alive` object to each shot that needs a local effect. Box only the pixels that should move. For the harbour opening, follow the jet from the brass nozzle to the rock. Keep the gloves and helmet outside the spray mask. Measure the boxes on the actual artwork.

```sh
python scripts/alive.py PROJECT --masks
python scripts/alive.py PROJECT --shot 1
python scripts/alive.py PROJECT
```

Check the mask previews in `build/masks/` before running the second command. Replace `1` with a marked shot number. Watch that clip at phone size and look for movement leaking onto solid edges. Correct the boxes and recheck before making the remaining clips. Existing clips are skipped by default. Keep the camera locked with `"move": "still"` inside `alive` for a matched comparison. Shots without an effect can use the editor's camera alone.

## 8. Edit and deliver

On each finished image, mark faces, bodies and the key action with `avoid` rectangles. Existing `faces` boxes also work. Check the example boxes against the actual pictures and adjust them. For a changing measurement, put a [counter](reference/edit.md#animate-a-measured-value) in the `overlays` list for that shot. Use sourced values and leave the upper third clear. To reach a value as the narrator says it, set `word` on the counter. Check that the number holds long enough to read after the word.

Run `python scripts/edit.py PROJECT`. See [editing and captions](reference/edit.md) for clip and framing controls. The editor times each shot to its words, applies camera motion to stills and uses matching local `clips/sNN.mp4` files when available. Use `--stills-only` to ignore the clips. If the reader wants to animate shots elsewhere, give them the individual `motion` lines. Quote any paid service and wait for permission before submitting material.

Keep the narration alone by default. If the reader supplies a short whoosh and requests it, add `--fx FILE` to the edit command. See [cut sounds](reference/edit.md#add-your-own-whoosh-at-cuts) for timing and levels.

Check every cut, whip and long-shot punch at full size. Review the short white captions with shadow, especially first and last words, phrase breaks and faces. Keep the captions at a consistent lower-middle height. With whip cuts, check that captions and counters clear the blurred frames. Use `--cuts hard` for a clean cut, especially if a counter must land on a word right at the cut. Check labels, units and the first and last values against the sources. Check the exported soundtrack loudness and true peak. Deliver the MP4, cover, contact sheet, plan, exact script and source notes. Report any unverified details. Leave publication to the reader.

## Limitations

English timing estimates need a listening pass. Treat the geometry as illustration, never as simulation evidence. Use only trusted local projects and reviewed scene code. The renderer launches a temporary browser profile with file access and local debugging. Software rendering relaxes GPU safeguards. Avoid it for untrusted inputs. Setup can install packages and download models. Confirm those changes first. Obtain separate consent for any paid requests and reference uploads to OpenAI or Google. Keep keys out of project files and logs.

## Provenance

Adapted from the MIT-licensed TheOardley kit, archive SHA-256 `db62dae793dfbd6f3d8e226fc71198a6d257d1e9b9f000107c9652be4db60e31`. See [LICENSE](LICENSE) and [Three.js notices](renderer/vendor/LICENSE).

The renderer uses local MIT builds from the three npm package. The r160 module uses the compact distribution to fit the review limit. Both r128 and r160 draw UUID words from Web Crypto. The renderer needs a current browser with `crypto.getRandomValues`. All other library code is unchanged.
