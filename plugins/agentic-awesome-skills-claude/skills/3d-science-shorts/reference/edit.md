# Cut a short to a local recording

From the kit folder, run this once the pictures and the local Kokoro recording are ready.

```sh
python scripts/edit.py PROJECT
```

Replace `PROJECT` with the project folder. Use a writable copy if you want to keep an earlier export. The editor uses Pillow, NumPy and the FFmpeg binary supplied by imageio-ffmpeg. It needs no account or image service.

## Choose stills or clips

[Living stills](alive.md) have a picture-book look. Steam can rise and water can ripple while a person holds one pose. A plain still gets camera motion only. For action such as a hand turning a wheel, supply footage you filmed or generate a clip for each shot that needs it. Generation is optional and costs credits. Check the total price and get approval before ordering.

Start close on the action at its most extreme moment. Name the danger and the unusual response in the first spoken line. Use the same main character and machine references whenever they return. Keep cutaways in the scene by slicing the object or ground open where it stands. Show the result in the last two shots and finish on the main character.

## Prepare the edit

- Keep `script.txt`, `plan.json`, `build/voice.wav` and `build/words.json` together in the project. Every spoken word must match the plan in order. You can regroup shots across recording lines.
- Save opaque 1080 by 1920 PNGs as `shots/s01.png`, `shots/s02.png` and so on. Place important detail away from the outer edges. Let three cues survive a phone-sized preview, such as a contact shadow, a glint on a wet surface and a tool meeting its target.
- Save each raw 9:16 square-pixel MP4 by **shot position**. The first shot uses `clips/s01.mp4`, even when the source image is called `s05` as in the harbour example. The editor uses the matching still where a clip is missing, ignores clip audio and stops on a bad clip. Use `--stills-only` to skip the clips folder.
- Protect faces, bodies and the key action on the full source picture before the camera move. Add these optional fields inside the shot object.

```json
{
  "move": "drift-left",
  "avoid": [[0.35, 0.21, 0.62, 0.42], [0.19, 0.45, 0.66, 0.58]]
}
```

Each box is `[left, top, right, bottom]` in fractions of the image width and height from the top left. For a moving subject, enclose its full path. The earlier `faces` field still works. If you include both, the editor protects the combined set of boxes. There is no automatic detection. The editor tracks protected areas through the camera move and reserves counter space too.

Captions share a centre line 69% down the frame. The editor tries different sizes and line breaks at that height before moving a phrase. When an overlap remains, it chooses the nearest safe height for the entire phrase. The centre stays in the lower half and the bottom edge stays at or above 86% of frame height. If nothing fits, check the boxes or reframe the shot.

## Choose where a clip starts

An eight-second clip can supply a two-second shot without trimming it first. To start on the action, add `"clip_start": 1.5` inside the shot in `plan.json`. Use a nonnegative number of seconds from the start of the source clip. Set it to `0` to keep the very first frame.

If you omit `clip_start`, the editor skips the first second when the clip is at least one second longer than the narrated shot. Otherwise it starts at zero. The editor takes the first native frame at or after `clip_start`. At 24 fps, `"clip_start": 0.3` falls 7.2 frames into the clip, so the first selected frame is zero-based frame 8. If too little footage remains, the editor moves the start back to fit and reports the adjustment.

The editor compares the source frame count with the frames needed at 30 fps.

- **More frames.** It takes a window of consecutive source frames, one per output frame. A 24 fps clip plays at 1.25 times its original speed without repeating frames.
- **Same count.** It uses every frame once, starting at zero.
- **Fewer frames.** It stretches the whole clip from the first frame to the last and reports which shots stretch. Choose a longer clip if you see judder.

For example, a two-second shot uses 60 frames. With an eight-second source at 24 fps and the default start, the editor prints this line.

```text
s04.mp4  window 1.00-3.50 s of 8.00 s (60 of 192 frames)
```

The last frame ends at 3.50 seconds in the source clip. In the run's `edit.json`, check `clips` for the selected mode, zero-based `start_frame` and exclusive `end_frame`. Review the first and last visible frames and adjust `clip_start` if the action misses the spoken cue.

## Animate a measured value

Add `overlays` to a shot. Use values supported by your sources and keep the spoken `say` text intact. For a measured height, count from zero to twenty metres.

```json
{
  "overlays": [
    {"type": "counter", "from": 0, "to": 20, "label": "lava height", "unit": "m", "at": [0.2, 0.8]}
  ]
}
```

The two `at` values are increasing fractions of the shot, from 0 on the first frame to 1 on the last. The default `[0.2, 0.8]` holds the opening value for the first fifth, counts for the middle three fifths and reaches the exact target at the second mark. Both marks snap to the nearest frame and stay within the clear frames. If they coincide, the final value takes priority. The target stays visible through the last clear frame of the shot.

Swap `from` and `to` for a countdown. The editor counts linearly with up to three decimal places based on the endpoints. Rounded values can repeat or skip between frames.

### Match the number to a spoken word

If the shot says “and buried a fifth of it”, make the number reach `20%` as the voice starts “fifth”.

```json
{
  "overlays": [
    {"type": "counter", "from": 0, "to": 20, "unit": "%", "label": "of the town buried", "word": "fifth"}
  ]
}
```

