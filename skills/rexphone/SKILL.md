---
name: rexphone
description: "Open, view, screenshot, focus, and close live Android, iPhone, Emulator, Simulator, and Lusor Cloud phone panes inside Superlogical Rex on macOS with the rexphone CLI."
category: automation
risk: critical
source: https://github.com/lusor-ai/rexphone/tree/deb0cecfbc591968aa73d93a28fb3dba0a3d9408/skills/rexphone
source_repo: lusor-ai/rexphone
source_type: official
license: MIT
license_source: https://github.com/lusor-ai/rexphone/blob/deb0cecfbc591968aa73d93a28fb3dba0a3d9408/LICENSE
date_added: "2026-12-19"
author: lusor-ai
tags: [macos, rex, android, iphone, simulator, emulator, mobile]
---

# RexPhone

## Overview

RexPhone opens and manages live Android and iOS phone panes inside Superlogical Rex on macOS. Use the `rexphone` CLI to discover phones, open or reuse a side pane, focus it, save a screenshot, and close panes. It supports local Android phones and emulators, local iPhones and Simulators through the Lusor iOS runner, paired remote phones, and Lusor Cloud Phones.

It differs from `lusor-phone`, which calls the hosted Lusor MCP server to read app screens and drive a phone remotely. RexPhone manages the local Rex pane UI. It does not tap or type on the phone by itself.

## When to Use

- You are running inside a Rex terminal on macOS and need to show or inspect a phone screen beside the session.
- The user asks to open a phone pane, list open phone panes, focus a pane, take a screenshot of a pane, or close a pane.
- You need to display a Lusor Cloud run's `liveViewUrl` inside a reusable Rex pane while working.
- Use `lusor-phone` instead when the task is to read app data through Lusor MCP tools, run a phone agent task, or perform taps and typing on a remote phone.
- Use `appium-skill` for Appium test scripts, `android-cli` for ADB operations, and `mobilebox-cloud-phones` for creating and deleting cloud phones.

## Prerequisites

