---
name: playwright-smoke-screenshots
description: "Smoke-test a web app route by route with Playwright at phone and desktop viewports, inspect every screenshot, and report PASS/FAIL per route."
category: test-automation
technologies: [Playwright]
risk: safe
source: https://github.com/simwai/playwright-smoke-skill/tree/master/playwright_smoke_screenshots
source_repo: simwai/playwright-smoke-skill
source_type: community
license: MIT
license_source: https://github.com/simwai/playwright-smoke-skill/blob/master/LICENSE
date_added: "2026-12-31"
author: simwai
tags: [playwright, smoke-testing, screenshots, visual-qa, web-testing]
---

# Playwright Smoke Screenshots — route-by-route rendered evidence

A smoke run answers one question with evidence: does every route
render correctly, at the sizes real users have? The deliverable is
not a test suite and not an exit code. It is a run folder of
screenshots the agent has actually looked at, plus a verdict table
that names the concrete defects found. A run that never opened its
own screenshots has not happened.

This skill is read-only against the target: it visits, waits,
captures and reports. It never fixes, clicks through transactions,
or submits forms unless the inputs explicitly define a safe test
flow.

## Inputs / configuration

Set these before a run; the skill invents none of them:

- **Base URL.** The deployed or local origin to test, exactly as
  given. State which surface it is (staging, production, local) in
  the report.
- **Routes.** An explicit route list, a sitemap URL to expand, or a
  crawl scope (start route plus link depth). Default when only a
  base URL is given: the start route plus same-origin links one
  level deep, listed in the report before the run proceeds.
- **Viewports.** Default: phone 390x844 and desktop 1440x900. Names
  used in file names: `phone`, `desktop`. Additional viewports are
  configuration, not improvisation.
- **Auth.** None, or a described test login (test account supplied
  by the user through their credential flow, never invented, never
  a real user's account). Routes behind an unmet login wall are
  reported as `BLOCKED-AUTH`, not skipped silently.
- **Settle conditions.** Per route where the defaults are not
  enough: a selector that must be visible, or text that must be
  present, before the page counts as rendered.
- **Run folder.** Where the run's evidence lands. Default:
  `smoke-runs/<YYYY-MM-DD-HHMM>-<surface>/` in the working folder.

Example: base URL "https://staging.example.com", routes from the
sitemap, viewports default, auth "test account from the vault",
settle condition "dashboard route: the account menu is visible".

## Driving the browser

1. **Playwright MCP first.** If Playwright MCP tools are available
   in the session, drive the browser through them: navigate,
   snapshot, evaluate, screenshot. This keeps one shared browser
   state and makes auth flows practical.
2. **Script fallback.** If MCP is unavailable, write one small
   Playwright script for the run (Chromium, headless) that performs
   exactly the steps below and writes a machine-readable results
   file the agent then reads. The fallback changes the driver, never
   the checks, the naming or the verdict format.
3. **No third path.** If neither MCP nor a Playwright install is
   available, the run is `BLOCKED-TOOLING` and the report says what
   is missing. A text fetch, a curl status code or a DOM dump is
   not a smoke run and is never reported as one.

## Per route, per viewport

For every route x viewport cell, in order:

1. **Navigate** to base URL + route in a fresh page (fresh context
   per viewport; reuse the authenticated context across routes
   within a viewport when auth is configured).
2. **Settle by state, not by clock.** Wait for network idle, then
   for the route's settle condition (default: a visible main
   content element and non-empty body text). Fixed sleeps are
   allowed only as a last-resort top-up after a state wait, and the
   report notes where that happened. A settle timeout is a result,
   not an inconvenience: record it and continue to capture.
3. **Collect the signals:**
   - HTTP status of the main document.
   - Console errors and warnings (text, count).
   - Failed network requests (URL, status or error), excluding
     known-benign entries only when the inputs name them.
   - Page errors / unhandled rejections.
4. **Run the simple DOM layout checks:**
   - Horizontal overflow: document scroll width exceeds the
     viewport width.
   - Unstyled flash: computed body background or font indicates the
     stylesheet never applied (only where detectable; otherwise the
     visual pass judges it).
   - Broken images: images with zero natural size that are marked
     complete.
   - Overlap candidates: visible interactive elements whose boxes
     intersect other visible interactive elements. Candidates are
     leads for the visual pass, not verdicts on their own.
