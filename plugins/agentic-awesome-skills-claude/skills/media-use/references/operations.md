# Media operations: agent guidance

Use trusted tools on a single-writer private copy. Authorize installations,
model downloads, cache writes, hosted data transfers, costs and publication
separately. Keep the original unchanged. Use only reviewed, self-contained
local files, never playlists or remote references. Use fresh output names.
Record source, rights, transformations and checksums locally. The external
CLI can share data between projects via its ledger and global cache.

## Cut / trim: keep a slice

```bash
ffmpeg -n -i in.mp4 -ss 00:00:12 -t 8 -c:v libx264 -c:a aac out.mp4   # re-encode, verify boundary frames
```

In-composition trimming usually needs **no new file**: a clip plays a sub-window
via `data-media-start` + `data-duration` (see `/hyperframes` → `references/format.md`). Only cut a
physical file when exporting/assembling outside the composition.

## Reframe / crop: change aspect ratio

```bash
# 16:9 -> 9:16, crop centered
ffmpeg -n -i in.mp4 -vf "crop=ih*9/16:ih,scale=1080:1920" out.mp4
```

For a non-destructive crop, set a `clip-path` on the element in the composition
itself (render-time, source file untouched) instead of re-encoding with ffmpeg.

## Montage / stitch: join clips

```bash
# Only for the three reviewed local files with matching time bases, streams and codecs.
(set -C && printf "file '%s'\n" a.mp4 b.mp4 c.mp4 > list.txt) &&
ffmpeg -n -f concat -safe 1 -i list.txt -c copy out.mp4
```

## Silence-cut / highlight: trim dead air, grab the best moment

```bash
auto-editor in.mp4 --edit audio:threshold=4% -o tight.mp4
scenedetect -i in.mp4 detect-adaptive list-scenes
```

Review silence and scene boundaries before encoding, especially breaths,
brief answers, ambient cues and intentional quiet. Thresholds are starting
points. Do not remove disfluencies without editorial approval.

## Exact error-diffusion dither

Use the local processor when the requested look specifically calls for
Floyd-Steinberg, Atkinson/Macintosh, Jarvis-Judice-Ninke, Stucki, Burkes, or a
Sierra variant. These are sequential error-diffusion algorithms, not the
realtime Bayer `effects.dither` shader.

```bash
node "<SKILL_DIR>/scripts/dither.mjs" \
  --input source.mp4 \
  --out source.atkinson.mp4 \
  --algorithm atkinson \
  --palette '#0f380f,#306230,#8bac0f,#9bbc0f' \
  --point-size 3

```

Available algorithms: `floyd-steinberg`, `atkinson`,
`jarvis-judice-ninke`, `stucki`, `burkes`, `sierra`, `sierra-lite`, and
`two-row-sierra`. The default is balanced Floyd-Steinberg with a black/white
palette. Palettes contain 2-6 `#rrggbb` colors in authored dark-to-light order;
reversing the order intentionally inverts the mapping. `--point-size` controls
1-20px blocks; `--brightness` and `--contrast` accept 0.5-2; `--detail` accepts
0.1-1.

The processor supports ordinary SDR images and MP4 video, preserves video
audio, and emits BT.709 MP4. It rejects tagged PQ/HLG input rather than silently
tone-mapping it. To animate the transformation, keep the original and processed
files as two real media layers and use the seek-safe GSAP timeline to reveal or
crossfade between them. Use the realtime Bayer shader instead when the dither
amount itself must animate continuously.

## Transcription

Use [model selection](../audio/references/transcribe.md) and inspect the
word times against the recording. With an approved, installed Parakeet
runner and cached model, an example is

```bash
node "<SKILL_DIR>/scripts/transcribe.mjs" --input talk.mp4 --engine parakeet --out talk.transcribe.json
```

If the local runner is absent the wrapper requires opt-in for the external
CLI and possible runtime/model setup. Stop and report missing prerequisites.

## Text-based editing (transcript cut)

`transcript-cut.mjs` is a compiler, not a wrapper: it turns word timestamps and
agent cut decisions into exact kept segments. It is provided even though the rest
of this file is guidance-only.

