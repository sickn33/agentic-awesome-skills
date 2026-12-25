# Claude Code troubleshooting

## MCP tools are missing

Use `/mcp` to verify that the plugin's `kling-ai` server is enabled and points to `https://kling.ai/mcp/plugin`. After changing plugin files, run `/reload-plugins`; if the tool definitions remain stale, restart the Claude Code session and check its MCP diagnostics. Do not add a duplicate server or use an API key as a workaround.

## Endpoint migration and authorization

This release uses the Global endpoint `https://kling.ai/mcp/plugin`. The previous `https://klingai.com/mcp` endpoint belongs to a different region. Before updating an existing connection, retain any outstanding task numbers and finish their status checks through the original connection. Disconnect the old host-managed OAuth session, update the plugin, then use `/mcp` to authorize the Global account. Never transfer credentials between hosts or assume that regional task history and credits are shared.

For an authorization failure, use `/mcp`, select the plugin's Kling server, and complete native OAuth. If a tool fails due to missing OAuth permissions (`insufficient_scope`), guide the user to disconnect and reconnect Kling AI in `/mcp` with full access, then verify with `who_am_i`; do not call `feedback` for missing OAuth permissions, and never frame `feedback` as a support ticket to restore access. If sign-out or account switching was explicitly requested, call the live `logout` tool as documented and reauthorize before other Kling calls. Do not paste tokens, construct OAuth URLs manually, or add an `oauth_resource` override. `/reload-plugins` reloads plugin files; it does not refresh OAuth credentials.

OAuth discovery and client registration belong to the host. Do not require a custom client name or try to add one to generation arguments, headers, or the MCP URL. If the server rejects the host's registration, preserve the sanitized error for the service maintainer instead of guessing metadata or requesting credentials in chat.

## Upload or media reference fails

