---
name: provecheck
description: "Prove an artifact with numbers, not vibes: write a checks.yaml of measurable thresholds, run provecheck, fix failures until exit 0. Use before claiming a task is done."
category: testing
technologies: [Node.js, YAML]
risk: critical
source: self
source_type: self
date_added: "2026-12-31"
author: nawangdorjay
tags: [verification, testing, artifacts, visual-regression, cli]
---

# Provecheck — Make Your Work Provable

## Overview

`provecheck` is a small CLI that verifies the artifacts a task produces — images, charts, screenshots, video, PDFs, JSON/YAML data, text files and command output — against declarative, numeric thresholds in a `checks.yaml`. It prints a PASS/FAIL table where every failure shows the actual value and the expected value, and exits `1` until they agree. This skill teaches the agent to write those checks, run the tool, fix the artifact (never the threshold), and report the PASS table as evidence.

Unlike unit tests, which cover code paths the author thought about, checks describe the thing the user receives: a chart that must not be blank, a migration that must move every row, a video that must actually move.

## When to Use

- Before saying a task is "done" when it produced or changed something verifiable: an exported image, chart or screenshot, a video render, a PDF, a JSON/YAML export, a generated document, a migration, a build output.
- When the user asks to verify, check, prove or sanity-check that an output is real — not blank, not a stub, not stale, complete.
- When an artifact can silently be wrong while commands still exit 0: blank renders, truncated exports, frozen videos, partial data.
- Not for pure reasoning tasks, and not a replacement for browser interaction tests. Use a browser-driving tool for clicks and flows, then verify the produced outputs with this skill.

## Prerequisites

- Node.js 22 or newer.
- The `provecheck` CLI, installed from its public GitHub repository (network access; runs `npm install` for its dependencies):
  `npm install -g git+https://github.com/nawangdorjay/provecheck.git`
  or run it without installing as `npx github:nawangdorjay/provecheck <args>`.
- Video checks additionally need `ffmpeg` on `PATH` (or `PROVECHECK_FFMPEG` pointing at the binary).
- A writable `checks.yaml` in the project. No account, API key or hosted service is required.

## How It Works

### 1. Write the checks first

Create or update `checks.yaml` next to the work. Prefer 3–6 meaningful checks over 30 trivial ones. Each check has an `id` and a `type`:

- `file`: `path`, `exists`, `size: { min, max }`, `sha256`
- `image`: `path`, `width`, `height`, `min_colors`, `max_colors`, `luma: { min, max }` (0..1), `regions` (`box: [x, y, w, h]` as image fractions), `diff` (`baseline`, `max_diff`, `tolerance`)
- `video`: `path`, `duration`, `frames` (`at` plus color/luma bounds), `motion` (`from`, `to`, `min_diff`)
- `data`: `path` (JSON/YAML) and an `assert` list such as `{ path: "$.rows", gte: 40 }` with operators `equals`, `not_equals`, `gt`, `gte`, `lt`, `lte`, `contains`, `not_contains`, `matches`, `exists`, `type`, `length`, `in`
- `text`: `path`, `lines`, `bytes`, `contains`, `not_contains`, `matches`, `not_matches`
- `command`: `run` (shell string) or `argv`, `exit_code`, and text rules on `stdout` / `stderr`
- `pdf`: `path`, `pages`, `contains`, `not_contains`, `page_text`

Choose thresholds a broken artifact would fail: blank/white/black images fail `min_colors` and `luma`; stub files fail `size` and `lines`; half-finished exports fail counts and `length`; frozen videos pass duration and frame checks but fail `motion`; "successful" commands that printed errors fail `stdout` rules.

### 2. Run it

Run `provecheck` (optionally with a spec path). Add `--json` for a machine-readable report. Exit codes: `0` all passed, `1` at least one failure, `2` usage or spec error — the message names the offending field, for example `did you mean "min_colors"?`.

### 3. Fix the artifact, not the threshold

Read each failure (`check-id · field = actual, expected X`), inspect the artifact, fix the code that generates it, and run again. Never lower `min_colors`, raise `max_diff`, loosen `luma` or delete failing checks just to pass. Do not run `--update-baseline` to hide an unintended change; baselines are only updated when the user approves the new output. If a check itself is wrong (typo, wrong path, impossible bound), fix the check and tell the user what changed.

### 4. Report the result

When `provecheck` exits 0, paste the PASS summary and key assertions in the final reply as the receipt. If it still fails and cannot be fixed, report the remaining failures with their actual and expected values.

## Examples

Request: "Export the quarterly chart to `dist/chart.png` and prove it."

Inputs: a script that writes `dist/chart.png` at 1200×630.

```yaml
version: 1
checks:
  - id: export-size
    type: file
    path: dist/chart.png
    size: { min: 10kb }
  - id: chart
    type: image
    path: dist/chart.png
    width: 1200
    height: 630
    min_colors: 24
    luma: { min: 0.05, max: 0.6 }
    diff: { baseline: baselines/chart.png, max_diff: 0.02 }
```

Expected result (illustrative, not a measured test): a first run fails with `size = 409 B, expected >= 10 KB`; after the chart is rendered properly the next run prints `6 passed, 0 failed · PASS` and exits 0.

Runnable demos in the repository (`examples/chart-export`, `examples/migration`, `examples/video-qc`) each show a broken artifact failing, then the fixed artifact passing.

## Limitations

- Not a browser driver: it does not click, log in or inspect a DOM.
- No OCR: scanned image PDFs have no extractable text; image checks are numeric (dimensions, colors, luma, regions, baseline diff).
- Video checks need `ffmpeg`; duration is read from container metadata.
- JSON paths have no wildcards (`$.items[*]`) — write one assertion per path. Checks run sequentially.
- Baselines are compared pixel-wise (with a `tolerance`); rendering the same source on a different OS or font stack can legitimately change pixels.
- Thresholds are only as good as the author's choice: a wrong chart with the same colors still needs a baseline or a human look.

## Safety and side effects

- Writes `checks.yaml` in the project and, only when `provecheck --update-baseline` is run, copies image files into the baseline paths named in the spec.
- `command` checks execute the commands written in `checks.yaml` through the platform shell. Only write commands you intend to run, and keep secrets out of `checks.yaml` and captured output.
- Installing the CLI runs `npm install` on the public repository and its dependencies (network access required). No telemetry, no account, no hosted service; everything runs locally.

## Sources and related skills

- Repository, full spec and demos: https://github.com/nawangdorjay/provecheck (`docs/spec.md`, `docs/known-limitations.md`, `examples/`)
- The CLI is MIT-licensed; this skill is original work (`source: self`).
