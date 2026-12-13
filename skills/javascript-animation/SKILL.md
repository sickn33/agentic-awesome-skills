---
name: "javascript-animation"
description: "This skill should be used when the user asks to \"draw every frame in JavaScript\", \"make an animation with no image assets\", \"animate this in code / on a canvas\", \"make a hand-drawn style animated video\"."
risk: "critical"
source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/SKILL.md"
source_repo: "iart-ai/motion-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/LICENSE"
---

# JavaScript Animation (every frame drawn in code)

## When to Use

This skill should be used when the user asks to "draw every frame in JavaScript", "make an animation with no image assets", "animate this in code / on a canvas", "make a hand-drawn style animated video", "turn this into a short animated film", "make an animated explainer drawn in code", "make an animated story / picture book of my photos", or "make a zero-asset animation like the Opus 5.5 ones". Produces a single self-contained HTML file whose frames are computed on an HTML canvas (seekable, deterministic), renders it to MP4, and self-checks the result. Pairs with the soundtrack skill for code-synthesized music. NOT for charts from data (use chart-animation) or 3D/WebGL (use threejs-animation / shader-glsl from webgl-animation-skills); pure text motion and depth drawn by projection on the 2D canvas are in scope.

## Scope and limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/motion-skills/tree/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Make short animated films where every pixel is computed: no images, no fonts to load, no libraries. One HTML file holds the whole piece; a headless browser seeks it frame by frame into an MP4.

## Model

Built and tested with Claude Opus 5.5; drawing quality depends heavily on the model. The self-check below needs image input: if the current model can't see images, say so to the user and treat visual verification as not done. Other models are untested; if the result looks crude, say that a stronger model is likely to help rather than claim it's the best possible.

## Default flow: don't stop to ask

Run straight through. Pick sensible defaults and mention alternatives at delivery. Ask *before* starting only if there is no subject at all (e.g. "make an animation", nothing else).

1. **Read the brief.** Infer the form (story, explainer, poem, loop, interactive page), length (default 15-20 s; longer only when the subject cannot be told in that time) and aspect (default 1920x1080) from what the user said. On-screen text is in the language the user wrote the brief in; make it bilingual only if they ask or the audience clearly is. [`references/forms.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/forms.md) has a short structure for each form.
2. **Plan the look and sound from the subject and the audience,** in your own words: what the film is, how it looks and sounds, and why that fits this subject and this audience. There is no list to fill in; [`references/techniques.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/techniques.md) has ingredients, and the starter's values are placeholders, not a house style. Never reuse the look or sound of a previous piece by default: two different subjects should not come out looking or sounding alike. If the user points at someone else's piece ("like that viral one"), borrow its techniques, never its characters, story or compositions.
3. **Beat grid, storyboard and blocking, as data** ([`references/storyboard.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/storyboard.md)). Tempo and sections first; then a shot list with a pace that fits the form (pace table in [`references/storyboard.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/storyboard.md); each shot with framing, camera move, action, the beat it lands on, its sound, its transition); then the blocking (for a story or an explainer, the tracks of one continuous world). These go into the page as `BPM`, `SECTIONS`, `SHOTS`, `EVENTS`: the scenes, camera and soundtrack all read them, so picture and sound line up by construction. For a story or an explainer, check the logic: every beat caused by the one before, the metaphor visible in the picture.
4. **Build from `templates/starter.html`.** It is already storyboard-driven: one world drawn in world coordinates, `withCamera` per shot, `claim()` for every piece of text and every key object. Replace the placeholder palette and the demo world. Keep the contract: `draw(frame)` is a pure function of the frame number. Use `rng(seed)` / `hash2()`, never `Math.random` or `Date`.
5. **Self-check, then render** (next section). Fix and re-check until clean.
6. **Deliver:** the MP4 and the HTML (it plays live in a browser; clicking starts the sound). Then, in one or two lines, offer what can change: another look, AI music instead of synthesized, different length.

For music, use the `soundtrack` skill (default: synthesized in the page with Web Audio, no key needed).

## The look: what reads as "generated"

Coding agents tend to make the same film: a black or dark navy ground, a small word or shape in the middle with a glow halo, drifting particles, a step number or timecode in a corner. Avoid each of those unless the subject asks for it:

- **Ground and colour come from the subject.** A coffee roaster is kraft paper, roast brown and one ember red; a children's lullaby is soft night blue. Black with a neon or orange glow is a choice only when the subject is literally at night or on a screen.
- **The subject fills the frame.** Size it by arithmetic: a wordmark spans about 60–70% of the frame width (letters are about 0.55 em wide, so `fontSize ≈ 0.65 × width / (0.55 × letters)`: "Ember" at 1920 wide is about 450 px); a character or object fills about two thirds of the frame height in its key shot. A small word in a sea of ground reads as unfinished.
- **No chrome and no placeholders.** No `01 / 05`, timecodes, section labels or progress bars; no `YOUR NAME` or lorem text. If the brief gives no name, end on the idea, not on a fake credit.
- **Glow and particles are not motion.** Something has to happen to the subject itself: it is built, lit, folded, poured, typed. A halo that fades in is not an event.

What that means for two common briefs:

