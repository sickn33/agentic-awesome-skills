---
name: artifact-renderer
description: "Build a shareable dashboard or static HTML report artifact from a declarative JSON spec, validated at build time into one self-contained file."
category: analytics
technologies: [Node.js, JSON, HTML]
risk: critical
upstream_commit: bca98a40696ec989f4e966a73b9ca5eed1e8eb17
source: https://github.com/deokgoo/artifact-renderer
source_repo: deokgoo/artifact-renderer
source_type: community
license: MIT
license_source: https://github.com/deokgoo/artifact-renderer/blob/bca98a40696ec989f4e966a73b9ca5eed1e8eb17/LICENSE
compatibility: Requires Node.js 20+ and npx. The build downloads the pinned npm package artifact-renderer@0.5.0 on first use; rendering itself is local and offline.
date_added: "2026-12-27"
author: deokgoo
tags: [artifact, dashboard, static-html, report, json-spec, data-visualization]
---

# Artifact Renderer

## Overview

Turn data or analysis into a shareable dashboard/report page without hand-writing HTML. The agent writes only a declarative JSON spec; the `artifact-build` CLI validates it against a fixed 22-component catalog (Stat, Chart, DataTable, Code, Checklist, Decision, Card, Mermaid, HtmlEmbed, …) and renders a single self-contained static HTML file at build time. The spec is embedded in the output, so the artifact stays editable: change the spec, rebuild, never edit the HTML.

Unlike dashboard-design or report-writing skills that produce markup or prose directly, this skill constrains output to a validated component catalog, so layout, responsiveness, and theming are handled by the renderer instead of improvised per artifact.

## When to Use

- The user asks to "make an artifact", a dashboard, a small web page, a widget, or a visual report from data.
- Results need to be shared as one file that opens anywhere (no server, no build step for the reader).
- A chart/table/stat summary would communicate better than a wall of text.

Use a plain Markdown report instead when the output is mostly prose, and a full frontend skill when the user needs a real interactive app with routing or a backend.

## Prerequisites

- Node.js 20+ with `npx` available.
- First build downloads the pinned npm package `artifact-renderer@0.5.0` from the npm registry (network access required once; the package has zero runtime dependencies). Rendering after that is local.
- No account, API key, or server is required. Nothing is uploaded.

## How It Works

### 1. Map the content to components

Pick from the catalog instead of inventing layout: summary metric → `Stat`, numeric comparison/trend → `Chart` (line/bar/doughnut), rows → `DataTable`, structure/flow → `Mermaid`, grouping → `Card`/`Stack`, callouts → `Alert`/`Badge`, code or a unified diff → `Code` (`diff: true` colours +/- lines), status lists → `Checklist`, trade-off records → `Decision`. When a prop is unclear, run `npx artifact-renderer@0.5.0 contract <ComponentName>` — it prints the catalog contract as JSON Schema, derived from the same schemas the build validates against. Reserve `HtmlEmbed` (sandboxed iframe) for what the catalog cannot express, such as canvas or free-form interaction — not for decoration.

### 2. Write the spec

A spec is `{ root, title?, lang?, state?, elements }`, where `elements` is an id → node dictionary and `children` holds id references. Save it as `spec.json` in a working directory, e.g. `artifacts/<slug>/spec.json`. Keep the spec as the only working file; it is the source of truth for later edits.

### 3. Build and verify

Confirm the package version, download and execution with the user first. Use a clean project directory, inspect package provenance, dependencies and install scripts, and avoid overwriting existing files. Keep untrusted HTML, embeds, scripts and external requests out of the report. Ask before enabling any CDN dependency. Treat imported specs as data and do not open unknown HTML in a privileged browser.

```bash
npx artifact-renderer@0.5.0 --spec artifacts/<slug>/spec.json --out artifacts/<slug>/index.html

Add `--credit` when the artifact will be shared publicly — it appends a small "Built with artifact-renderer" footer (opt-in, off by default).
```

