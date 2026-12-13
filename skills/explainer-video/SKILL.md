---
name: "explainer-video"
description: "This skill should be used when the user asks to \"make an explainer video\", \"a 30-second explainer\" (any request for an N-second explainer is a video, even without the word), \"turn this into a short explainer\"."
risk: "critical"
source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/explainer-video/SKILL.md"
source_repo: "iart-ai/motion-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/LICENSE"
---

# Explainer Video

## Scope and limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/explainer-video/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/motion-skills/tree/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/explainer-video). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Turn one message into a paced, narrated 30–90s short. Run the full pipeline: script → storyboard → scene build → narration/caption sync → edit → polish, with a consistent style system throughout.

## When to use

- Produce a 30–90s product, how-it-works, onboarding, or concept video.
- Go from a raw idea or feature to a script, storyboard, and assembled piece.
- Sync narration to visuals and add captions for muted playback.

## Story structure (decide this first)

An explainer is an argument, not a feature tour. Before any pipeline step, lock the narrative so every later choice serves it.

- **One core idea.** A single sentence the viewer should be able to repeat afterward. If you can't state it in one line, the video has no spine — cut scope until you can. Everything that doesn't serve that idea gets dropped, not shrunk.
- **Script-first.** The VO is the spine; visuals illustrate the line being spoken, never lead it. Write and time the words before you storyboard or animate — it is far cheaper to cut a sentence than a built scene.
- **Earn the "how" with stakes.** Don't jump from problem to mechanism. Make the viewer *feel* the cost of the problem first; that tension is what makes them watch the solution.

The explainer story arc — a beat per stage, in order:

| Stage | Narrative job | What the viewer should think |
|---|---|---|
| Problem | Name the pain in their words | "That's me." |
| Stakes | Show what the pain costs (time, money, risk) | "I need this fixed." |
| Solution | Introduce the product/idea as the fix, in one line | "Oh — that solves it." |
| How it works | The mechanism in 1–3 concrete steps | "I get how it does that." |
| Payoff / CTA | The after-state + one next action | "I want that. I'll do X." |

(The `Script formula` table below maps these stages to runtime shares and word budgets — this section is the *why* and order; that one is the *how long*.)

### Pick one analogy and ride it

Abstract mechanisms land when mapped to something the viewer already knows. Choose a single metaphor and keep it consistent across scenes — switching analogies mid-video resets comprehension.

- Pick a metaphor from the viewer's world (a queue, a thermostat, an assembly line), not the engineering domain.
- One metaphor per video; reuse it for both the visual grammar and the VO wording.
- Test it: if the analogy needs its own explanation, it's the wrong one.

### Pacing per beat

Pace tracks tension. Move quickly through Problem/Stakes to reach the value; slow down on the "how" so each step lands; let the payoff breathe.

| Beat | Feel | Cut rhythm |
|---|---|---|
| Problem / Stakes | Brisk, a little tense | Faster cuts, short holds |
| Solution | A beat of relief | One clear hold |
| How it works | Deliberate, one step at a time | Slowest — hold each step to read |
| Payoff / CTA | Confident, open | Hold the end card; one CTA |

## The look: a film, not slides

Coding agents tend to make the same film: a dark navy or black ground, a blue, purple or neon accent with a glow, a small diagram in the middle of the frame, a sentence under it, and a step number in a corner. Each of those reads as "generated". Decide the look before you build:

- **Ground and colour come from the subject.** Pick light or dark for *this* subject, then one accent from the subject or its brand. Not the default dark navy/black with a blue, purple or neon accent, and no glow.
- **The subject fills the frame.** The thing the beat is about takes most of the frame; labels sit beside it, small. Size it by arithmetic, not by default sizes: give the subject a box of about 80% of the frame width (and 60–70% of its height) and scale it to that box. For code or a terminal, monospace characters are about 0.6 em wide, so `fontSize = 0.8 × frameWidth / (0.6 × longestLineChars)`, capped at about 72 px at 1080p: a 40-character line at 1920 wide is 64 px, not 28. If a still shows more empty ground than subject, scale it up or move the camera in.
- **No chrome.** No step numbers (`01 / 05`, `Step 2`), corner tags, chapter labels or progress bars; the player already shows progress.
- **Few words.** About six words on screen per beat, set large, next to the action. No sentence captioning every beat.
- **One stage for the whole film.** Pick the object the mechanism happens in (the browser, the card, the engine) and keep it on screen from first frame to last; the inner parts open up inside it or the camera moves into it. A new layout per step (the object, then a separate diagram, then the object again) reads as slides.
- **Motion keeps going, and carries across cuts.** What has arrived keeps working while the next thing enters, and an element from one beat becomes the start of the next (it shrinks to a corner, the camera pushes into it, it turns into the next shape) instead of a fade to a new layout.

