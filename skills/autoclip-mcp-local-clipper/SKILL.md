---
name: autoclip-mcp-local-clipper
description: "Connect Claude Code, Cursor, Codex, or Antigravity to zhouxiaoka/autoclip (MIT) via uvx autoclip-mcp to clip podcasts, YouTube links, and OBS streams locally with style templates and -14 LUFS QC."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-28"
author: rhinorescuejason-cpu
tags: [autoclip, mcp, video-clipping, shorts, podcasts, obs, ffmpeg, lufs]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/257b1a9d2fcdf2fad17b0cc86cce0fe52a2044b5/LICENSE"
---

# AutoClip (MIT) Local-First Video Clipping and MCP Server Skill

## Overview

When turning long podcasts, interviews, courses, YouTube/Bilibili URLs, or OBS gaming recordings into vertical Shorts, Reels, or TikToks locally, **AutoClip** (`zhouxiaoka/autoclip`, MIT) exposes a local stdio MCP server (`uvx autoclip-mcp`, Official MCP Registry `io.github.zhouxiaoka/autoclip-mcp`). This skill provides a read-first, non-destructive agent workflow for configuring `autoclip-mcp`, discovering templates and recordings, polling asynchronous clipping jobs safely, and auditing exported MP4 files with `ffprobe` and FFmpeg `ebur128` loudness measurement.

## When to Use

- Use when an agent needs to clip long local recordings (OBS captures, podcasts, interviews) or authorized URLs into vertical clips on local hardware via `uvx autoclip-mcp`.
- Use when you want zero-API-key planning (`clip_zero_api_key` prompt flow: `prepare_media` -> host agent plans clips -> `render_from_plan`) or template-driven clipping (`editorial`, `street`, `news`, `cinema`, `classic`).
- Do not use this skill to overwrite or delete original source recordings, or to clip copyrighted footage without permission.

## Prerequisites and Guardrails (Confirm With User First)

1. **Local Environment Check:** Verify Python `3.10+`, `uvx`, `ffmpeg`, and `ffprobe` on `PATH` before registering or launching `autoclip-mcp`:
```bash
python3 --version && command -v uvx && command -v ffmpeg && command -v ffprobe
```
2. **Hardware Reality:** Local transcription and FFmpeg rendering perform best on Apple Silicon Macs or NVIDIA CUDA GPUs. Warn users on CPU-only laptops before queuing multi-hour recordings.
3. **API Keys vs Zero-API-Key Mode:** AutoClip's `.mcp.json` forwards optional `AUTOCLIP_API_KEY` (or local Ollama/LM Studio models). When the user wants zero external API keys, use AutoClip's `clip_zero_api_key` flow (`prepare_media` -> host agent plans clips -> `render_from_plan`).
4. **Confirm Config Edits:** Always ask the user before modifying `mcp.json`, Claude Code MCP registrations, or running `uvx autoclip-mcp` (which downloads the package from PyPI if not cached).
5. **Rights and Non-Destructive Rule:** Only clip local files or URLs the user owns or has explicit permission to repurpose; never delete or overwrite source recordings.

## How It Works

### Step 1: Register AutoClip's Local MCP Server (`uvx autoclip-mcp`)

After confirming with the user, register the stdio MCP server in the host client:

- **Claude Code:**
```bash
claude mcp add autoclip -- uvx autoclip-mcp
```
- **Cursor / Windsurf / Codex / Antigravity (`mcp.json`):**
```json
{
  "mcpServers": {
    "autoclip": {
      "command": "uvx",
      "args": ["autoclip-mcp"]
    }
  }
}
```

### Step 2: Read-First Discovery (`get_version`, `list_styles`, `list_recordings`)

Before launching any render job, run read-only MCP calls:
1. Call `get_version` to confirm `autoclip-mcp` responds cleanly.
2. Call `list_styles` to inspect installed packaging templates (`editorial`, `street`, `news`, `cinema`, `classic`, plus custom templates).
3. For local OBS or screen captures, call `list_recordings` (`directory`, `limit`, `since_hours`) to locate exact absolute paths sorted newest-first—never guess filenames.

### Step 3: Launch Asynchronous Clipping Job and Poll Safely

