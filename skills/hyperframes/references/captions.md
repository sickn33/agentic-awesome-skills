# Captions

> Adapted by AAS from the HyperFrames documentation. See the skill for provenance and permissions.

## Words and timings

- `hyperframes transcribe <file> --json` and a HeyGen voiceover (`/media-use`) give every word's start and end. Work from those as `[{ "id": "w0", "text": "Hello", "start": 0.0, "end": 0.5 }, …]`.
- Check the installed engine. Auto may select Parakeet. For Whisper, `--engine whisper --model small.en` is [English-only](https://github.com/openai/whisper#available-models-and-languages). Use a multilingual model with `--engine whisper --model small --language <code>` for supported non-English speech. Check the chosen language and timing. `--no-runtime-install` can still allow model downloads. Use an existing approved runtime and model with network restricted, or obtain approval for setup first. Work in a fresh private project to preserve existing `assets/transcript.json` files. Inspect the returned path before converting to SRT or VTT.
- For Chinese, Japanese and other unspaced scripts, local transcription returns a whole sentence as one "word", sometimes in the other script (Traditional for Simplified speech). Split each segment's text into short phrases and spread its time across them by character count; check the characters against what is said.
- Whisper invents "Thank you." over silence and repeats lines over a silent tail: flag words that start inside a final silence and confirm against the source before removing any (`silencedetect=noise=-35dB:d=0.6`; real speech sits around −16 to −26 dB).
- Never put two words in one timed entry, and match transcript words to caption words by position, not text, or a repeated word takes the wrong time.
- Read the transcript before using it. More than 20% `♪` or `�` tokens, or nonsense words, means it failed: retry with a larger model, or take lyrics from the person. Keep meaningful sound cues and speaker changes in the accessible caption track.

## Structure

- One sub-composition host with `data-track-kind="captions"` holds every caption group, so Studio shows them on one captions track.
- Ready-made styles: `hyperframes catalog --tag caption-style --json`. An installed one is source you can restyle.

## Groups

- 2–3 words for high energy, 3–5 conversational, 4–6 calm. Break at a sentence end, a pause of 150 ms or more, or the word limit.
- One group visible at a time. A group opens at or before its first word's start and closes at or after its last word's end. When speech begins at 0 s, show the first caption on frame zero.
- Every group ends with a hard kill after its exit, or a stale group can stay on screen:

```js
// group is a child inside the timed clip. Fade only in the tail after speech.
if (end - lastWordEnd >= 0.12) {
  tl.to(group, { opacity: 0, duration: 0.12, ease: "power2.in" }, end - 0.12);
}
tl.set(group, { opacity: 0, visibility: "hidden" }, end);
```

`tl.set` is an instant flip, so setting `visibility` on the group is fine; never tween it on a `.clip`.

## Fit and place

- Size each group to fit: `window.__hyperframes.fitTextFontSize(text, { fontFamily, fontWeight, maxWidth })` returns `{ fontSize }`. Defaults: `maxWidth` 1600 landscape, 900 portrait; base 78, minimum 42, step 2. When a word scales up for emphasis, divide `maxWidth` by that scale.
- A full-width absolute container, centred with text alignment. Never `left: 50%; transform: translateX(-50%)`, which clips at the frame edges.
- `overflow: visible`, not `hidden`, which cuts off scaled words and glows.
- Landscape: 110–120 px from the bottom at 1080p. Portrait: about 600–700 px from the bottom. Never over the speaker's face; inside the 80% title-safe box.
- Position each group absolutely. In a flex column a group hidden with `visibility: hidden` still takes space, so the next one lands lower. In a stack that accumulates, groups in one block share one exit time, or the stack reflows.
- Fade the group or its words, not both: the opacities multiply and read as a pop. A gradient or `background-clip: text` fill goes on the inner text span, not the transformed container.
- Over moving footage, keep essential captions opaque and use a contrasting backing. Check the brightest and darkest frames at phone size. Increase backing opacity or change placement when contrast drops.
- Footage may already carry burned-in subtitles only mid-clip: scan a 1 fps contact sheet before placing captions.

## Text behind the speaker

- Stack the video, then the captions, then a cutout of the person from `hyperframes remove-background` (`/media-use`), ordered by `z-index`. Shake or punch in the video and the cutout together in one wrapper.
- Keep accessibility captions readable in front of the subject or entirely clear of it. Use the cutout effect only for duplicate decorative type. Review moving edges across the entire word window and fix occlusion of any essential text. Never suppress caption warnings globally.
- The matte model drops mic arms, lets large rigs near the body leak in, and flickers on held objects. Check for a cached model and obtain approval before any download.