```bash
node "<SKILL_DIR>/scripts/transcript-cut.mjs" \
  --input talk.mp4 \
  --transcript talk.transcribe.json \
  --remove "12.41-15.02,88.3-91.7" \
  --remove-fillers "um,uh,like" \
  --cut-silence 0.8 \
  --plan
```

Review all kept intervals and full input duration. Only after approval, replace `--plan` with `--out talk.cut.mp4`. Check speech, timing, audio sync and final tail.

## Ducking (declare in-composition / bake for export)

B1, declare ducking in the composition. `audio-duck.mjs` emits a volume lane
as a `data-automation` attribute. Add it to the background `<audio>` element;
set `data-volume="1"` if the points specify the entire gain. Automation multiplies the baseline. Lane times are clip-local, so pass
`--composition` to let the script subtract the element's `data-start`.

```bash
node "<SKILL_DIR>/scripts/audio-duck.mjs" \
  --meta audio_meta.json \
  --target "#bgm" \
  --composition index.html
```

```html
<!-- auto-duck: #bgm under narration; add to its <audio> element -->
data-automation="{&quot;version&quot;:1,&quot;lanes&quot;:[{&quot;target&quot;:&quot;volume&quot;,&quot;points&quot;:[{&quot;t&quot;:0,&quot;v&quot;:0.6},{&quot;t&quot;:3.42,&quot;v&quot;:0.6},{&quot;t&quot;:3.57,&quot;v&quot;:0.15},{&quot;t&quot;:9.87,&quot;v&quot;:0.15},{&quot;t&quot;:10.27,&quot;v&quot;:0.6}]}]}"
```

B2, bake ducking only for exported or standalone files.

```bash
ffmpeg -n -i bgm.mp3 -i voice.wav \
  -filter_complex "[0][1]sidechaincompress=threshold=0.03:ratio=8:attack=200:release=400[ducked]" \
  -map "[ducked]" bgm.ducked.wav
```

Declare inside compositions. Bake only for assets leaving the hyperframes
pipeline.

## Publish loudness

Two-pass `loudnorm` measures first, then applies the measured values with the
target LUFS baked in. Substitute finite numbers from the first measurement for every angle-bracket placeholder, then measure the result. Confirm the delivery specification first.

Example social target, -14 LUFS:

```bash
ffmpeg -n -i mix.wav \
  -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json \
  -f null -

ffmpeg -n -i mix.wav \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=<input_i>:measured_TP=<input_tp>:measured_LRA=<input_lra>:measured_thresh=<input_thresh>:offset=<target_offset>:linear=true:print_format=summary" \
  mix.social.wav
```

Example podcast target, -16 LUFS:

```bash
ffmpeg -n -i mix.wav \
  -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json \
  -f null -

ffmpeg -n -i mix.wav \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=<input_i>:measured_TP=<input_tp>:measured_LRA=<input_lra>:measured_thresh=<input_thresh>:offset=<target_offset>:linear=true:print_format=summary" \
  mix.podcast.wav
```

## Image and video generation

Choose a specific authorized provider, model, input, rights and spending
limit before generating. Never bypass gated licenses with unverified weights.
Stop on missing hardware, authentication or uncertain charges. Never switch
providers, accounts or output types without separate approval. See
[provider setup](setup-providers.md) and [HeyGen options](heygen.md).

For a presenter, use licensed synthetic characters or an adult participant
with explicit consent for the specific use, script, voice and destination.
Keep private inputs off public URLs. Inspect the result, disclose synthetic
media appropriately and verify retention. Do not impersonate people.

## HEVC / H.265 sources

HEVC/H.265 sources need no conversion for **render** (FFmpeg pre-decodes all
input video) or for **preview** (auto-proxy transcodes and caches an H.264
copy on first use, disable with `--no-proxy` or `media.autoProxy: false` in
hyperframes.json). A manual H.264 proxy via `ffmpeg -n -i in.mp4 -c:v libx264
-crf 18 proxy.mp4`, registered with `resolve --from`, remains available for
edge cases (e.g. auto-proxy disabled, or ffmpeg unavailable at preview time).
