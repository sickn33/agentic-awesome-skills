---
name: editroom-mcp-mac-shorts-workflow
description: "Drive robbietilton/Editroom (MIT native Apple Silicon macOS video editor) from Claude, Claude Code, Codex, or Antigravity via Editroom --mcp to cut 9:16 Shorts, sync beats, isolate voice, caption, and audit -14 LUFS exports locally."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-29"
author: rhinorescuejason-cpu
tags: [editroom, mcp, macos, apple-silicon, video-editing, shorts, ffmpeg, lufs]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/288e8e44623b5c56383e4a6684b326c3e0569d51/LICENSE"
---

# Editroom (MIT) Native Mac MCP Shorts and Beat-Cut Workflow Skill

## Overview

On Apple Silicon Macs (`macOS 14+`), **Editroom** (`robbietilton/Editroom`, MIT native Swift/Metal video editor) ships a built-in stdio MCP server (`Editroom --mcp`) that exposes timeline editing, on-device transcription, beat-synced assembly, voice isolation, word-timed captions, frame spot-checks, and background rendering to coding agents. This skill defines a read-first, reversible agent workflow for driving Editroom over MCP and auditing exported vertical MP4s locally with `ffprobe` and FFmpeg `ebur128`.

## When to Use

- Use on an Apple Silicon Mac (`macOS 14+`) when you want an agent (Claude Desktop, Claude Code, ChatGPT/Codex, or Antigravity) to cut 9:16 Shorts, Reels, or TikToks inside a local native NLE without uploading raw footage to cloud editors.
- Use when you need reversible timeline operations (`history` undo/redo), on-device transcript/moment search, beat-synced rough cuts, and local `-14 LUFS` export verification.
- Do not use on Windows, Linux, or Intel Macs (Editroom is Apple Silicon macOS only), and never overwrite existing `.room` project files or master media without explicit user confirmation.

## Prerequisites and Guardrails (Confirm With User First)

1. **Platform Check:** Confirm Apple Silicon (`arm64`) and `macOS 14+` (on-device Apple Intelligence Magic requires `macOS 26+`; external agent MCP control works via your existing host client without extra API keys):
```bash
uname -m && sw_vers -productVersion && command -v ffmpeg && command -v ffprobe
```
2. **Confirm Installation & Config Edits:** Always ask the user before downloading/installing the DMG from `robbietilton/Editroom` releases or modifying client MCP configs (`claude mcp add`, `~/.codex/config.toml`, `~/.gemini/config/mcp_config.json`, or `.mcpb`).
3. **Read-First Rule:** Never guess asset IDs, clip IDs, or sequence dimensions. Inspect `get_project` and `list_media` before invoking any mutating timeline tool.
4. **Reversible Edits & Non-Destructive Exports:** Every MCP edit is tracked by `history` (`action: "undo"` / `"redo"`). Save a project copy before major restructuring and choose a new output filename rather than overwriting an existing export.

## How It Works

### Step 1: Connect Editroom's Built-In MCP Server (`Editroom --mcp`)

After the user installs the signed DMG from `https://github.com/robbietilton/Editroom/releases/latest` into `/Applications`, open **Settings > Magic** in Editroom and connect the host client:
- **Claude Desktop:** Generates and opens a `.mcpb` extension.
- **Claude Code:** Registers `Editroom --mcp` via `claude mcp add`.
- **ChatGPT / Codex:** Adds `[mcp_servers.editroom]` to `~/.codex/config.toml`.
- **Antigravity:** Adds `editroom` to `~/.gemini/config/mcp_config.json`.

### Step 2: Inspect Project, Import Approved Footage, and Analyze Moments (Read-First)

