# Text To Speech

The engine requires `--allow-model-download` before starting the external CLI, which can download its own model. Use `--provider` on the command line for a hosted provider. A request file cannot grant this approval.

`hyperframes tts` synthesizes locally with Kokoro. It does not accept a
`--provider` or `--words` flag. For HeyGen audio plus word timestamps, use the
bundled `heygen-tts.mjs` script below.

> Confirm the selected voice and provider. Use the approved account for hosted speech. Local synthesis requires no HeyGen login. If a provider is unavailable, stop and present the alternatives without changing providers.

## Available routes

Gemini is an explicit alternative to the local default below. A
request to use Gemini already chooses the provider; do not redirect that user
to HeyGen sign-in. Read the Gemini section for its credential requirement.

| Order | Provider          | Selection / env trigger                                                   | Voice IDs                                                                                  | Word timestamps                           | Audio format         |
| ----- | ----------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------- | -------------------- |
| 1     | Kokoro-82M        | default local when `provider` is omitted (preinstalled CLI)               | `am_michael`, `af_heart`, … (54 voices)                                                    | No                                        | wav direct           |
| 2     | HeyGen (Starfish) | explicit `--provider heygen`; `$HEYGEN_ACCESS_TOKEN` / `$HEYGEN_API_KEY` / `~/.hyperframes/credentials` | UUIDs from `GET /v3/voices?engine=starfish`, or your cloned voice ids (`heygen-voice.mjs`) | **Yes** (`word_timestamps[]` in response) | mp3 → wav via ffmpeg |
| 3     | ElevenLabs        | explicit `--provider elevenlabs`; `$ELEVENLABS_API_KEY`                  | Voice IDs from the approved account                                                         | No                                        | PCM 24 kHz → WAV |
| 4     | Gemini            | explicit `--provider gemini` (see Gemini section)                        | prebuilt/custom per model                                                                  | No                                        | wav direct           |

Paid remote providers are selected only explicitly — a key/credential in the environment never switches TTS away from local Kokoro on its own. Script helpers call `npx --no-install`; set `MEDIA_USE_ALLOW_NPX_FETCH=1` to allow package fetch, and `MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1` to allow model downloads (the Kokoro wrapper and Whisper CLI path require the model flag even with a cache).

```bash
# Local Kokoro CLI
hyperframes tts "Welcome to HyperFrames" -o narration.wav
```

## Self-contained HeyGen (no CLI) — `scripts/heygen-tts.mjs`

The published `hyperframes tts` CLI synthesizes locally with Kokoro only. When you
want HeyGen with word timing, use the bundled REST adapter after confirming
upload, provider, consent, voice ID, budget and account. Use a private approved
project with a single writer. Treat the following calls as alternatives and
choose a fresh path for each output.

The adapter ignores project dotenv files. With the default HeyGen HTTPS
endpoint it checks `HEYGEN_ACCESS_TOKEN`, saved OAuth in
`~/.hyperframes/credentials`, `HEYGEN_API_KEY`, `HYPERFRAMES_API_KEY`
and a saved API key in that order. Unreadable credentials or a mismatched or
expired saved OAuth session block fallback to another key. Use a clean,
separate configuration for each payer. Check the trusted host configuration
including endpoint and gateway overrides before sending any data. Only a
gateway-specific `HEYGEN_API_KEY` can be used with a separately approved gateway.

```bash
# Synthesize + capture word timestamps in one call (skips a Whisper pass)
node skills/media-use/audio/scripts/heygen-tts.mjs \
  "Welcome to HyperFrames." -o narration.wav --words narration.words.json

node skills/media-use/audio/scripts/heygen-tts.mjs ./script.txt -o narration.wav
node skills/media-use/audio/scripts/heygen-tts.mjs --list   # public starfish voices
```

