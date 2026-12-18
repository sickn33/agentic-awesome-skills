---
name: visual-diff-gate-lite
description: "Verify a visual claim (screen, page, render, image) against a real reference capture across eight defect classes before reporting it matching, correct, or fixed. MATCH, DEFECT, or UNVERIFIED."
category: testing
risk: none
source: https://github.com/hangry-software/visual-diff-gate-lite/tree/e0265f3f27aaad937319cdd2c903d4f56c448754/visual-diff-gate-lite
source_repo: hangry-software/visual-diff-gate-lite
source_type: community
upstream_commit: "e0265f3f27aaad937319cdd2c903d4f56c448754"
date_added: "2026-12-17"
author: hangry-software
tags: [visual-qa, verification, screenshots, ai-agents]
license: MIT
license_source: https://github.com/hangry-software/visual-diff-gate-lite/blob/e0265f3f27aaad937319cdd2c903d4f56c448754/LICENSE
---

# Visual Diff Gate — Lite

## Overview

A claim about how something looks is only as good as the capture it was checked
against. This skill is the gate: no visual claim passes on description,
memory, or confidence. It passes on a matched pair — the claim on one side, a
real capture of the actual thing on the other — or it does not pass at all.

**No reference, no verdict.** If there is no real capture of the actual
artifact in its actual current state, the verdict is UNVERIFIED, and the
report says so in those words. A redrawn, recreated, or re-rendered stand-in
for the real thing is not a reference; a comparison built on one is void.

## When to Use

- Before reporting that a screen, page, or layout matches a design.
- Before reporting that a visual defect is fixed.
- Before accepting a generated or edited image as matching its subject.
- Before describing any visual state ("the chart shows…", "the button is…")
  in a report someone will act on.
- Use `ui-visual-validator` for broader UI testing, design-system compliance,
  accessibility verification, or automated visual-regression tooling; use this
  gate for the narrower verdict discipline that accepts or rejects a specific
  visual claim against a matched reference capture.

## Prerequisites

- A way to capture the real surface the claim is about (the running app, the
  shipped file, the live page). If no capture route exists, every visual
  claim about that surface stays UNVERIFIED.
- No accounts, connectors, network calls, or costs. The skill is
  instructions only.

## How It Works

### 1. Establish the inputs

1. **State the claim precisely.** One sentence, checkable: what should be
   visible, where, in what state. "Looks right" is not a claim.
2. **Capture the reference.** The real artifact, as it exists now, from the
   real surface it lives on — the running app, the shipped file, the live
   page. Not a mock, not a re-render, not last week's capture.
3. **Match the conditions.** Same size or viewport, same state (same screen,
   same data, same toggle positions), and for objects or characters the same
   pose and camera angle. If conditions cannot be matched, say which one is
   off — the comparison is weakened, and the verdict must carry that.

### 2. Perform the task

4. **Place the pair side by side at the same scale.** Align on fixed
   landmarks (edges, headers, known shapes) before judging anything.
5. **Walk the defect classes** (below), in order, over the whole frame —
   not just the spot the claim is about.
6. **Give a verdict per claim:** MATCH, DEFECT, or UNVERIFIED.
   - MATCH — the pair agrees on every point the claim makes.
   - DEFECT — name the class and the location ("DEFECT — state: the toggle
     renders off; the claim says on").
   - UNVERIFIED — no valid reference exists, or conditions could not be
     matched closely enough to judge.

Walk all eight defect classes, every time:

1. **Missing element** — something the claim or design calls for is absent.
2. **Extra element** — something present that nothing called for.
3. **Geometry** — wrong size, proportion, position, or shape.
4. **Color and value** — wrong hue, wrong lightness, low contrast against
   its ground.
5. **Text and labels** — wrong words, truncation, wrapping that breaks the
   layout, labels that disagree with the state they name.
6. **Alignment and spacing** — drift from the grid, uneven gaps, elements
   crowding or colliding.
7. **State** — the capture shows a different state than the claim: a toggle
   off that was claimed on, a stale value, a loading or empty state standing
   in for the real one.
8. **Artifacts** — clipping, overlap, stray marks, seams, compression or
   rendering damage.

### 3. Verify the result

7. **Report the pair, not adjectives.** The deliverable is the two images
   and the named findings. "Looks good" is not a finding.

The measurement this skill ships with: run the gate on your next three
visual claims. It is working if all three carry a verdict backed by a
matched reference pair, and zero pass on description alone. If a claim
slipped through without a capture, the gate — not the claim — is what failed.

## Examples

```text
User request: "The settings screen now matches the approved design — confirm it."
Inputs: the claim, plus a fresh capture of the running app's settings screen
at the same device width as the design frame.
Expected result (illustrative): side by side, three findings —
DEFECT — state: notifications toggle renders off; the design shows it on.
DEFECT — text: the "Sync frequency" label wraps to two lines and pushes the
row below it down; the design holds it on one line.
MATCH — header, section order, and footer agree.
Verdict: not a match. Two named defects, each with a class and a location.
```

```text
User request: "The export button is fixed — confirm it."
Inputs: the claim, but no capture of the running app or shipped file, only a
description of the change and last week's screenshot.
Expected result (illustrative): no matched reference pair exists, so no defect
class can be judged. The report states the missing capture and carries
Verdict: UNVERIFIED — no real reference capture of the current artifact.
```

## Limitations

- It judges correspondence, not taste. Whether a design is *good* is a
  different question; this gate answers whether the thing in front of you is
  the thing that was claimed.
- It cannot run without a capture route. If you cannot capture the real
  surface, every visual claim about it stays UNVERIFIED — report that
  plainly instead of softening it.
- Do not infer a MATCH from a partial frame, a stale capture, or a
  description of the artifact. Each of those is UNVERIFIED by definition.

## Safety and side effects

Instructions only: no scripts, no executables, no network calls, no
credentials, no data collection, no writes. The skill changes only how the
agent verifies and reports visual claims. Origin note: built for Meta Muse;
ships in the standard SKILL.md format with a documented folder-install route
for harnesses that read it. It is not relabeled as Claude-native.

## Sources and related skills

- Source: hangry-software/visual-diff-gate-lite (this skill's folder in that
  repository), authored by Hangry Software; affiliation disclosed. Pinned to
  upstream commit `e0265f3f27aaad937319cdd2c903d4f56c448754`. The bundled
  `SKILL.md` is a local adaptation: it carries catalog metadata, a related
  skill comparison, and an extra illustrative example beyond the upstream
  instructions. Only the bundled `LICENSE` matches upstream byte-for-byte,
  sourced from the repository root at that commit (see license_source).
- Related skill: `ui-visual-validator` covers broad UI visual validation and
  tooling; this skill is the claim-vs-reference gate with an explicit
  MATCH/DEFECT/UNVERIFIED verdict.
- License: MIT; license_source is the upstream root `LICENSE` pinned at
  https://github.com/hangry-software/visual-diff-gate-lite/blob/e0265f3f27aaad937319cdd2c903d4f56c448754/LICENSE
  and retained in full in this folder. Documentation: the Hangry Software
  skill library at https://hangrysoftware.com/skill-library (states the skill
  is free and MIT-licensed and lists the included LICENSE file).
- Download and documentation: https://hangrysoftware.com/skill-library

---

Hangry Software Skill Library — independent skills for use with Meta Muse.
More skills: https://hangrysoftware.com/skill-library
Not affiliated with, sponsored, or endorsed by Meta.

Visual Diff Gate Lite is free software under the MIT License.
Copyright (c) 2026 Hangry Software LLC.
