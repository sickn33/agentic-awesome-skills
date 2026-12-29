---
name: d365-prototype-skill
description: "Build high-fidelity Dynamics 365 model-driven app HTML prototypes (lists, forms, QVF, subgrids, BPF, dashboards) from an entity field table and a compact JSON config."
category: development
technologies: [dynamics-365, html, css, json, python]
risk: critical
source: self
source_type: self
date_added: "2026-12-29"
author: jinhylu
license: MIT
license_source: https://github.com/jinhylu/d365-prototype-skill/blob/b576adc04922eb12488e1db2a5fa21b40f515d79/LICENSE
tags: [dynamics-365, prototype, html, crm, ui, mockup]
---

# d365-prototype-skill

## Overview

Dynamics 365 (D365) model-driven app pages follow strict out-of-the-box conventions: command bar button order, single-card form layout, blue link cells, read-only lock icons, required asterisks derived from `requiredlevel`, BPF checkmarks, and calculated dashboard geometry. Generic HTML mockups usually get these details wrong, and hand-written HTML drifts between iterations.

This skill produces a clickable, self-contained HTML prototype from two inputs: an entity field table (`.xlsx`) and a compact JSON layout config. One build renders the whole app shell — global header, sitemap and areas, list views, main forms, quick view forms (QVF), subgrids, timelines, business process flows (BPF), dashboards with six card types, custom dialogs and quick-create panels — and runs structural assertions. If an assertion fails, no output file is written.