- macOS with Xcode Command Line Tools (`xcode-select --install`) and [Superlogical Rex](https://www.superlogical.com/rex) installed, with the `rex` CLI available.
- Node.js 22 or later and `jq`.
- RexPhone installed by running `./install.sh` from a clone of `https://github.com/lusor-ai/rexphone` checked out at `deb0cecfbc591968aa73d93a28fb3dba0a3d9408`. Show the user that clone-and-install step first and wait for explicit approval: the installer downloads dependencies, builds and signs `RexPhone.app`, links the `rexphone` CLI, and wires the Rex Lua module.
- Optional: Android `adb` for local Android phones and emulators; `ffmpeg` for H.264 playback; `iproxy` for USB iPhones; the separate Lusor iOS runner for local iPhones and Simulators.
- Paired remote phones and Lusor Cloud Phones need a `LUSOR_API_KEY` or a direct session `liveViewUrl`. Cloud connections send requests to `lusor.ai` and can consume credits. Local Android and local iPhone panes do not require a Lusor account or API key.
- Opening, splitting, focusing, and closing panes changes the Rex workspace. Screenshots write PNG files to disk. Run `rexphone doctor --json` if the installation or tools are uncertain.

## How It Works

### 1. Detect Rex and confirm the target

Inside a Rex session, check that the block variable exists before opening a pane:

```bash
[ -n "${REX_BLOCK:-}" ]
```

Rex 1.0.2 and later does not export `REX_SESSION`; do not rely on `REX_SESSION` to detect a Rex session or target it.

Run `rexphone devices --json` to list phones. For local work, use `--local-only` so an unavailable local phone never silently resolves to a Lusor Cloud phone:

```bash
rexphone devices --local-only --json
```

### 2. Follow the agent conventions

- **Keep terminal focus.** Always pass `--focus=false` or `--no-focus` when opening a pane from an agent, so keyboard focus stays in the terminal.
- **Reuse one side pane.** Pass `--reuse` to reuse a pane for the same device key, or `--reuse=<key>` (for example `--reuse=agent`) to update one named slot instead of spawning duplicate panes.
- **Stay local for local tasks.** Pass `--local-only` to `rexphone devices` and `rexphone open` when working with local phones.
- **Inspect screens with screenshots.** Run `rexphone screenshot /tmp/phone.png`, or pass `-b <blockId>`, to save a PNG and view it directly.
- **Watch cloud runs by URL.** Pass `--url <liveViewUrl> --reuse=<key> --focus=false` to display or update a Lusor Cloud Live View inside a reusable pane.

### 3. Open or reuse a phone pane

```bash
rexphone open [flags]
```

| Flag | Purpose |
|---|---|
| `--device KEY\|ID`, `-d` | Phone key (`adb:<serial>`, `wda:<url>`, or `cloud:<id>`), serial, UDID, Lusor device ID, or unique name. |
| `--wda-url URL` | Local iPhone runner URL over USB `iproxy`, an isolated tunnel, or Simulator. |
| `--url URL` | Lusor Cloud `liveViewUrl` or web viewer URL. |
| `--local-only` | Match only local Android or iPhone devices and skip Lusor Cloud. |
| `--reuse[=KEY]` | Reuse an existing pane matching `KEY`, or the resolved device key when `KEY` is omitted. |
| `--split=right\|left\|above\|below` | Split direction relative to the anchor block. Default is `right`. |
| `--ratio PCT` | Split percentage from `1` to `99`. Default is `35`. |
| `--tab` | Open the phone in a new Rex tab instead of a split. |
| `--title TEXT` | Override the pane title. |
| `--focus=true\|false`, `--no-focus` | Control whether Rex focuses the phone pane. Default is `true`; agents should pass `--focus=false`. |
| `-b`, `--block BLOCK` | Anchor block ID for splits. Default is `REX_BLOCK`. |
| `-s`, `--session SESSION` | Target Rex session ID. Pass it explicitly; Rex does not export `REX_SESSION` to child processes. |
| `--json` | Output pane metadata as JSON (`blockId`, `reuseKey`, `title`, `url`, `visible`). |

### 4. List, focus, screenshot, and close panes

```bash
rexphone ls [--json]
rexphone focus [-b BLOCK] [--json]
rexphone screenshot [-b BLOCK] [PATH.png] [--json]
rexphone close [-b BLOCK] [--json]
```

- `ls` (alias `list`) lists open phone panes managed by `RexPhone.app`.
- `focus` brings an open phone pane to the front.
- `screenshot` (alias `shot`) writes a PNG of the pane and prints the saved path. Omit `PATH.png` to save to the default temporary path.
- `close` closes the pane and its Rex block. `-b` accepts a full `blockId`, a `blockId` suffix, or a `reuseKey`. Omit `-b` to close the first open pane. To close every open pane, iterate the block IDs from `rexphone ls --json`:

```bash
rexphone ls --json | jq -r '.panes[].blockId' | while IFS= read -r id; do rexphone close -b "$id"; done
```

### 5. Verify the result

- After `open`, confirm the pane appears with `rexphone ls --json` and check the returned `blockId` and `visible` fields.
- After `screenshot`, verify the printed PNG path exists and opens before reporting the screen contents.
- After `close`, confirm the block ID no longer appears in `rexphone ls --json`.
- If the command fails, run `rexphone doctor --json` and report the failing check instead of claiming the pane opened.

## Examples

User request: "Show the connected Android emulator beside this Rex session without taking focus."

Inputs: a running Android emulator, a Rex session with `REX_BLOCK` set, and RexPhone installed.

```bash
rexphone devices --local-only --json
rexphone open --local-only --reuse --focus=false --json
rexphone screenshot /tmp/phone.png
```

Expected result: `rexphone open` prints pane metadata with a `blockId`, the pane appears beside the current terminal while focus stays in the terminal, and `/tmp/phone.png` contains the captured pane.

User request: "Watch this Lusor Cloud live view while the run continues."

```bash
rexphone open --url "<liveViewUrl>" --reuse=agent --title "Cloud Run" --focus=false
```

Expected result: one reusable pane named `Cloud Run` shows the live view and updates in place when rerun with the same `--reuse=agent`.

These examples are illustrative commands, not a measured test of a specific host.

## Limitations

- Works on macOS only; Linux and Windows hosts are not supported.
- Requires Superlogical Rex and the `rex` CLI. Opening a pane outside a Rex session requires an explicit anchor block with `-b`.
- Local iPhones and Simulators need the separate Lusor iOS runner. This skill does not install it, and stock WebDriverAgent is not compatible.
- RexPhone only manages the pane, screenshots, and local/cloud connections listed above. It does not provide taps, typing, app scraping, or agent tasks; use `lusor-phone` or the device tools for those.
- Lusor Cloud and paired remote phones need a valid `LUSOR_API_KEY` or `liveViewUrl`. Without a key, use `--local-only`.
- Raw shared Wi-Fi LAN binds to the iPhone runner are refused because the runner has no viewer auth.
- Screenshots capture the RexPhone pane window, not an arbitrary full-resolution device framebuffer.

## Safety and side effects

- `risk: critical`: commands open, split, focus, and close Rex panes and write screenshot PNG files. Agents must pass `--focus=false` to avoid stealing keyboard focus.
- Do not print, echo, or commit `LUSOR_API_KEY` or any live viewer URL containing credentials. Keep secrets in the shell environment.
- Cloud commands send requests to `lusor.ai` and may spend credits. Local phone commands do not use Lusor Cloud unless the `--local-only` guard is dropped.
- Use `--reuse` to avoid leaving duplicate panes behind. Close panes you opened when finished unless the user wants them kept.
- Treat screenshots and phone screens as private user data. Do not upload them elsewhere without the user's consent.

## Sources and related skills

- Upstream skill: `skills/rexphone/SKILL.md` in [lusor-ai/rexphone](https://github.com/lusor-ai/rexphone), pinned at commit `deb0cecfbc591968aa73d93a28fb3dba0a3d9408`.
- Installation and connection details: [rexphone README](https://github.com/lusor-ai/rexphone/blob/deb0cecfbc591968aa73d93a28fb3dba0a3d9408/README.md).
- Related skills: `lusor-phone` for Lusor MCP phone tools and agent tasks; `appium-skill` for Appium test scripts; `android-cli` for ADB operations; `mobilebox-cloud-phones` for creating and deleting cloud phones.
