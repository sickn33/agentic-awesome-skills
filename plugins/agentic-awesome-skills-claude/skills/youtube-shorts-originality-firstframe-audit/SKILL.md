---
name: youtube-shorts-originality-firstframe-audit
description: "Audit a YouTube Short before upload with local FFmpeg: scan the first 3.2s for black frames and silence, render a 4-frame 0-3s hook strip PNG, then export a 1080x1920 master with source global metadata removed."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-18"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, youtube-shorts, video-qc, hook, blackdetect, silencedetect, lufs]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/LICENSE"
---

# YouTube Shorts First-3-Second Hook & Clean Export Audit Skill

## Overview

Run a local FFmpeg pre-flight check on a finished vertical Short before uploading it to YouTube Shorts. The workflow detects black frames and silent lead-ins in the opening seconds, renders a 4-frame contact strip of `0.0s-3.0s` for visual review, and exports a clean `1080x1920` H.264/AAC master with source global metadata removed and audio normalized to `-14 LUFS`. All steps run locally and write new files only (`-n`).

## When to Use

- Use when the user wants to check a Short before upload for an accidental black fade-in, silent opening, or weak first frame.
- Use when repurposed podcast or talking-head clips need a `1080x1920` export with source global metadata removed.
- Do **not** use for silence trimming across the whole clip (use `faster-whisper-karaoke-silence-cutter`), caption styling (use `faster-whisper-karaoke-silence-cutter` or `whisperx-diarized-captions`), or loudness mastering of voiceover plus BGM alone (use `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`:
```bash
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -version | head -n 1
```
- A local vertical video file the user owns or has permission to edit.

## How It Works

### 1. Scan the first 3.2 seconds for black frames and opening silence (read-only)

```bash
scan=$(ffmpeg -t 3.2 -i draft_short.mp4 -vf "blackdetect=d=0.12:pix_th=0.10" -af "silencedetect=noise=-35dB:d=0.25" -f null - 2>&1) || { printf '%s\n' 'FFmpeg scan failed' >&2; exit 1; }
printf '%s\n' "$scan" | grep -E "black_start|silence_|Duration"
```
If `black_start:0` or `silence_start:0` appears for more than `0.25s`, propose trimming the dead lead-in and ask the user to confirm before changing the edit.

Before Steps 2–3, choose fresh filenames for both outputs. Stop if either path already exists. FFmpeg `-n` can refuse an overwrite with exit status 0. Review or verify only nonempty files created by the current successful run, never an existing artifact.

### 2. Export a 4-frame opening hook strip (0s-3s)

```bash
mkdir -p yt_shorts_out
ffmpeg -n -t 3.0 -i draft_short.mp4 \
  -vf "fps=1.34,scale=270:-2,tile=4x1:padding=8:color=0x111318" \
  -frames:v 1 yt_shorts_out/first3s_hook_strip.png
```
Review `yt_shorts_out/first3s_hook_strip.png`: check that frame 1 shows an active subject or hook, that no third-party corner watermark is visible, and that text stays clear of the lower and right UI areas.

### 3. Export a 1080x1920 master with source global metadata removed (`-n`)

```bash
ffmpeg -n -i draft_short.mp4 \
  -map_metadata -1 \
  -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,format=yuv420p" \
  -c:v libx264 -profile:v high -crf 20 -pix_fmt yuv420p \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart yt_shorts_out/youtube_short_ready.mp4
```

### 4. Verify the result

Confirm with `ffprobe` that the output is `1080x1920`, `h264`, `yuv420p`, and report any opening black or silent segment found in Step 1. For privacy-sensitive removal, inspect format tags, stream tags and chapters with `ffprobe -show_format -show_streams -show_chapters yt_shorts_out/youtube_short_ready.mp4`. Verify that sensitive data is absent before sharing. If verification is incomplete, say which step was not checked.

## Examples

```text
User request: Check this Short before I upload it to YouTube.
Inputs: draft_short.mp4 (local, authorized), ffmpeg/ffprobe on PATH
Expected result (illustrative): Step 1 reports silence_start: 0 with a 0.65s opening silence; the agent suggests -ss 0.60 before -i in Step 3; first3s_hook_strip.png and youtube_short_ready.mp4 are written under ./yt_shorts_out/.
```

## Limitations

- Detects black frames and silence only; it cannot judge whether a hook is compelling. The hook strip still needs human or vision review.
- Thresholds (`d=0.12`, `noise=-35dB`) are defaults and may need adjustment for dark scenes or quiet narration.
- Removing source global metadata does not grant rights to third-party footage; only process content the user owns or is licensed to use.
- Single-pass `loudnorm` is used; for stricter two-pass mastering use `ffmpeg-lufs-voiceover-mastering`.

## Safety and side effects

- `risk: critical` because FFmpeg writes files. Writes only inside `./yt_shorts_out/` and uses `-n`, so existing files and `draft_short.mp4` are never overwritten.
- No network access, accounts, API keys, or uploads are required.

## Sources and related skills

- Upstream MIT skill (pinned revision `14619c7dd95345dc8d88f8372c11cc6f90607635`): https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/skills/youtube-shorts-originality-firstframe-audit/SKILL.md
- Optional companion MCP server: https://github.com/rhinorescuejason-cpu/social-video-packager-mcp
- Free YouTube Shorts safe-zone checker: https://shortscutai.com/calculators/youtube-shorts-safe-zone-checker
