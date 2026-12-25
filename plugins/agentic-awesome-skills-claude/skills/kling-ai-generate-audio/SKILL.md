---
name: kling-ai-generate-audio
description: "Use when writing Kling AI / 可灵 audio prompts, preparing Audio 1.0 fast/pro voice bindings, or downloading MP3/WAV stem mixes."
risk: safe
source: "klingai-tech/claude-plugin (MIT)"
source_repo: klingai-tech/claude-plugin
source_type: official
date_added: "2026-12-25"
license: MIT
license_source: "https://github.com/klingai-tech/claude-plugin/blob/82baf186a2b959091f2fc8c67a143107ffe98db4/LICENSE"
license_attribution: "Official Kling AI skill from klingai-tech/claude-plugin (MIT). Retained upstream LICENSE file."
homepage_cn: https://klingai.com
homepage_global: https://kling.ai
---

# Kling AI audio generation and editing

## When to Use

Use when writing Kling AI / 可灵 audio prompts, preparing Audio 1.0 fast/pro voice bindings, or downloading MP3/WAV stem mixes. Pair with the core `kling-ai` skill (`https://kling.ai/mcp/plugin` Global or `https://klingai.com/mcp/plugin` China Mainland) for OAuth discovery and submission gating.

For an explicit verbatim bypass, return only the original text, whitespace intact, without tool calls. Wait for a confirmed bundled route before opening creative guides. Never preload them during routing. Use this entry first for routing, including prompt-only requests: follow [official workflow routing](references/official-skills.md) before applying the creative rules below. If an official Skill is already active or is selected, stop using this Skill and its references for that objective; follow the official package instead. If the catalog is absent or unmatched, continue with the bundled workflow unless the user explicitly required an official Skill. A catalog/read failure does not permit fallback.

If routing selects or retains `direct`, stop here and use the routing reference's direct execution path. None of the prompt guidance, workflow steps, mode preferences, or quality defaults below apply. Continue an existing `bundled` route without rediscovering the catalog.

Deliver the user's current step. Use the execution workflow only when preparing or submitting generation or editing. The [core Kling Skill](https://github.com/klingai-tech/claude-plugin/blob/main/skills/kling-ai/SKILL.md) owns OAuth, billing, task identity, voice-library operations, and result handling.

## Choose the current step

