# Audio engine — voiceover, music, SFX, captions, transcription

For a full audio pass (TTS voiceover + background music + sound effects in one
shot), use the shared engine at `audio/scripts/audio.mjs`. It takes a neutral
`audio_request.json` and writes `audio_meta.json` plus assets under
`assets/{voice,bgm,sfx}`. Confirm the selected provider and output first. For external CLI speech and transcription, review the possible model download and add `--allow-model-download` only when approved. A missing npm dependency requires separate approval.

```bash
# Example offline cue request in audio_request.json
# {"lines":[{"id":"intro","sfx":["chime"]}]}
node "$SKILL_DIR/audio/scripts/audio.mjs" --only sfx --request ./audio_request.json --out ./audio_meta.json
```

- **Request** `{ provider?, voice?, lang?, speed?, tts_model?, style?, lines: [{ id, text, style?, sfx?: [names] }], bgm: { mode?, provider?, query?, prompt? } }`: `id` joins each line back to your model; `bgm.mode` = `retrieve | generate | none` (omit for none). `--only tts,bgm,sfx` runs a subset and merges into an existing audio metadata file. Use a fresh output for each independent run. Use unique simple IDs, up to 100 lines, 5000 characters per spoken line and 10 cues per line. Set `HYPERFRAMES_TTS_CONCURRENCY` to an integer from 1 to 8.
- A request file contains data only. Remote TTS requires an approved `--provider heygen|elevenlabs|gemini` argument. Omitted or `auto` uses local Kokoro. Its CLI can fetch a model, so it requires `--allow-model-download`. Without that approval remote voices still work, but the optional local transcript pass is skipped.
- Music is off by default. Use `--bgm-mode generate` for local MusicGen, `--bgm-mode retrieve` for authorized HeyGen retrieval, or `--bgm-provider lyria` for authorized paid generation. Sound effects use the bundled library unless `--allow-openverse` authorizes sending cue names to Openverse. Approve an npm download independently with `--allow-package-fetch`.
- **Gemini narration** is opt-in with `--provider gemini` and an API key or service-account credentials. `tts_model` defaults to `gemini-3.8-flash-tts`; 3.8 Flash-Lite, 3.1 Flash Preview, and 2.5 Pro/Flash Preview TTS are also supported. `style` directs delivery; a line's style overrides the request's style. CLI overrides: `--tts-model`, `--style`. An omitted provider defaults to local Kokoro; existing explicit provider choices still work in the same order.
- **Output** `audio_meta.json` (id-keyed): `voices[].{path,duration_s,words[]}` (word timestamps for captions), `sfx[]`, `bgm`, `total_duration_s`.
- Confirm the exact approved account and current price before retrieval or synthesis. A local credit limit blocks direct unpriced remote audio operations.
- If BGM took the generate path (`bgm_pending: true`), run `audio/scripts/wait-bgm.mjs` before final render. Verify `ready: true` in a fresh status file, the expected duration and the sound. A nonzero exit, missing timings or partial output requires review before reuse.

Single-shot helpers: `audio/scripts/heygen-tts.mjs` (one voice file). Transcription / background removal / captions use the `hyperframes` CLI (`transcribe`, `remove-background`), see the per-topic guides in `audio/references/` (`tts.md`, `bgm.md`, `sfx.md`, `transcribe.md`, `remove-background.md`, `captions/`).

`scripts/transcribe.mjs` can use a reviewed Parakeet installation or an approved CLI. For non-English speech specify `--engine whisper --model small --language es`, replacing the language as needed. Verify timings by listening.
