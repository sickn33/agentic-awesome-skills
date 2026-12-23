# Requirements & Caches

## Credential & key priority

Check `hyperframes auth status` only for an approved hosted request (see **Preflight**). Keys resolve in this order — **first match wins**:

| Provider                         | Resolution order (first non-empty wins)                                                                                                                                                        | Local deps when used                             |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **HeyGen** (TTS + BGM retrieval) | `$HEYGEN_ACCESS_TOKEN` → the `~/.hyperframes/credentials` login → `$HEYGEN_API_KEY` → `$HYPERFRAMES_API_KEY` → a saved API key (`$HYPERFRAMES_CONFIG_DIR` overrides the root; dev uses `dev/`) | none (REST)                                      |
| **ElevenLabs** (TTS, explicit)   | `$ELEVENLABS_API_KEY`                                                                                                                                                                          | preinstalled `elevenlabs`                        |
| **Lyria** (BGM, explicit)        | `$GEMINI_API_KEY` → `$GOOGLE_API_KEY`                                                                                                                                                          | preinstalled `google-genai python-dotenv`        |
| **Kokoro** (TTS, default local)  | local synthesis only after model approval                                                                                                                                                   | preinstalled `kokoro-onnx soundfile`             |
| **MusicGen** (BGM, default local)| only for requested generation without an explicit hosted provider                                                                                                                                               | preinstalled `transformers torch soundfile numpy` |

Approve browser OAuth separately. A `hyperframes auth login` may persist across projects. An OAuth login is sent as `Authorization: Bearer`; an API key as `X-Api-Key`; only OAuth is tagged with `X-HeyGen-Source: cli`. The server decides HyperFrames eligibility and charges; API keys use API billing. An expired or foreign OAuth session requires refresh/sign-in and never selects a saved API key. Paid remote providers are never chosen merely because credentials are present: TTS without an explicit `provider` uses local Kokoro, and BGM generation uses local MusicGen unless `provider: "lyria"` is requested. With no HeyGen credential, BGM/SFX still work locally. Script helpers do not run `pip install`; install dependencies into a separate approved Python environment and set `HYPERFRAMES_PYTHON`.

## Model caches & system dependencies

Request files cannot authorize installations, downloads or hosted services.
Run a model-backed CLI only with `--allow-model-download` or
`MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1` after reviewing the runtime and model
download. The CLI may also build Whisper. MusicGen uses cached files only
without that permission. An npm fetch requires a separate `--allow-package-fetch`
or `MEDIA_USE_ALLOW_NPX_FETCH=1`. Default npm resolution is offline and
installation scripts are disabled. The host can still deny these actions.

- **TTS (HeyGen)** — no local deps; needs a HeyGen credential + `ffmpeg` on PATH (to transcode the mp3 response to `.wav`). Credential resolves like the CLI: the priority above; run `hyperframes auth login` for its isolated OAuth store. An OAuth login is sent as `Authorization: Bearer`; an API key as `X-Api-Key`; only OAuth includes `X-HeyGen-Source: cli`; the server selects billing from the verified credential.
- **TTS (ElevenLabs)** — same as HeyGen: API key + `ffmpeg`.
- **TTS (Kokoro)** — Kokoro-82M (~311 MB) + voices (~27 MB) in `tts/`. Requires Python 3.8+ with `kokoro-onnx` and `soundfile` (preinstall into a separate approved environment). Non-English text also needs `espeak-ng` system-wide.
- **BGM (Lyria, explicit)** — needs `$GEMINI_API_KEY` or `$GOOGLE_API_KEY` + preinstalled `google-genai python-dotenv`. No local model cache; never selected merely because a key exists.
- **BGM (MusicGen, default)** — preinstalled `transformers torch soundfile numpy`. `facebook/musicgen-small` (~300 MB) cached under `~/.cache/huggingface/`; downloaded only with explicit opt-in, otherwise `local_files_only`.
- **Transcribe** — Whisper model size depending on choice (75 MB – 3.1 GB) in `whisper/`, downloaded from HuggingFace on first use when downloads are opted in/cached. `transcribe.mjs` uses `--allow-model-download` / `MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1` (otherwise `HF_HUB_OFFLINE=1`) and `npx --no-install` (package fetch requires `--allow-package-fetch` / `MEDIA_USE_ALLOW_NPX_FETCH=1`). `whisper.cpp` itself is NOT bundled: the CLI resolves it from PATH, installs via Homebrew (macOS), or builds it from source with git+cmake on first use (`$HYPERFRAMES_WHISPER_PATH` overrides).
- **Remove-background** — `u2net_human_seg` (~168 MB ONNX) in `background-removal/models/`. Peak inference RAM ~1.5 GB.

Use an already installed, reviewed `hyperframes doctor` if a command fails because of a missing dependency.