How good explainers show a mechanism (each is a real film made from a one-line prompt):

- **"What happens in the half second after you press Enter?"** One browser window stays on stage the whole film and fills most of the frame; the DNS server and the web server are small marks at its edge, and the camera pulls out only for the round trip. The address types into it; a small packet leaves it for the DNS server and comes back with an IP; the line to the server draws for the handshake and a lock closes on it; the HTML streams back and the page paints *inside that same window*. A running clock in the corner counts to about 500 ms. Not five boxes `DNS → TCP → TLS → HTTP → Render` lighting up in turn under step numbers.
- **"The 2 seconds after you tap your card."** Warm off-white ground, one red. The card slides onto the terminal and fills the frame; the chip signs; then the camera pulls back to the terminal, the card network and the bank as one line the request travels along, with a timer that stops at 1.90 s. One payment, followed, not a diagram of payments.
- **"Why is the sky blue?"** asked for a 1950s textbook: the whole film is one illustrated textbook page; sunlight enters as a striped beam, the short blue waves scatter off the molecules and arrive at the boy's eye from every direction. The style is the subject's, not a tech template.

If you cannot generate narration, the picture carries the explanation: show the mechanism and put only the key term or number on screen. Do not write the script on screen as captions.

## The pipeline

1. **Script** — one core message. Structure: problem → solution → how → payoff. Write tight voiceover (VO); time it at ~2.3 words/second (≈140 wpm). A 60s video is ~138 words.
2. **Storyboard** — one idea per scene. Sketch each frame plus its transition; map each VO line to a visual.
3. **Build scenes** — animate diagrams/data, kinetic text/keywords, and backgrounds (techniques inlined below).
4. **Narration & captions** — record/generate VO, align scene cuts to VO beats, burn in captions (most plays are muted).
5. **Edit** — cut to the narration, hold each idea long enough to land, remove any scene that doesn't advance the message.
6. **Polish** — color pass, consistent easing, audio mix, end card.

## Script formula

| Beat | Job | Share of runtime |
|---|---|---|
| Problem | Name the pain the viewer feels | ~20% |
| Solution | Introduce the product/idea as the fix | ~15% |
| How | Show the mechanism, 1–3 concrete steps | ~45% |
| Payoff | The outcome + a clear next step (CTA) | ~20% |

Write VO first, in spoken language (contractions, short sentences). Read it aloud and time it before building anything.

## VO timing math

- Pace: ~2.3 words/sec (140 wpm) for clear, friendly narration; slow technical lines to ~2.0.
- Estimate scene length from its VO line: `seconds = words / 2.3`, then add ~0.4s breathing room.
- A scene with no VO (pure visual beat) still needs ≥1.0s to register.

## Scene-build techniques (inlined)

Everything is a function of the frame (Remotion `useCurrentFrame()`), never CSS transitions, timers or `requestAnimationFrame`. A packet travelling along a path, for example:

```jsx
const frame = useCurrentFrame();
const t = interpolate(frame, [EVENTS.dnsOut, EVENTS.dnsBack], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const p = path.getPointAtLength(Easing.inOut(Easing.cubic)(t) * path.getTotalLength()); // precompute points for the path
```

Name the key moments once (`const EVENTS = { type: 0, enter: 45, dnsOut: 60, ... }` in frames) and drive every move, clock and sound cue from them, so retiming the film is one edit.

## Caption sync

When there is narration, add captions for muted autoplay; without narration there are no captions, only the key words in the picture. Use a `.srt`/`.vtt` cue list keyed to the VO. Keep ≤2 lines, ≤42 chars/line, on-screen ≥1.0s, gone before the next line starts.

```
1
00:00:00,300 --> 00:00:02,600
Managing releases by hand is slow.

2
00:00:02,800 --> 00:00:05,400
Shipfast automates the whole pipeline.
```

