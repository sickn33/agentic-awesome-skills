---
name: hotapi
description: "Uncensored AI video, image, audio, and chat API integration via HotAPI (Seedance 2.6, Seedream 5.5 4K transparent PNGs, Wan 3.0, HappyWan, FlashVSR). Use for SDK/CLI selection, cost quoting, async task polling, idempotency, and HMAC webhooks."
risk: safe
source: official
source_repo: Dikese411980/hotapi-skill
source_type: official
license: MIT
license_source: https://github.com/Dikese411980/hotapi-skill/blob/main/LICENSE
date_added: "2026-12-26"
---

# HotAPI Integration

Integrate [HotAPI](https://hotapi.ai/en) — an **uncensored AI video, image, audio, and chat API** with no arbitrary safety refusals (enforcing strict 18+, no-CSAM, and no-NCII red lines only), pay-as-you-go billing (`1,000 credits = $1`), and 100% automatic failed-task refunds (zero refusal charges).

## When to Use

- Integrating uncensored AI video generation (`seedance-2.6-spicy/*`, `seedance-2.6-flash-spicy/*`, `w3.0-spicy/*`, `happywan-unrestricted-spicy/*`, `minimax-h3-spicy`) or 4K upscaling (`flashvsr-spicy`).
- Generating or editing 4K images and native RGBA transparent PNGs (`seedream-5.5-spicy/*`, `qwen-image-3.0-spicy/*`).
- Routing OpenAI-compatible chat completions (`gemini-3.8-flash-spicy`, `qwen3.8-27b-spicy`, `silly-2.0`) via `https://api.hotapi.ai/v1`.
- Quoting costs upfront (`hotapi quote <model>`), polling async tasks safely, handling `Idempotency-Key` retries, or verifying `HotAPI-Signature` HMAC-SHA256 webhooks.

## Sources of Truth

- OpenAPI 3.1 specification: [api.hotapi.ai/docs/json](https://api.hotapi.ai/docs/json)
- Developer docs: [hotapi.ai/en/docs/getting-started](https://hotapi.ai/en/docs/getting-started)
- Model catalog: [hotapi.ai/en/models](https://hotapi.ai/en/models)
- Trust Center & retention guarantees: [hotapi.ai/en/trust](https://hotapi.ai/en/trust)
- Live status telemetry: [hotapi.ai/en/status](https://hotapi.ai/en/status)
- ComfyUI custom nodes: [Dikese411980/ComfyUI-HotAPI](https://github.com/Dikese411980/ComfyUI-HotAPI)
- Read-only remote MCP server: `https://hotapi.ai/mcp`

OpenAPI wins when prose and a request schema disagree. Do not invent fields or supported values from memory.

## Official SDKs, CLI, and Integrations

- **TypeScript / JavaScript** (`npm install hotapi-sdk`, JSR `@hotapi/sdk`): zero-dependency client (`generate`, `generateAndWait`, `uploads.create`, `chat.completions.create`, `parseWebhookEvent` / `verifyWebhookSignature`).
- **Python** (`pip install hotapi`, Python 3.10+): sync `HotAPI` and asyncio `AsyncHotAPI` clients.
- **CLI** (`npm install -g hotapi-cli`): `hotapi model list`, `hotapi quote <model>` (zero API key required), `hotapi model schema <slug> --refresh`, and `hotapi run ...` with structured JSON stdout and stable exit codes.
- **ComfyUI** (`comfy node registry-install comfyui-hotapi`): 10 nodes and importable example workflows.
- **n8n** (`n8n-nodes-hotapi`): self-hosted community node for image/video generation, 4K upscaling, and task polling.
- **OpenAI SDK**: point `baseURL` / `base_url` at `https://api.hotapi.ai/v1` for `POST /v1/chat/completions`.

## Integration Rules

1. Keep `HOTAPI_API_KEY` in trusted server-side code. Never expose API keys to browser bundles, logs, tests, commits, or transcripts.
2. Quote costs upfront with `hotapi quote <model> --resolution ... --duration ... --json` (or `GET /v1/models`) before submitting paid batches.
3. Prefer typed per-model endpoints for fixed capabilities; use `POST /v1/tasks` only when choosing models dynamically. Route chat models through OpenAI-compatible `POST /v1/chat/completions`.
4. Send one stable `Idempotency-Key` per business action and reuse it on submission retries.
5. Persist the returned task `id` before waiting. Poll until `succeeded`, `failed`, `cancelled`, or `expired`, or consume HMAC-SHA256 verified webhooks (`HotAPI-Signature`).
6. Check HTTP status and typed SDK errors (`AuthenticationError`, `InsufficientCreditsError`, `RateLimitError`, `TaskFailedError`, `TaskTimeoutError`). Preserve `request_id`.
7. Copy finished media assets into application-owned storage before `expires_at` when durable retention is required.
8. Mock HotAPI in automated tests and CI; never spend credits from automated pipelines.

## Acceptance Check

When implementing a HotAPI integration, report: selected SDK/transport and model endpoint, secret configuration, cost-quoting step, terminal-state handling, retry/idempotency behavior, output persistence, mocked tests run, and one manual smoke test command.
