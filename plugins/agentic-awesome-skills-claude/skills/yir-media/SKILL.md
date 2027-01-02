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
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/a6190422a70f7cdb7e84813ad3326812f9764d46/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3033. External tools and code have separate terms."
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

Run the blocks in order in one `bash` session. Every request goes through
`yir_call`, which keeps the key out of command arguments (the header is passed
on stdin) and succeeds only for an HTTP 2xx response whose body is a JSON
object. A Job in that body may carry `"error": null`, or an `error` object when
the Job itself failed; request errors come back as non-2xx responses.
`yir_need` then checks the fields each step relies on. When
either prints `yir: ...`, stop and show the user that message; the later blocks
also refuse to run on a missing or invalid earlier result.

```bash
workdir=$(mktemp -d "${TMPDIR:-/tmp}/yir.XXXXXX")
test -n "${YIR_API_KEY:-}" || echo "yir: set YIR_API_KEY first" >&2

# yir_call METHOD PATH OUT [BODY_FILE [IDEMPOTENCY_KEY]]
# Sets yir_http (HTTP status, 000 when no response arrived) and yir_retryable
# (1 for no response, HTTP 429 or 5xx, or a 2xx body that cannot be read: the
# outcome is unknown and the same request may be sent again).
yir_call() {
  local method=$1 path=$2 out=$3 body=${4:-} key=${5:-}
  set -- --silent --show-error --max-time 60 --request "$method" \
    --header @- --output "$out" --write-out '%{http_code}'
  if [ -n "$body" ]; then set -- "$@" --header "Content-Type: application/json" --data "@$body"; fi
  if [ -n "$key" ]; then set -- "$@" --header "Idempotency-Key: $key"; fi
  : > "$out"
  yir_retryable=1
  yir_http=$(curl "$@" "https://gateway.yir.ai$path" <<EOF
Authorization: Bearer ${YIR_API_KEY}
EOF
  ) || { yir_http=000; echo "yir: no response for $method $path (network error or timeout)" >&2; return 1; }
  case "$yir_http" in 2??|429|5??) yir_retryable=1 ;; *) yir_retryable=0 ;; esac
  if ! jq -s -e 'length == 1 and (.[0] | type == "object")' "$out" >/dev/null 2>&1; then
    echo "yir: HTTP $yir_http with an empty or non-JSON-object body for $method $path" >&2; return 1
  fi
  case "$yir_http" in 2??) yir_retryable=0; return 0 ;; esac
  # Request errors come back as {"error": {"code", "message", "action"}}.
  echo "yir: HTTP $yir_http for $method $path" >&2; jq '.error // .' "$out" >&2; return 1
}

# yir_need FILE JQ_TEST WHAT: fail unless the response has the fields a step needs.
yir_need() {
  jq -s -e "length == 1 and (.[0] | ($2))" "$1" >/dev/null 2>&1 ||
    { echo "yir: response is missing $3 ($1)" >&2; return 1; }
}

export YIR_MODEL="openai/gpt-image-2"
yir_call GET "/v1/models?include=parameters" "$workdir/models.json" &&
  yir_need "$workdir/models.json" '.models | type == "array"' "the models list" &&
  jq -r '.models[] | [.id, ([.operations[]?.operation] | join(","))] | @tsv' "$workdir/models.json" &&
yir_call GET "/v1/models/${YIR_MODEL}?view=contract" "$workdir/contract.json" &&
  yir_need "$workdir/contract.json" '.model.operations | type == "array" and length > 0' "the model's operations" &&
  jq '.model.operations[] | {operation, input_modes, parameters: [.parameters[]? | {name, required, values, default}]}' \
    "$workdir/contract.json"
```

Use only parameter names and values from the contract. A value that is valid on
its own can still be rejected in combination; follow the error message rather
than dropping references or lowering quality silently.

### 2. Build the request and quote it

For image edits, confirm whether the user wants a fixed crop or the reference image’s proportions. Verify support for automatic sizing on the selected model and provider. An omitted ratio may produce a square. If a remote reference has estimated dimensions, check the actual dimensions after an authorized import and renew the quote before submitting if the cost or crop changes.