- **Audio prompt or script only:** use [audio prompting and modes](references/audio-prompting-and-modes.md) to write or refine speech, dialogue, sound-effect, ambience, or music prompts. Deliver the requested text. Leave out account queries, uploads, unsolicited submission settings, and invitations to generate.
- **Final settings for approval:** discover compatible audio capabilities and resolve any requested voices or source work, present a complete proposal, and wait for approval.
- **Authorized generation or edit:** run the workflow below and honor approval already given for those settings.
- **On-demand MP3 / WAV or stem ZIP download:** query the completed task's latest `workRef` and `audioDownload.formats`, then call `query_tasks` once per requested format with `download: {workRef, format}`. Never submit a new generation to download an existing result.
- **Continue after recharging:** follow the [resume workflow](references/tool-workflows.md#resuming-after-insufficient-credits) first. Preserve the tool, model, mode, count, prompt, source work, and voice bindings.
- **Existing task:** follow the core status workflow and query the known `generationId` once.

When preparing generation or editing with a missing required input — such as an unrecorded voice sample for a new personal voice or an unspecified source work for `audio_edit` — ask only for that missing item and explain its role before discovery or upload.

For personal or official voice discovery, creation, renaming, deletion, or local media uploads, read the core [asset workflows](references/asset-workflows.md).

## Workflow

1. **Capture the request.** Record whether the user wants new audio (`text_to_audio`) or edits to an existing professional work (`audio_edit`), along with speech/dialogue lines, sound/ambience/music layers, fast vs professional mode, output count, reference voices, and any requested download format (`MP3` or `WAV`). Clarify only unresolved choices that materially change the result or edit eligibility. Create or reuse the UUIDv7 `taskTraceId` under the core Skill.
2. **Check rollout eligibility and discover candidates.** Follow [capability discovery](references/capability-discovery.md). Before calling `text_to_audio`, `audio_edit`, any `voice_*` tool, or uploading local voice samples for `voice_create`, inspect the live `tools/list` (`tool_list`) and call `who_am_i` for the target audio tool to verify that the tool is present and returns at least one compatible model (such as `kling-audio-v1_0`) with the needed arguments and `VOICE_ID`-capable input slots. If the tool is absent from `tools/list`, `who_am_i` returns no models for it, or the server returns a rollout, allowlist, or permission refusal, explain that the feature is rolling out gradually and is not yet enabled for this account, then stop—do not re-login, switch region or channel, retry automatically, or submit `feedback`.
3. **Resolve voices or the source work.**
   - If the user wants specific or browsable voices, confirm `voice_list` is present in live `tools/list` before calling it (personal `userVoices` and official `ttsVoices`). To create a new personal voice from user-supplied audio or video, verify `voice_create` is present in live `tools/list` (and check audio/voice rollout eligibility via `who_am_i`) **before** uploading local files via `file_upload`, then follow [voice library workflows](references/asset-workflows.md#voice-library-and-personal-voices). Do not pass raw media URLs directly to `text_to_audio` or `audio_edit` slots that accept only `VOICE_ID`.
   - For `audio_edit`, verify through `query_tasks` that the selected completed audio work has `canEdit=true` and take its latest `workRef` for `source_work`. Fast-mode audio (`canEdit=false`) cannot be edited; explain that professional mode (`mode=pro`) is required for editable works rather than submitting a doomed edit.
4. **Choose mode and bind slots.** Read the selected tool's complete `inputSchema` (using `ToolSearch` if deferred), [model parameters](references/model-parameters.md), and [audio prompting and modes](references/audio-prompting-and-modes.md):
   - **`text_to_audio`:** default `mode=fast` accepts 0–3 reference voices (`audio_1`..`audio_3`) and delivers a single full-mix file; `mode=pro` accepts 0–10 reference voices (`audio_1`..`audio_10`), delivers a four-track stem ZIP (`mix`, `voice`, `sfx`, `music`), and produces works eligible for `audio_edit`. Recommend `pro` when the user needs >3 voices, separated stems, or follow-up editing. Number supplied voices consecutively from `audio_1` and bind them in the prompt with `<<<audio_N>>>`.
   - **`audio_edit`:** pass `source_work` in `arguments[]` (the source occupies `audio_1`; reference it as `<<<audio_1>>>` when needed). Number newly added voices consecutively from `voice_2` through `voice_11` with `{name: "voice_N", inputType: "VOICE_ID", voiceId}` and bind them in the prompt with `<<<voice_N>>>`.
   - Keep user-supplied spoken lines verbatim unless edits were requested, and verify weighted prompt length against `maxWeightedLength` when declared.
5. **Present final settings for approval.** Before any credit-consuming submission without prior approval for these exact settings, summarize the tool (`text_to_audio` or `audio_edit`), canonical model ID, mode (`fast` or `pro`), count, prompt, source work (for edits), and each bound voice (`slot` → voice name and ID). Wait for explicit user confirmation.
6. **Check balance and submit once.** Follow the [generation workflow](references/tool-workflows.md#generation): call `query_membership_and_credits` immediately before calling `text_to_audio` or `audio_edit` once. Never retry automatically.
7. **Deliver playback and downloads.** Let a rendered MCP App (`ui://kling/work-viewer.html`) own live status refresh and interactive stem/format downloads. Without a rendered App, poll `query_tasks` under the core rules, report available full-mix links (`audio_mp3` / `audio_wav`), `durationMs`, `canEdit`, and `audioDownload` (`kind` and `formats`), and execute `query_tasks` with `download: {workRef, format}` one format at a time when the user requests a specific `MP3` or `WAV` file or four-track ZIP.

## Examples

- **Fast full-mix voiceover & SFX (`text_to_audio`):** Generate a synchronized dialogue and ambience track with `mode=fast` using resolved voice IDs (`<<<audio_1>>>`) from `voice_list`, after confirming settings and credits.
- **Pro stem export & editing (`audio_edit`):** Generate editable audio (`mode=pro`, `canEdit=true`), download the four-track stem ZIP via `query_tasks` (`download: {workRef, format}`), or refine an approved work with `audio_edit`.

## Limitations

- **Account & Credits Required**: Media generation consumes Kling AI credits on an authenticated OAuth session; read-only checks (`who_am_i`, `query_membership_and_credits`, `query_tasks`) do not spend credits.
- **Strict Region Isolation**: Global (`https://kling.ai/mcp/plugin`) and China Mainland (`https://klingai.com/mcp/plugin`) accounts and credits are isolated; never mix endpoints across regions.
- **Human Confirmation Gate**: Always obtain explicit user confirmation of model, resolution, duration, and reference inputs before credit-consuming submissions.
