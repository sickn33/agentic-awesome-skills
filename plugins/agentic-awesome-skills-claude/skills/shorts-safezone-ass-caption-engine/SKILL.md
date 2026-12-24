---
name: shorts-safezone-ass-caption-engine
description: "Author calibrated 1080x1920 .ass kinetic captions locked outside Shorts, TikTok, and Reels UI danger zones, check local FFmpeg libass support, and burn or mux safely with -n writes."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-24"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, ass-subtitles, captions, safe-zone, shorts, tiktok, reels, libass]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/d538fd0e52e1ea1cf30ba2ed506e5e9bc3c98806/LICENSE"
---

# 9:16 Safe-Zone Kinetic `.ass` Caption Engineering & `libass` QC Skill

## Overview

When an agent or creator generates vertical subtitles for YouTube Shorts, TikTok, or Instagram Reels (`1080x1920`), default `SRT` placements regularly collide with bottom title/audio overlays or the right-hand like/comment/share rail. This skill defines exact `1080x1920` safe-zone `.ass` style margins (`MarginL=48`, `MarginR=190`, `MarginV=480`, `Alignment=2`), probes local FFmpeg for `libass` support before attempting hard burn-in, burns non-destructively (`-n`) when `libass` is present, or cleanly falls back to validating and delivering the `.ass` sidecar / soft-subtitled MP4 when the host FFmpeg build omits `libass`.

## When to Use

