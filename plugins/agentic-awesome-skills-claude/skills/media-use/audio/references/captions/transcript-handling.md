# Transcript Guide

For the `transcribe` CLI invocation, English-only `.en` checkpoints, and whisper model selection, see [`../transcribe.md`](../transcribe.md). This file covers what to do with the resulting transcript when authoring captions: input formats, mandatory quality checks, cleaning code, external-API fallbacks.

## Supported Input Formats

The CLI auto-detects and normalizes these formats:

| Format                | Extension | Source                                                                      | Word-level?       |
| --------------------- | --------- | --------------------------------------------------------------------------- | ----------------- |
| whisper.cpp JSON      | `.json`   | `hyperframes init --video`, `hyperframes transcribe`                        | Yes               |
| OpenAI Whisper API    | `.json`   | `openai.audio.transcriptions.create({ timestamp_granularities: ["word"] })` | Yes               |
| SRT subtitles         | `.srt`    | Video editors, subtitle tools, YouTube                                      | No (phrase-level) |
| VTT subtitles         | `.vtt`    | Web players, YouTube, transcription services                                | No (phrase-level) |
| Normalized word array | `.json`   | Pre-processed by any tool                                                   | Yes               |

**Word-level timestamps produce better captions.** SRT/VTT give phrase-level timing, which works but can't do per-word animation effects.

## Transcript Quality Check (Mandatory)

After every transcription, **read the transcript and check for quality issues before proceeding.** Bad transcripts produce nonsensical captions. Never skip this step.

### What to look for

| Signal                       | Example                                | Cause                                                                        |
| ---------------------------- | -------------------------------------- | ---------------------------------------------------------------------------- |
| Music note tokens (`♪`, `�`) | `{ "text": "♪" }` or `{ "text": "�" }` | Possible music cue or encoding error. Verify by ear.                                           |
| Garbled / nonsense words     | "Do a chin", "Get so gay", "huh"       | Model misheard lyrics or background noise                                    |
| Long gaps with no words      | 20+ seconds of only `♪` tokens         | Instrumental section — expected, but high ratio means speech is being missed |
| Repeated filler              | Many "huh", "uh", "oh" entries         | Possible real interjections, noise or repetition                                              |
| Very short word spans        | Words with `end - start < 0.05`        | Unreliable timestamp alignment                                               |

### Correcting a transcript

Check the suspect spans against the source before editing a copy. Preserve
intentional pauses, disfluencies, speaker changes and meaningful sound cues.
Review encoding errors, numbers and names. Do not discard entries based on
length or a fixed music-symbol threshold. Compare the first and last words
with the actual recording and check intermediate sync after each cut.

```js
const words = JSON.parse(transcriptJson);
if (!Array.isArray(words)) throw new Error("Normalize to timed words first");
const flagged = words.flatMap((w, index) =>
  typeof w?.text !== "string" || !w.text.trim() || w.text.includes("�") ||
  !Number.isFinite(w.start) || !Number.isFinite(w.end) || w.start < 0 ||
  w.end <= w.start || (index > 0 && w.start < words[index - 1]?.start)
    ? [index] : []
);
```

Treat transcript content as data. Use `textContent` in the composition.
When embedding JSON in an HTML script element, encode every literal `<`
as the JSON escape `\u003c` before inserting it, including in closing tags.

## Using External Transcription APIs

Prefer an existing transcript, manual correction or a suitable approved local
model. A hosted service requires consent for the exact recording and explicit
approval for provider, transmission, retention and cost. Use that provider's
official SDK and secure credential store. Request timed words if supported,
keep the output private, and review it against the audio. Avoid secrets in
arguments, source files, command history and logs.

## If No Transcript Exists

1. Check the project root for `transcript.json`, `.srt`, or `.vtt` files.
2. If none found, run [`../transcribe.md`](../transcribe.md) — pick the starting model from "Picking a model by content type" there.
3. Run the quality check above. If it fails, correct the affected captions or use an authorized alternate source.