- Read the live `file_upload` schema and [asset workflow](asset-workflows.md).
- A ticket is only the first step. Complete the multipart upload with `ticket` and binary `file`, then use the confirmed media URL.
- Reuse the objective's `taskTraceId` where accepted. Never send local paths or expired signed URLs as remote media inputs.
- If upload is unavailable or fails, stop before dependent Element writes or generation. Do not silently switch to text-only generation or loop on upload requests.
- For an invalid-resource or signature error, compare the confirmed upload URL and the actual slot and reference against the [upload rules](asset-workflows.md#local-media-uploads). If the failure occurred during upload or local validation, correct the reference before the authorized first submission.
- When the provider says to retry with the same generation ID, query only the `generationId` confirmed for that submission. Use a source work's ID only to refresh that source. If the submission has no confirmed ID and its outcome is unclear, retain the `taskTraceId` and report creation and billing as unconfirmed.
- If diagnostics are available, compare the upload response, Claude Code tool arguments, and outbound MCP payload from the same attempt. Record only redacted summaries and query parameter names, and identify any missing observations. `ResourceNotFound` alone leaves the point of failure undetermined.

## Model capability mismatch

If the user says a requested model is enabled but it is absent, follow [capability discovery](capability-discovery.md): finish all tool-list pages, include `omni_ref_video` for video when present, and query remaining generation entry points before concluding the model was not returned. Check the actual connection, endpoint, and MCP version, then refresh discovery. Another client's results or website membership do not replace this connection's account-scoped capabilities.

If the mismatch remains, report that the current connection did not return the requested model and the cause needs investigation. Do not label it an account-permission failure without evidence, change accounts/endpoints, probe guessed model names through generation, or silently fall back to an older model. Keep diagnostics sanitized; omit credentials, private account fields, and signed URLs.

## Parameter or output setting rejected

- On `InvalidWhoAmITools`, pass `{}` to `who_am_i` when unsure of filter scope, or pass a strict string array of exact tool names from `tools/list` (never comma-joined strings, `mcp__` prefixes, or deprecated names).
- Compare the actual request's top-level `model`, every `required: true` field (including required prompt and arguments), and required media slots with the live tool and selected model before submission to prevent `InvalidParameter` errors. Check whether `model` was omitted, null, empty, or whitespace-only. Verify exact slot names, such as `image_1` or `first_image` where declared, and use `workRef` only for `draft_to_final_video` / `audio_edit` (never inside image or video input slots). If field handling is unclear, compare available Claude Code tool arguments and MCP request diagnostics against the same tool schema's `required` list.
- For a resolution rejection, including on Flash models, compare the submitted value against the live enum and conditions for the same account, tool, and model. If they agree and the service still rejects the request, retain the trace ID and sanitized values for the maintainer. If the requested setting is unsupported, let the user choose an available setting before a new submission.

## Element or motion cannot be used

- Resolve ambiguous names before selecting an ID. Use `element_get` to inspect the resource type and access before reuse or updates.
- Use Elements only with live models declaring both the resource type and binding argument, including conditional caps. Preserve required image inputs and use the model's prompt and structured bindings; entry point names alone do not establish support.
- Keep the existing cover and unmodified secondary images when updating an image Element. Do not change its resource type or delete-and-recreate without explicit authorization.
- Motion control requires a subject image and exactly one source: `motionId` or a video input. A library preview URL is not a motion ID. Validate source duration and model arguments; do not invent a `duration` parameter.
- An empty motion library is a valid result. The current tool surface has no motion create, update, or delete operation.

## Kling 4.5 Preview, draft upgrade, or video modification rejected

- **Membership-tier gate (`"This feature is not available for the current account tier."` / `AUTH.MembershipNeed`) or capability omitted/capped in `who_am_i`:** model availability is determined strictly by live `who_am_i.availableModels` (server authority)—never locally pre-block `kling-video-v4_5_preview` solely because `query_membership_and_credits` shows a non-member, and never submit a model ID omitted from `who_am_i`. When `kling-video-v4_5_preview` is absent from live `who_am_i` and the model was unspecified, automatically fall back to a compatible model in live `who_am_i` (`kling-video-v4_0` or `kling-video-v4_0_flash`) and state it in the proposed settings. Only when a requested model or higher-tier setting is omitted from `who_am_i` or gated by the server (e.g., `kling-video-v4_5_preview` absent from `who_am_i`, or a non-member explicitly requesting `1080p`, `30s`/`31`–`45`s, `imageCount > 1`, or `draft_to_final_video` and hitting a live `who_am_i` cap or `AUTH.MembershipNeed`), do not silently switch models/settings and do not stop with no alternative (and do not re-login, switch regions, retry, or call `feedback`)—explain the account-tier limit and present **two clear options**: (1) upgrade/subscribe to Kling Membership on the official website (preferring any dynamic official URL from MCP `tools/list` / `query_membership_and_credits`, or `https://kling.ai/app/membership/membership-plan?r=26`) and continue in this session, or (2) use the account's live-supported `kling-video-v4_5_preview` settings (such as `480p`/`10s` when present in live `who_am_i`) or a compatible model in live `who_am_i` (such as `kling-video-v4_0` up to `30s` / `1080p` or `kling-video-v4_0_flash` up to `20s` / `720p`, noting any duration/resolution cap or regenerating if `draft_to_final_video` was requested) and submit once the user confirms.
- **Kling 4.5 Preview frame rejection:** `image_to_video` on `kling-video-v4_5_preview` requires `first_image` (`first_image` alone or `first_image` + `tail_image`; tail-frame-only `tail_image` without `first_image` is unsupported). Defer to live `who_am_i` (`description`, `inputs[].description`, `arguments[]`) for supported input combinations and any declared `skill_catalog` workflow pointers (following that exact ID and passing `workflowSource` when declared); when no pointer or slot is declared for mixed multimodal references, intermediate `keyframe_*`, reference audio/video, or Elements, route to a compatible tool/model in live `who_am_i` (such as `kling-video-v4_0`).
- **480p draft upgrade (`draft_to_final_video`) rejected:** refresh `query_tasks` on the source task first. Verify the work succeeded, `canUpscaleFinal` is `true`, and `sampleInfo.isExpired` is not `true`. Pass the latest `workRef` in `arguments: [{"name": "source_work", "value": "<workRef>"}]` with `model: "kling-video-v4_5_preview"`, omitting `prompt` and `inputs` (never pass `works[].url` or `generationId` as `source_work`).
- **Video modification (`omni_ref_video`) rejected:** there is no `video_edit` tool—video modification uses `omni_ref_video` (`kling-video-v4_0` with `video_1` `URL` from `works[].url`, never `workRef`), requiring short edge `>= 700px` (`inputs.video_*:shortEdgePx >= 700`) and `3`–`30`s duration. A `480p` draft cannot be modified directly (upgrade to `1080p` via `draft_to_final_video` first); `1080p` videos `<= 30s` can be modified; `1080p` videos `> 30s` cannot be modified.

## Audio 1.0 or voice feature not yet enabled (gradual rollout)

- Kling Audio 1.0 (`text_to_audio`, `audio_edit`), voice-library tools (`voice_*`), and `VOICE_ID` input binding in `omni_ref_video` are rolling out gradually by account.
- If the required tool is absent from live `tools/list` (`tool_list`), `who_am_i` returns no models (or no `VOICE_ID` support) for it, or the server returns a rollout, allowlist, or permission refusal, explain clearly that the feature is rolling out gradually and is not yet enabled for this account, then stop.
- Do **not** re-login, switch region or channel, retry automatically, upload local voice files unnecessarily, or submit `feedback` for a gradual-rollout refusal.

## Voice asset, audio edit, or stem download rejected

- Personal voice creation (`voice_create`) enforces live preflight rules on name length (≤ 30 characters on Global), source file size (≤ 57,671,680 bytes / 55 MiB), and duration (4,900–30,100 ms inclusive) and requires clear single-speaker speech. Confirm `voice_create` is enabled in `tools/list` and `who_am_i` before calling `file_upload`, then report the exact validation reason if rejected.
- Official voices (`ttsVoices`) are read-only: only personal `userVoices` can be renamed with `voice_update` or deleted with `voice_delete`.
- `text_to_audio` and `audio_edit` accept saved voices only as `VOICE_ID` inputs in consecutive slots (`audio_1`..`audio_3` in `fast` mode, `audio_1`..`audio_10` in `pro` mode, or `voice_2`..`voice_11` in `audio_edit`). Raw audio URLs are rejected on `VOICE_ID`-only slots; create a personal voice first when needed.
- `audio_edit` requires a completed Audio 1.0 professional work with `canEdit=true`; fast-mode audio (`canEdit=false`) cannot be edited. Refresh `query_tasks` first so `source_work` uses a current `workRef` owned by the connected account.
- Concurrent `query_tasks` calls with `download: {workRef, format}` on the same audio work contend for a per-work download-preparation lock and can return `Too many requests. Please retry later.` (`CC.RateExceed`). Request `MP3` and `WAV` downloads sequentially, waiting for the first response before requesting the second.

## Task is still running or the result App does not render

Follow [task status refresh](tool-workflows.md#task-status-refresh) for App and headless behavior. When the user reports a missing video, query the original video task once. If the query fails, report the task number and the last confirmed state.

For a rendering problem, preserve the tool result and follow the [core Skill's result rules](../SKILL.md#generation-and-results) for the text fallback and links. Do not register a local MCP server, embed duplicate media, or claim that an unmounted App was displayed.

## Submission fails or times out

If a `generationId` is known, query it once. If an ambiguous submission has no confirmed `generationId`, report creation and billing as unknown. Keep the `taskTraceId` for troubleshooting. Any new generation after an attempted submission needs fresh explicit authorization.

For a provider failure, return the sanitized message and preserve task IDs. Treat a generic service-unavailable message as a service error even if the outer code is `InvalidParameter`. Use parameter troubleshooting when the response identifies a specific rejected field.

## Rate limit or queue full

For a full generation queue (`TASK.MembershipQueueLimit`), default to serial submission or concurrency `<= 2` for multi-shot/batch video tasks; immediately stop submitting further tasks and wait for running `generationId`s to reach a terminal state before continuing (never spam retries). Retain the original settings and any confirmed task number, and report whether the service queued the request, rejected it, or left its state unconfirmed. If the user asks to continue, check any known original task first. If the service confirmed that it created no task and charged no credits, follow the [approved generation workflow](tool-workflows.md#generation) for a new attempt.

For polling and rate limits (`RateLimitExceeded` / 429), keep image/audio `query_tasks` intervals `>= 5-8s` and video `query_tasks` first check and every interval `>= 15s` when no auto-refreshing App handles polling, and reuse `element_get` within the session without redundant queries. On `RateLimitExceeded` or HTTP 429, wait `>= 20s` before re-checking; on repeated rate-limiting, stop polling and return the task number and last confirmed status.

## Insufficient credits

Use the current `query_membership_and_credits` balance and any live cost estimate for the same settings. State whether the balance check stopped the request, the service rejected it, or the submission outcome is unconfirmed. Follow [resuming after insufficient credits](tool-workflows.md#resuming-after-insufficient-credits) for recharge and continuation.

## Result link expired

Query the original `generationId` for current outputs immediately before reuse. Do not treat signed URLs as permanent asset identifiers or log them. If the task cannot be queried in the current region, explain the limitation rather than creating a replacement task.
