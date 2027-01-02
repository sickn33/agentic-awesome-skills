# Background music (BGM)

One music bed per composition, produced by the shared audio engine (`scripts/audio.mjs` → `scripts/lib/bgm.mjs`). Two routes:

- **HeyGen retrieval — requires `--bgm-mode retrieve`, even when signed in.** Search HeyGen's music catalog by mood, download the top track. No generation; same isolated HyperFrames credential or explicit API key as TTS.
- **Generation — select `--bgm-mode generate`.** **Local MusicGen is the default generator; Google Lyria is used only when explicitly selected with `--bgm-provider lyria`.** Generate a WAV from a mood prompt. There is **no `hyperframes bgm` command**; the engine spawns `scripts/lyria-recipe.py` or an inline MusicGen script directly. No automatic `pip install`: dependencies must be preinstalled in a separate approved Python environment (`HYPERFRAMES_PYTHON`). Model downloads happen only with explicit opt-in (`MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1` or `--allow-model-download`); otherwise MusicGen uses a cached model (`local_files_only`).

> Confirm the chosen route before contacting a service. Local generation needs no HeyGen login. Missing credentials or a failed lookup never authorize another provider.

## Driving it from the request

`audio_request.json` → `bgm: { mode?, provider?, query?, prompt? }`:

- **`mode`** — omit for no music. Use `generate` for local generation or `none` to disable music. A request to retrieve from HeyGen requires `--bgm-mode retrieve` and never falls back to generation.
- **`provider`** — local `musicgen` by default for generation. Lyria always requires `--bgm-provider lyria` after approval for costs and disclosure of the prompt.
- The model stays offline unless the caller passes `--allow-model-download` or sets `MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1`. A request file cannot set this permission.
- **`query`** — the mood, used for retrieval and as a fallback prompt seed (e.g. a storyboard's `music:` field, falling back to `message` → `arc` → `"calm cinematic underscore"`).
- **`prompt`** — an explicit full prompt for generation; omit and the engine infers one (see Mood inference). Optional `blob` / `archetype` / `arc` feed that inference.

Both routes keep a file of yours already at the output name: the engine writes the next free name (`track-2.mp3`), reports it as an anomaly, and `bgm.path` carries the real path.

## HeyGen retrieval (explicit only)

`searchSounds(query, "music", headers, { limit: 5 })` → `GET /audio/sounds?query=<mood>&type=music&limit=5`. Take the top result (ranked by `score`), download its presigned `audio_url` → `assets/bgm/track.mp3`. Synchronous. Report missing requested music and check the returned audio before using it. Cue written to `audio_meta.json`:

```jsonc
{
  "path": "assets/bgm/track.mp3",
  "volume": 0.12,
  "mode": "retrieve",
  "query": "calm cinematic underscore",
  "duration_s": 42.0
}
```

`volume` comes from the engine's `bgmDefaultVolume()`: `BGM_BED_VOLUME` (currently `0.12` ≈ -18 dB — a bed under the voice) under narration, `BGM_SILENT_VOLUME` (currently `0.9`) for a silent film (no voice). These are relative gain factors. Tune playback in the composition after listening. `bgm_pending` is `false` — the file is on disk when the engine returns.

For short launch videos, do not assume the beginning of the retrieved file is the best edit point. Check the opening against later five-second sections. If the track starts with a quiet build but a later section has a stronger, clean musical entrance, trim from that section and apply a short fade-in and longer fade-out. Repeat this check whenever the composition duration changes; the final music file must cover the full cut without a silent tail.

## Music generation

Use the approved isolated interpreter in `HYPERFRAMES_PYTHON`. For local MusicGen verify the [model card](https://huggingface.co/facebook/musicgen-small) and its CC BY-NC 4.0 terms first. Do not select those weights for commercial work without separate rights. The generator needs `transformers`, `torch`, `soundfile` and `numpy`. A seed of up to 30 seconds is trimmed or repeated with a crossfade. For hosted Google Lyria RealTime, verify experimental model availability, billing, key and `google-genai` independently.

Generation targets the sum of spoken durations, or 30 seconds when absent, up to 600 seconds. The helper starts a separate process. `audio_meta.json` records the initial pending state. Run `node "$SKILL_DIR/audio/scripts/wait-bgm.mjs" --hyperframes . --out bgm_status.json`. It checks the process and the complete PCM WAV before recording the file. A fresh status file with `ready: true` and a listening check are required. On timeout, check the original job, which can still be active. Use another fresh status path for a later check.

## Mood inference (the generate prompt)

`inferBgmPrompt()` in `scripts/lib/bgm.mjs`: an explicit `prompt` wins; otherwise industry-keyword **base** → narrative-**archetype** shape → emotional-**arc** tiebreaker.

| Match in `blob` / `query`                              | Base prompt                                                                 | BPM |
| ------------------------------------------------------ | --------------------------------------------------------------------------- | --- |
| `crypto / nft / web3 / defi / token / blockchain`      | atmospheric electronic, deep bass, futuristic synths, restrained percussion | 100 |
| `finance / fintech / bank / payment / invest / wealth` | calm cinematic, soft strings, subtle piano, restrained percussion           | 92  |
| `creative / agency / design / studio / art / brand`    | playful electronic, warm pads, light percussion                             | 115 |
| _(default: SaaS / tech / platform)_                    | uplifting corporate tech, bright modern piano with synth pads               | 108 |

Archetype then reshapes the arc — PAS → "MINOR to MAJOR" build; BAB / future-pacing → aspirational rising; feature-cascade → +10 BPM driving; demo-loop → −8 BPM minimal. The emotional arc breaks remaining ties (tension→relief, excitement, trust/reassurance).

## Lyria knobs (direct recipe use)

The engine bakes BPM / scale into the **prompt text** (via the inference above) and passes only `--output` / `--duration` / `--prompt` to the recipe. If you invoke `scripts/lyria-recipe.py` directly you can also set: `--bpm` (90–110 calm, 110–130 energetic), `--brightness` (0–1, ≥0.7 promotional), `--density` (0–1, higher = fuller), `--scale` (optional exact SDK enum such as `C_MAJOR_A_MINOR`), `--negative-prompt` (styles to exclude). MusicGen ignores all of these — put the mood in the prompt.

## Failure modes

A detached job can fail after launch. Missing dependencies, a missing cached model, an incomplete WAV or an unavailable provider leave the music request incomplete. Preserve existing takes. Verify the budget and job state before attempting another generation. Only deliver without the track if the brief permits that.
