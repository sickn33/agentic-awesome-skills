---
name: podcast-splitscreen-916-reframe
description: "Convert 16:9 two-speaker podcasts into 1080x1920 (9:16) stacked split-screen Shorts locally via FFmpeg with distortion-free 1080x960 halves, 1-frame alignment proof, -14 LUFS loudness, and non-destructive (-n) writes."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-15"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, podcast, video, youtube-shorts, tiktok, reels, split-screen, reframe, lufs]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/6f9bbee064bc6b1f147cf86f99bd43a8e7a07cad/LICENSE"
---

# Podcast 16:9 to 9:16 Stacked Split-Screen Reframe & Safe-Zone Skill

## Overview

This skill guides an agent through converting widescreen `16:9` two-person podcasts, remote interviews (Zoom, Riverside, StreamYard), or side-by-side studio talks into broadcast-ready **`1080x1920` (`9:16`) stacked split-screen Shorts** locally via `ffmpeg` and `ffprobe`—with zero cloud uploads, zero watermarks, and zero third-party runtimes.

Instead of blindly squeezing a `16:9` frame into `9:16` (which distorts faces or crops out one host), the workflow probes source dimensions first, extracts distortion-free `9:8` aspect-ratio crops for both speakers (scaled cleanly to `1080x960` top and bottom halves), adds a clean `6px` center divider, renders a 1-frame alignment proof PNG before encoding the full clip, masters audio to `-14 LUFS` / `<= -1.0 dBTP`, and verifies output streams non-destructively (`-n`).

## When to Use

