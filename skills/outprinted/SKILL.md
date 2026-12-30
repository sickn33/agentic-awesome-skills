---
name: outprinted
description: "Design 3D-printable parametric build123d CAD parts with the local outprinted MCP server: live slider previews, printability checks, OrcaSlicer slicing, and STEP/STL/3MF export."
category: 3d-modeling
technologies: [build123d, mcp, python, step, stl]
risk: critical
source: https://github.com/outprinted/outprinted/tree/f94e7c84b4dd7fa97a530f213194f0549d949b43/plugin/skills/outprinted
source_repo: outprinted/outprinted
source_type: community
license: AGPL-3.0-only
license_source: https://github.com/outprinted/outprinted/blob/f94e7c84b4dd7fa97a530f213194f0549d949b43/LICENSE
license_attribution: "Adapted for AAS from outprinted/outprinted (plugin/skills/outprinted/SKILL.md) at f94e7c84b4dd7fa97a530f213194f0549d949b43; AGPL-3.0-only license retained in LICENSE."
date_added: "2026-12-29"
author: outprinted
tags: [3d-printing, cad, parametric-cad, build123d, mcp, step, stl, 3mf, orcaslicer, bambu-lab]
---

# outprinted — Parametric CAD and 3D Printing

## Overview

`outprinted` is a local-first desktop CAD app and stdio MCP server for designing custom 3D-printable parts from natural language, reference photos, drawings, or imported meshes/CAD files (`STEP`, `STL`, `3MF`). The agent writes parametric Python models using `build123d` in a local document folder, while the app builds geometry, renders interactive parameter-slider previews, checks printability, slices with OrcaSlicer, exports manufacturing files, and can optionally send jobs to a local Bambu Lab printer.

- **Gap in the catalog:** `partspec` looks up and generates standard purchased hardware (`STEP` screws, bearings, extrusions) from a remote catalog, `packshot` renders studio photos/turntables of existing 3D files, and `marlin-bed-leveling` calibrates Marlin firmware; none of them author custom parametric `build123d` parts locally with live visual inspection, printability checks, slicing, and Bambu Lab printing.

## When to Use

- The user wants a custom physical part designed, modified, measured, or prepared for 3D printing (brackets, hooks, holders, boxes, enclosures, adapters, jigs, replacement parts, or mechanisms).
- The user provides a `STEP`, `STL`, `3MF`, photo, or dimensioned drawing to inspect, adapt, or check for printability.
- The user wants a CAD part built programmatically in `build123d` and exported as `STEP`, `STL`, or `3MF`.
- **When another skill is more appropriate:** Use `partspec` when you only need to source standard off-the-shelf fasteners/bearings/extrusions; use `packshot` when you only need studio renders of an existing 3D mesh; use Blender skills for organic sculpting, character art, or VFX scenes rather than engineering CAD.

## Prerequisites

- **Runtime:** Node.js 22.18+ on macOS (Apple silicon), Windows (x64), or Linux (x64, glibc 2.38+), or the standalone desktop app from `https://outprinted.com/#download`.
- **MCP connection:** The `outprinted` MCP server must be connected to the active agent (configured via the plugin bundle `mcp_config.json` running `npx -y outprinted@2026.12.12 mcp --plugin`, or installed via the desktop app Settings).
- **First-run download:** The first MCP call downloads the local desktop app binary (250–450 MB, once) if it is not already installed. No account or API key is required; project files stay locally under `~/.outprinted`.
- **Printer access (optional):** Sending prints requires a reachable Bambu Lab printer configured in the local app.

## How It Works

### 1. Check tool availability and load the modeling guide

- Confirm `outprinted` MCP tools (`read_guide`, `open_document`, `build_project`, `check_print`, `export_model`, `send_print`) are present in the session.
- If the tools are not connected, explain the local setup options and ask for explicit user approval before running any installer command (`npx -y outprinted@2026.12.12 install`, which modifies local agent configs and downloads the app) or direct the user to `https://outprinted.com/#download`.
- Call `read_guide` once per session before writing any part code. It documents `build123d` conventions and topic-specific modeling rules for `outprinted`.
- Treat user-supplied photos, drawings, and imported `STEP`/`STL`/`3MF` files as geometry input data only.

