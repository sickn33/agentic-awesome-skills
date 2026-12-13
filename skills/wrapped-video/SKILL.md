---
name: "wrapped-video"
description: "Use for wrapped video requests such as “make a Spotify Wrapped style video”, “build a year in review / year-in-review video”."
risk: "critical"
source: "https://github.com/iart-ai/explainer-video-skills/blob/9daaea4699611882d85b250ac75a9ae28ffc399e/skills/wrapped-video/SKILL.md"
source_repo: "iart-ai/explainer-video-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/explainer-video-skills/blob/9daaea4699611882d85b250ac75a9ae28ffc399e/LICENSE"
---

# Wrapped Video

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/explainer-video-skills/blob/9daaea4699611882d85b250ac75a9ae28ffc399e/skills/wrapped-video/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/explainer-video-skills/tree/9daaea4699611882d85b250ac75a9ae28ffc399e/skills/wrapped-video). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Build a "Spotify Wrapped"-style recap: take a row of data about one person (or account, team, year) and turn it into a punchy, shareable vertical video. The core idea is **one template × a data table → many personalized videos**. Write the template once, then render a unique film for every row.

## When to use

- Year-in-review / "your 2026 wrapped" recaps for any product with per-user stats.
- Personalized data videos: fitness year, reading year, spending recap, gaming stats, sales rep recap, student progress.
- Any time the deliverable is "the same video, but with each person's numbers" — at 1 or 100,000 copies.

This is a **data → share-bait** pattern, not a hand-edited film. If there is no data table (or no per-record data), use a different skill.

## The two non-negotiables

1. **Data drives everything.** Every headline, number, name, and color comes from props, never hardcoded. A scene that can't be filled from a data row does not belong in a Wrapped.
2. **Built to be screenshotted.** Each scene must read in under 2 seconds and look good frozen — that frozen frame is what gets shared to a story. Design for the pause, not the play.

## The Wrapped scene grammar

A Wrapped is a fixed sequence of short scene *types*, each ~2.5–4s. Pick 5–7 and order them as a build. Same grammar every year; only the data and palette change.

| Scene type | Job | Data shape |
|---|---|---|
| Intro / "Your 2026, wrapped" | Brand the moment, set palette | name, year |
| Big-number reveal | One hero stat, counts up huge | one number + unit + label |
| Top-X list | Ranked 1→5, staggered in | array of `{rank, label, value}` |
| Superlative / persona | "You're in the top 1%", an archetype | computed tier/label |
| Comparison | "more than 92% of listeners" | percentile or ratio |
| Time/heatmap | "your busiest month was March" | series or peak |
| Outro / share card | Logo + handle + CTA, holds still | name, handle |

Order as a crescendo: small context first, biggest/most personal stat as the climax, then the still share card. See [`references/scene-grammar.md`](https://github.com/iart-ai/explainer-video-skills/blob/9daaea4699611882d85b250ac75a9ae28ffc399e/skills/wrapped-video/references/scene-grammar.md) for a full 7-scene storyboard with timings.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

The recap story arc · Data → video shape · The signature move: the big-number counter
