---
name: instagram-reels-45-loop-packaging
description: "Package a vertical clip for Instagram Reels locally with FFmpeg: cap at 15s, apply 0.25s start/end micro-fades, normalize to -14 LUFS, strip metadata, and export a 4:5 cover check PNG."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-19"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, instagram-reels, vertical-video, micro-fade, cover-crop, lufs, metadata]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/LICENSE"
---

# Instagram Reels Micro-Fade Loop Packaging & 4:5 Cover Check Skill

## Overview

Prepare a vertical clip for Instagram Reels with local FFmpeg. The workflow caps the clip at 15 seconds, applies short `0.25s` video and audio fades at the start and end (a "micro-fade loop" that softens the jump when the Reel restarts), scales and crops to `1080x1920`, normalizes audio to `-14 LUFS`, and removes container metadata. It then exports a `1080x1350` (4:5) center-crop preview PNG with a guide rectangle so cover text can be checked against the profile-grid crop. All steps run locally, write new files only (`-n`), and never modify the source clip.

## When to Use

- Use when the user wants to turn a short vertical hook, tutorial, or visual explainer into a loop-ready `1080x1920` Reel with softened start and end.
- Use when cover text or a headline needs checking against the centered `4:5` (`1080x1350`) crop shown on the Instagram profile grid.
- Do **not** use for silence trimming or caption styling (use `faster-whisper-karaoke-silence-cutter` or `whisperx-diarized-captions`), two-pass loudness mastering of voiceover plus BGM (use `ffmpeg-lufs-voiceover-mastering`), or a pre-upload opening audit of a Short (use `youtube-shorts-originality-firstframe-audit`).

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`, plus `awk` (used by Step 1):
```bash
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -version | head -n 1
```
- A local vertical video file `input_vertical.mp4` with an audio stream that the user owns or has permission to edit. Run Steps 1 and 2 in the same shell, because Step 2 uses the `LOOP_LEN` and `FADE_OUT` variables set in Step 1.

## How It Works

### 1. Probe duration and pick the loop length (capped at 15s)

```bash
DUR=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 input_vertical.mp4)
LOOP_LEN=$(awk -v d="$DUR" 'BEGIN { if (d > 15) d = 15; printf "%.3f", d }')
FADE_OUT=$(awk -v d="$LOOP_LEN" 'BEGIN { s = d - 0.25; if (s < 0) s = 0; printf "%.3f", s }')
echo "Loop: ${LOOP_LEN}s | Fade out at: ${FADE_OUT}s"
```
For clips longer than 15 seconds the loop length is capped at `15.000` and the fade-out starts at `14.750`. If the user needs a specific ending (for example a complete sentence), agree on the cut point before continuing; this step always keeps the first `LOOP_LEN` seconds.

### 2. Export a clean micro-fade loop Reel (`-n` safe)

```bash
mkdir -p ig_reels_out
ffmpeg -n -i input_vertical.mp4 \
  -map_metadata -1 \
  -vf "trim=0:${LOOP_LEN},setpts=PTS-STARTPTS,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fade=t=in:st=0:d=0.25,fade=t=out:st=${FADE_OUT}:d=0.25,format=yuv420p" \
  -af "atrim=0:${LOOP_LEN},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.25,afade=t=out:st=${FADE_OUT}:d=0.25,loudnorm=I=-14:TP=-1.0:LRA=11" \
  -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart ig_reels_out/reel_loop_ready.mp4
```

### 3. Export a 1080x1350 (4:5) profile-grid cover check PNG

```bash
ffmpeg -n -ss 0.8 -i ig_reels_out/reel_loop_ready.mp4 -frames:v 1 \
  -vf "crop=1080:1350:0:285,drawbox=x=40:y=40:w=1000:h=1270:color=0x00ff88@0.55:t=4" \
  ig_reels_out/cover_4x5_check.png
```
Review `ig_reels_out/cover_4x5_check.png`: check that cover text and the main subject sit inside the green guide rectangle. The frame is taken at `0.8s`, after the `0.25s` fade-in has finished. If the cover should come from another moment, the user can choose a different `-ss` value.

### 4. Verify the result

Confirm with `ffprobe` that `ig_reels_out/reel_loop_ready.mp4` is `1080x1920`, `h264`, `yuv420p`, about `LOOP_LEN` seconds long, and has an audio stream, and that `cover_4x5_check.png` is `1080x1350`. Optionally measure loudness with `ffmpeg -i ig_reels_out/reel_loop_ready.mp4 -af ebur128=peak=true -f null -`. If verification is incomplete, say which step was not checked.

## Caption and hashtag copy suggestions (optional)

These are neutral copy suggestions, not platform rules:

- Keep hashtags few and specific to the topic instead of a long generic list.
- If a call to action fits the content, a share-oriented line can work, for example *"Send this to a friend who still crops Reels by hand."*
- Saying or showing the core topic early helps viewers understand the Reel quickly.

## Examples

```text
User request: Package this 18-second vertical clip as an Instagram Reel and check the cover crop.
Inputs: input_vertical.mp4 (local, authorized), ffmpeg/ffprobe/awk on PATH
Expected result (illustrative): Step 1 prints "Loop: 15.000s | Fade out at: 14.750s"; Step 2 writes ig_reels_out/reel_loop_ready.mp4 (1080x1920, about 15s, micro-fades at both ends, audio near -14 LUFS); Step 3 writes ig_reels_out/cover_4x5_check.png (1080x1350).
```

## Limitations

- The `0.25s` fades go to black and silence at both ends. This is a micro-fade loop, not a truly seamless loop: when the Reel restarts, there is a brief dip to black and silence at the seam instead of a hard cut. A truly seamless loop needs matching start and end frames or a crossfade between them, which this workflow does not do.
- Step 1 always keeps the first `LOOP_LEN` seconds; it does not look for the best cut point.
- The `15`-second cap is a workflow choice for short loop clips, not a platform limit.
- The cover check uses a fixed center crop (`y=285`) of one frame at `0.8s`; it cannot judge whether the cover is appealing, and it does not check the in-feed UI overlays.
- Single-pass `loudnorm` is used; for stricter two-pass mastering use `ffmpeg-lufs-voiceover-mastering`.
- For silent input clips without an audio stream, replace the `-af ... -c:a aac ...` flags with `-an`.
- Removing container metadata does not grant rights to third-party footage; only process content the user owns or is licensed to use.

## Safety and side effects

- `risk: critical` because FFmpeg writes files. Writes only inside `./ig_reels_out/` and uses `-n`, so existing files and `input_vertical.mp4` are never overwritten. If an output already exists, FFmpeg refuses to overwrite it; check that the file was actually produced in this run.
- No network access, accounts, API keys, or uploads are required.

## Sources and related skills

- Upstream MIT skill (pinned revision `14619c7dd95345dc8d88f8372c11cc6f90607635`): https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/skills/instagram-reels-45-loop-packaging/SKILL.md
- Optional companion MCP server: https://github.com/rhinorescuejason-cpu/social-video-packager-mcp
- Free Instagram Reels + 4:5 grid safe-zone checker: https://shortscutai.com/calculators/instagram-reels-safe-zone-checker