1. Call `get_project` to inspect sequence dimensions, frame rate, tracks, markers, and existing clips (or `new_project` / `open_project` for a `.room` file).
2. Call `list_media` (or `import_media` on the user's approved folder) to obtain exact `asset_id` values.
3. For talking-head clips, call `get_transcript` (on-device transcription), `analyze_media` (focus/exposure moment scoring), or `search_media` to locate strong segments locally.
4. For vertical Shorts/Reels/TikTok, call `set_sequence` to configure `1080x1920` (`30fps` or matching source frame rate) before placing clips.

### Step 3: Assemble Cut, Beat-Sync, Voice Isolation, Captions, and Frame Spot-Check

1. **Cut & Pacing:** Use `auto_edit` (best moments synced to music beats) or deterministic edits with `add_clip`, `trim_clip`, `split_clip`, `remove_range`, and `set_speed_ramp`.
2. **Framing & Visual Polish:** Use `set_transform` (9:16 subject framing), `set_grade` / `list_looks`, and `set_transition` (`dissolve`, `dip to black`, `wipe`).
3. **Audio & Captions:** Enable voice isolation via `set_effects`, balance levels/fades with `set_audio` / `set_track`, and add word-timed captions with `set_captions` plus opening hook titles via `add_title` / `set_title_style`.
4. **Visual Spot-Check:** Call `get_frame` at opening (`t=0.5s`), midpoint, and caption peak to verify framing and safe-zone clearance before rendering.

### Step 4: Export and Run Read-Only Codec & `-14 LUFS` Audit

1. Call `save_project`, trigger background export (`export`, targeting `-14 LUFS` for vertical platforms), and poll `export_status` until completion.
2. Verify exported stream specs and integrated loudness locally without modifying the file:
```bash
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate \
  -of compact "${EXPORT_PATH:?Set EXPORT_PATH to the actual completed export}"

ffmpeg -hide_banner -i "${EXPORT_PATH:?Set EXPORT_PATH to the actual completed export}" -af "ebur128=peak=true" -f null - 2>&1 | tail -n 18
```
- Confirm `1080x1920`, `yuv420p`, integrated loudness (`I:`) near `-14 LUFS` (`<= -1.0 dBTP`), and captions clear of top `14%`, bottom `24%`, and right `17%` platform UI chrome.

## Examples

Verified Step 4 read-only audit on Apple Silicon (`macOS 26.3.1`, `arm64`, `ffmpeg 9.0.1`) against a synthetic `3.0s` `1080x1920` `30fps` H.264/AAC clip normalized with `loudnorm=I=-14:TP=-1.0:LRA=7`:
1. `ffprobe` reports `codec_name=h264|codec_type=video|width=1080|height=1920|pix_fmt=yuv420p|r_frame_rate=30/1`, `codec_name=aac|codec_type=audio`, `duration=3.000000`.
2. `ffmpeg -af "ebur128=peak=true" -f null -` reports `Integrated loudness: I: -14.0 LUFS`, `True peak: -6.9 dBFS`.

## Limitations

- Strictly requires an Apple Silicon Mac (`macOS 14+`); not supported on Windows, Linux, or Intel Macs.
- Live MCP tool calls (`get_project`, `auto_edit`, `export`) require a local installation of `robbietilton/Editroom` running with MCP enabled.
- Step 4 `ffprobe` and `ffmpeg` commands are strictly read-only verification checks; they do not modify project timelines or re-encode files.

## Safety and Side Effects

- **Explicit user confirmation:** Confirm before installing Editroom or writing client MCP config files.
- **Reversible timeline edits:** All Editroom MCP mutations support `history` undo/redo; original source recordings remain untouched.
- **Read-only post-export QC:** Step 4 uses `-f null -` and reads metadata only.

## Sources and Related Skills

- Upstream MIT skill, pinned at `288e8e44623b5c56383e4a6684b326c3e0569d51`: https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/288e8e44623b5c56383e4a6684b326c3e0569d51/skills/editroom-mcp-mac-shorts-workflow/SKILL.md
- Upstream MIT Mac video editor & MCP server: https://github.com/robbietilton/Editroom
- Skill reference page: https://shortscutai.com/skills/editroom-mcp-mac-shorts-workflow
- Related loudness mastering skill: `ffmpeg-lufs-voiceover-mastering`
