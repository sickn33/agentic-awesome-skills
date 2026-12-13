---
name: "lower-thirds"
description: "Make animated lower thirds and other broadcast overlays (name straps, corner bugs, subscribe reminders, scripture or song titles) as transparent video files, drawn frame by frame in JavaScript on a canvas."
risk: "critical"
source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/lower-thirds/SKILL.md"
source_repo: "iart-ai/motion-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/LICENSE"
---

# Lower thirds

## When to Use

Make animated lower thirds and other broadcast overlays (name straps, corner bugs, subscribe reminders, scripture or song titles) as transparent video files, drawn frame by frame in JavaScript on a canvas and rendered to WebM with alpha for OBS and browsers, or ProRes 4444 for Premiere Pro, DaVinci Resolve and Final Cut. Use when someone wants a lower third, a name title, a chyron, a stream overlay, a corner bug, or any graphic with a transparent background to lay over their own footage or livestream.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/lower-thirds/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/motion-skills/tree/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/lower-thirds). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

A lower third is the name-and-role graphic in the bottom part of the frame that says who is speaking, laid over footage the graphic never sees. The deliverable is a file with an alpha channel: everything you do not draw stays see-through.

You copy `templates/lower-third.html` into the working folder, write the design into it, check it with [`scripts/render.mjs`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/lower-thirds/scripts/render.mjs), and render the files. Run the script from the working folder (`node <this skill>/scripts/render.mjs …`); outputs land there. Make it in one go: don't ask questions the brief already answers or a sensible default covers, and list the defaults you chose when you deliver.

## 1. Read the brief

- **The words, exactly as they should read**: names, roles, show name, handle, scripture reference, song title. Keep the user's spelling and punctuation (setting a line in capitals is styling; the words stay theirs); never invent a title or a surname. If they give no second line, use their own words for one (what the stream is about) or leave it out.
- **How many cards**: each person or item is one entry in `CARDS`, rendered to its own file with the same design. Add fields when a card needs more than `title` and `sub`.
- **Where it goes**: OBS or a stream → WebM only; a web page → WebM plus the Safari HEVC copy ([`references/delivery.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/lower-thirds/references/delivery.md)); Premiere Pro, DaVinci Resolve, Final Cut → ProRes 4444 `.mov`; both named → both; a phone editor or tool without alpha → an MP4 on a green ground for chroma key. Not said: WebM and `.mov`.
- **The look**: the show, the brand colours, the mood (news, podcast, gaming, documentary, church, corporate). The design comes from this, not from the template.
- **Defaults when not given**: 1920×1080 at 30 fps; about 8 seconds (under a second in, a still hold of 5–6 seconds, half a second out); lower left; silent.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

2. Design it for this show · 3. Check it · 4. Render and deliver