- **"A 10-second logo reveal for Ember, a small-batch coffee roaster."** Kraft ground. One spark lands on the E; the letters catch one by one and roast from pale green-bean to deep brown, at full width of the frame; the last letter flares once in red and the word settles, with a slow heat shimmer over it during the hold. Not a small serif "Ember" fading up inside an orange glow on black.
- **"A 15-second showreel that shows what a great motion designer you are, go all out."** Three colours used across the whole film (for example red, black, cream, plus one blue). `MOTION` typed huge on red; its O becomes an eye; a dot grid fills the frame; a sphere of points turns on cream; a blue disc wipes in and becomes a ribbon. Each shot hands its main shape to the next. "Go all out" means more ideas and tighter craft, not more particles; never put the model's or tool's name on screen as the author.

## Self-check (the agent does this; the user never sees it)

```bash
node scripts/render.mjs piece.html sheet.jpg --sheet 1        # one frame per second, stepping off cuts
node scripts/render.mjs piece.html shot --stills 90,300,610   # specific moments
node scripts/render.mjs piece.html piece.mp4                  # full render (+ soundtrack if the page has one)
node scripts/asset-audit.mjs piece.html                       # proves zero-asset: exit 1 if anything is loaded or embedded
node scripts/layout-check.mjs piece.html                      # text colliding with text, or straddling a claimed object
node ../soundtrack/scripts/sync-check.mjs piece.mp4 --cues-file piece.cues.json   # cuts on the beat, no startle
```

Then two passes by eye, both in [`references/qc.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/qc.md):
1. **Storyboard conformance**: a still at the action beat of every shot, read against its row (is the actor where the blocking says, doing what the row says?).
2. **Director pass**: the contact sheet at 2 frames per second (`--sheet .5`), scored for pace against the form, framing variety, dead frames, whether every action has its sound, and whether the look fits the audience. Do at least two rounds.
Render stills of the frames you change instead of re-rendering the whole film each time.

## Only if triggered

| When | Do |
|---|---|
| A character appears in more than one scene | Before the scenes, render the character alone (expressions + poses) and check it yourself against [`references/character.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/character.md). Characters expose anchor points (mouth, hands) so props attach to them. |
| The user supplied photos of real people, pets or places | Build the character from the photos with the extraction method in [`references/character.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/character.md). Photos stay local: never upload them or put them in anything published. |
| It's a real-person piece and the user is present | At delivery (not before), offer to use photos of key props or people to make it more theirs. |
| Text or a speech bubble follows a moving character | Place it with `placeFree(w, h, [above, right, left, below])` so it steps aside from anything already claimed. |
| On-screen text is not Latin (Chinese, Japanese...) | Use a CJK font stack; check every glyph renders (monospace fonts silently swap missing glyphs, e.g. `≈` became `=`). |
| The page will be published as a web page | Deliver the HTML; keep the live preview loop and the click-to-play audio. |

## Rules that prevent the common failures

- **Pure function of time.** No `requestAnimationFrame` state, no CSS animations, no accumulated physics: compute each frame from `t` alone, or the render and the preview disagree.
- **A hand-drawn line boils, it doesn't jitter.** When a film sets `LOOK.wobble`, change the wobble seed every 4 frames (`LOOK.boil: 4`), not every frame. Every frame reads as noise; ~7.5 changes a second reads as hand-drawn.
- **Rounded forms for bodies.** Build figures from ellipses and rounded rectangles. Raw polygons with few points read as signs (a pentagon hand, a box torso).
- **Pick the angle that makes the pose read.** A long body with stubby limbs from the side reads as a caterpillar; the same pose from the front (foreshortened) reads as a baby on its tummy.
- **Draw back to front, explicitly.** Back hair, then body, then neck, then face, then front hair. Most "something covers the face" bugs are draw order.
- **Hit points on cuts and actions.** Every cut and every visible action is in `EVENTS`/`CUES`; the soundtrack lands on them (see `soundtrack`).
- **Text never collides.** Claim every text box and key object; `layout-check` must print CLEAN. A caption overlapping a monitor edge or a face looks careless, and eyes on a contact sheet miss it.

## Files

- `templates/starter.html`: drawing library (ink, illustration, flat/blueprint primitives, labels, paper, filtered layers), `withCamera`, `claim`/`placeFree`, and a storyboard-driven two-shot skeleton.
- [`scripts/render.mjs`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/scripts/render.mjs): MP4 / stills / contact sheet. `window.CUES` and `window.SCORE` are optional: on a full render it writes `<out>.cues.json` and muxes the SCORE soundtrack (no SCORE = silent MP4). Needs an even canvas size.
- [`scripts/asset-audit.mjs`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/scripts/asset-audit.mjs): static scan + live network check for anything loaded or embedded.
- [`scripts/layout-check.mjs`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/scripts/layout-check.mjs): reads `window.LAYOUT` over the whole film and lists text collisions with their times.
- [`references/storyboard.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/storyboard.md): beat grid, shot list, blocking, continuity and story logic.
- [`references/techniques.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/techniques.md): tested drawing techniques (ink, spot-color print, single-line engraving, words as shapes, marker fills, illustration shapes).
- [`references/forms.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/forms.md): structure notes per form.
- [`references/character.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/character.md): only when there's a character.
- [`references/qc.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/javascript-animation/references/qc.md): the self-check list.

Requirements: Node 18+, ffmpeg, Chrome (or `npx playwright install chromium`), and `npm i playwright-core` in the folder you run the scripts from (your project, not the skill folder).
