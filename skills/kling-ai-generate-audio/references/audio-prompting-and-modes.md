# Audio prompting, modes, and stem delivery

Use this reference on the bundled route when writing or refining Kling Audio 1.0 prompts, choosing between `fast` and `pro` modes, binding voices, editing professional audio works, or delivering MP3/WAV files and four-track stem archives. Always verify live tool presence in `tools/list`, model eligibility, argument names, enums, slot limits, and `maxWeightedLength` from `who_am_i` and the tool's `inputSchema`. If an audio or voice feature is not yet rolled out for the connected account, explain that it is rolling out gradually and stop without re-login, region switching, retry, or `feedback`.

## Mode selection (`text_to_audio`)

| Requirement | Mode | Behavior to verify against `who_am_i` |
| --- | --- | --- |
| Quick voiceover, sound effect, ambience, or draft music with 0–3 reference voices | `fast` (live default when declared) | Consecutive `VOICE_ID` inputs `audio_1`..`audio_3`; `audioDownload.kind="FILE"` (single full-mix `MP3` or `WAV`); `canEdit=false`. |
| Multi-cast dialogue (4–10 voices), separated stems (`mix`, `voice`, `sfx`, `music`), or follow-up `audio_edit` | `pro` | Consecutive `VOICE_ID` inputs `audio_1`..`audio_10`; `audioDownload.kind="ZIP"` (four-track `MP3` or `WAV` ZIP); `canEdit=true` on eligible completed works. |

- Check `count` in `who_am_i` for the current account (for example `"1"` on non-member tiers or `"1"`–`"4"` for members). Default to `"1"` unless the user asks for multiple variations and the account's live `allowedValues` permit it.
- Official TTS catalog `emotions` returned by `voice_list` are catalog metadata only; do not pass `emotion` as an undeclared generation argument. Express vocal delivery, emotion, pacing, and pauses directly in the natural-language prompt.

## Prompt construction for speech, SFX, ambience, and music

Structure the prompt around what the listener hears, in clear temporal order:

1. **Voice and spoken script:** preserve user-provided lines verbatim, including language and punctuation. When no reference voice is bound, specify vocal identity (age, gender/timbre, language/accent, register, and pacing), e.g., *"A warm adult female narrator speaks in Mandarin at a calm, measured pace: ..."*.
2. **Voice slot tags:**
   - In `text_to_audio`, bind each supplied input `audio_1`, `audio_2`, ... in the prompt using `<<<audio_1>>>`, `<<<audio_2>>>`, ... matching the exact `inputs[].name`. Example: `<<<audio_1>>> calmly says: "Welcome to today's show."`
   - In `audio_edit`, the source work occupies `audio_1` (use `<<<audio_1>>>` when referring to the source audio). Newly added reference voices use consecutive inputs `voice_2`..`voice_11` and must be referenced in the prompt as `<<<voice_2>>>`..`<<<voice_11>>>`. Example: `Replace the narration with <<<voice_2>>> speaking calmly: "Welcome to today's show." Keep the gentle piano background.`
   - Never leave a gap in slot numbering (`audio_1` then `audio_3`, or `voice_3` without `voice_2`), and never reference an unbound tag in the prompt.
3. **Background ambience and sound effects (SFX):** describe concrete acoustic textures and timing relative to speech, such as *"Soft rain against a window throughout, with a distant wooden door closing at the end"*.
4. **Music bed:** state instrumentation, tempo/mood, and mix balance relative to speech (for example, *"Gentle solo piano under the narration, ducked softly so the voice stays crisp"*).
5. **Editing instructions (`audio_edit`):** state both **what to change** (replace voice, rewrite a line, lower music level, swap ambience) and **what to preserve** from the source professional work.
6. **Weighted prompt length:** when `who_am_i` declares `maxWeightedLength` (such as `2000`, counting ASCII letters and `. , : ; ? ! ' "` at `0.3` and other UTF-16 code units at `0.7`), keep long scripts within the limit rather than letting submission fail or truncating user dialogue silently.

## On-demand downloads and concurrency rule

- Ordinary `query_tasks({ generationId })` calls return task status and each completed audio work's available full-mix preview links (`audio_mp3`, `audio_wav`), `durationMs`, `canEdit`, `workRef`, and `audioDownload` (`kind` and `formats`).
- `workRef` is an opaque per-user reference that can rotate across queries; always take `workRef` from the latest `query_tasks` response for that generation.
- When the user asks to download a specific format (`MP3` or `WAV`, including the four-track stem ZIP for `pro` or `audio_edit` works), confirm that the format appears in `audioDownload.formats`, then call `query_tasks` with:
  ```json
  {
    "generationId": "<generationId>",
    "download": {
      "workRef": "<latest workRef from query_tasks>",
      "format": "MP3"
    }
  }
  ```
- Deliver `download.url` and `download.fileName`. If the user wants both `MP3` and `WAV`, request them **sequentially** (wait for the first `query_tasks` download call to finish before sending the second). Concurrent download-preparation calls on the same audio work contend for the server's per-work lock and trigger a rate-limit error (`Too many requests. Please retry later.`).
