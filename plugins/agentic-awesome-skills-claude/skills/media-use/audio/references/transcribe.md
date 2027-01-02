# Transcription

Work on a private copy with a trusted, installed CLI. Model downloads,
runtime builds and npm package fetches need separate approval. Keep the
package pinned. Avoid uploading any recording by default.

## Language rule

`.en` Whisper checkpoints are English-only. They can misrecognize non-English
audio. Translation is a separate task. Pick an explicit Whisper model for
the source language. Use the wrapper in `scripts/transcribe.mjs` under the
skill root. Examples assume separate approval for possible model downloads
and runtime setup. Replace the quoted skill path with the approved path.

```bash
node "<SKILL_DIR>/scripts/transcribe.mjs" --input audio.mp3 --engine whisper --model small.en --allow-model-download
node "<SKILL_DIR>/scripts/transcribe.mjs" --input video.mp4 --engine whisper --model small --language es --allow-model-download
node "<SKILL_DIR>/scripts/transcribe.mjs" --input unknown.wav --engine whisper --model small --allow-model-download
```

Omit `--language` for detection with multilingual models. Check mixed-language
passages by ear. A language hint cannot guarantee filtering or exact timing.
The `auto` route can use a local Parakeet installation with its own model.
Always verify the reported engine and output. For existing SRT, VTT or
timestamp JSON use a supported import in the installed HyperFrames CLI in a
fresh directory. Preserve the original and inspect the resulting time base.

## Model Sizes

| Model      | Size   | Speed    | When                                  |
| ---------- | ------ | -------- | ------------------------------------- |
| `tiny.en`  | 75 MB  | Fastest  | Quick previews, smoke tests           |
| `base.en`  | 142 MB | Fast     | Short clips, clear audio              |
| `small`    | 466 MB | Moderate | Default for most multilingual content |
| `medium`   | 1.5 GB | Slow     | Music with vocals, noisy audio        |
| `large-v3` | 3.1 GB | Slowest  | Production quality                    |

### Picking a model by content type

1. English speech over silence / light background → `small.en`
2. English speech over music, or music with vocals → start with `medium.en`
3. English music track (vocals + full instrumentation) → start with `medium.en`; expect to need manual lyrics or an external API ([`captions/transcript-handling.md`](captions/transcript-handling.md) → "Using External Transcription APIs")
4. Multilingual → `medium` or `large-v3` (no `.en` suffix), pair with `--language`

## Output Shape

Compositions consume a flat array of word objects. The `id` (`w0`, `w1`, …) is added during normalization for stable references in caption overrides; optional for backwards compatibility.

```json
[
  { "id": "w0", "text": "Hello", "start": 0.0, "end": 0.5 },
  { "id": "w1", "text": "world.", "start": 0.6, "end": 1.2 }
]
```

For mandatory caption-quality checks, manual recovery and optional hosted imports, see `captions/transcript-handling.md`.
