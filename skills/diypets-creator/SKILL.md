---
name: diypets-creator
description: "Create, rig and animate SVG desktop mascots through the DIYPets MCP server; use when a user wants a custom desktop pet."
category: creative
risk: critical
source: https://github.com/smresponsibilities/diypets/tree/00b80004543b8318ae5323eac0612d42e07f9252/skills/diypets-creator
source_repo: smresponsibilities/diypets
source_type: community
license: MIT
license_source: https://github.com/smresponsibilities/diypets/blob/00b80004543b8318ae5323eac0612d42e07f9252/LICENSE
date_added: "2026-12-20"
author: smresponsibilities
tags: [desktop-pet, svg, mcp, mascot]
---

# DIYPets Creator

## Overview

DIYPets is a native Rust desktop mascot engine for Windows, macOS and Linux. This skill creates a custom desktop pet from an inline SVG or a local SVG path, auto-rigs its named parts (body, legs, face, tail and similar groups), spawns it on the desktop, and controls it through the DIYPets MCP server. The output is a visible, animated pet plus the pet name needed for later control calls.

## When to Use

- Use when a user asks for a custom desktop pet or mascot drawn as SVG.
- Use when a pet should react to coding or agent lifecycle events.
- Use when managing a herd of existing DIYPets on the desktop.
- Use a general image-generation skill instead when the user only wants a static image, not a desktop pet.

## Prerequisites

- The native `diypets` binary must be installed. Install with one of:
  - Windows: `winget install --id smresponsibilities.diypets --exact --source winget`
  - Windows with Scoop: `scoop bucket add diypets https://github.com/smresponsibilities/diypets-bucket` then `scoop install diypets`
  - macOS or Linux with Homebrew: `brew install smresponsibilities/diypets/diypets`
  - From source: `cargo install diypets --locked`
- The MCP server runs locally over stdio: command `diypets`, args `["mcp"]`. No account or API key is required.
- Visible pets and reactions require the DIYPets desktop app to be running. The headless stdio bridge can initialise and list tools without a display.
- Installing the binary downloads a package from the chosen package manager; creating and spawning a pet changes local desktop state. Ask before installing software on the user's machine.

## How It Works

### 1. Establish the inputs

Confirm the `diypets` binary is installed (`diypets --version`). If it is missing, give the user the install command for their platform and stop until they approve installing it. Configure the MCP server in the agent client:

```json
{
  "mcpServers": {
    "diypets": {
      "command": "diypets",
      "args": ["mcp"]
    }
  }
}
```

Call `list_herd` first so an existing pet with the same name is not duplicated.

### 2. Perform the task

The MCP server exposes eight tools: `launch_app`, `create_pet_from_svg`, `spawn_pet`, `react_pet`, `say`, `drop_ball`, `set_follow_cursor` and `list_herd`. Use `launch_app` first when the desktop app is not already running.

Design the pet as SVG with named groups for riggable parts, for example `id="body"`, `id="leg-front"`, `id="face"` and `id="tail"`. Call `create_pet_from_svg` with the SVG content or path and a pet name; DIYPets auto-rigs the named parts. Then call `spawn_pet` to place the pet on the desktop, and use `react_pet`, `say`, `drop_ball` and `set_follow_cursor` to control it.

### 3. Verify the result

Call `list_herd` and confirm the new pet is present. Report the pet name and whether the desktop app is running. If only the headless bridge responded, say the pet was created but not confirmed visible; do not claim a reaction was seen on screen.

## Examples

```text
User request: Make me a small orange cat desktop pet.
Inputs: diypets binary installed, MCP server configured, desktop app running.
Expected result: create_pet_from_svg is called with a cat SVG whose body, leg, face and tail groups are named, spawn_pet places it on the desktop, and list_herd shows the new pet. This is an illustrative example, not a measured test.
```

A second use: when a build passes, call `react_pet` with a celebratory reaction and `say` with a short message such as "Build passed".

## Limitations

- Visible pets require the desktop app running on Windows, macOS or Linux; the headless bridge alone cannot show a pet.
- Auto-rigging depends on named SVG groups; unnamed or raster-only artwork may not animate as expected.
- The skill cannot install the native binary without the user's approval, and package availability depends on the chosen package manager.
- Do not infer that a pet is visible from a successful MCP response alone.

## Safety and side effects

All MCP communication is local stdio to the `diypets` binary; no data is sent to a third-party service and no account is needed. Creating, spawning and controlling pets changes local desktop state, and installing the binary downloads software from winget, Scoop, Homebrew or crates.io depending on the route chosen. Keep any user artwork local unless the user asks to share it. There are no secrets involved; do not put credentials in pet names, speech text or tracked files.

## Sources and related skills

- Adapted from https://github.com/smresponsibilities/diypets/tree/00b80004543b8318ae5323eac0612d42e07f9252/skills/diypets-creator (rewritten to this repository's structure; upstream install and MCP tool claims checked against its README)
- Upstream repository: https://github.com/smresponsibilities/diypets (MIT, license retained in the `LICENSE` file beside this skill)
- Related: general SVG or image-generation skills produce artwork; this skill is specifically for turning SVG artwork into a rigged, controllable desktop pet through MCP.
