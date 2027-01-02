# Provider setup

Use the [operating boundaries](../SKILL.md) before every operation. Start
in a reviewed private copy with a clean environment, approved tools and
isolated home, config, model and npm caches. Exclude project-provided
executables, npm settings, environment files and shell initialization.
Keep telemetry, skill refresh and optional installation disabled.

## Check the selected task

| Task | Local requirements | Additional exposure to review |
| --- | --- | --- |
| Measure, cut or mix | Approved ffmpeg and ffprobe | File formats, output size and available disk |
| Narrate locally | Reviewed HyperFrames CLI and Kokoro | Runtime setup, voice models and language support |
| Transcribe | Cached Parakeet runner or approved Whisper CLI path | Runtime build, weights and speaker privacy |
| Grade | Reviewed CLI and licensed local LUTs | Network lookups and shared caches |
| Hosted speech or music | Selected adapter, exact provider and payer | Input upload, voice permission, quote, retention and deletion |

Inspect the installed version and provider-specific requirements. Verify
release provenance, dependencies and model licenses before a separately
authorized installation. Respect access gates. A tool on PATH or an existing
subscription says nothing about permission to run it.

## Execution

- `scripts/resolve.mjs` invokes a versioned external CLI via npm. Its default
  is offline npm and local providers. For strict offline work also enforce
  network isolation. Even with `--local-only`, a local tool may try model setup.
- A preinstalled package and approved model cache are preferable. Package
  fetching with `MEDIA_USE_ALLOW_NPX_FETCH=1` and model setup with
  `MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1` need separate permission per process.
  Only use an approved, pinned Python environment for Python adapters.
- Review [resolver behavior](resolve.md), [HeyGen plans](heygen.md) and
  [audio adapters](audio.md) separately. A direct REST call does not
  require installing a separate CLI. Do not mix credentials or gateways.
- Use only a verified HTTPS endpoint. A host gateway requires explicit approval
  of that destination and its own dedicated credential. Never send a provider
  token to an intermediary or relax transport checks for convenience.
- Stop if an approved model is unavailable, memory is insufficient, the cost
  is uncertain or a fallback would switch destination. Summarize the category
  of any error without exposing raw service replies or credential paths.
