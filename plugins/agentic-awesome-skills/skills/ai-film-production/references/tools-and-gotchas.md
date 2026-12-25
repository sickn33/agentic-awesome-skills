# Tools and gotchas (measured, not assumed)

Everything here was measured on a 24 GB Apple Silicon Mac in December 2026 while producing a 21-shot sitcom episode and seven 20–30 s micro-films. Timings scale with free memory: when other programs push the machine into swap, step times roughly triple. The scripts target Apple Silicon (MLX); CUDA users swap the commands as listed at the end.

## Hardware rule: one heavy model at a time

FLUX Kontext 8-bit (~13 GB of weights) and LTX-2.5 22B (4-bit transformer plus a Gemma text encoder) cannot share 24 GB. Run them as separate stages, chained by a waiting script so the GPU never idles:

```sh
until grep -aq KEYS_DONE keys.log; do sleep 20; done
python -u render.py E09 E03 E15 ... >> render.log 2>&1   # command-line order = priority
```

CPU-only work (TTS, ArcFace, ffmpeg test cuts, research, reviews) runs alongside. Every script prints a summary and exits non-zero when something was MISSING or FAILED; `grep -E "MISSING|FAILED|SKIPPED" *.log` after every batch.

## Timings (24 GB Apple Silicon, measured)

| Step | Time |
|---|---|
| Voices for an episode (Kokoro, CPU) | ~1 min |
| One character or set sheet, hosted image model (Codex) | ~1 min (credit-capped) |
| FLUX.2 klein 4B, one 1024² image | ~20–27 s on an M4 Pro 64 GB per the mflux README; not measured here |
| One keyframe edit (Kontext q8, W×H 704×1280, 28 steps) | 6–7 min with free memory; ~16 min under swap |
| Crop, composite, hue, extend (`frames.py`) | < 1 s |
| One 4 s lip-sync clip, LTX distilled | ~5.5 min; full quality is slower (measure one first) |
| Three-reviewer stage (script, DP/editor, planner) | 10–20 min |
| Six-topic research pass (parallel agents) | 10–25 min |
| Test cut with stand-ins | ~1 min |
| ArcFace check, one keyframe / one clip (6 frames) | ~2 s / ~5 s |

A 20-shot episode is roughly 2–3 h of keyframes and 2–4 h of renders. Plan retries for about a third of keyframe edits (`failure-recovery.md`).

## FLUX.1 Kontext [dev] (keyframe edits)

`mflux` on MLX; model `mflux-community/flux-1-dev-kontext-mflux-q8`. `kontext.py` builds the command from `shots.json`; by hand:

```sh
uvx --from mflux mflux-generate-kontext --model <snapshot> --base-model dev-kontext --low-ram \
  --image-path key/SRC.png --prompt "..." --steps 28 --guidance 2.5 --seed 7 \
  --width 704 --height 1280 --output key/OUT.png
```