- **Voice:** `--voice <id>` must be a **starfish** voice_id (`--list`, or `GET /v3/voices?engine=starfish`) or one of your cloned voice ids (below). v2-catalog ids are rejected with HTTP 400. Omit `--voice` (English) and it defaults to **Marcia** (`05f19352e8f74b0392a8f411eba40de1`, a fixed default so the choice is deterministic). Non-English speech requires an approved explicit `--voice`.
- **Output:** `.wav` → transcoded to 44.1k mono via ffmpeg; `.mp3` → raw bytes (no ffmpeg needed).
- **Words:** `--words <path>` writes the flat `[{id,text,start,end}]` shape below, drop-in for the captions pipeline. HeyGen's `<start>`/`<end>` boundary sentinels are filtered out and ids are re-contiguous.
- **Non-English:** `--lang <code>` (anything but `en`) is sent as the request `language`.

## Cloned voices — `scripts/heygen-voice.mjs`

Voice recordings are sensitive. Only use an adult speaker's own authorized
sample with informed, documented consent for this upload, replication and
specific use. Confirm rights, retention, cost and disclosure to the audience.
Use the exact account the speaker approved. Stop if anything is uncertain.

- `clone` needs a local MP3 or WAV, `--name` and explicit `--consent`. It polls
  for up to about 120 seconds. Check remote state before retrying any timeout.
- `list --prefix` reads private names and IDs. Keep this output private.
- `delete` is destructive. Require separate approval after checking the exact
  account and voice ID, then supply the same ID as the argument and with
  `--confirm`. Verify the outcome. A remote deletion cannot recall shared copies.

## When to use which provider

| Goal                                                      | Use                                                       |
| --------------------------------------------------------- | --------------------------------------------------------- |
| Audio + word timestamps in one call          | **HeyGen**                                                |
| Drop-in cloud TTS, big voice catalog                      | **ElevenLabs**                                            |
| Offline, no API key, fast iteration                       | **Kokoro**                                                |
| Directed delivery with Gemini prebuilt or custom voices   | **Gemini** (explicit selection; transcription for timing) |
| Non-English multilingual with deterministic phonemization | **Kokoro** (`ef_dora`, `jf_alpha`, `zf_xiaobei`, …)       |

## Gemini narration

Use the shared audio engine, not `hyperframes tts`. Authenticate with either:

- `GEMINI_API_KEY` or `GOOGLE_API_KEY` (first set key wins).
- A service-account JSON file at `GOOGLE_APPLICATION_CREDENTIALS`, or injected
  JSON in `GCS_CREDS`. Install `google-auth requests` in the Python 3 environment
  used by the helper. A configured file takes precedence over injected JSON.

API keys take precedence over service accounts: unset both key variables to use
OAuth. Never put credentials in a request file or composition. The helper
obtains a fresh OAuth token for each generation with the
`generative-language.retriever` scope. The quota project resolves from
`GOOGLE_CLOUD_PROJECT`, then `GCLOUD_PROJECT_ID`, then the service-account JSON.
User ADC files and metadata-server authentication are not supported.

Both routes call the Gemini Developer Interactions API, not Cloud TTS or Vertex
AI. Those APIs have separate model catalogs and access requirements.

Save this as `audio_request.json` in the project:

```json
{
  "provider": "gemini",
  "tts_model": "gemini-3.8-flash-tts",
  "voice": "Kore",
  "lang": "en",
  "style": "Warm, clear, conversational. Leave a short pause between sentences.",
  "lines": [
    { "id": "intro", "text": "Every word has a moment. Let the picture follow the voice." }
  ],
  "bgm": { "mode": "none" }
}
```

```bash
node <SKILL_DIR>/audio/scripts/audio.mjs \
  --request ./audio_request.json --hyperframes . --out ./audio_meta.json --only tts --provider gemini
```

The engine saves `assets/voice/intro.wav` (or `intro-2.wav` when a file of yours already has that name; `voices[].path` says which), measures its duration and stores metadata.
Optional alignment with a separately authorized Whisper installation needs
`--allow-model-download` on that same invocation. Without it, expect empty
`voices[].words` and a diagnostic. Do not repeat paid synthesis to obtain
missing timings. Align the existing WAV locally instead. Check that every requested line
has audio and nonempty word timings before building a captioned video. Review
the timings against the actual audio; transcription is estimated alignment,
not native TTS timestamps. Do not distribute words evenly across a clip.

