# Parameters for the selected model

Read after [capability discovery](capability-discovery.md). Use the chosen tool/model pair's complete live `arguments`, `inputs`, defaults, enums, and conditional constraints. These rules do not supply a static model or specification table.

For the `direct` route, use this reference only to validate and encode the original prompt, confirmed settings and inputs. Skip bundled quality, duration, composition and content defaults. Clarify missing material settings or unsupported combinations without rewriting the prompt or silently changing confirmed values.

## Request and output settings

- Treat the model's arguments and inputs as field allowlists. Satisfy required fields and dependencies; omit undeclared fields and irrelevant optional fields. When there are no inputs, omit `inputs` unless the tool schema requires otherwise.
- Pass each argument name once and encode numbers, booleans, and JSON arrays as required by the tool schema. Use only exact enum values. Rebuild the request when changing models; do not carry over the previous model's fields.
- Honor explicit user settings first, then apply the Skill's quality preferences only within legal choices and compatible defaults. Never use prompt text to simulate an unsupported resolution, input, or sound capability. Unsupported required settings need resolution before submission.
- Bind each explicit setting to its declared argument or verify that the model fixes it at the requested value. Duration in the prompt alone leaves the duration setting at its default.
- Pass an explicit aspect ratio when the selected model supports it with the given inputs, including a first frame. If no ratio was requested, follow the live rule for preserving the first frame or choose a legal ratio from the destination or compatible default. Use automatic ratio only with compatible inputs. If the model has no ratio field, check that its fixed behavior satisfies any required ratio.
- Duration must accommodate action, dialogue, pauses, and the ending within live limits. Do not delete dialogue, speed it up, or split it into multiple paid tasks to hide a conflict.
- Content-expanding defaults must respect the user's intent: if declared and supported, explicitly select one result, a single continuous shot, and no generated sound unless the request calls for more. This includes fields such as `imageCount`, `prefer_multi_shots`, `enable_audio`, and `enable_asmr` only when that model declares them. If the model cannot meet the requested output structure or silence, explain the limitation.
- Respect single-value enums: if `prefer_multi_shots` is declared and allows only `true`, never send `false`. Whether to omit an optional field follows the live schema and its default. This field describes smart shot splitting; its presence does not prove that every output must contain multiple shots. Neither omitting it nor choosing an entry point without it guarantees a single shot. Describe a continuous-shot prompt as the requested intent, not a guaranteed result; do not recommend another entry point as a guarantee without an explicit live capability. Do not infer an output guarantee or switch models solely from this field.

### Binding example

When the live outer schema uses an array of name/value pairs, a request for a
7-second, 9:16 clip needs separate entries like these, provided the selected model
declares both values:

```json
{
  "model": "<canonical model ID from who_am_i>",
  "arguments": [
    {"name": "prompt", "value": "The creative description..."},
    {"name": "duration", "value": "7"},
    {"name": "aspect_ratio", "value": "9:16"}
  ]
}
```

Add the requested resolution, count and sound controls in the same format when
declared. Do not nest those settings inside the prompt item or encode the whole
request as its text. Keep reference inputs in the outer schema's input slots.
Before sending, compare every explicit requirement with the actual serialized
value or supported input; build the result summary from those values afterward.

### Kling 4.5 Preview and 480p draft upgrade (`draft_to_final_video`)

- On `text_to_video` and `image_to_video`, `kling-video-v4_5_preview` is available to both members and non-members whenever returned in live `who_am_i`. Live `who_am_i` governs each account's allowed values and defaults: members default to `1080p` + `30s` (`duration` `3`–`45`s in 1-second steps; `resolution` `1080p` or `480p` draft), while non-members default to `480p` + `10s`; `aspect_ratio` `auto` (default), `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16`; `imageCount` `1`–`4` (default `1`; `>1` requires active VIP); and `prompt` up to `maxPromptTokens` (`16000`). When the user leaves `resolution` or `duration` unspecified on `kling-video-v4_5_preview`, preserve its live `who_am_i` defaults (`1080p` + `30s` for members, `480p` + `10s` for non-members)—do not force `1080p` or `30s` onto non-members whose live `who_am_i` defaults/caps are `480p` / `10s`, do not override a member's `30s` default with the `5s`/`10s` heuristic, and do not downgrade a member's `1080p` default to `480p` unless explicitly requested.
- On `image_to_video` with `kling-video-v4_5_preview`, `first_image` is **required**: it supports **first frame only (`first_image`)** or **first + last frames (`first_image` + `tail_image`)**; **tail-frame-only (`tail_image` without `first_image`) is NOT supported**; an explicit empty prompt `""` is allowed when `first_image` is provided. Always defer to live `who_am_i` (`description`, `inputs[].description`, `arguments[]`) for supported input combinations, audio/SFX behavior (including prompt-driven native audio when no separate toggle is declared), and any `skill_catalog` workflow pointers; if live `who_am_i` instructs calling `skill_catalog` for a specific workflow ID to handle a requested capability (such as multi-image reference or specialized flows), follow that workflow (passing top-level `workflowSource` when declared) instead of blocking or forcing another model/tool.
- `draft_to_final_video` upgrades a completed, non-expired `480p` draft (`canUpscaleFinal=true` in `query_tasks`) to `1080p` final using `model: "kling-video-v4_5_preview"` and `arguments: [{"name": "source_work", "value": "<latest workRef>"}]`. Omit `prompt` and `inputs`—the server restores the source draft's prompt, frames, and parameters automatically. Never pass a media URL or `generationId` as `source_work`.