The renderer, stylesheet, browser runtime and validator live in the upstream repository [`jinhylu/d365-prototype-skill`](https://github.com/jinhylu/d365-prototype-skill/tree/b576adc04922eb12488e1db2a5fa21b40f515d79). This catalog bundle is documentation-only: it pins that commit, distills the config format in [references/config.md](references/config.md), and walks through a representative example in [references/example.md](references/example.md). The executable runtime stays external for review; nothing here runs by itself.

Gap versus existing catalog skills: `prototype`, `emil-ui-prototype` and `ui-ux-designer` cover generic throwaway prototypes, UI variant pickers and design systems. None of them knows D365 model-driven app structure, field-table provenance, D365 control behavior, or D365-specific validation.

## When to Use

- Use when the user asks to draw, mock up or prototype a Dynamics 365 / Power Apps model-driven app page: list view, main form, quick view form, subgrid, timeline, business process flow (BPF), dashboard, command bar or custom dialog.
- Use when the user provides (or wants to establish) an entity field table from D365 metadata and expects a clickable HTML prototype for requirements review or UI sign-off.
- Use when updating an existing `d365-prototype-skill` JSON config and rebuilding its prototype.
- Do not use for generic web or mobile UI mockups (use `prototype`, `emil-ui-prototype` or `ui-ux-designer`), and do not use it to configure, deploy or modify a real Dynamics 365 environment (maker portal, solutions, plugins, Power Automate).

## Prerequisites

- Python 3 using only the standard library. The upstream renderer reads `.xlsx` with `zipfile` and `xml.etree.ElementTree`; no packages need to be installed and there is no package-manager step.
- Git and network access only to fetch the pinned upstream checkout. Building and opening the prototype need no network access.
- Inputs: a `.xlsx` entity field table (one sheet per entity, 12-column header) and a JSON project config. If a field, option value or business rule is missing, ask the user — never invent it.
- A local browser to view the generated `prototype.html` (it opens via `file://`).
- Optional: Microsoft Edge if the user wants to run the upstream headless runtime probe (`tools/run_probe.py`).

## How It Works

### 1. Establish the inputs

1. Fetch the upstream renderer into a fresh temporary directory — never directly into an active skills, plugin or agent-configuration directory — then check out the pinned commit and inspect the files before running anything:

```bash
git clone https://github.com/jinhylu/d365-prototype-skill.git d365-prototype-skill-review
cd d365-prototype-skill-review
git checkout b576adc04922eb12488e1db2a5fa21b40f515d79
```

2. Inspect the checkout. Expected contents: Python sources (`build.py`, `validate.py`, `render/*.py`), one browser runtime (`render/runtime.js`), one stylesheet (`assets/d365-fluent-ui-lite.css`), documentation and examples. It has no install hooks, no third-party packages and no network access at build time. If the checkout differs, stop and ask the user before running it.

3. Ask the user for the business facts the renderer cannot decide: which entities and views to show, tabs/sections and their fields, list columns, sample rows, picklist options, guard thresholds, BPF stages, activity association and dashboard cards. Record them in the field table and config.

4. Read [references/config.md](references/config.md) for the config schema and field-table columns. In the upstream checkout, the full authoritative specs are `schema/config.md` and `metadata/field-table.md`.

### 2. Perform the task

1. **Create the field table** (`.xlsx`): one sheet per entity named after the entity's `sheet` value; first row is the 12-column header (`schemaname`, `displayname`, `datatype`, `decription`, `optionlist`, `lookupto`, `isglobal`, `requiredlevel`, `maxlength`, `precision`, `minvalue`, `maxvalue`); one field per row. Only fields listed here may appear in the prototype; labels, alignment, precision, currency format and required asterisks are derived from this table.
2. **Write the JSON config** next to the field table (or point the top-level `fields` key at the workbook). Start with `app`, `areas` and `entities.<key>.list`, then add `form`, `bpf`, `dialog`, `uiRules` and `dashboards` as needed.
3. **Build** from the upstream checkout directory (use `python3` on macOS):

```bash
python -I -X utf8 build.py /path/to/project/config.json
```

   The build validates the config against the field table and runs the output assertions; on any violation it prints the problem and writes nothing. On success it writes `<config dir>/out/<app.file>` (default `prototype.html`) plus `out/d365-fluent-ui-lite.css`. Use `-o <dir>` to change the output directory.
4. **Iterate in the config only.** Never hand-edit generated HTML or CSS; the next build overwrites them and `--check` reports drift. If a requirement truly cannot be expressed with standard components, explain why to the user, get confirmation, and only then use the `raw` escape hatch (`rawViews` or `{ "type": "raw" }`).

### 3. Verify the result

- Check that the build exited 0 and printed the output path, entity/view counts and `config-hash`. A failed assertion means no output file was written.
- Run the drift check: `python -I -X utf8 build.py /path/to/project/config.json --check`. It should confirm the output matches the current config and has not been hand-edited.
- Open `out/prototype.html` in a browser (double-click) and exercise the requested views: sitemap navigation, row drill-down, lookup dropdowns, option sets, subgrid filtering, BPF stages, dashboard cards and dialogs, plus `rules` warning/disabled button and `uiRules` show/hide/required/readonly/set behavior.
- Optionally run the upstream runtime probe when headless Edge is available, for example `python -I -X utf8 tools/run_probe.py examples/客户关系/out/prototype.html examples/客户关系/probe.js`.
- Report what was verified (build, `--check`, browser review) and what was not.

## Examples

```text
User request: Prototype a Dynamics 365 sales workspace with an active-accounts list, an account form that has a contacts subgrid and a three-stage customer lifecycle BPF, and a dashboard with customer count and geography distribution cards.
Inputs: EntityFields.xlsx (sheets Account, Contacts) and config.json written per references/config.md.
Expected result: python -I -X utf8 build.py config.json exits 0 and writes out/prototype.html plus out/d365-fluent-ui-lite.css; the sitemap shows the dashboard, accounts and contacts; opening an account shows the BPF with the completed stage read-only and the subgrid filtered to that account's contacts.
```

A complete, compact config, the field-table rows it relies on and the expected build output are in [references/example.md](references/example.md). The upstream checkout also ships a larger worked example — 7 entities / 15 views with BPF, all six dashboard card types, dialogs, subgrids, QVF, timeline, `rules` and `uiRules` — buildable with:

```bash
python -I -X utf8 build.py examples/客户关系/项目配置.json
```

## Limitations

- **Documentation-only bundle.** The renderer, stylesheet, browser runtime and validator are not vendored here; they execute only from the pinned upstream checkout. Upgrading the commit requires a fresh review.
- **Simplified Chinese UI chrome at the pinned commit.** Standard chrome labels (global header and sitemap items, command bar buttons, grid action links and status bar) are Simplified Chinese, and the upstream convention is a single-language, all-Chinese UI. Field display names, section titles and sample data come from your field table and config, so an English prototype would mix with the fixed Chinese chrome. Use Chinese display names and sample data to stay consistent with the pinned renderer.
- **Prototype only.** It does not connect to Dataverse or any D365 environment, does not export solutions or FormXML, does not create or modify records, and does not replace real D365 business rules, plugins, Power Automate flows or security roles.
- **Field table must be `.xlsx`** (not CSV). The zero-dependency reader handles plain cell values only — no formulas, styles or date serial conversion.
- **Constrained by design.** Standard command bar buttons, single-card form layout, required asterisks, read-only controls, BPF checkmarks, dashboard geometry and table/status bar formats are generated by the renderer; custom CSS, inline styles, dynamic DOM (`createElement`, `innerHTML`), client-side export and `MutationObserver` are rejected by assertions.
- **`rules` are evaluated once at build time** against `form.record` (Warning Bar and disabled custom buttons). Runtime recomputation is limited to `uiRules` (visibility, required, readonly and literal assignment) and the standard `D365.*` form API; arbitrary JavaScript calculations are not supported.
- **Not pixel-identical to D365** and not affiliated with or endorsed by Microsoft. The stylesheet is a Fluent-UI-lite approximation using original SVG icons, not Microsoft assets.
- **Upstream is a single-author MIT project.** The commit pin is reproducible, not a security guarantee; review the checkout before running it.

## Safety and side effects

- Declared `risk: critical`: the workflow reads local files, clones one public GitHub repository into a temporary directory, and runs a local Python renderer that writes `out/prototype.html` and `out/d365-fluent-ui-lite.css` inside the chosen project directory. No accounts, API keys, MCP connectors or credentials are required.
- Network access happens only for `git clone`. The renderer has no network code and the generated HTML is offline static HTML/CSS. Confirm with the user before downloading if policy requires it.
- Do not clone or copy the checkout into an active `~/.claude/skills`, plugin, hook or agent-configuration directory. Keep it in a temporary review directory and inspect it first.
- Do not put real personal data, credentials or confidential business data into configs, field tables or sample rows; use synthetic or redacted values. Generated files are plain text and may be shared according to the user's data policy.
- Running the optional upstream probe (`tools/run_probe.py`) launches a local headless Microsoft Edge process against the generated HTML; skip it unless the user wants it.
- Prototype buttons and dialogs only show placeholder messages (`alert`) and change nothing outside the page. No state-changing external calls occur.
- No affiliation with Microsoft; Dynamics 365 is a Microsoft trademark.

## Sources and related skills

- Upstream repository (pinned commit): [`jinhylu/d365-prototype-skill@b576adc`](https://github.com/jinhylu/d365-prototype-skill/tree/b576adc04922eb12488e1db2a5fa21b40f515d79) — MIT License, Copyright (c) 2026 jinhylu; the license text is retained in [LICENSE](LICENSE).
- Config reference (this bundle): [references/config.md](references/config.md).
- Representative example (this bundle): [references/example.md](references/example.md).
- Bundled upstream example in the pinned checkout: `examples/客户关系/` (Chinese UI text; 7 entities / 15 views, 328-line config, 100-assertion browser probe).
- Proposal discussion: [`sickn33/agentic-awesome-skills#3519`](https://github.com/sickn33/agentic-awesome-skills/discussions/3519).
- Related catalog skills: `prototype` (throwaway logic/UI prototypes), `emil-ui-prototype` (toggleable UI variants), `ui-ux-designer` (generic wireframes and design systems). None targets Dynamics 365 model-driven app conventions.