- **Size:** generate at the project's W×H from `bible.json` (default 704×1280, which LTX renders natively; mflux needs multiples of 16, LTX multiples of 32). 944×1680 took 20+ min per edit; 704×1280 takes ~6–7 min with free memory (14 s/step). Any keyframe that is not W×H is centre-cropped by `render.py`, never squashed.
- **It invents faces it is only told about.** "Add Kabir on the sofa" produced a different man (ArcFace 0.23 vs the sheet). Fix: paste the real face in (`frames.py composite`), then let Kontext blend.
- **Crops beat generations.** Close-ups made by cropping an approved wide frame and enlarging (`frames.py crop`, or `"crop"` in shots.json) score 0.65–0.82; freshly generated close-ups drifted to 0.23–0.42.
- **Left/right is read from the subject's side**, and it tends to turn heads toward picture-right. Check direction on every output. Mirroring is a valid fix (`"mirror": true`, explicit only), but check that the mirrored background still matches the room geography (a mirrored frame swapped the window and tree sides once).
- **Never mention an off-screen person** ("looking at someone"); it draws them. Say "looking toward the right edge of the picture".
- **Always end with:** "Keep everything else exactly the same: faces, hair, clothes, pose, room and framing. Do not add any other people, hands or objects to the picture."
- **No negative prompt.** Kontext dev has none; put exclusions in the positive text ("do not add…").
- **Relights:** forbid "ring" and "halo". A "heroic backlight with a halo" became a literal glowing ring.
- **Big pose changes get ignored:** it can return the input unchanged. Ask for a smaller, concrete physical action ("lower her hands into her lap so the phone lies screen-down on her thigh"), raise guidance to ~4.0, change the seed. Twice ignored → paste-up (`failure-recovery.md`).
- **One change per pass; at most 3 chained passes.** Asking for three changes at once (background + wardrobe colour + glasses) made it reframe the shot and replace the person (ArcFace 0.29). Chain at most 3 single-change passes from an approved frame; re-score ArcFace after each; if the score drops by more than 0.05, restart from the approved source. Do pure colour corrections in code (`frames.py hue`: an HSV shift on one hue range inside a box) so no face can change.
- **Strong at:** background swaps (sofa/tree/window → record shelf, coat hooks, door), wardrobe or colour corrections, removing an object, outpainting, but **not from a grey border**: given a grey canvas it zoomed in and cropped the border away. Instead extend the image's own edges (`frames.py extend`: numpy edge padding, blur only the extension, pads chosen to keep the project aspect) and prompt "the outer parts of this photo are blurry; make the whole picture one sharp photograph without zooming in or cropping".
- **Removal beats re-posing:** "remove the man's hand from her shoulder; show her jacket and the sofa back there" worked where "move his arm" was ignored.
- **Background figures:** small faces in the background often look into the lens. Fix them in a second pass from the first pass's output (it counts toward the 3-pass chain).
- **Pipelines that skip existing files** keep stale frames. Move superseded keyframes to `key/rejected/` before a pass; `kontext.py` reports them as "kept".

## LTX-2.5 22B (video, lip-sync)

