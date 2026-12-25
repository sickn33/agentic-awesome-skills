# Elements, voices, motion library, and media uploads

Use this reference for library operations and media preparation. The live `tools/list` and `who_am_i` responses define whether a tool is available, its arguments, input names, and resource limits.

## Elements

- To browse reusable subjects, call `element_list` and show the returned `id` and `name`. The list may not include the resource type; call `element_get(id)` before reuse, update, or generation. If a name is ambiguous, show candidates and ask the user to choose. Do not guess an ID.
- To create an Element, require an explicit request to save a reusable subject. Collect its name, description, tags, and resources, then validate the complete resource object against the [MCP contract](mcp-contract.md) before calling `element_create`. Do not create an Element automatically for an ordinary reference-image generation.
- To update an Element, call `element_get` first and merge the requested changes into the complete `name`, `description`, `resource`, and `tags`. Preserve fields the user did not change, including the existing image `resource.cover`. Treat `secondary[]` as a full replacement: preserve unmodified secondary images and keep the provider's 1–3 image constraint when declared.
- Do not silently convert an image Element into a video Element or vice versa. If replacing a cover requires delete-and-recreate, explain that the ID will change and obtain explicit authorization before deleting.
- Call `element_delete` only after the user explicitly identifies the Element to delete. A read-only library operation does not require a credit check or generation submission.

## Using Elements in generation

1. With a known ID, call `element_get`. With only a name, call `element_list`, resolve the choice, then call `element_get`.
2. Confirm that the current account can access the Element and inspect `resource` to determine whether it is an image or video resource.
3. Use an Element only when the selected model declares its binding argument and the actual resource type. Check `elementSupport` and conditional reference caps in [model parameters](model-parameters.md), including for `omni_ref_video`. Do not infer support or prohibition from the tool name. A video Element is not an image substitute.
4. Bind the exact Element ID in the prompt and structured argument using the selected model's declared syntax and serialization. For models declaring `<<<ELEMENT_ID>>>` and an `elements` JSON-array string, use that format, such as `[{"id":"ELEMENT_ID","bindName":"subject"}]`; other models may declare additional type fields or different bindings. Do not copy an older model's shape or omit required bindings.
5. An Element does not replace required image inputs. Supply `image_1`, `first_image`, or another exact live input when the selected model requires it. For motion control, the subject `image` remains required.
6. After resolving the Element, follow the [image Skill](../../kling-ai-generate-image/SKILL.md) or [video Skill](../../kling-ai-generate-video/SKILL.md) for the requested output. Both use the core Skill's confirmation, credit, single-submission, and status rules.

## Motion library and motion control

- To browse saved motions, call `motion_library_list` and show the real name, `id`, duration, and audio availability. Use a host-rendered preview when available; otherwise include its returned preview link without embedding media. Durations returned in milliseconds may be displayed in seconds by dividing by 1000. An empty list is a valid result; do not invent motions.
- Selecting a motion by name requires an unambiguous match. If names collide or the intended motion is unclear, ask the user to choose. Browsing the library never calls `motion_control`.
- The current tool surface provides no motion create, update, or delete operation. Do not use `element_*` tools to manage motions.
- For motion control, pass the subject image as the live `image` input. Use exactly one motion source: the library ID as the `motionId` argument or a source video as the live `video` input. Never pass a preview URL as `motionId`, and do not pass both sources.
- Call `who_am_i` for the selected `motion_control` model and use only its declared `motionDirection`, `resolution`, and `keepOriginalSound` names and values. When `motionDirection=image_direction`, the motion source must satisfy the live 3–10 second constraint; do not pass the library duration as an undeclared `duration` argument.
- Continue with the [video Skill](../../kling-ai-generate-video/SKILL.md). Credit checks, confirmation, one submission, and querying by `generationId` still apply.

## Voice library and personal voices