```bash
rm -f "$workdir/quote.json"
yir_need "$workdir/contract.json" '.model.operations | type == "array" and length > 0' "a valid contract (run step 1)" &&
jq -n --arg model "$YIR_MODEL" --arg prompt "A quiet observatory above a sea of clouds" '{
  model: $model,
  input: { type: "text", prompt: $prompt },
  parameters: { resolution: "1K", aspect_ratio: "16:9", n: 1 }
}' > "$workdir/request.json" &&
yir_call POST /v1/images/quotes "$workdir/quote.json" "$workdir/request.json" &&
  yir_need "$workdir/quote.json" '.supply.available | type == "boolean"' "supply.available" &&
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
say so; an unknown price is not zero. Propose a hard cap (the expected amount,
plus any headroom you suggest) and stop here until the user approves that exact
cap.

### 3. Submit exactly once

Prepare the submission once per approved request. This writes the body with
the approved `max_cost` and a new idempotency key, and refuses to run without a
valid, available quote:

```bash
approved_cap="0.05"   # the exact USD cap the user approved, headroom included
rm -f "$workdir/submit.json" "$workdir/idem" "$workdir/job.json"
yir_need "$workdir/quote.json" '.supply.available == true' "an available quote" &&
  jq --arg cap "$approved_cap" '. + {max_cost: $cap}' "$workdir/request.json" > "$workdir/submit.json" &&
  printf 'yir-%s\n' "$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')" > "$workdir/idem"
```

Then send it:

```bash
job_id=
if test -s "$workdir/submit.json" && test -s "$workdir/idem"; then
  if yir_call POST /v1/images/generations "$workdir/job.json" "$workdir/submit.json" "$(cat "$workdir/idem")"; then
    if yir_need "$workdir/job.json" '(.id | type) == "string" or (.id | type) == "number"' "the Job id"; then
      job_id=$(jq -r '.id | tostring' "$workdir/job.json") && echo "Submitted Job $job_id"
    else
      yir_retryable=1   # accepted, but the Job id cannot be read: the outcome is unknown
    fi
  fi
  if [ -z "$job_id" ] && [ "$yir_retryable" = 1 ]; then
    echo "yir: submission outcome unknown; rerun this send block unchanged (same body and Idempotency-Key)" >&2
  fi
else
  echo "yir: no prepared submission; quote and get approval first" >&2
fi
```

When the send block reports an unknown outcome (no response, HTTP 429 or 5xx,
or an accepted response without a readable Job id), rerun only the send block,
unchanged. It resends the saved body with the saved key, and Yir returns the
original Job instead of creating a second one. Never rerun the preparation
block to retry: a new key can create a second, separately charged Job. Only a
documented rejection, a 4xx response other than 429 with an `error` object such
as `400 YIR_INVALID_REQUEST`, means the request itself must change: fix it,
quote again and ask the user again.

`422 YIR_BUDGET_EXCEEDED` means no channel fits the cap: quote again and ask the
user before raising it. Never raise `max_cost` automatically.

### 4. Wait, then download

Polling and downloading never submit again. If they fail, the Job keeps running
and can be read later by its ID.

```bash
status=
if [ -n "${job_id:-}" ]; then
  fails=0
  for _ in $(seq 1 60); do
    if yir_call GET "/v1/jobs/$job_id/status?wait=20" "$workdir/status.json" &&
      yir_need "$workdir/status.json" '.status | type == "string"' "the Job status"; then
      fails=0
      status=$(jq -r '.status' "$workdir/status.json")
      case "$status" in succeeded|failed|cancelled) break ;; esac
    elif [ "$yir_retryable" = 1 ] && [ $((fails += 1)) -lt 5 ]; then
      sleep 5
    else
      break
    fi
  done
else
  echo "yir: no Job id; nothing to wait for" >&2
fi

case "$status" in
  succeeded|failed|cancelled)
    yir_call GET "/v1/jobs/$job_id" "$workdir/final.json" &&
      yir_need "$workdir/final.json" '.status | type == "string"' "the Job status" &&
      jq '{id, status, error, charged: .billing.total_charged_by_yir, files: [.result.files[]?.url]}' "$workdir/final.json" ;;
  *) [ -z "${job_id:-}" ] || echo "yir: Job $job_id is not finished (last status: ${status:-unknown}); read it later with GET /v1/jobs/$job_id, do not resubmit" >&2 ;;
esac

if [ "$status" = succeeded ] && yir_need "$workdir/final.json" '.status == "succeeded" and ([.result.files[]?.url | strings] | length > 0)' "result file URLs"; then
  mkdir -p ./yir-output
  jq -r '.result.files[]?.url | strings' "$workdir/final.json" | while IFS= read -r url; do
    curl --fail --silent --show-error --location --proto '=https' \
      --output "./yir-output/$(basename "${url%%\?*}")" "$url" ||
      echo "yir: download failed for $url; read GET /v1/jobs/$job_id again for a fresh link, do not resubmit" >&2
  done
fi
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