Trigger clipping with `start_quick_output` (or AutoClip's documented recipes: `clip_podcast_to_shorts`, `clip_obs_gaming_highlights`, `clip_zero_api_key`, `clone_viral_style`, `batch_repurpose_folder`):

```json
{
  "source": "/absolute/path/to/recording.mp4",
  "platforms": ["youtube_shorts"],
  "goal": "highlight",
  "max_clips": 5,
  "portrait_layout": "crop",
  "template": "editorial",
  "instruction": "Extract standalone 30-55s insights with clear opening hooks"
}
```

- Supported `platforms` IDs in upstream docs: `tiktok`, `youtube_shorts`, `instagram_reels`, `youtube_long` (`>=180s`), `douyin`, `xiaohongshu`, `bilibili`.
- For OBS gaming recordings, add `"replay_source": "obs"` and switch `"template": "street"`.
- Poll with `get_quick_output_status` (respect `poll_after_sec`; inspect `progress`, `stage`, `eta`, and final `video_path`, `cover_path`, `post`, `kit_path`).
- If the user cancels mid-render, call `cancel_job` so FFmpeg child processes terminate cleanly without deleting already-finished clips.

### Step 4: Post-Export Codec, Safe-Zone and `-14 LUFS` Audit

Before publishing any exported vertical MP4 (`video_path`), verify stream properties and integrated loudness locally without modifying the clip:

```bash
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate \
  -of compact ./clip_01.mp4

ffmpeg -hide_banner -i ./clip_01.mp4 -af "ebur128=peak=true" -f null - 2>&1 | tail -n 18
```

- Confirm vertical geometry (`1080x1920`), `yuv420p`, and integrated loudness (`I:`) near `-14 LUFS` with true peak `<= -1.0 dBTP`.
- If raw podcast audio sits far below `-14 LUFS`, normalize into a new file (`-n` no-clobber) rather than overwriting `clip_01.mp4`.
- Keep burned captions clear of top `14%`, bottom `24%`, and right `17%` platform UI overlays.

## Examples

Verified local Step 4 audit on a synthetic `3.0s` `1080x1920` `30fps` H.264/AAC MP4 using `ffprobe 9.0.1` and `ffmpeg 9.0.1`:
1. `ffprobe` reports `codec_name=h264|codec_type=video|width=1080|height=1920|pix_fmt=yuv420p|r_frame_rate=30/1`, `codec_name=aac|codec_type=audio|sample_rate=48000`, `duration=3.000000`.
2. `ffmpeg -af "ebur128=peak=true" -f null -` reports `Integrated loudness: I: -37.8 LUFS`, `LRA: 20.0 LU`, `True peak: -33.2 dBFS` (flagging that an un-normalized source must be leveled toward `-14 LUFS` before upload).

## Limitations

- `uvx autoclip-mcp` downloads and runs the upstream PyPI package on first execution; offline air-gapped environments require pre-caching or installing from a local checkout of `zhouxiaoka/autoclip`.
- Live MCP tool execution (`get_version`, `start_quick_output`, `get_quick_output_status`) requires a running `autoclip-mcp` installation and optional `AUTOCLIP_API_KEY` or local model backend unless using `clip_zero_api_key`.
- `ffprobe` and `ffmpeg` Step 4 audits are read-only and do not re-encode or alter captions automatically.

## Safety and Side Effects

- **Explicit confirmation before setup:** Registering MCP entries modifies host agent config files and `uvx` fetches upstream packages; confirm with the user first.
- **Non-destructive audits:** Step 4 uses `-f null -` and reads metadata only; source recordings remain untouched.
- **Job cancellation:** Always use `cancel_job` instead of killing parent agent processes so FFmpeg workers exit cleanly.

## Sources and Related Skills

- Upstream MIT skill, pinned at `257b1a9d2fcdf2fad17b0cc86cce0fe52a2044b5`: https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/257b1a9d2fcdf2fad17b0cc86cce0fe52a2044b5/skills/autoclip-mcp-local-clipper/SKILL.md
- Upstream MIT clipper & MCP server: https://github.com/zhouxiaoka/autoclip
- Skill reference page: https://shortscutai.com/skills/autoclip-mcp-local-clipper
- Related loudness mastering skill: `ffmpeg-lufs-voiceover-mastering`