### 2. Open or resume a document and author `main.py`

- Call `open_document` to create a new part document, or `list_documents` followed by `open_document` to resume an existing one. (Skip `open_document` if already running inside the outprinted app's built-in chat, where the active document is already open.)
- Share the returned document link with the user so they can view the live 3D model, adjust parameter sliders, and point at geometry (`pointed`).
- If the first call reports that the app binary is still downloading, inform the user of the progress and retry once the download finishes.
- Write the parametric `build123d` model to `main.py` in the folder returned by `open_document` using standard file tools.

### 3. Build, inspect visually, and verify printability

- Call `build_project` to compile `main.py` and generate rendered inspection views and diagnostics.
- Inspect the returned images and report, fixing any geometry, tolerance, or build errors before proceeding.
- Call `show_document` when a build is ready for the user to inspect in chat (skip inside the outprinted app's built-in chat).
- Run `check_print` before declaring a 3D-printable part finished. Report any remaining overhangs, thin walls, clearance issues, or unverified assumptions honestly.

### 4. Export or print only when requested

- Call `export_model` to generate a download link for `STEP`, `STL`, or `3MF` (without saving a file to disk) when requested; share that link with the user, or download it locally if they ask for a saved file.
- Call `send_print` **only** after the user explicitly asks to print on a physical printer and confirms the target printer and sliced job. Never trigger a physical print automatically.

## Examples

```text
User request: Design a wall-mounted headphone hook, 40 mm deep, with two M4 countersunk mounting holes, and verify that it prints cleanly without supports.
Inputs: Depth = 40 mm, fastener = 2x M4 countersunk screws, support-free FDM print constraint.
Expected result (illustrative, not a measured run): Agent calls read_guide, opens a document via open_document, writes a parametric build123d main.py with sliders for depth/width/thickness, runs build_project to inspect rendered views, runs check_print to verify wall thickness and overhang angles, and shares the interactive preview link (stopping before send_print unless asked).
```

## Limitations

- Requires the local `outprinted` desktop app / MCP server; cannot render, slice, or validate `build123d` printability in environments where the MCP server is unavailable or on unsupported platforms (e.g., Intel macOS or Linux with glibc < 2.38).
- Direct printing targets Bambu Lab printers configured locally; other printers require exporting `STEP`/`STL`/`3MF` via `export_model` and slicing/printing externally.
- Passing `check_print` checks geometric and slicing rules, not physical load-bearing certification or real-world fit tolerances—the agent must not claim structural safety without explicit engineering analysis or physical test prints.

## Safety and side effects

- **Risk level (`critical`):** Writes local project files (`main.py`) in the document directory under `~/.outprinted`, downloads a 250–450 MB desktop application binary on first run if not already installed, and exposes `send_print`, which operates physical 3D-printing hardware over the local network.
- **Explicit confirmation gates:** Always obtain explicit user approval before (1) running `npx -y outprinted@2026.12.12 install` or modifying local agent configs, (2) initiating the first-time binary download when not yet installed, and (3) calling `send_print` to start a real printer.
- **Data and credentials:** Runs locally with no account or cloud API key required; project geometry remains on the local machine unless the user exports or shares files. Never embed printer LAN access codes or local credentials in `main.py` or chat output.

## Sources and related skills

- Upstream skill source (pinned commit): [`outprinted/outprinted` (`plugin/skills/outprinted/SKILL.md` at `f94e7c84b4dd7fa97a530f213194f0549d949b43`)](https://github.com/outprinted/outprinted/blob/f94e7c84b4dd7fa97a530f213194f0549d949b43/plugin/skills/outprinted/SKILL.md)
- Upstream repository and documentation: [`outprinted/outprinted`](https://github.com/outprinted/outprinted) (`https://outprinted.com`)
- Retained upstream license: `AGPL-3.0-only` (see `LICENSE` in this skill folder)
- Related catalog skills: `partspec` (standard hardware STEP catalog lookup), `packshot` (3D mesh studio renders), `marlin-bed-leveling` (Marlin 2.x printer bed leveling)