5. **Capture the screenshot.** Full page, saved as
   `<route-slug>__<viewport>.png` in the run folder (the root route
   is `root`). Capture even on failure: a screenshot of the broken
   state is the evidence.
6. **Look at the screenshot.** Open every screenshot and judge it
   against the visual checklist below. This step is the skill. A
   cell whose screenshot nobody inspected is `UNVERIFIED`, never
   PASS.

## Visual checklist (per screenshot)

- Content rendered: real content, not a blank page, a spinner that
  never resolved, a skeleton that never filled, or a framework
  error overlay.
- No blank or broken areas: no empty regions where content belongs,
  no broken-image icons, no raw template placeholders or unrendered
  markup visible.
- Readable contrast: text is legible against its background at a
  glance; no light-on-light or dark-on-dark blocks.
- Nothing clipped: headings, buttons, table values and interactive
  elements are fully visible, not cut off by the viewport edge, a
  container, or another element.
- Layout sanity: no overlapping text, no elements stacked on top of
  each other that plainly belong side by side, no horizontal
  scrolling composition on phone.

## Verdicts

One verdict per route x viewport cell:

- **PASS** — status 2xx/3xx, settle reached, no console errors, no
  failed requests that matter, DOM checks clean, visual checklist
  clean.
- **FAIL** — any concrete defect: bad status, console error, failed
  request, overflow, or a visual-checklist defect. The verdict
  names the defect; "looks off" is not a defect.
- **BLOCKED-AUTH** — a login wall stopped the route and no working
  test login was configured.
- **BLOCKED-BOTCHECK** — a captcha or bot check stopped the run.
  Report it as its own state; do not route around it silently and
  do not retry in a loop.
- **EMPTY-RENDER** — the page loaded with a success status but
  rendered no meaningful content (blank, spinner forever, empty
  root node). This is a failure class of its own, never a PASS.
- **FLAKY-SETTLE** — the settle condition timed out or the result
  differed between two attempts. One retry is allowed; a cell that
  passes only on retry is reported FLAKY-SETTLE with both outcomes
  noted, not upgraded to a clean PASS.
- **UNVERIFIED** — capture succeeded but the screenshot was not
  inspected. A run summary containing UNVERIFIED cells is not a
  passing run.

Warnings (console warnings, minor failed requests such as a
favicon) are listed under the cell; they fail the cell only when
the inputs say warnings are fatal.

## Output

The run folder contains:

- One screenshot per cell: `<route-slug>__<viewport>.png`.
- `results.json` (script fallback) or the equivalent capture log:
  per cell, status, console messages, failed requests, DOM check
  results, settle outcome.
- `REPORT.md`:
  - Header: base URL, surface, date and time, driver used (MCP or
    script), route count, viewport set, auth used or none.
  - Summary line: cells run, PASS / FAIL / blocked / unverified
    counts. Failures first.
  - Verdict table: one row per cell — route, viewport, verdict,
    screenshot file name, concrete defects or signals. Every FAIL
    row names at least one defect a reader can re-check from the
    screenshot or the log.
  - A short closing note: what was not covered (routes not visited,
    flows not exercised, viewports not run) stated plainly.

The reply that delivers the run links the REPORT.md and the run
folder, states the summary counts, and names the worst defect
found. It never calls a run green on exit codes, HTTP statuses or
test counts alone.

## Failure modes

- **Site down or unreachable:** every cell fails with the same
  connection error; the report says so once, plainly, and the run
  stops instead of grinding through the route list.
- **Settle never reached on one route:** capture anyway, verdict
  from the screenshot (usually EMPTY-RENDER or FLAKY-SETTLE), move
  on. One hanging route never blocks the run.
- **Auth expires mid-run:** later cells become BLOCKED-AUTH; the
  report marks where coverage stopped being authenticated.
- **Huge route lists:** if the configured scope exceeds what one
  run can inspect honestly (every screenshot actually looked at),
  run the first batch, report the cut, and name the remainder as
  not covered. Shrinking the visual pass to fit the list is the
  one move this skill forbids.
