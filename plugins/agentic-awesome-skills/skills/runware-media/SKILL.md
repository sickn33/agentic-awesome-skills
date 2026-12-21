---
name: runware-media
description: "Generate images, videos, audio and 3D through the Runware API: read the model's public schema and price, estimate the price, get approval, submit once as an async task, poll and download."
category: media
risk: critical
source: self
source_type: self
date_added: "2026-12-14"
author: vadim-runware
tags: [runware, image-generation, video-generation, audio-generation, media-api]
tools: [claude, codex, cursor, gemini]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/1e95a8d9abf30b4b3e0756e706e0b14a66bb2de0/LICENSE-CONTENT"
license_attribution: "Original guide by vadim-runware in PR #3224, integrated in PR #3272. Applies to AAS prose. External services and software have separate terms."
---

# Runware Media Generation

## Overview

Generate images, videos, audio and 3D assets through [Runware](https://runware.ai/docs/models-api/introduction),
one API for many model creators (Google, ByteDance, Alibaba, MiniMax, Black Forest Labs and others). Every
request has the same shape: a task with a `taskType`, a `model` (its AIR, such as `runware:z-image@0`) and the
parameters that model's schema allows.

This skill is instruction-only: it calls the public REST API with `curl` and `jq`. The model catalog, schemas
and prices are public, so model choice and the price estimate need no key. It shows the estimate and gets the
user's approval (and a cap) before the one billable call, refuses to send if the estimate is over that cap,
submits once with its own `taskUUID` so a retry cannot run twice, polls with `getResponse`, and downloads results
without sending the key to the download host. Runware has no per-request spend limit for a named model, so the
cap is checked here, before sending, and the charged `cost` is reported after.

## When to Use

- Use when the user asks to generate or edit an image, make a video from text or a first frame, make music,
  speech or a sound effect, or make a 3D model, and wants Runware (or has `RUNWARE_API_KEY` set).
- Use when the user wants the price of a media request before paying for it.
- Use when the user gives a Runware `taskUUID` to check or download.
- Do not use it for text chat. Runware serves LLMs through a separate OpenAI-compatible endpoint
  (`https://api.runware.ai/v1` with the OpenAI SDK), which this skill does not cover.

## Prerequisites

1. `RUNWARE_API_KEY` in the environment, from the Runware dashboard (API Keys). Never ask the user to paste it
   into chat, files, logs or command arguments.
2. `curl` and `jq`, and network access to `https://api.runware.ai` and `https://runware.ai`.
3. The user's approval of the estimated price, and a cap, immediately before each generation. Tasks are charged to the user's
   Runware balance.
4. The user's confirmation that they may send the prompt and any reference media to a third-party service.

## API Contract

| Operation | Request |
| --- | --- |
| Model catalog (public) | `GET https://runware.ai/docs/models/index.json` |
| One model's schema and price (public) | `GET https://runware.ai/docs/models/{id}/schema.json` |
| Submit (billable) | `POST https://api.runware.ai/v1` with a one-task JSON array, `"deliveryMethod": "async"` |
| Poll | `POST https://api.runware.ai/v1` with `[{"taskType": "getResponse", "taskUUID": "..."}]` |

API requests use `Authorization: Bearer $RUNWARE_API_KEY` and `Content-Type: application/json`. Successful
rows come back in `data`, failures in `errors`, each with a `code` and the `taskUUID`.

## How It Works

Run the blocks in order in one `bash` session. Every API call goes through `rw_call`, which passes the key on
stdin (never in command arguments) and fails on a non-2xx status or any `errors` entry. When a block prints
`runware: ...`, stop and show the user that message.

### 1. Pick a model and read its schema and price

```bash
workdir=$(mktemp -d "${TMPDIR:-/tmp}/runware.XXXXXX")
test -n "${RUNWARE_API_KEY:-}" || echo "runware: set RUNWARE_API_KEY first" >&2

# rw_call BODY_FILE OUT. Sets rw_http (000 when no response arrived).
rw_call() {
  local body=$1 out=$2
  : > "$out"
  rw_http=$(curl --silent --show-error --max-time 60 --request POST \
    --header @- --header "Content-Type: application/json" \
    --data "@$body" --output "$out" --write-out '%{http_code}' \
    https://api.runware.ai/v1 <<EOF
Authorization: Bearer ${RUNWARE_API_KEY}
EOF
  ) || { rw_http=000; echo "runware: no response (network error or timeout)" >&2; return 1; }
  if ! jq -e 'type == "object"' "$out" >/dev/null 2>&1; then
    echo "runware: HTTP $rw_http with a non-JSON body" >&2; return 1
  fi
  if [ "${rw_http#2}" = "$rw_http" ] || jq -e '(.errors // []) | length > 0' "$out" >/dev/null; then
    echo "runware: HTTP $rw_http" >&2; jq '.errors // .' "$out" >&2; return 1
  fi
}

curl --silent --fail https://runware.ai/docs/models/index.json > "$workdir/index.json" &&
  jq -r '.[] | select(.kind == "model" and .status == "live")
    | [.id, .air, (.capabilities | join(","))] | @tsv' "$workdir/index.json" | grep -i -- "text-to-image" | head -20
```

Choose a model with the user, then read its schema. The schema lists the `taskType`, every allowed field and,
under `info["x-pricing"]`, either published `rates` (per image, per second, per megapixel) or, for models billed
by compute time, only `measured` sample prices for a few configurations:

```bash
export RW_MODEL_ID="alibaba-qwen-image-2-1-turbo"
schema_url=$(jq -r --arg id "$RW_MODEL_ID" '.[] | select(.id == $id) | .schema' "$workdir/index.json")
air=$(jq -r --arg id "$RW_MODEL_ID" '.[] | select(.id == $id) | .air' "$workdir/index.json")
test -n "$schema_url" && test -n "$air" || echo "runware: model $RW_MODEL_ID not found in the catalog" >&2
curl --silent --fail "$schema_url" > "$workdir/schema.json" &&
  jq '.info["x-pricing"] | if .rates then {rates: [.rates[] | {display, label}]}
    else {measured_only: [.measured[]? | {configuration, price}]} end' "$workdir/schema.json"
```

Use only field names and values the schema allows. Never guess a parameter: if it is not in the schema, it
does not exist for that model.

### 2. Estimate the price and get a cap approved

Work out the estimate from the published rates and the request: per image times the number of results, per
second times the duration, per megapixel times the output size. A model with several rates (per resolution or
quality tier) can bill any of them, so estimate with the highest rate that could apply. A model with only
`measured` prices is billed by compute time, so its sample prices give a range, not a figure: say so, and offer
a rate-priced model or a run the user approves knowing the price is approximate. If the schema has no
`x-pricing`, say the price is unknown; an unknown price is not zero.

Tell the user the model, the settings, the estimate in USD and the rates it came from. Propose a cap (the
estimate plus any headroom you suggest) and stop until the user approves that exact cap.

### 3. Submit exactly once

Prepare the body once per approved request. This refuses to write it when the estimate is over the approved
cap, and gives the task its own `taskUUID`:

```bash
estimate="0.0141"     # your estimate from step 2, in USD
approved_cap="0.02"   # the exact USD cap the user approved
rm -f "$workdir/submit.json" "$workdir/task_uuid" "$workdir/accepted"
task_type=$(jq -r '[.. | objects | .taskType? | select(type == "object") | .const | strings
  | select(. != "authentication")] | unique | .[0] // empty' "$workdir/schema.json")
if ! jq -n -e --argjson e "$estimate" --argjson c "$approved_cap" '$e <= $c' >/dev/null; then
  echo "runware: estimate $estimate is over the approved cap $approved_cap; ask the user again" >&2
elif [ -z "$task_type" ]; then
  echo "runware: no taskType in the schema; set it by hand (imageInference, videoInference...)" >&2
else
  task_uuid=$(uuidgen | tr 'A-Z' 'a-z')
  jq -n --arg uuid "$task_uuid" --arg type "$task_type" --arg air "$air" \
    --arg prompt "a ceramic mug on a wooden table, soft window light" '[{
      taskType: $type, taskUUID: $uuid, deliveryMethod: "async", includeCost: true, model: $air,
      positivePrompt: $prompt, width: 1024, height: 1024, numberResults: 1
    }]' > "$workdir/submit.json" && echo "$task_uuid" > "$workdir/task_uuid"
fi
```

Replace the prompt and the size fields with values from the schema. Then send it:

```bash
if test -s "$workdir/submit.json" && test -s "$workdir/task_uuid"; then
  task_uuid=$(cat "$workdir/task_uuid")
  if rw_call "$workdir/submit.json" "$workdir/ack.json"; then
    jq -e --arg u "$task_uuid" 'any(.data[]?; .taskUUID == $u)' "$workdir/ack.json" >/dev/null &&
      : > "$workdir/accepted" && echo "Submitted task $task_uuid"
  elif jq -e 'any(.errors[]?; .code == "conflictTaskUUID")' "$workdir/ack.json" >/dev/null 2>&1; then
    : > "$workdir/accepted"
    echo "runware: task $task_uuid was already sent; poll it, do not resubmit" >&2
  fi
else
  echo "runware: no prepared submission; estimate and get approval first" >&2
fi
```

If the send gets no response, the outcome is unknown: rerun only the send block. It reuses the same body and
`taskUUID`, and if the first one arrived the repeat is refused with `conflictTaskUUID` while the first keeps
running, so go on to polling. Never rerun the preparation block for a retry; a new `taskUUID` is a new,
separately charged task. `serviceOverloaded` means the task never entered the queue: wait the `retryAfter`
seconds it gives and send the same body again. Any other error means nothing ran: show it, fix the request,
estimate again and ask again before preparing a new body. Never raise the cap on your own.

### 4. Poll, then download

Polling never submits again, and it runs only for a task the API acknowledged: `getResponse` answers
`processing` even for a `taskUUID` it never accepted, so polling an unsent task would wait for nothing.

```bash
status=
if [ -f "$workdir/accepted" ]; then
  task_uuid=$(cat "$workdir/task_uuid")
  jq -n --arg uuid "$task_uuid" '[{taskType: "getResponse", taskUUID: $uuid}]' > "$workdir/poll.json"
  delay=2
  for _ in $(seq 1 40); do
    sleep "$delay"
    if rw_call "$workdir/poll.json" "$workdir/result.json"; then
      status=$(jq -r '[.data[]?.status] | if any(. == "processing") then "processing"
        elif length > 0 and all(. == "success") then "success" else "unknown" end' "$workdir/result.json")
      [ "$status" = processing ] || break
    elif jq -e '(.errors // []) | length > 0' "$workdir/result.json" >/dev/null 2>&1; then
      status=error; break
    fi
    [ "$delay" -lt 15 ] && delay=$((delay * 2))
  done
  echo "status: ${status:-unknown}"
else
  echo "runware: no accepted task to poll; send it first" >&2
fi
```

On `success`, download each output. Result URLs are public links that last 7 days; do not send the key to them:

```bash
if [ "$status" = success ]; then
  mkdir -p ./runware-output
  jq -r '.data[] | (.imageURL, .videoURL, .audioURL, (.outputs.files[]?.url)) | strings' "$workdir/result.json" |
  while IFS= read -r url; do
    curl --fail --silent --show-error --location --proto '=https' \
      --output "./runware-output/$(basename "${url%%\?*}")" "$url" ||
      echo "runware: download failed for $url; poll again for the result, do not resubmit" >&2
  done
  jq '{charged_usd: ([.data[].cost // 0] | add)}' "$workdir/result.json"
fi
```

Images often finish in seconds; video can take minutes. If the loop ends while the task is still
`processing`, give the user the `taskUUID` to poll later instead of resubmitting.

### 5. Report

Show the local file paths, the model, the `taskUUID` and the charged cost from `cost` (requested with
`includeCost`). If the task failed, report the error `code` and `message` from the
[error reference](https://runware.ai/docs/models-api/errors) instead of resubmitting on your own.

## Examples

```text
User request: Make a square product shot of a ceramic mug with Runware.
Inputs: RUNWARE_API_KEY in the environment; model alibaba:qwen-image@2.1-turbo at 1024x1024.
Expected result: the agent shows the published rate ($0.0141 per image) and the estimate, waits for the user
to approve it, submits one async task, and saves ./runware-output/<file> with the taskUUID and the cost.
```

```text
User request: Turn ./first-frame.png into a 5-second video.
Inputs: a video model whose schema accepts a first-frame image; the image as an HTTPS URL or uploaded first.
Expected result: one approved video task, polled until it finishes, and the MP4 saved locally.
```

These are illustrative; prices and durations depend on the model and settings.

## Limitations

- Requires a funded Runware account.
- Runware has no spend limit on a single request to a named model. The skill compares the estimate with the
  approved cap before sending; `cost` on the result is what was charged.
- Models with only `measured` prices are billed by compute time, so their estimate is approximate.
- Long videos can outlast an agent turn; the task keeps running and its `taskUUID` can be polled later.
- Parameters differ per model. This skill does not guess them; it reads the schema each time.

## Safety and side effects

- Generation creates a billable task on the user's account. Estimate first, get explicit approval, check the
  estimate against the approved cap, and submit once per approved request.
- Prompts and reference media are sent to Runware and, for some models, to the model creator's API.
- Writes downloaded files to `./runware-output` (or a folder the user chooses) and temporary JSON to a
  `mktemp` directory. The key is never written to disk.
- There is no cancel call in this skill; a task that started is billed when it runs.

## Sources

- [Models API introduction](https://runware.ai/docs/models-api/introduction),
  [model schemas](https://runware.ai/docs/models-api/model-schemas),
  [pricing](https://runware.ai/docs/models-api/pricing),
  [task polling](https://runware.ai/docs/models-api/task-polling),
  [errors](https://runware.ai/docs/models-api/errors)
- Official skills for many specific tasks: [Runware/runware-skills](https://github.com/Runware/runware-skills)