- Use when the user has a `16:9` two-speaker side-by-side podcast or interview recording and wants a deterministic local `1080x1920` stacked vertical clip for YouTube Shorts, TikTok, or Instagram Reels.
- Use when the user needs non-destructive (`-n`) local FFmpeg framing plus a 1-frame alignment proof before batch-encoding multiple podcast highlights.
- Do **not** use for full Docker-based dynamic active-speaker face tracking on 3+ speaker layouts (use `openshorts-local-clip-pipeline`), standalone single-clip silence trimming (use `faster-whisper-karaoke-silence-cutter`), diarized subtitle generation alone (use `whisperx-diarized-captions`), or standalone audio-only loudness mastering (use `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- **Local CLI tools:** `ffmpeg` and `ffprobe` available on `PATH`.
- **Input footage:** A local landscape (`width > height`, e.g., `1920x1080`) video file with audio that the user owns or has permission to edit.

## How It Works

### 1. Probe source resolution, aspect ratio & audio (read-only)

```bash
ffprobe -v error -show_entries format=duration -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate -of json "input_podcast.mp4"
```

Confirm the video stream is landscape (`width > height`). For a standard `1920x1080` two-host recording, each speaker occupies a `960x1080` half; cropping each half vertically to `min(ih, iw*4/9)` (`960x854`, ratio `9:8`) matches the `1080x960` target tile without horizontal stretching.

### 2. Render a 1-frame alignment proof first (non-destructive)

Test the exact split-screen crop at `t=00:00:02` (or a user-specified timestamp where both hosts are visible) before encoding the full clip:

```bash
mkdir -p split_work
ffmpeg -n -ss 00:00:02 -i "input_podcast.mp4" -frames:v 1 \
  -filter_complex "
    [0:v]crop=iw/2:min(ih\,iw*4/9):0:(ih-min(ih\,iw*4/9))/2,scale=1080:960:flags=lanczos,setsar=1[top];
    [0:v]crop=iw/2:min(ih\,iw*4/9):iw/2:(ih-min(ih\,iw*4/9))/2,scale=1080:960:flags=lanczos,setsar=1[bot];
    [top][bot]vstack=inputs=2,drawbox=x=0:y=957:w=1080:h=6:color=black@0.85:t=fill[v]
  " -map "[v]" "split_work/frame_check.png"
```

Inspect `split_work/frame_check.png` to verify both speakers are centered cleanly. If a host sits slightly high or low, adjust the `y` offset term inside that half's `crop=` expression before proceeding.

### 3. Render final `1080x1920` split-screen master with `-14 LUFS` audio

```bash
ffmpeg -n -i "input_podcast.mp4" \
  -filter_complex "
    [0:v]crop=iw/2:min(ih\,iw*4/9):0:(ih-min(ih\,iw*4/9))/2,scale=1080:960:flags=lanczos,setsar=1[top];
    [0:v]crop=iw/2:min(ih\,iw*4/9):iw/2:(ih-min(ih\,iw*4/9))/2,scale=1080:960:flags=lanczos,setsar=1[bot];
    [top][bot]vstack=inputs=2,drawbox=x=0:y=957:w=1080:h=6:color=black@0.85:t=fill[v]
  " \
  -map "[v]" -map 0:a:0 \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart "split_work/podcast_split_9x16.mp4"
```

*(Note: For broadcast two-pass linear loudnorm precision on complex voice+music mixes, render audio untouched and run `ffmpeg-lufs-voiceover-mastering` as a dedicated mastering pass.)*

### 4. Verify output stream, loudness & seam caption placement

1. **Verify MP4 container & video/audio streams (read-only):**
   ```bash
   ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate -of json "split_work/podcast_split_9x16.mp4"
   ```
   Confirm `1080x1920`, `yuv420p`, `aac 48000 Hz`, and non-zero duration matching the source clip.
2. **Verify integrated loudness (`-14 LUFS`, `<= -1.0 dBTP`):**
   ```bash
   ffmpeg -hide_banner -i "split_work/podcast_split_9x16.mp4" -af "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json" -f null -
   ```
3. **Seam caption placement:** On stacked `1080x1920` split-screens, anchor `.ass` captions near the center divider (`y ≈ 920–1040px`) so text never obscures either speaker's face and clears TikTok, YouTube Shorts, and Instagram Reels bottom/right UI overlays.

## Examples

```text
User request: Convert our 1920x1080 two-host Zoom podcast highlight into a 1080x1920 stacked split-screen Short with -14 LUFS audio, checking framing first without touching the original file.
Inputs: Host with ffmpeg/ffprobe on PATH, authorized 1920x1080 input_podcast.mp4, output directory ./split_work/
Illustrative expected result:
- Probed input_podcast.mp4 via ffprobe (read-only) and confirmed 1920x1080 landscape layout with 48000 Hz audio
- Rendered split_work/frame_check.png (1080x1920) via ffmpeg -n to verify neither host's face is clipped
- Rendered split_work/podcast_split_9x16.mp4 (1080x1920 h264 yuv420p 30/1 fps, aac 48000 Hz) via ffmpeg -n
- Verified post-render loudness (illustrative): input_i -13.97 LUFS / input_tp -9.35 dBTP (within -14 LUFS target)
```

## Limitations

- **Static two-half crop only:** Assumes a fixed side-by-side two-speaker layout; does not dynamically track moving cameras or switch between 3+ speakers (use `openshorts-local-clip-pipeline` for active-speaker face tracking).
- **Single-pass loudnorm default:** Step 3 uses single-pass `loudnorm` for fast local iteration; for strict broadcast-grade two-pass linear mastering, hand off audio to `ffmpeg-lufs-voiceover-mastering`.
- **Local CPU encode time:** Encodes with `libx264` on CPU unless the user opts into hardware encoders (e.g., VideoToolbox/NVENC).
- **Content rights:** Only process recordings the user owns or has explicit permission to edit.

## Safety and side effects

- **Local disk writes (`risk: critical`):** Writes `frame_check.png` and `podcast_split_9x16.mp4` under `./split_work/` via local `ffmpeg` commands.
- Always pass `-n` (no-clobber) to `ffmpeg` and write exclusively inside `./split_work/` so original source footage is never overwritten.
- Confirm layout type (2-speaker side-by-side vs single-speaker wide shot) and visually inspect `split_work/frame_check.png` before batch rendering.
- **Zero external data transfer or API cost:** Runs 100% locally with no network calls, accounts, or API keys.

## Sources and related skills

- Upstream MIT skill repository (pinned revision `6f9bbee064bc6b1f147cf86f99bd43a8e7a07cad`): [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/6f9bbee064bc6b1f147cf86f99bd43a8e7a07cad/skills/podcast-splitscreen-916-reframe/SKILL.md)
- Optional companion zero-dependency MIT MCP servers: [video-qc-mcp](https://github.com/rhinorescuejason-cpu/video-qc-mcp) · [podcast-srt-mcp](https://github.com/rhinorescuejason-cpu/podcast-srt-mcp)
- Free local `1080x1920` Safe-Zone Overlay Checker: [ShortsCutAI Safe-Zone Checker](https://shortscutai.com/calculators/shorts-safe-zone-checker)
- Related merged skills: `ffmpeg-lufs-voiceover-mastering`, `openshorts-local-clip-pipeline`, `faster-whisper-karaoke-silence-cutter`, `whisperx-diarized-captions`