The editor matches the first occurrence of `word` in this shot, ignoring case and punctuation. Its recorded start, rounded to the nearest frame, replaces the second timing mark. If you also supply `at`, keep the pair increasing. The first mark still sets the preferred start. For an early word the editor shortens the count. If the word starts on the first clear frame, the target appears immediately.

A word-timed counter holds the final value for at least 24 clear frames (0.8 seconds at 30 fps), including the frame that reaches the target. It can carry across a cut in the same position. Blurred frames stay blank and do not count towards the hold. Leave space in the following shot too.

If the word is missing or falls outside the shot, check its spelling, the shot boundaries and the recording. If it falls on a blurred frame, use `--cuts hard` or regroup the shots. If too little time remains in the film, choose an earlier word or give the ending more time.

### Check the layout

The large white number sits above the optional `label` with a soft dark shadow. A unit such as `%` joins the number as `20%`. A distance reads `100 m`. Keep both unit and label short. The editor measures the changing values and keeps one position in the upper third, clear of protected areas. Multiple counters share that space in list order. If a counter cannot fit, shorten the label or free space across its full visible span.

## Control timing and movement

The first shot starts at frame zero. Each following shot starts at its first word, rounded to the nearest frame. The final shot carries the recording through its tail. White captions follow the recorded starts in groups of two to five words with a soft dark shadow. They keep the plan's spelling and avoid ending on “a”, “the” or “your”. If the editor cannot fit a caption, revise the wording and update the recording to match. Supply `--font FILE.ttf` to choose a local bold font.

Stills cycle through push, drift left, push, drift up, pull and drift right. Clips keep their own camera movement by default. To set the camera on a plain still or a supplied clip, use `push`, `pull`, `drift-left`, `drift-right`, `drift-up`, `drift-down` or `still` in the shot's `move` field. A clip made by `alive.py` already contains its camera move. Keep its matching `build/alive/sNN.json` with the project. The editor checks the clip hash, skips a second base move and tracks protected areas through the saved camera motion. Mark boxes on the original still and allow room for local movement. When you replace a clip with different footage, check its boxes again.

By default, three frames on each side of a cut carry a directional whip. Every third whip runs vertically. For immediate cuts with no whip blur, run this command.

```sh
python scripts/edit.py PROJECT --cuts hard
```

`--no-whips` gives the same result. Shots longer than 3.8 seconds still punch in halfway. Use `--no-punch` separately to disable that move.

Captions and counters stay off all three blurred frames before and after each cut. A cue that starts during the incoming whip waits for a clear frame. The editor groups words around those gaps and keeps only runs of at least six consecutive clear frames per caption. A phrase spanning a cut may resume after the blur. If a phrase has no readable slot, the editor stops so you can regroup short shots or use `--no-whips`. The run report records each caption's visible `clear` intervals as zero-based frame pairs with an exclusive end. For a counter, `end_inclusive` marks the frame that reaches the target. Check `hold_frames`, `last_visible` and `clear` against the spoken word and the next cut.

## Reuse a matching recording

Only use this form when you already have the intended recording and its timing file.

```sh
python scripts/edit.py PROJECT --wav narration.wav --words narration_words.json
```

Supply both files explicitly. The editor ignores audio paths inside the plan. It accepts a matching Kokoro clock with its WAV checksum, or a JSON array of `[startSeconds, endSeconds, "word"]` rows. The array has no checksum, so check that it belongs to the WAV. The word count and sequence must still match. Differences in case or punctuation are allowed for this pair. If `script.txt` is absent, the plan provides the exact wording. If present, the script must match the plan.

## Add your own whoosh at cuts

The default edit contains narration only. To add one local whoosh you made or have permission to use, supply its file explicitly.

```sh
python scripts/edit.py PROJECT --fx whoosh.wav
```

Choose one short WAV, FLAC, MP3, AAC, M4A, Ogg or Opus file up to five seconds long. The kit includes no sound effects. A short rise and tail on either side of one clear peak work best. Use this option with two or more shots.

The editor decodes both files to 48 kHz stereo. It places the first sample with the greatest absolute amplitude in either channel exactly on each internal cut, using the actual video frame boundaries. There is no opening or ending hit. The effect's peak is set 21 dB below the narration's highest sample peak before final mastering. This measures amplitude, so two effects with different lengths or textures may sound different at the same peak level. The same gain applies to both channels.

At fast cuts the editor trims the tails at the halfway point between hits. Short fades soften the edges while keeping each peak on its cut. The narration and edit duration stay unchanged. `--cuts hard` and `--no-whips` affect the picture only. Leave out `--fx` to remove the sound effect. The run's `edit.json` records the source peak position and cut positions in stereo sample frames.

## Review the export

Look in `PROJECT/out` for `short.mp4` (1080 by 1920, 30 fps), `cover.jpg` (clean first-shot frame) and `sheet.jpg` (one labelled midpoint per shot). Successful edits replace these filenames. Review all faces and fast cuts in the film as well as the sheet. The decoded soundtrack's target is -14 LUFS within one LU, with true peak below -1 dBTP. Each run keeps its working folder under `build`, including the mastered track and an `edit.json` report with frame boundaries, caption text and measured levels after a successful encode.