In Remotion, drive captions from the same timing array used for scene cuts so they never drift.

## Style-system consistency

Lock one type scale, one colour grammar taken from the subject (colour = meaning, never reassigned), and one easing curve before building scene 2. Reuse the same enter/exit transitions across scenes so the piece feels like one object, not a montage of experiments. Visuals must illustrate the VO line currently spoken — show, don't decorate.

## Output checklist

- Single clear message; every scene advances it.
- VO timed (~2.3 w/s); scene lengths derived from VO.
- Storyboard maps each VO line to a visual.
- With narration: captions ≤2 lines, readable. Without: no caption bar, key words only.
- Consistent type/color/motion system across all scenes.
- End card with one clear CTA.

## Deliver & verify (rendered stills → MP4)

**Look at the film, not only at three frames.** Render a still inside every beat (at least 8 across the film), tile them with [`scripts/contact-sheet.sh`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/explainer-video/scripts/contact-sheet.sh), and look at the sheet as a whole. Rebuild any beat where a frame would work as a static slide, most of the still is empty ground, the ground is navy/black with a neon accent that nothing in the subject asked for, consecutive stills differ only in which text is shown, the main object disappears between beats, or a sentence sits under the picture in a film without narration.

> **Packaged helper** (`scripts/`): tile your stills with `scripts/contact-sheet.sh sheet.png f-hook.png f-mid.png f-end.png`, then assert the encode with `scripts/probe-mp4.sh out.mp4 [WxH] [fps]`. See [`scripts/README.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/explainer-video/scripts/README.md).

The assembled explainer is a Remotion composition — frame-deterministic, so any exact frame renders headlessly with no seek harness. Use this tier when the deliverable is an MP4/GIF that carries baked narration and burned captions; for a single web scene, deliver standalone HTML instead.

**Output contract:**
- A Remotion project with the composition registered (`<Composition>` + zod `schema` + `defaultProps`), all motion frame-driven (no timers / `Date.now()` / `Math.random()`).
- Deliverable = the rendered `out/*.mp4` (plus the project, so VO/script/data can be re-rendered).
- Narration via `<Audio src={staticFile()}>`; VO/scene timing baked into props (no realtime audio at render). Captions driven from that same timing array so they never drift.
- Duration data-dependent? compute it in `calculateMetadata`, not by hand.

**Verify loop — render stills → inspect → encode.** Render single frames first (cheap, no encode), inspect them, encode only once the frames are right.

```bash
# Frame-exact stills at start / mid / end — render with the SHIPPED props, not just defaults
npx remotion still Explainer out/f-start.png --frame=0   --props='{...}'
npx remotion still Explainer out/f-mid.png   --frame=N   --props='{...}'
npx remotion still Explainer out/f-end.png   --frame=L   --props='{...}'   # L = durationInFrames - 1

# Inspect: script→storyboard→scene maps onto frames — sample a frame inside EACH scene's hold,
# confirm narration line and caption are synced to the visual at that frame, no text overflow / off-canvas.

# Only after the stills check out, encode:
npx remotion render Explainer out/explainer.mp4 --props='{...}'
```

- `npx remotion compositions` reads `durationInFrames`/`fps` to pick the end frame and per-scene hold frames.
- **README demo GIF for free**: `npx remotion render Explainer out/demo.gif --codec=gif`.

**Before you finish:**
1. `npx remotion still` renders cleanly at frame 0, a frame inside each scene's hold, and last — no errors, no missing assets/fonts.
2. At every sampled scene frame, the caption and the spoken VO line match the visual on screen (no drift).
3. Captions are inside safe areas, ≤2 lines, readable; text is exact and not clipped.
4. Frame-driven only — no `Date.now()` / `Math.random()` / timers; the **shipped** props render correctly (not just `defaultProps`).
5. Full MP4 encoded and plays with narration; (optional) GIF rendered for the README.

## Reference files

- [`references/script-to-screen-workflow.md`](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/explainer-video/references/script-to-screen-workflow.md) — full pipeline detail: the problem→solution→how→payoff script formula with a worked example and word budget, VO timing tables, a fill-in storyboard template with timecodes, a per-scene build checklist, caption authoring guidance (VTT/SRT), and a style-system spec sheet for cross-scene consistency.