MLX port [ltx-2-mlx](https://github.com/dgrauet/ltx-2-mlx) (MIT code); weights `dgrauet/ltx-2.5-mlx-q4` (gated: accept the LTX licence on Hugging Face first). Once downloaded you may set `HF_HUB_OFFLINE=1` yourself (opt-in; the scripts no longer force it). Set `LTX_MODEL` if the snapshot is not in the default cache.

- **Modes:** `--distilled` (8 steps, no CFG, ignores the negative prompt, ~5.5 min for a 4 s shot) vs full quality (`transformer-dev.safetensors` + `ltx-2.5-22b-distilled-lora-450-bf16.safetensors` in the same snapshot; dev + CFG; the negative prompt works). Full mode is required for "no looking at the camera" to be enforceable.
- **`a2v -a voice.wav`** lip-syncs to the audio. The audio must cover the frame count; frame counts are 8k+1 (`frames = int(dur*24)//8*8+1`). Pad the wav with a tail if needed (`"hold"` does this).
- **Pin the end:** `-i key.png 0 1.0 -i key.png last 0.6` keeps the eyeline from drifting into the lens by the end of a dialogue clip. It helps; it doesn't fully fix a frontal keyframe. Use three-quarter keyframes for singles.
- **One speaking face per lip-sync clip.** With two faces it may move the wrong mouth. Give the listener a mug at the lips, or crop them out; play other speakers off-screen in the mix.
- **Never prompt camera moves or slow motion.** Prompt "Locked-off camera" every time. Moves warp faces; "slow motion" is unreliable. Do push/pull, punch-ins and 50% retime in post.
- **Retake a span:** `ltx-2-mlx retake --start --end` regenerates only the bad seconds (a lens-stare at the end, a morph).
- **Generated audio:** LTX clips carry their own audio track. On silent shots it can serve as foley (door, bag, rustle, rain); audit it for babble or music before using it.
- `--dfr` needs a Pixel-Spatial-Upscaler LoRA that isn't in the q4 pack.
- **Downloads:** if Hugging Face's Xet transfer stalls (no growth in the `.incomplete` blob for minutes), stop it and resume with `HF_HUB_DISABLE_XET=1` over plain HTTP; read timeouts are retried automatically.

## Kokoro TTS (voices)

```sh
uv run --no-project --python 3.12 --with kokoro --with soundfile --with "misaki[en]" --with "torch==2.6.0" \
  --with "en-core-web-sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl" python voices.py
```

- torch must be pinned (newer torch breaks `torch.jit.script` inside Kokoro).
- misaki downloads the spaCy `en_core_web_sm` model at runtime into each fresh uv environment; when GitHub is slow this fails with "wheel is invalid". Pinning it as a dependency (above) lets uv cache it.
- Lines come from `lines.json` (`schema.md`). Kokoro's own leading/trailing silence is trimmed (amplitude > 0.01, 10 ms / 20 ms margin); then 0.3 s lead-in, 0.15 s between lines, 0.15 s tail, plus a per-cue `lead` for business (e.g. 0.8 s for a sip). A line that comes back silent stops the script.
- **Pauses:** within a cue, lines are 0.15 s apart only. Beats of 0.7 s or more live in the edit as separate cues.
- Speed ~1.05 for natural comedy pace; 0.95 for a flat, tired "Fine."
- Three files per cue: `V01.wav` (on-screen lines only, other speakers silenced: drives lip-sync), `V01_mix.wav` (everything heard), `V01.json` (start/end of every line: drives subtitles and J/L cuts).
- Kokoro cannot laugh, sigh or whisper convincingly. Write around it or use foley.

## ArcFace identity gate

`insightface` `buffalo_l`, CPU (`faceid.py`). Reference = mean embedding of every face on the character sheet and its views. Same person scores > ~0.45–0.5; different people < ~0.25. **PASS = 0.50**, one constant (`bible.PASS`) everywhere; sheet self-consistency at casting needs ≥ 0.6. Videos: 6 sampled frames. The gate reads the shot's `faces` (else `who`) and fails on a missing character, a face that matches nobody, or an unexpected character. A score is necessary, not sufficient: a 0.63 frame still had wrong glasses and an aged face. Always eye-check glasses, wardrobe, direction and background too. The `buffalo_l` models are licensed for non-commercial research only (README licence table).

## Sheets and score

- **Character and set sheets:** local FLUX.1 schnell/dev via `mflux-generate`, or FLUX.2 klein via `mflux-generate-flux2` / `mflux-generate-flux2-edit` (multi-reference); hosted image models (Codex image generation, others) also work but have credit caps; generate every sheet up front (`casting-and-plates.md`).
- **ACE-Step** makes usable instrumental swells; `cut.py` picks the window with the biggest loudness rise and cuts it dead on the reaction (`music-and-delivery.md`).

## ffmpeg edit specifics

- Post push-in: upscale 2× first, then `zoompan=z='z0+(z1-z0)*on/N':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=WxH:fps=24`, otherwise zoompan jitters.
- 50% retime: `setpts=PTS/0.5,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc`.
- Static punch-in: `scale=W*z:H*z,crop=W:H`. Clips that are not W×H: `scale=W:H:force_original_aspect_ratio=increase,crop=W:H` (fill, never squash).
- Per-line subtitles as transparent PNG overlays with `enable='between(t,a,b)'`; the same timings are written to `out/episode.srt`. Font: `FONT=/path/font.ttf` (default Avenir Next on macOS, else DejaVu Sans).
- Room bed (`bible.location.bed`): `rain` = pink noise low-passed at 2.5 kHz indoors (rain through glass), full-range and louder outside, switched with `volume='0.06*lt(t,T)':eval=frame`; `room` = low-passed brown noise; `none` = silence (only for stylised work).
- Loudness: `loudnorm=I=-14:TP=-1.5:LRA=11`; verify with `ffmpeg -i out/episode.mp4 -af ebur128 -f null -`.
- Test the whole cut with stand-in clips at the exact lengths before renders finish (`CLIPS=standins python3 cut.py`).

## CUDA / non-Mac equivalents (not tested here)

| Step | Apple Silicon (scripts) | CUDA swap |
|---|---|---|
| Keyframe edits | mflux `mflux-generate-kontext` | diffusers `FluxKontextPipeline` with `black-forest-labs/FLUX.1-Kontext-dev`, same prompt, steps, guidance, seed, size |
| Sheets | `mflux-generate` (schnell/dev), `mflux-generate-flux2` | diffusers FLUX.1 / FLUX.2 pipelines |
| Video | `ltx-2-mlx` (MLX port) | Lightricks' official [LTX-2](https://github.com/Lightricks/LTX-2) inference code; map `a2v`, keyframe pinning and `retake` to its equivalents |
| Voices, identity, edit | Kokoro, insightface (CPU), ffmpeg | unchanged (insightface can use `CUDAExecutionProvider`) |

Only `kontext.py` and `render.py` build tool-specific commands; replace their `subprocess.run` lines and keep everything else.
