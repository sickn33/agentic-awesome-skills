---
name: blenderapi-cycles-render
description: "Render a Blender .blend scene with Cycles on a remote GPU through the BlenderAPI MCP server, with a quote and hard spend cap approved before any charge."
category: media
risk: critical
source: self
source_type: self
date_added: "2026-12-18"
author: BlenderAPI
tags: [blender, cycles, rendering, gpu, mcp]
tools: [claude, codex, cursor, gemini]
plugin:
  setup:
    type: manual
    summary: "Requires an existing BlenderAPI MCP connection with an API key; the skill never installs it, creates keys or funds the account."
    docs: https://blenderapi.com/mcp
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/6a1a33247b4915ee3dee12beba648536c99e4ea4/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3387. Code and third-party material have separate terms."
---

# BlenderAPI Cycles Render

## Overview

Renders a `.blend` file on cloud NVIDIA GPUs through the BlenderAPI remote MCP server (`https://blenderapi.com/mcp`). The output is a PNG for one frame or a ZIP for a range, with a SHA-256 digest to check it against. Use `blender-rendering` for choosing render settings inside a local Blender; this skill covers sending a finished scene to remote GPUs under a spend cap the user approved.

## When to Use

- The user asks to render a `.blend` file, a frame range or a turntable and has no suitable local GPU or Blender install.
- The user wants a price before committing to a render.
- Use `blender-rendering` or `blender-lighting` instead for changing the scene itself.

## Prerequisites

- An MCP client already connected to `https://blenderapi.com/mcp` with `Authorization: Bearer <key>`. The skill does not create keys.
- Prepaid credit on the account ($5 minimum). Preflight and quotes are free; a render charges the account.
- Network access: the scene file is uploaded to BlenderAPI storage, and the rendered output is downloaded from a signed URL.

## How It Works

### 1. Establish the inputs

Ask for the `.blend` path if it is missing. Call `blenderapi_describe` for supported Blender versions and the deposit status. If there is no deposit, stop and tell the user; `blenderapi_checkout` returns a payment URL only for the user to open. Read `blender_version`, `engine`, resolution, samples and the frame range from the scene; do not guess them.

### 2. Upload and preflight

Hash the exact bytes you will upload, then call `blenderapi_upload_url` with the filename and hex digest and `PUT` the file to the returned URL:

```bash
shasum -a 256 scene.blend   # macOS
sha256sum scene.blend       # Linux
```

Build the spec (`input_manifest_hash` is `sha256:<hex>`; `mode` is `fast` or `batch`, which is 40% cheaper with a 24 h turnaround) and call `blenderapi_preflight`. Fix every reported problem before continuing.

### 3. Quote, confirm, render

Call `blenderapi_estimate`, show the user the quote and the cap in dollars, and wait for an explicit yes. Then call `blenderapi_render` with `confirm: true`, the `quote_id`, `budget_cap` (`{"currency": "USD", "cents": N}`), the same spec and a new `idempotency_key`, so a retry cannot charge twice. Quotes expire after 15 minutes; estimate again rather than reusing an old one.

### 4. Verify the result

Poll `blenderapi_render_status` until the run settles, call `blenderapi_render_result`, download the file and compare its digest with `output_sha256`:

```bash
shasum -a 256 output.png   # macOS
sha256sum output.png       # Linux
```

Report the run ID, the settled charge and the output path. If the digests differ or the run failed, report that and do not present the file as verified.

## Examples

Illustrative, not a measured run:

```text
User request: Render frames 1 to 24 of turntable.blend at 1920x1080 in batch mode.
Inputs: turntable.blend (textures packed), Blender 4.5.9, Cycles, 128 samples.
Expected result: a quote and cap shown for approval, then output.zip with 24 PNGs whose SHA-256 matches output_sha256.
```

## Limitations

- 1 to 60 frames per render, up to 3840x2160 and 4096 samples.
- Uploads over 50 MiB need the multipart upload API.
- Python scripts and drivers do not run on the render workers; bake drivers and simulations first.
- Textures linked from local paths render missing. Pack them (`File > External Data > Pack Resources`) before hashing.

## Safety and side effects

Uploads the user's scene to BlenderAPI storage and charges the account for each confirmed render, up to the approved cap; failed runs settle at $0. Never call `blenderapi_render` without the user's approval of the quoted cap. Keep the API key out of prompts, outputs and tracked files.

## Sources and related skills

- BlenderAPI MCP setup and tool list: https://blenderapi.com/mcp
- Related: `blender-rendering`, `blender-lighting`, `blender-export-pipeline`
