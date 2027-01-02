# Real footage: cutting and grading

## Edit recorded speech

Start from an authorized local copy. The external kit's optional `talk.py` transcribes speech and proposes cuts in `talk.cut.json`. Review the tool, dependencies and model first. Get permission for downloads and processing. If those are unavailable, work from a supplied transcript with timecodes.

Check names, accents, overlapping voices, false starts and deliberate repetition against the original. Show the proposed omissions in context and get approval before applying cuts. Preserve meaning and keep the original take. Cut picture and sound together, cover jump cuts with a relevant detail and time graphics to the retained words. Check captions against the edited sound and keep text clear of faces.

## Bring a clip in

```bash
node "$SKILL"/scripts/footage.mjs DIR --in interview.mov --name talk --from 12 --to 40
```

This extracts exact frames, lists where shots change, and draws `build/footage-talk.png`. Look at that sheet before choosing. Then:

```html
<img class="clip" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
<script src="build/footage.js"></script>
```
```js
s.footage('.clip', 'talk', { in: 2.4 });                 // from 2.4 s into the clip
s.footage('.clip', 'talk', { in: 2.4, speed: .5 });      // half speed
s.footage('.clip', 'talk', { speed: t => 2 + (t < 1 ? t * 3 : 3 + (t - 1) * .4) }); // speed ramp: returns source seconds
```

`footage.mjs` takes pictures only. To keep the clip's sound, extract it to WAV and use it as a voice line, or as `file` in `sound.json`.

## Cutting

- Cut on movement: the hand starts to lift in one shot and finishes in the next.
- Each new shot should change size or angle clearly. A small change looks like a mistake.
- Let the sound cross the cut. Bring in the next voice 0.2 to 0.5 s before its picture (J cut), or hold the picture's sound under the next shot (L cut).
- Remove the breath before the first word and the settling after the last one. Most clips improve when a third is removed.
- Keep an interview's meaning. Do not join words into a sentence that the person did not say.
- Hold a steady shot for 2 to 4 s. A detail needs less, a wide view needs more.

## Framing

`object-fit: cover` with `object-position` reframes a wide clip for vertical. Tween `scale` from 1 to 1.06 across a still shot for a slow push. Keep eyes on the upper third, with space in front of the face.

## Grading

Correct first, then style. `v.grade()` works like lift, gamma and gain wheels, for the whole film or one selector:

```js
v.grade({ gamma: 1.08, gain: [1.03, 1, .95] }, '.clip');                       // brighter middle, warmer lights
v.grade({ lift: [0, .012, .035], gain: [1.05, 1, .93], saturation: .88 });     // cool shadows, warm lights
```

1. **Balance:** something neutral in the shot should look neutral.
2. **Exposure:** set faces with gamma, black with lift, and the brightest areas with gain.
3. **Match:** compare neighbouring shots on the contact sheet and bring the odd one closer.
4. **Style:** move each value by 0.05 or less. If you can see the grade, halve it.

Phone and log footage needs care. HDR clips look grey until they are tone-mapped, and `footage.mjs` warns about them. Log footage needs its camera's own LUT: `ffmpeg -i log.mov -vf lut3d=camera.cube -crf 12 corrected.mp4`, then import the result.