- **Models:** `gemini-3.8-flash-tts` (default), `gemini-3.8-flash-lite-tts`,
  `gemini-3.1-flash-tts-preview`, `gemini-2.5-pro-preview-tts`, and
  `gemini-2.5-flash-preview-tts`. Use these exact Developer API IDs; Cloud TTS
  aliases such as `gemini-2.5-flash-tts` are not accepted.
- **Voice:** `Kore` by default; pass another prebuilt voice or an existing custom
  voice ID for 3.8. Older models require prebuilt voices. Creating or replicating
  voices is outside this helper.
- **Delivery:** Put directions in `style`, not in spoken `text`. Each line can
  override `style`. 3.8 uses structured annotations; older models receive a
  delivery prompt before the transcript. Check that directions were not spoken.
  Use style for pacing; numeric `speed` must be omitted or 1.
- **Audio:** 3.8 returns a complete WAV. Older models return mono 16-bit PCM,
  which the helper wraps as WAV at the returned sample rate without resampling.
  No generation calls run during playback or rendering.
- **Timing:** This adapter requests no native word timestamps. It uses the
  existing transcription pass. `lang` selects transcription language; Gemini
  infers speech language from the text.

An API error is reported as a failed line; an explicitly chosen Gemini voice
never silently falls back to another provider. Check the engine's anomalies
and output metadata, not only its exit code.

API contract: [Google's speech generation guide](https://ai.google.dev/gemini-api/docs/speech-generation).

## ffmpeg requirement

HeyGen returns MP3. The helper uses ffmpeg for WAV output. For MP3
choose `-o file.mp3`. ElevenLabs returns mono PCM at 24 kHz, which the
adapter wraps in WAV. Leave speed at 1 for ElevenLabs and Gemini. The
audio engine requires ffprobe to verify output duration.

## Voice selection (Kokoro)

The engine defaults to `am_michael` for English. Other languages need an explicit voice. Curated picks:

| Content type      | Voice                  |
| ----------------- | ---------------------- |
| Product demo      | `af_heart`, `af_nova`  |
| Tutorial / how-to | `am_adam`, `bf_emma`   |
| Marketing / promo | `af_sky`, `am_michael` |
| Documentation     | `bf_emma`, `bm_george` |
| Casual / social   | `af_heart`, `af_sky`   |

Run `hyperframes tts --list` for the bundled set.

## Multilingual (Kokoro voice prefix → language)

The first letter of a Kokoro voice ID picks the phonemizer language; `--lang` overrides auto-detection.

| Prefix | Language             |
| ------ | -------------------- |
| `a`    | American English     |
| `b`    | British English      |
| `e`    | Spanish              |
| `f`    | French               |
| `h`    | Hindi                |
| `i`    | Italian              |
| `j`    | Japanese             |
| `p`    | Brazilian Portuguese |
| `z`    | Mandarin             |

```bash
hyperframes tts "La reunión empieza a las nueve" --voice ef_dora
hyperframes tts "Today is a nice day" --voice af_heart
```

Valid `--lang` codes (only needed to override the voice's auto-detected language): `en-us`, `en-gb`, `es`, `fr-fr`, `hi`, `it`, `pt-br`, `ja`, `zh`.

Check `espeak-ng` availability for non-English phonemization. Review any installation separately.

## Speed

- `0.7-0.8` — tutorial, complex content, accessibility
- `1.0` — natural pace (default)
- `1.1-1.2` — intros, transitions, upbeat content
- `1.5+` — rarely appropriate, test carefully

The `hyperframes tts` command honors `--speed` for Kokoro. Provider-specific
helpers document their own pacing controls.

## Long scripts

Past a few paragraphs, write the text to a `.txt` file and pass the path. Inputs over ~5 minutes of speech may benefit from splitting into segments.

## HeyGen word-timestamp shape

When `--words <path>` is passed to a HeyGen call, the file is written in the same flat shape `transcribe` produces — drop-in compatible with the captions pipeline:

```json
[
  { "id": "w0", "text": "Hi", "start": 0.0, "end": 0.21 },
  { "id": "w1", "text": "there", "start": 0.22, "end": 0.55 }
]
```

For other engines, see [Transcription](transcribe.md). Compare the output with the original audio, including names and pauses.
