---
name: "remotion-video"
description: "Use for remotion video requests such as “make a video with Remotion”, “create a programmatic/data-driven video in React”."
risk: "critical"
source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/remotion-video/SKILL.md"
source_repo: "iart-ai/motion-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/LICENSE"
---

# Remotion (Programmatic Video)

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/remotion-video/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/motion-skills/tree/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/remotion-video). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Build real MP4/GIF/WebM videos in React. Every frame is a pure function of `useCurrentFrame()`, so output is deterministic, scrubbable, diffable, and renderable in CI. The code-first alternative to After Effects for templated and data-driven motion graphics.

## When to use

- Render MP4/GIF/WebM from code (social clips, title cards, explainers).
- Templated/data-driven videos: one composition, many outputs from props (per-user, per-record, per-row of a CSV/DB).
- Motion graphics that must be versioned, code-reviewed, and rendered in CI without a GUI.
- Programmatic audio sync, charts that animate from data, or embedding shaders/Three.js into video.

## The look (decide before you code)

Coding agents tend to make the same film: a dark navy or black ground, a blue, purple or neon accent with a glow, a small diagram in the middle of the frame, a sentence under it, and a step number in a corner. Each of those reads as "generated". Decide the look before you build:

- **Ground and colour come from the subject.** Pick light or dark for *this* subject, then one accent from the subject or its brand. Not the default dark navy/black with a blue, purple or neon accent, and no glow.
- **The subject fills the frame.** The thing the beat is about takes most of the frame; labels sit beside it, small. Size it by arithmetic, not by default sizes: give the subject a box of about 80% of the frame width (and 60–70% of its height) and scale it to that box. For code or a terminal, monospace characters are about 0.6 em wide, so `fontSize = 0.8 × frameWidth / (0.6 × longestLineChars)`, capped at about 72 px at 1080p: a 40-character line at 1920 wide is 64 px, not 28. If a still shows more empty ground than subject, scale it up or move the camera in.
- **No chrome and no placeholders.** No step numbers (`01 / 05`, `Step 2`), corner tags, chapter labels or progress bars; the player already shows progress. No `YOUR NAME` or lorem text: if the brief gives no name, end on the idea, not on a fake credit.
- **Few words.** About six words on screen per beat, set large, next to the action. No sentence captioning every beat.
- **Motion keeps going, and carries across cuts.** What has arrived keeps working while the next thing enters, and an element from one beat becomes the start of the next (it shrinks to a corner, the camera pushes into it, it turns into the next shape) instead of a fade to a new layout. A hold is not a freeze: when a logo or title has landed, light still moves across it or one part settles late; more than about a second of identical frames reads as a stuck render.

Two films made from one-line prompts, for scale:

- **"A 15-second showreel that shows what an incredible motion designer you are, go all out."** It opens on a red ground with `MOTION` typed huge, its O turning into an eye; a dot grid stagger-fills the frame; a sphere of points rotates on cream; a blue disc wipes in and becomes a 3D ribbon. Each shot hands its main shape to the next one. Three colours (red, black, cream) and one blue, used across the whole film.
- **"Kinetic type for Alan Kay's line, vertical, every word on the beat."** Cream paper, heavy condensed black type and one red word. The words arrive one per beat at full width of the frame, push the previous ones up, and the last line `INVENT IT.` lands in red. No background effects at all.

"Go all out" means more ideas and tighter craft, not particles, neon and glow. A showreel or brand film is about the work: never put the model's or tool's name on screen as the author unless the user asks.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Core techniques · Deliver & verify (rendered stills → MP4) · Quick reference