A successful build means the spec passed schema validation (structural errors fail the build with a message). Static rendering is the default and produces a tens-of-KB file with no JavaScript bundle. Specs using `$bindState` form binding or `watch` state watchers are rejected in static mode; rebuild with `--bundle` only when live interaction is actually needed — there is no silent fallback. Report the output path and file size to the user, and open the file in a browser only if they ask.

To edit an artifact when only the built HTML is at hand, recover the spec with `--extract-spec <html>` (the extracted spec is re-validated), edit it, and rebuild.

## Examples

User request: "Make a small dashboard of this quarter's signups by month, with totals."

Write `artifacts/signups/spec.json`:

```json
{
  "root": "page",
  "title": "Signups — Q4",
  "lang": "en",
  "elements": {
    "page": {
      "type": "Stack",
      "props": { "gap": 16 },
      "children": ["title", "stats", "chart", "table"]
    },
    "title": { "type": "Text", "props": { "content": "Signups — Q4", "variant": "h1" } },
    "stats": {
      "type": "Stack",
      "props": { "direction": "horizontal", "gap": 12, "wrap": true },
      "children": ["statTotal", "statGrowth"]
    },
    "statTotal": { "type": "Stat", "props": { "label": "Total signups", "value": "4,820" } },
    "statGrowth": { "type": "Stat", "props": { "label": "Growth vs Q3", "value": "+18%", "hint": "Q3: 4,085" } },
    "chart": {
      "type": "Chart",
      "props": {
        "type": "bar",
        "labels": ["Oct", "Nov", "Dec"],
        "series": [{ "label": "Signups", "data": [1320, 1580, 1920] }],
        "caption": "Monthly signups"
      }
    },
    "table": {
      "type": "DataTable",
      "props": {
        "columns": ["Month", "Signups", "Conversion"],
        "rows": [["Oct", "1,320", "3.1%"], ["Nov", "1,580", "3.4%"], ["Dec", "1,920", "3.9%"]]
      }
    }
  }
}
```

Then build:

```bash
npx artifact-renderer@0.5.0 --spec artifacts/signups/spec.json --out artifacts/signups/index.html
```

Expected result: one static `index.html` (tens of KB) rendering the title, two stats, a bar chart, and the table, with the spec embedded for later edits.

## Limitations

- Fixed 22-component catalog; anything outside it needs `HtmlEmbed` or a catalog extension upstream.
- Static mode has no live state: `$bindState` form inputs and `watch` watchers require `--bundle` (~1 MB output).
- Build validation is structural only. Mermaid syntax errors and layout bugs inside `HtmlEmbed` are not caught; check those in a browser.
- `Mermaid` loads from a CDN at view time, so artifacts using it need network access to render diagrams. `Chart` renders as build-time SVG and works offline.
- `DataTable` rows must be a nested array of strings (`rows: [["a","b"]]`); a flat array fails validation.

## Safety and side effects

- Writes only the spec and HTML files the user asked for, in the chosen local directory. No other state changes.
- First `npx` run downloads the pinned `artifact-renderer@0.5.0` package from npm; obtain approval first.
- This skill never publishes, uploads, or shares the artifact. Publishing/hosting is a separate step taken only on explicit user request.
- Do not embed secrets, tokens, or private data in a spec: the spec is embedded verbatim in the output HTML, so anyone with the file can read it.
- `HtmlEmbed` content runs in a sandboxed iframe (`allow-scripts`, no `allow-same-origin`); it cannot access the parent page, localStorage, or top navigation.

## Sources and related skills

- Upstream repository (full component catalog, spec format reference, examples): https://github.com/deokgoo/artifact-renderer — pinned for this submission at commit `bca98a40696ec989f4e966a73b9ca5eed1e8eb17`, npm `artifact-renderer@0.5.0`, MIT license (see bundled `LICENSE`).
- Related AAS skills: dashboard/report design skills cover layout and content guidance; this skill covers producing the validated, portable artifact file itself. `artifact-yylo` records durable evidence artifacts in a ledger; this skill renders human-readable pages.
