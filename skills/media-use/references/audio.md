# Audio engine — voiceover, music, SFX, captions, transcription

For a full audio pass (TTS voiceover + background music + sound effects in one
shot), use the shared engine at `audio/scripts/audio.mjs`. It takes a neutral
`audio_request.json` and writes `audio_meta.json` plus assets under
`.media/audio/{voice,bgm,sfx}`. Confirm the selected provider and output first. For external CLI speech and transcription, review the possible model download and add `--allow-model-download` only when approved. A missing npm dependency requires separate approval.

```bash
node <SKILL_DIR>/audio/scripts/audio.mjs --request ./audio_request.json --out ./audio_meta.json
```

- **Request** `{ provider?, voice?, lang?, speed?, tts_model?, style?, lines: [{ id, text, style?, sfx?: [names] }], bgm: { mode?, provider?, query?, prompt? } }`: `id` joins each line back to your model; `bgm.mode` = `retrieve | generate | none` (omit for auto). `--only tts,bgm,sfx` runs a subset and merges into an existing `--out`.
- A request file contains data only. Remote TTS requires an approved `--provider heygen|elevenlabs|gemini` argument. Omitted or `auto` uses local Kokoro. Its CLI can fetch a model, so it requires `--allow-model-download`. Without that approval remote voices still work, but the optional local transcript pass is skipped.
- Music is off by default. Use `--bgm-mode generate` for local MusicGen, `--bgm-mode retrieve` for authorized HeyGen retrieval, or `--bgm-provider lyria` for authorized paid generation. Sound effects use the bundled library unless `--allow-openverse` authorizes sending cue names to Openverse. Approve an npm download independently with `--allow-package-fetch`.
- **Gemini narration** is opt-in with `--provider gemini` and an API key or service-account credentials. `tts_model` defaults to `gemini-3.8-flash-tts`; 3.8 Flash-Lite, 3.1 Flash Preview, and 2.5 Pro/Flash Preview TTS are also supported. `style` directs delivery; a line's style overrides the request's style. CLI overrides: `--tts-model`, `--style`. An omitted provider defaults to local Kokoro; existing explicit provider choices still work in the same order.
- **Output** `audio_meta.json` (id-keyed): `voices[].{path,duration_s,words[]}` (word timestamps for captions), `sfx[]`, `bgm`, `total_duration_s`.
- **HeyGen free-usage path**: HeyGen CLI auth unlocks TTS plus music retrieval when explicitly selected; optional Openverse SFX require `--allow-openverse` (`audio/references/sfx.md`). Local/provider-specific generators are explicit alternatives where installed; run `hyperframes media-use resolve --doctor` before assuming retrieval or TTS will work.
- If BGM took the generate path (`bgm_pending: true`), run `audio/scripts/wait-bgm.mjs` before final render.

Single-shot helpers: `audio/scripts/heygen-tts.mjs` (one voice file). Transcription / background removal / captions use the `hyperframes` CLI (`transcribe`, `remove-background`), see the per-topic guides in `audio/references/` (`tts.md`, `bgm.md`, `sfx.md`, `transcribe.md`, `remove-background.md`, `captions/`).

Transcription through `scripts/transcribe.mjs` defaults to Parakeet (better than whisper.cpp: 6.05% vs 7.44% WER, 5-10x faster), with a whisper.cpp fallback only after approval for the external CLI and its possible model setup (see `references/operations.md`). `hyperframes transcribe` picks its own engine: Parakeet when installed, otherwise whisper with the `small.en` model by default.
