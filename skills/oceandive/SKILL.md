---
name: oceandive
description: "Open-source Skydive alternative for macOS and Windows with Gemini Live multimodal voice-and-screen streaming, zero-key subscription reuse inside Antigravity Desktop and DSH Desktop, capture-excluded floating HUD, Guide annotations, semantic Accessibility/UIA targeting, and a hard local safety gate."
category: development
risk: critical
source: https://github.com/Kirakila7/dsh-oceandive/blob/a429be0adc78130c6ec9a00fe642d4a3aaf47d30/skills/oceandive/SKILL.md
source_repo: Kirakila7/dsh-oceandive
source_type: community
license: MIT
license_source: https://github.com/Kirakila7/dsh-oceandive/blob/a429be0adc78130c6ec9a00fe642d4a3aaf47d30/LICENSE
date_added: "2026-12-17"
author: Kirakila7
tags: [oceandive, skydive-alternative, gemini-live, computer-use, mcp-server, macos, windows, desktop-automation]
---

# OceanDive Live

## Overview

OceanDive (`Kirakila7/dsh-oceandive`) is a zero-npm-dependency open-source desktop AI companion for **macOS 14+** and **Windows 10/11**. It ships as a dual-host bundle (native **Antigravity Desktop** plugin with stdio MCP server + native **DeepSeek Harness / DSH** bundle) so users can reuse their existing desktop subscriptions with **zero separate API keys**, and optionally connects directly to the **Gemini Live** WebSocket API (`gemini-2.5-flash-native-audio-latest` / `gemini-4-live`) for full-duplex speech-to-speech and ≤1 FPS change-gated screen streaming.

## When to Use

- The user wants to diagnose macOS Accessibility / Screen Recording or Windows UI Automation readiness for desktop workflows.
- The user wants on-screen **Guide** annotations (click-through, capture-excluded circles, arrows, numbered steps, labels) without clicking anything.
- The user wants a **Dry-run** or **Demo** preview showing where actions would click before enabling live input.
- The user explicitly asks to perform supervised semantic desktop actions (`click @"Search"`, `type "..."`, `press cmd+t`, `open "Safari"`) protected by a hard local Safety Gate.
- Do **not** use for unattended background clicking, bypassing OS permission dialogs, reading passwords/credentials, or executing destructive operations without local human confirmation.

## Prerequisites

- **Runtime**: Node.js >= 22 (uses built-in `WebSocket` and zero external npm dependencies).
  - **macOS 14+**: Apple Command Line Tools (`swiftc`) compiles the single-file native Swift HUD & `AXUIElement` helper locally on first run.
  - **Windows 10/11**: Built-in Windows PowerShell + .NET UI Automation (`UIAutomationClient`) + Win32 `WDA_EXCLUDEFROMCAPTURE` HUD (zero compilation).
- **Approved pinned revision**: Ask the user for explicit approval before installing from the immutable 40-character commit SHA `a429be0adc78130c6ec9a00fe642d4a3aaf47d30` (`https://github.com/Kirakila7/dsh-oceandive/tree/a429be0adc78130c6ec9a00fe642d4a3aaf47d30`):

```bash
git clone https://github.com/Kirakila7/dsh-oceandive.git ~/.oceandive/app
git -C ~/.oceandive/app checkout a429be0adc78130c6ec9a00fe642d4a3aaf47d30
node ~/.oceandive/app/bin/oceandive.js enable antigravity
```

- **Credentials / Subscriptions**:
  - **Zero-Key Subscription Reuse**: Inside Antigravity Desktop (`~/.gemini/config/plugins/oceandive`) or DSH Desktop, the host's signed-in model drives OceanDive's MCP/CUA tools directly with no separate API key.
  - **Optional Gemini Live**: Set `GEMINI_API_KEY` only when running standalone full-duplex voice+video sessions via `oceandive studio`.

## How It Works

### 1. Run Diagnostics First (Read-Only)

Call `oceandive_doctor` (or `node ~/.oceandive/app/bin/oceandive.js doctor --json`):

```json
{
  "ok": true,
  "version": "1.0.1",
  "readyForDemo": true,
  "readyForSubscriptionReuse": true,
  "mode": "dry-run",
  "host": {
    "platform": "darwin",
    "accessibility": true,
    "screenRecording": true
  }
}
```

