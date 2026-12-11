---
name: yir-media
description: "Generate images, videos, audio and 3D models through the Yir API: one key for many models, quote first, submit once with an idempotency key, poll and download."
category: media
risk: critical
source: self
source_type: self
date_added: "2026-12-09"
author: GargantuaX
tags: [yir, image-generation, video-generation, audio-generation, media-api]
tools: [claude, codex, cursor, gemini]
---

# Yir Media Generation

## Overview

Generate images, videos, audio (music, sound effects, speech) and 3D models
through [Yir](https://yir.ai/docs), an API router for long-running media jobs.
One Yir API key covers many models (GPT Image, Nano Banana, Seedream, FLUX,
Seedance, Veo, Kling, Wan and others). Each request names a model; Yir picks one
of the provider channels that serve it, falls back to another channel if an
attempt fails, and tracks everything in one Job.

This skill is instruction-only: it calls the public Standard API with `curl` and
`jq`. It always quotes a request and gets the user's approval before the one
billable call, submits exactly once with an idempotency key, polls the Job, and
downloads the result without sending the key to the download host.

## When to Use

- Use when the user asks to generate or edit an image, make a video from text
  or a first frame, make music, a sound effect or speech, or make a 3D model,
  and wants Yir (or has `YIR_API_KEY` set).
- Use when the user wants to compare the price of a media request across models
  before paying for it.
- Use when the user gives a Yir Job ID to check, download or cancel.
- Do not use it for text chat or embeddings: Yir only runs asynchronous media
  jobs.
- For many assets or a saved batch plan, prefer the official
  [`yir-ai/skills`](https://github.com/yir-ai/skills) skill, which bundles a
  script for budgeted batches. In chat apps (claude.ai, ChatGPT, Cursor), the
  [Yir MCP server](https://yir.ai/docs/integrations/mcp) does the same steps.

## Prerequisites

1. `YIR_API_KEY` in the environment: a Gateway API Key from Yir Console →
   API Keys. Never ask the user to paste it into chat, files, logs or command
   arguments.
2. `curl` and `jq`, and network access to `https://gateway.yir.ai`.
3. The user's approval for the quoted price immediately before each generation.
   Jobs are charged to the user's Yir wallet.
4. The user's confirmation that they may send the prompt and any reference
   media to a third-party service.

## API Contract

| Operation | Request |
| --- | --- |
| List models | `GET /v1/models?include=parameters` |
| One model's parameters | `GET /v1/models/{creator}/{model}?view=contract` |
| Quote (no Job, no charge) | `POST /v1/{kind}/quotes` |
| Submit (billable) | `POST /v1/{kind}/generations` with `Idempotency-Key` |
| Job status (long poll) | `GET /v1/jobs/{id}/status?wait=20` |
| Full Job and result | `GET /v1/jobs/{id}` |
| Cancel | `POST /v1/jobs/{id}/cancel` |

Base URL `https://gateway.yir.ai`. `{kind}` is `images`, `videos`, `audio` or
`3d`. Authenticate with `Authorization: Bearer $YIR_API_KEY`.

## How It Works

### 1. Pick a model and read its contract

Run the blocks in one shell session. Keep the key out of command arguments by
passing the header on stdin, and stop whenever `yir_ok` prints an error:

```bash
workdir=$(mktemp -d "${TMPDIR:-/tmp}/yir.XXXXXX")
test -n "${YIR_API_KEY:-}" || { echo "Set YIR_API_KEY first." >&2; exit 1; }

yir_get() {
  curl --silent --show-error --max-time 60 \
    --header @- "https://gateway.yir.ai$1" <<EOF
Authorization: Bearer ${YIR_API_KEY}
EOF
}

# API errors come back as {"error": {"code", "message", "action"}}.
yir_ok() { if jq -e '.error' "$1" >/dev/null; then jq '.error' "$1" >&2; return 1; fi; }

yir_get "/v1/models?include=parameters" > "$workdir/models.json" && yir_ok "$workdir/models.json"
jq -r '.models[] | [.id, ([.operations[].operation] | join(","))] | @tsv' \
  "$workdir/models.json"

export YIR_MODEL="openai/gpt-image-2"
yir_get "/v1/models/${YIR_MODEL}?view=contract" > "$workdir/contract.json" && yir_ok "$workdir/contract.json"
jq '.operations[] | {operation, input_modes, parameters: [.parameters[] | {name, required, values, default}]}' \
  "$workdir/contract.json"
```

Use only parameter names and values from the contract. A value that is valid on
its own can still be rejected in combination; follow the error message rather
than dropping references or lowering quality silently.

### 2. Build the request and quote it

```bash
jq -n --arg model "$YIR_MODEL" --arg prompt "A quiet observatory above a sea of clouds" '{
  model: $model,
  input: { type: "text", prompt: $prompt },
  parameters: { resolution: "1K", aspect_ratio: "16:9", n: 1 }
}' > "$workdir/request.json"

yir_post() {
  curl --silent --show-error --max-time 60 --request POST \
    --header @- --header "Content-Type: application/json" \
    --data "@$2" "https://gateway.yir.ai$1" <<EOF
Authorization: Bearer ${YIR_API_KEY}
EOF
}

yir_post /v1/images/quotes "$workdir/request.json" > "$workdir/quote.json" && yir_ok "$workdir/quote.json"
jq '{available: .supply.available, expected: (.expected_amount // .primary.amount), official: .official.amount}' \
  "$workdir/quote.json"
```

Input shapes:

- Text to image or video: `{"type": "text", "prompt": "..."}`.
- Image edit: `{"type": "image", "prompt": "...", "references": [{"role": "reference_image", "url": "https://..."}]}`.
- Image to video: `"type": "image"` with `first_frame` (and, where the contract allows, `last_frame`) references.
- Reference video: `"type": "reference"` with `reference_image`, `reference_video` or `reference_audio` roles.

References are public HTTPS URLs, or `file_id`s from the Files API
(`POST /v1/files`, see [input files](https://yir.ai/docs/guides/input-files)).

Tell the user the model, the spec, the expected amount in USD and, when present,
the official price. If `supply.available` is `false` or the amount is `null`,
say so; an unknown price is not zero. Stop here until the user approves.

### 3. Submit exactly once

Add the approved amount as `max_cost` (a USD string, with a little headroom) and
submit with a new idempotency key. If the request times out, resend the same
body with the same key: Yir returns the original Job instead of a second one.
A new key creates a new, separately charged Job.

```bash
jq --arg cap "0.05" '. + {max_cost: $cap}' "$workdir/request.json" > "$workdir/submit.json"
idem="yir-$(date +%s)-$RANDOM"

curl --silent --show-error --max-time 60 --request POST \
  --header @- --header "Content-Type: application/json" \
  --header "Idempotency-Key: $idem" \
  --data "@$workdir/submit.json" \
  "https://gateway.yir.ai/v1/images/generations" > "$workdir/job.json" <<EOF
Authorization: Bearer ${YIR_API_KEY}
EOF

yir_ok "$workdir/job.json" && job_id=$(jq -er '.id' "$workdir/job.json")
```

`422 YIR_BUDGET_EXCEEDED` means no channel fits the cap: quote again and ask the
user before raising it. Never raise `max_cost` automatically.

### 4. Wait, then download

```bash
for _ in $(seq 1 60); do
  status=$(yir_get "/v1/jobs/$job_id/status?wait=20" | jq -r '.status')
  case "$status" in succeeded|failed|cancelled) break ;; esac
done

yir_get "/v1/jobs/$job_id" > "$workdir/job.json"
jq '{status, error, charged: .billing.total_charged_by_yir, files: [.result.files[]?.url]}' "$workdir/job.json"

mkdir -p ./yir-output
jq -r '.result.files[]?.url' "$workdir/job.json" | while read -r url; do
  curl --fail --silent --show-error --location --proto '=https' \
    --output "./yir-output/$(basename "${url%%\?*}")" "$url"
done
```

Statuses are `queued`, `running`, `delivering`, then `succeeded`, `failed` or
`cancelled`. Images usually finish in tens of seconds; videos can take several
minutes, so keep polling or give the user the Job ID to check later. Result
URLs are short-lived signed links; do not send the API key to them. Results are
kept for 7 days.

### 5. Report

Show the local file paths, the model, the Job ID and
`billing.total_charged_by_yir`. If the Job `failed`, report `error.code` and
`error.action` from the [error codes](https://yir.ai/docs/production/error-codes)
page instead of resubmitting on your own.

## Examples

```text
User request: Make a 16:9 hero image of a lighthouse at dusk with Yir.
Inputs: YIR_API_KEY in the environment; model openai/gpt-image-2 at 1K.
Expected result: the agent shows the quote, waits for "yes", submits one Job,
and saves ./yir-output/<file>.png with the Job ID and charge.
```

```text
User request: Turn ./first-frame.png into a 5-second video.
Inputs: a video model whose contract lists the first_frame role; the image
uploaded through the Files API or given as an HTTPS URL.
Expected result: one quoted and approved video Job, polled until it finishes,
and the MP4 saved locally.
```

These are illustrative; amounts and durations depend on the model and channel.

## Limitations

- Requires a funded Yir account. Failed Jobs are charged only for attempts the
  provider channel actually billed; read `billing` on the Job.
- A quote is an estimate, not a price lock. Prices and channel availability can
  change between quote and submission.
- Long videos can outlast an agent turn; the Job keeps running and can be
  fetched later by ID.
- Model parameters differ per model. This skill does not guess them; it reads
  the contract each time.

## Safety and side effects

- Generation creates a billable Job on the user's account. Quote first, get
  explicit approval, set `max_cost`, and submit once per approved request.
- Prompts and reference media are sent to Yir and to the provider channel that
  runs the Job.
- Writes downloaded files to `./yir-output` (or a folder the user chooses) and
  temporary JSON to a `mktemp` directory. No secrets are written to disk.
- `POST /v1/jobs/{id}/cancel` stops a Job, but work already sent upstream may
  still be billed.

## Sources

- [Yir docs](https://yir.ai/docs), [quickstart](https://yir.ai/docs/getting-started/quickstart),
  [quotes and billing](https://yir.ai/docs/concepts/billing),
  [routing and fallback](https://yir.ai/docs/concepts/routing),
  [Job lifecycle](https://yir.ai/docs/concepts/task-lifecycle)
- Official skill with a bundled script: [yir-ai/skills](https://github.com/yir-ai/skills)
- Remote MCP server: [yir.ai/docs/integrations/mcp](https://yir.ai/docs/integrations/mcp)