- **Gradual rollout / allowlist gate:** Before calling `voice_list`, `voice_create`, `voice_update`, `voice_delete`, or uploading a local voice sample via `file_upload` for `voice_create`, check live `tools/list` (`tool_list`) and `who_am_i` (for `text_to_audio`, `audio_edit`, or `VOICE_ID`-capable `omni_ref_video` models) to confirm the voice/audio feature is enabled for this account. Checking before `file_upload` avoids unnecessary uploads. If the tool is absent, `who_am_i` returns no eligible audio/voice capability, or the server returns a rollout/allowlist/permission refusal, explain that the feature is rolling out gradually and not yet enabled for this account, then stop (no re-login, no switching region/channel, no retry, no `feedback`).
- To browse available voices, call `voice_list` (with optional `type` when filtering only the official catalog). Show `userVoices[]` (personal saved voices) and `ttsVoices[]` (official voices), including `id`, `name`, `audioUrl` when helpful, and `favored`. Let a host-rendered `ui://kling/audio-library.html` App assist browsing and selection when mounted. Official `emotions` are TTS catalog metadata, not Audio 1.0 generation arguments.
- To create a reusable personal voice, require an explicit user request and clear single-speaker audio or video. After confirming `voice_create` is enabled in live `tools/list` and `who_am_i`, upload local files through `file_upload` first, then call `voice_create` with `url` and optional `name`. Follow live preflight constraints from `tools/list` (such as Global name length ≤ 30 UTF-16 code units, source size ≤ 57,671,680 bytes / 55 MiB, and duration 4,900–30,100 ms inclusive). Do not create a personal voice silently during ordinary video or audio generation.
- To rename a personal voice, call `voice_update` with `id` (from `voice_create` or `voice_list.userVoices`) and a non-empty `name` within the live length limit.
- To delete a personal voice, obtain explicit user confirmation identifying the target personal voice, then call `voice_delete(id)`. Official voices in `ttsVoices` are read-only and cannot be renamed or deleted.

## Using voices in generation

1. Check live `tools/list` and `who_am_i` before resolving or binding voices; if the audio/voice tool or `VOICE_ID` input support is absent or refused due to rollout, explain that the feature is rolling out gradually and stop.
2. Resolve the exact `id` from `voice_create` or `voice_list` (`userVoices` or `ttsVoices`). If a voice name is ambiguous, present candidates and ask the user to choose; never guess a `voiceId`.
3. Verify in `who_am_i` that the target model's input slot includes `"VOICE_ID"` in `allowedInputTypes`, then pass `{name: "<slot>", inputType: "VOICE_ID", voiceId: "<id>"}` (omitting `url`).
4. Slot numbering and prompt tags depend on the tool:
   - `text_to_audio`: fill consecutive slots `audio_1`..`audio_3` (`mode=fast`) or `audio_1`..`audio_10` (`mode=pro`) and reference them as `<<<audio_1>>>`, `<<<audio_2>>>`, ... in `prompt`.
   - `audio_edit`: pass the eligible (`canEdit=true`) completed audio work's latest `workRef` as `source_work` in `arguments[]` (occupying `audio_1`, referenced as `<<<audio_1>>>` when needed), and fill newly added voices in consecutive slots `voice_2`..`voice_11`, referenced as `<<<voice_2>>>`..`<<<voice_11>>>`.
   - `omni_ref_video`: when the selected model (such as `kling-video-v4_0`) declares `allowedInputTypes: ["URL", "VOICE_ID"]` on `audio_1`..`audio_3`, each audio slot may take either `{inputType: "URL", url}` or `{inputType: "VOICE_ID", voiceId}`. Both count together toward the model's audio slot limit and combined reference cap.
5. Continue with the [audio Skill](../../kling-ai-generate-audio/SKILL.md) or [video Skill](../../kling-ai-generate-video/SKILL.md) under the core Skill's confirmation, balance-check, and single-submission rules.

## Local media uploads

- Prefer media already attached in Claude Code and accepted by the selected model. If a public URL is accepted by the live tool, use it directly; do not download it unnecessarily. A historical Kling result must be refreshed by `generationId` immediately before reuse, never reused from an old URL in conversation history.
- If no usable attachment reference exists and the live MCP exposes `file_upload`, request an upload ticket with the real filename, MIME type, byte size, and the same `taskTraceId`. Never send a local path as a remote URL.
- Complete the provider's second upload step with the returned ticket and upload URL using multipart form data containing `ticket` and the binary `file`. A ticket response is not upload completion; use the media URL only after the upload service confirms success.
- Bind the full URL from the successful upload response's `data.url` or equivalent live field directly to the declared media slot. Preserve the path, query string, parameter order, case, and escaping, including any `x-kcdn-pid`, `pkey`, and `cacheKey` values. When the outbound request is visible, compare `inputs[].url` with the response value exactly. If the full value is unavailable, pause the dependent submission and follow [media-reference troubleshooting](troubleshooting.md#upload-or-media-reference-fails).
- Tickets are single-use and expire at the provider-declared `expireAt`. Never log or display tickets, signed upload URLs, credentials, cookies, or authorization headers.
- If the host cannot read the file or the live MCP lacks upload support, explain the limitation and ask the user to attach usable media. Do not submit a generation or write an Element that depends on unavailable media. Do not loop on failed ticket requests or uploads.