If macOS Accessibility or Screen Recording is not granted, report the exact System Settings paths and stay in `demo` / `guide` / `dry-run` mode until the user enables them.

### 2. Start in a Safe Non-Clicking Mode (`dry-run`, `guide`, or `demo`)

Call `oceandive_live_start` with `mode: "dry-run"` or `mode: "guide"` (default):
- **`dry-run`**: Highlights target bounds on the capture-excluded HUD without dispatching OS input.
- **`guide`**: Draws click-through circles, arrows, step badges, and answer cards; refuses `oceandive_act` calls.
- **`demo`**: Zero-key, zero-account showcase of HUD annotations, dry-run previews, and safety prompts.

### 3. Semantic Inspection & Action Execution

- Inspect the frontmost app via `oceandive_screen_inspect` or `oceandive_find` (`target: "Search"`). Secure password fields (`AXSecureTextField` on macOS, `IsPassword` on Windows) are automatically redacted (`[REDACTED]`).
- Annotate without clicking via `oceandive_draw`:
  - `step 1 @"Compose" "Click here to draft"`
  - `circle @"Search" 30`
  - `answer "Click Settings -> Privacy & Security."`
- Switch to `mode: "drive"` via `oceandive_mode` **only** when the user explicitly requests live desktop clicks or typing, then invoke `oceandive_act` with semantic targets (`click @"Search"`, `type "hello"`, `press cmd+t`).

### 4. Concrete Dry-Run Example

```text
1. Tool call: oceandive_doctor {}
   -> reports macOS / Windows readiness, active mode ("dry-run"), and zero-key host status.
2. Tool call: oceandive_mode { "mode": "dry-run" }
   -> confirms non-clicking preview mode.
3. Tool call: oceandive_act { "lines": ["click @\"Search\"", "type \"release notes\""] }
   -> resolves @"Search" via Accessibility/UIA, draws a preview highlight circle on the HUD,
      returns { "ok": true, "mode": "dry-run", "results": [{ "dryRun": true, ... }] }
      with zero OS mouse/keyboard input dispatched.
4. Tool call: oceandive_act { "lines": ["type \"rm -rf /tmp/demo\""] }
   -> blocked immediately by the hard local Safety Gate ({ "blocked": true, "category": "dangerous-shell" }).
```

## Safety & Operational Boundaries

- **Hard Local Safety Gate**: Destructive targets (`send`, `submit`, `delete`, `pay`, `publish`, `uninstall`), credential/password fields, destructive shortcuts (`cmd+q`, `alt+f4`), and dangerous shell commands (recursive deletion, privilege escalation, piped remote shell scripts) are blocked or paused locally behind a desktop `Confirm / Cancel` prompt that neither the LLM nor MCP callers can approve or bypass.
- **Physical User Priority**: Moving the physical mouse pauses execution (`user_interrupt`); pressing `Esc` twice halts immediately (`emergency_stop`).
- **Capture-Excluded Overlays**: Floating HUD and annotation windows set `sharingType = .none` (macOS) and `WDA_EXCLUDEFROMCAPTURE` (Windows) so overlays never appear in screenshots.
- **Local-First & Zero Telemetry**: Localhost Studio binds strictly to `127.0.0.1`; zero analytics or third-party proxy relays. Local writes are limited to compiled helper caches under `~/.oceandive/` (or `${PLUGIN_DATA}`).

## Limitations

- **OS Permissions Required**: Live desktop inspection and clicking on macOS require granting Accessibility and Screen Recording permissions in System Settings; elevated Windows Administrator windows require matching privileges, and DSH built-in Computer Use skips UWP apps for simulated input.
- **Linux Support**: Native floating HUD and Accessibility/UIA helpers target macOS 14+ and Windows 10/11; Linux currently runs in Studio and Dry-run modes only.
- **Turn-Based vs. Full-Duplex Scope**: Inside DSH's composer dock (`index.js` + `client.js`), OceanDive operates as a supervised turn-based Computer Use workflow (`^0.3.0-rc.2`). Full-duplex continuous audio + 1 FPS video streaming requires standalone Gemini Live mode with a `GEMINI_API_KEY`.
- **Accessibility Tree Coverage**: Canvas-only apps or games that expose sparse Accessibility/UIA metadata may not resolve by semantic label and fall back to manual coordinates or Guide mode.