### HDR video output

- For Kling 4.0 HDR output, send `{"name": "hdr", "value": "hdr"}` in `arguments` when the live pair declares that value. Explicitly send a live-declared compatible `resolution` (such as `1080p` or another HDR-compatible resolution declared by `who_am_i`). Do not assume `4k` video is supported without `who_am_i` declaration. If the user leaves resolution open, prefer `1080p` when supported, even if the model defaults higher.
- When dynamic range is unspecified, preserve the live default. Where declared, `hdr=none` leaves HDR off and can fulfill an explicit SDR request. Treat lighting and contrast cues in the prompt as visual style.
- If the user requests HDR at 720p, requests an unsupported resolution such as `4k` or `8k`, or the requested pair cannot deliver HDR at the requested resolution, explain the conflict and ask for approval before changing resolution or settings—never silently downgrade.
- Check the live input constraints independently of output mode. If the selected Kling 4.0 omni reference pair requires SDR for a direct `video_*` input and the required reference is HDR, ask for an SDR version.

## References and Elements

Apply only when using actual/required reference inputs or Elements. Read [asset workflows](asset-workflows.md) for lookup and upload operations.

- Distinguish first/tail frames, identity/product references, style, motion, and source material for editing. Follow the selected model's binding syntax; do not copy syntax from another model.
- Before submission, verify a 1:1 match between required assets, slots and prompt roles. Preserve fixed frames, approved order and prompt numbering. For interchangeable image slots in multi-reference video, use a clear face or the whole featured product as `image_1` when available. Keep a compatible source video in its declared video slot. For video modification/editing (there is no separate `video_edit` tool), pass the source video's `works[].url` (never `workRef`) in `video_1` on `omni_ref_video` (`kling-video-v4_0`), which requires short edge `>= 700px` (`inputs.video_*:shortEdgePx >= 700`) and `3`–`30`s duration: `480p` drafts must first be upgraded to `1080p` via `draft_to_final_video`; `1080p` videos `<= 30s` can be modified; `1080p` videos `> 30s` cannot be modified.
- For keyframes, preserve frame order and describe transitions. Do not invent intermediate-frame slots, timestamps, or a frame-count formula. A first frame controls the opening, not all subsequent camera movement.
- Validate accepted resource origin, format, size, dimensions, and per-resource/total duration from live constraints. Inspect actual metadata when possible; never claim validation based only on filenames. Do not silently remove required assets after an upload failure or to fit a limit.
- Call `element_get` before reuse and check the actual resource type. The model must declare both the binding argument and support for that Element type. Follow `elementSupport` restrictions on image/video types, individual and total counts, and conditions when reference video is present. An Element does not replace required image inputs; a video Element's cover is not a substitute for the video resource.
- Check `maxItems` and `combinedItemCap` when declared. For `combinedItemCaps[]`, evaluate `whenAnyInputPrefixes` and `whenNoneInputPrefixes` against actual inputs, and satisfy every applicable cap. Count actual items, not the highest numbered slot; count Elements as specified. Library storage capacity is separate from the number of references allowed in one generation.
- Preserve the motion-control requirement for a subject image and exactly one supported motion source. Do not use a preview URL in place of a motion ID.

## Sound and audio

For required silence, select a pair with declared settings that turn off all
applicable sound sources or an explicit silent-output guarantee. Missing audio
fields leave sound behavior unknown. Omitting an optional music prompt alone
gives no guarantee of silence.

- Distinguish newly generated sound, preserved source-video audio, silence, dialogue, and narration. Map them only to declared controls and values; a tool-level audio description does not establish support for every model. When a model's live `who_am_i` (`description` or `arguments[]`) declares prompt-driven native audio/SFX behavior with no separate audio toggle, follow that live `who_am_i` declaration directly instead of inventing an undeclared toggle argument.
- If the model makes `enable_audio` and `keepOriginalSound` mutually exclusive, never enable both. Only send either field if declared. Explain incompatible user requirements rather than hiding the conflict in the prompt.
- Audio references use only declared audio slots, `allowedInputTypes`, formats, duration limits, and reference syntax. On `omni_ref_video` models declaring `allowedInputTypes: ["URL", "VOICE_ID"]` for `audio_1`..`audio_3` (such as `kling-video-v4_0`), each audio slot accepts either an uploaded/public `URL` or a `VOICE_ID` from `voice_create` / `voice_list`; both share the model's audio slot limit and total `@allReferences` limit. Never pass audio through image/video slots or assume that accepting audio guarantees voice cloning or exact speech.
- For Kling Audio 1.0 (`text_to_audio` and `audio_edit`), fill `VOICE_ID` slots consecutively (`audio_1`..`audio_3` in `fast` mode, `audio_1`..`audio_10` in `pro` mode, or `voice_2`..`voice_11` in `audio_edit` alongside a `canEdit=true` `source_work`), bind each slot in `prompt` using `<<<audio_N>>>` or `<<<voice_N>>>`, respect `count` and `maxWeightedLength` declarations, and never send TTS catalog `emotions` as generation arguments.
- Preserve user-supplied dialogue verbatim, including speaker, language, tone, and order. Narration does not become on-screen dialogue, and dialogue does not automatically authorize subtitles or slogans.
- Check timing and audio intent against the prompt and actual parameters before submission. After generation, claim sound or dialogue QA only after inspecting the real audio track; a cover or silent preview is insufficient.
