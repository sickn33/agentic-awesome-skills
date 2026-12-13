---
name: "chart-animation"
description: "Use for chart animation requests such as “make a bar chart race”, “turn a CSV into a video”."
risk: "critical"
source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/chart-animation/SKILL.md"
source_repo: "iart-ai/motion-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/LICENSE"
---

# Data Video

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/motion-skills/blob/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/chart-animation/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/motion-skills/tree/eaa73411fc299ef205c89ada88f0d74f018378d1/skills/chart-animation). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Turn a dataset into a chart that moves with intent: a bar chart race, a growing line, a count-up stat. The craft is mapping numbers to pixels every frame, easing the *value* (not just the opacity), and pacing the data so a viewer can actually read it.

## When to use

- Bar chart race / ranking-over-time (the headline use case).
- Animated line/area reveal, animated counters and number tickers.
- One chart design rendered across many datasets (template × CSV → N videos).

## The look: the chart is the film

Coding agents tend to make the same film: a dark navy or black ground, a blue, purple or neon accent with a glow, a small diagram in the middle of the frame, a sentence under it, and a step number in a corner. Each of those reads as "generated". Decide the look before you build:

- **Ground and colour come from the subject.** Pick light or dark for *this* subject, then one accent from the subject or its brand. Not the default dark navy/black with a blue, purple or neon accent, and no glow.
- **The subject fills the frame.** The thing the beat is about takes most of the frame; labels sit beside it, small. Size it by arithmetic, not by default sizes: give the subject a box of about 80% of the frame width (and 60–70% of its height) and scale it to that box. For code or a terminal, monospace characters are about 0.6 em wide, so `fontSize = 0.8 × frameWidth / (0.6 × longestLineChars)`, capped at about 72 px at 1080p: a 40-character line at 1920 wide is 64 px, not 28. If a still shows more empty ground than subject, scale it up or move the camera in.
- **No chrome.** No step numbers (`01 / 05`, `Step 2`), corner tags, chapter labels or progress bars; the player already shows progress.
- **Few words.** About six words on screen per beat, set large, next to the action. No sentence captioning every beat.
- **Motion keeps going, and carries across cuts.** What has arrived keeps working while the next thing enters, and an element from one beat becomes the start of the next (it shrinks to a corner, the camera pushes into it, it turns into the next shape) instead of a fade to a new layout.

For data, the usual generated result is a dashboard: a big glowing number at the top, a column of small identical bars under it, half the frame empty, and nothing changes shape after the bars fill. Instead:

- **"World population hit 1, 2 … 8 billion"**: warm paper ground, black type, one red. The chart is a staircase that fills the frame: each step is one more billion, its width the years it took (123, 33, 14, 13, 12, 12, 11). The line climbs step by step, the big year and `8 BILLION` count with it at the top, and the steps visibly get narrower, which *is* the speed-up. Slow down on the first long step, speed up as they shorten.
- **A ranking over time**: the bars are the whole frame; the camera stays on the leader's edge; when the lead changes, slow down and name it as it happens ("2009: Samsung passes Nokia"), then let it go.
- **One headline number**: the number is the hero type, and the thing it counts is drawn next to it (people, cars, dollars stacking), not a ring gauge.

The shape of the data decides the chart: a speed-up is a staircase or a curve bending up, a share is a whole being split, a race is bars changing places. Pick the one that makes the point visible without reading a label.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

The one rule that prevents 90% of bugs · Map data → pixels · Easing value changes