- Use when generating or styling vertical `1080x1920` `.ass` subtitles with highlight colors and dual-speaker differentiation that must stay clear of Shorts, TikTok, and Reels UI chrome.
- Use when an agent needs to check whether local `ffmpeg` actually includes `libass` (`ass`/`subtitles` filter) before running a burn-in command that would otherwise crash on minimal Homebrew or Linux builds.
- Do **not** use for transcribing speech from audio (use `faster-whisper-karaoke-silence-cutter` or `whisperx-diarized-captions`) or for audio loudness mastering (use `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`:
```bash
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -version | head -n 1
```
- A local vertical video (`input_9x16.mp4`, `1080x1920`) when burning or muxing captions.

## Safe-Zone Math for `1080x1920` (Cross-Platform)

- **PlayRes:** `PlayResX: 1080`, `PlayResY: 1920`
- **Top Danger Zone:** `0px`-`269px` (top `14%` — search/tabs/camera)
- **Bottom Danger Zone:** `1459px`-`1920px` (bottom `24%` — title, handle, caption, audio pill)
- **Right Danger Zone:** `896px`-`1080px` (right `17%` — avatar, like, comment, share rail)
- **Safe Caption Anchor:** `Alignment=2` (bottom-center) with `MarginL=48`, `MarginR=190` (`right_x = 890px < 896px`), `MarginV=480` (`bottom_y = 1440px < 1459px`) places lines cleanly in the `y = 1180-1440px` safe band.
- **Mobile Readability Rule:** Keep each cue to `3-5 words` (`<= 28 chars`) and `<= 1.6s`.

## How It Works

### Step 1: Author Calibrated `.ass` Styles & Validate With `ffprobe`

Write `captions_safezone.ass` (note ASS colors use BGR hex `&H00BBGGRR&`, so bright gold/yellow is `&H0000D7FF&`):

```ini
[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ViralPop,Arial,74,&H00FFFFFF,&H0000D7FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,6,2,2,48,190,480,1
Style: SpeakerB,Arial,74,&H00FFE680,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,6,2,2,48,190,480,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.20,0:00:01.80,ViralPop,,0,0,0,,{\c&H0000D7FF&}STOP{\c&H00FFFFFF&} burying your captions
Dialogue: 0,0:00:01.85,0:00:03.40,SpeakerB,,0,0,0,,Keep MarginV at 480px
```

Verify the `.ass` container parses cleanly with `ffprobe`:
```bash
ffprobe -v error -show_entries format=format_name,size -show_entries stream=codec_type,codec_name -of json captions_safezone.ass
```

### Step 2: Check Local FFmpeg `libass` Support Before Burning

Many macOS Homebrew and minimal Linux FFmpeg builds omit `libass` (`ass`/`subtitles` filter). Always check first:

```bash
ffmpeg -hide_banner -filters | grep -E "\b(ass|subtitles)\b"
```

- **If `ass` filter is listed (exit 0):** Proceed to Step 3A to hard-burn captions into a new MP4 (`-n`).
- **If `ass` filter is absent (exit 1):** Do **not** crash mid-run. Deliver the validated `captions_safezone.ass` sidecar for CapCut/Premiere/DaVinci/Aegisub, or run Step 3B to mux a lossless soft-subtitle track (`mov_text`) without re-encoding video.

### Step 3A: Hard-Burn `.ass` Captions Non-Destructively (When `libass` Is Present)

```bash
ffmpeg -n -i input_9x16.mp4 \
  -vf "ass=captions_safezone.ass" \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -c:a copy -movflags +faststart captioned_9x16.mp4
```

### Step 3B: Safe Fallback When `libass` Is Missing (No Re-Encode)

Deliver `captions_safezone.ass` directly alongside the video, or mux a soft subtitle track non-destructively:

```bash
ffmpeg -n -i input_9x16.mp4 -i captions_safezone.ass \
  -map 0 -map 1 -c copy -c:s mov_text -movflags +faststart softsub_9x16.mp4
```

### Step 4: Verify Output Streams & Visual Framing

```bash
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,codec_name,width,height,pix_fmt -of compact softsub_9x16.mp4
```

Optionally, companion MCP servers `podcast-srt-mcp` (`export_safezone_ass`) and `video-qc-mcp` (`render_safezone_proof`) can automate SRT-to-ASS generation and safe-zone proof overlays, but they are optional and not required for the local FFmpeg workflow.

## Examples

- **Authoring and checking a 2-speaker 1080x1920 Shorts subtitle file on macOS Homebrew FFmpeg (without `libass`):**
  1. Write `captions_safezone.ass` with `PlayResX: 1080`, `PlayResY: 1920`, `MarginL=48`, `MarginR=190`, `MarginV=480` (`bottom_y=1440px`, `right_x=890px`).
  2. Step 1 `ffprobe` confirms `format_name: "ass"` and `codec_name: "ass"`.
  3. Step 2 `ffmpeg -filters | grep -E "\b(ass|subtitles)\b"` exits `1`, cleanly routing to Step 3B instead of failing mid-pipeline.
  4. Step 3B muxes `softsub_9x16.mp4` (`h264`, `aac`, `mov_text`) non-destructively with `-n` while preserving the styled `captions_safezone.ass` sidecar.

## Limitations

- Step 3A hard-burn (`-vf "ass=..."`) requires an FFmpeg binary compiled with `--enable-libass` and system font availability (`Arial` or a substituted installed font); if `libass` is absent, Step 3A cannot run and the agent must follow Step 3B.
- Step 3B (`mov_text` soft subtitles in MP4) preserves timing and text for players that support soft captions, but drops custom ASS karaoke/color styling and pixel coordinates — keep the `captions_safezone.ass` sidecar for NLE import or a `libass`-enabled FFmpeg host when exact visual styling is needed.
- Safe-zone coordinates (`14%` top, `24%` bottom, `17%` right) are conservative cross-platform rules of thumb for YouTube Shorts, TikTok, and Instagram Reels; individual app UI updates can shift overlay chrome slightly.
- On some FFmpeg builds (observed on FFmpeg 9.0.1, macOS), `-n` refuses to overwrite an existing output file and leaves it byte-identical while still returning exit status `0`; inspect timestamps or increment output filenames when iterating.

## Safety and Side Effects

- **Local only:** Uses only local `ffmpeg`, `ffprobe`, and `grep`; no network requests, API keys, or cloud uploads.
- **Non-destructive writes:** `risk: critical` because FFmpeg writes local video/subtitle files. Outputs are written with `-n` (no-clobber), never modifying `input_9x16.mp4`.

## Sources and Related Skills

- Upstream MIT skill (pinned revision `d538fd0e52e1ea1cf30ba2ed506e5e9bc3c98806`): https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/d538fd0e52e1ea1cf30ba2ed506e5e9bc3c98806/skills/shorts-safezone-ass-caption-engine/SKILL.md
- Optional companion MCP server for SRT-to-ASS export: https://github.com/rhinorescuejason-cpu/podcast-srt-mcp
- Optional companion MCP server for visual safe-zone proofs: https://github.com/rhinorescuejason-cpu/video-qc-mcp
