# repo-launch-video

## 3. Direct it as one stage, not slides

The rules that make it look designed rather than like a deck:

- **One continuous stage.** Elements persist between beats and change: the code block from the hook becomes the "after" code; the install command grows out of the logo. Use shared-element moves (position, size, crop) instead of cuts to a new centred title.
- **Show the thing doing its job.** Type code with a caret, stream terminal output line by line, highlight the token being discussed, draw the arrow from a call to its result. A checklist of features is the failure case; each feature is a small action on the stage.
- **Text budget.** Besides code and output, at most about 6 words on screen per beat, set large. No paragraph, no subtitle under every title.
- **The action fills the frame.** A code or terminal frame takes about 80% of the frame width. Size the type by arithmetic, not by a default: monospace characters are about 0.6 em wide, so `fontSize = 0.8 × frameWidth / (0.6 × longestLineChars)`, capped at about 72 px at 1080p. A 40-character line at 1920 wide is 64 px; a 70-character line is 36 px, so shorten long lines without rewording them: split a line, or drop a trailing option the beat is not about. Recompute per beat: the frame resizes with its code. A beat's label sits next to the action and arrives with it; never open a beat with a centred heading over an empty ground.
- **One block per spot.** When one code block or panel replaces another in the same place, either morph it (same frame, the text changes) or let the old one finish leaving before the new one arrives. Two blocks are never drawn on top of each other mid-transition.
- **Something is always moving**, except two holds: the hook line (≥1.2 s) and the end card (≥1.5 s). No other still frame longer than about 0.6 s.
- **One look.** Take colours and type from the project (logo, docs site, README badges) if it has them. Otherwise choose light or dark for the project (a light ground is often better: code and output read as on a page), one accent, one sans, one mono; not the default dark navy with a neon or orange glow. Code in a real editor or terminal frame, sized as above.
- **No chrome.** No step numbers, ✓ feature headings, corner logos or progress bars; the action says which feature it is.
- **The end card** has the name, the install command exactly as the manifest gives it, and the repo URL. Nothing else.

Timing for 20 s at 30 fps: hook 0–2.5 s · before/after or first run 2.5–8 s · features 8–16 s (about 2.5 s each) · end card 16–20 s. Scale proportionally for 15 s or 30 s.

## 4. Build and render

Build it with whatever motion engine is set up. If none is, use Remotion (frame-driven, deterministic): one composition, 1920×1080 at 30 fps unless asked otherwise, all motion from `useCurrentFrame()`, no timers or randomness. If the `remotion-video` or `javascript-animation` skill is installed, follow it for the engine details.

Deliver:

- `out/launch.mp4`: the film.
- `out/launch.gif`: for the README, about 960 px wide, 12–15 fps, under 5 MB (`ffmpeg -i out/launch.mp4 -vf "fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse" out/launch.gif`).
- `video/facts.md` and the source project, so the user can change a line and re-render.

## 5. Check before you hand it over

> **Packaged helper** (`scripts/`): tile stills with `scripts/contact-sheet.sh sheet.png f-*.png`, then assert the encode with `scripts/probe-mp4.sh out/launch.mp4 1920x1080 30`. See [`scripts/README.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/repo-launch-video/scripts/README.md).

1. Render a still inside every beat and tile them into one contact sheet. Look at it.
2. **Fact pass:** every string on the contact sheet is in `facts.md` with a source. Remove anything that is not.
3. **Slide pass:** if any still is a centred heading over an empty ground, a bullet list, or a small code box with most of the frame empty, redesign that beat as an action that fills the stage. If most stills are just code being typed in the same box, two of the features need a different action (a request failing and retrying, output arriving, a value changing).
4. **Readability pass:** code and the install command are legible at 50% size; nothing is clipped at the frame edge.
5. Encode, probe the MP4, and make the GIF. Report the file paths, the duration, and any fact you left out because the repo did not state it.

## Examples

Show a parser converting one short input into a tree. Record the verified command and keep its output readable in the final frame.
