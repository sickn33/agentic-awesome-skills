# Background music (BGM)

One music bed per composition, produced by the shared audio engine (`scripts/audio.mjs` → `scripts/lib/bgm.mjs`). Two routes:

- **HeyGen retrieval — requires `--bgm-mode retrieve`, even when signed in.** Search HeyGen's music catalog by mood, download the top track. No generation; same isolated HyperFrames credential or explicit API key as TTS.
- **Local generation — select `--bgm-mode generate`.** **Local MusicGen is the default generator; Google Lyria is used only when explicitly selected with `--bgm-provider lyria`.** Generate a WAV from a mood prompt. There is **no `hyperframes bgm` command**; the engine spawns `scripts/lyria-recipe.py` or an inline MusicGen script directly. No automatic `pip install`: dependencies must be preinstalled in a separate approved Python environment (`HYPERFRAMES_PYTHON`). Model downloads happen only with explicit opt-in (`MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1` or `--allow-model-download`); otherwise MusicGen uses a cached model (`local_files_only`).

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

`searchSounds(query, "music", { limit: 5 })` → `GET /audio/sounds?query=<mood>&type=music&limit=5`. Take the top result (ranked by `score`), download its presigned `audio_url` → `assets/bgm/track.mp3`. Synchronous. No match → skip (BGM is optional; never fail the render over it). Cue written to `audio_meta.json`:

```jsonc
{
  "path": "assets/bgm/track.mp3",
  "volume": 0.12,
  "mode": "retrieve",
  "query": "calm cinematic underscore",
  "duration_s": 42.0,
}
```

`volume` comes from the engine's `bgmDefaultVolume()`: `BGM_BED_VOLUME` (currently `0.12` ≈ -18 dB — a bed under the voice) under narration, `BGM_SILENT_VOLUME` (currently `0.9`) for a silent film (no voice). Tune those constants in `scripts/lib/bgm.mjs`, not call sites. An explicit `volume` in `audio_meta.json` always overrides this default. `bgm_pending` is `false` — the file is on disk when the engine returns.

For short launch videos, do not assume the beginning of the retrieved file is the best edit point. Check the opening against later five-second sections. If the track starts with a quiet build but a later section has a stronger, clean musical entrance, trim from that section and apply a short fade-in and longer fade-out. Repeat this check whenever the composition duration changes; the final music file must cover the full cut without a silent tail.

## Local generation (fallback) — MusicGen default, Lyria explicit

Spawned **detached** so voice work isn't blocked; `audio_meta.bgm_pending: true` and `bgm_pid` / `bgm_log` are set until it finishes. **Run `scripts/wait-bgm.mjs` before assembling** — it polls the output file / process / log, detects crashes, and writes `bgm_status.json` (`status: ready | failed | timeout | disabled`). A failed/absent track is simply omitted; it never blocks voice/SFX.

| Order | Provider                             | Env / deps                                                                            | Speed                                   | Quality                     |
| ----- | ------------------------------------ | ------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------- |
| 1     | MusicGen (`facebook/musicgen-small`) | Python `transformers + torch + soundfile + numpy` (~300 MB model; preinstall deps)    | Slow on CPU; fast on Apple MPS / CUDA   | Decent; prompt-only control |
| 2     | Google Lyria RealTime (explicit)     | `$GEMINI_API_KEY` or `$GOOGLE_API_KEY` + preinstalled `google-genai python-dotenv`    | Real-time stream (≈ requested duration) | Production-grade            |

Output → `assets/bgm/track.wav`, target = total voice duration. MusicGen generates **one** seed clip (≤28–30s, under the decoder's positional limit) then crossfade-loops it up to the target (or trims down if shorter), avoiding per-segment seams. Dependencies must be installed beforehand into a separate approved Python environment named by `HYPERFRAMES_PYTHON`; the engine never runs `pip` automatically and stops gracefully with setup guidance. Backend selection is explicit: only `--bgm-provider lyria` (key + recipe + importable `google.genai`) runs Lyria; otherwise MusicGen (`import transformers, soundfile, torch, numpy`). If the selected backend's dependencies are missing, BGM is disabled with guidance (voice + SFX still render). MusicGen model download requires explicit opt-in; otherwise `local_files_only` is used and an uncached model fails gracefully with guidance.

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

The engine bakes BPM / scale into the **prompt text** (via the inference above) and passes only `--output` / `--duration` / `--prompt` to the recipe. If you invoke `scripts/lyria-recipe.py` directly you can also set: `--bpm` (90–110 calm, 110–130 energetic), `--brightness` (0–1, ≥0.7 promotional), `--density` (0–1, higher = fuller), `--scale` (`MAJOR` / `MINOR` / `PENTATONIC` / …), `--negative-prompt` (styles to exclude). MusicGen ignores all of these — put the mood in the prompt.

## Failure modes

| Failure                                       | Behavior                                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| No music match (retrieve)                     | `bgm: null`, anomaly logged. Render proceeds without BGM.                                |
| Explicit `retrieve`, no credential            | Skipped (no silent generate fallback). Use `--bgm-mode generate` only after approval for local generation.     |
| Selected generator deps missing (generate)    | `bgm` disabled with separate approved Python environment + `uv pip install …` guidance; no automatic `pip`. Voice + SFX still render. |
| Lyria key present but provider omitted        | Local MusicGen is used; Lyria is never chosen merely because a key exists.               |
| MusicGen model not cached, no download opt-in | Detached script fails fast (`local_files_only`) with guidance; set `MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1` / `--allow-model-download`. |
| Generate still rendering at assemble time     | `bgm_pending: true`; `wait-bgm.mjs` waits/checks and writes `bgm_status.json` first.     |
| Generate crashed                              | `wait-bgm.mjs` → `bgm_status.json { status: "failed" }`; the `<audio>` track is omitted. |

BGM failure never blocks a render.
