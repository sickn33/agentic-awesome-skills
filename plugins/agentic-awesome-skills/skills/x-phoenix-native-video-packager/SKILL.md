---
name: x-phoenix-native-video-packager
description: "Package a local video with FFmpeg for X native upload: H.264 High 4.1, yuv420p, 30 fps, Lanczos downscale, -14 LUFS, +faststart, ffprobe 512 MB check, and -n writes."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-20"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, x-twitter, native-video, h264, yuv420p, lanczos, lufs, faststart]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/LICENSE"
---

# X (Twitter) Native Video Packager Skill

## Overview

Transcode a local video with FFmpeg into an MP4 prepared for native upload to X (Twitter). The workflow scales landscape video down to at most `1280px` wide (vertical video to at most `1080px` wide) with Lanczos scaling, clamps the frame rate to `30 fps`, encodes `H.264 High Level 4.1` with `yuv420p` (8-bit) pixels and `+faststart`, and normalizes audio to `-14 LUFS`. A follow-up `ffprobe` check confirms the codec, pixel format, frame size, frame rate, and that the file is at most `512 MB` (`536870912` bytes). All steps run locally, write new files only (`-n`), and never modify the source recording.

The encoding targets above are workflow choices for a widely compatible 8-bit H.264 file. This skill does not claim how X ranks, re-encodes, or displays the result.

## When to Use

- Use when the user wants to prepare a local coding demo, product clip, screen recording, or repurposed short video as an MP4 for native upload to X (Twitter).
- Use when a source recording is 10-bit, high frame rate (for example a 60 fps screen recording), or larger than 1280 px wide, and the user wants an 8-bit `yuv420p`, `30 fps`, downscaled H.264 export plus a size check.
- Do **not** use for Instagram Reels micro-fade loops and 4:5 cover checks (use `instagram-reels-45-loop-packaging`), a pre-upload opening audit of a YouTube Short (use `youtube-shorts-originality-firstframe-audit`), or two-pass loudness mastering of voiceover plus music (use `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`:
```bash
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -version | head -n 1
```
- A local video file named `demo_source.mov` that the user owns or has permission to edit. Run the commands from the directory that contains it.

## How It Works

### Step 1: Transcode to the target spec (landscape `<=1280w` or vertical `<=1080w`, `-n` safe)

For landscape recordings (`16:9`):
```bash
mkdir -p x_video_out
ffmpeg -n -i demo_source.mov \
  -vf "scale='min(1280,iw)':-2:flags=lanczos,fps=30" \
  -c:v libx264 -profile:v high -level 4.1 -crf 20 -pix_fmt yuv420p \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart x_video_out/x_native_landscape.mp4
```
*(For vertical `9:16` clips, change `min(1280,iw)` to `min(1080,iw)`. If the source has no audio track, replace `-af ... -c:a aac ...` with `-an`.)*

The scale expression only shrinks a wider input: `min(1280,iw)` keeps the original width when it is already at most 1280. Height is set to `-2` so it stays even and keeps the aspect ratio. `fps=30` sets the output frame rate to 30 fps. Confirm the measured size and frame rate in Step 2.

### Step 2: Verify codec, FPS, pixel format and the `<= 512 MB` ceiling

```bash
ffprobe -v error -select_streams v:0 \
  -show_entries stream=codec_name,pix_fmt,width,height,avg_frame_rate -show_entries format=size \
  -of default=noprint_wrappers=1 x_video_out/x_native_landscape.mp4
```
Confirm: `codec_name=h264`, `pix_fmt=yuv420p`, `avg_frame_rate=30/1`, and `size <= 536870912` bytes. To also confirm `profile=High` and `level=41` (Level 4.1), add `profile,level` to the stream entries. If an output already existed before Step 1, `ffmpeg -n` leaves it unchanged, so check that the probed file was produced in this run.

### Step 3: Optional post and self-reply structure (neutral publishing suggestions, not platform rules)

These are optional copy-structure suggestions, not X rules and not ranking claims:

- **Post (native video):** Attach `x_native_landscape.mp4`, open with the concrete outcome, add 2-3 short bullet points, and optionally end with a question if a discussion is wanted.
- **Self-reply (optional):** If a repository, demo, or landing-page URL should be shared, it can be placed in a reply under the post instead of in the post itself. Whether to include a link at all is the user's choice.

## Examples

```text
User request: Prepare this 1920x1080 60 fps screen recording as an MP4 for native upload to X.
Inputs: demo_source.mov (local, authorized), ffmpeg and ffprobe on PATH
Expected result (illustrative): Step 1 writes x_video_out/x_native_landscape.mp4 as H.264 High Level 4.1, yuv420p, 1280x720, 30 fps, with audio near -14 LUFS; Step 2 prints codec_name, pix_fmt, width, height, avg_frame_rate and size so those targets and the 512 MB ceiling can be checked.
```

## Limitations

- Single-pass `loudnorm` is used. It aims at `-14 LUFS` but the measured result can differ slightly; check with `ffmpeg -i x_video_out/x_native_landscape.mp4 -af ebur128=peak=true -f null -` and use two-pass mastering (`ffmpeg-lufs-voiceover-mastering`) if a stricter match is required.
- `loudnorm` can resample internally. The command requests `-ar 48000`, but confirm the output sample rate if it matters.
- The vertical variant (`min(1080,iw)`) is a documented edit of the landscape command; scale behavior depends on the input aspect ratio.
- The `512 MB` ceiling is checked after encoding. If the file is larger, lower the duration or raise `-crf`; this workflow does not split files.
- `30 fps`, Level 4.1, and the width caps are workflow choices for compatibility, not verified statements about X upload limits or re-encoding behavior.
- This skill does not upload, post, or reply. Publishing stays with the user.

## Safety and side effects

- `risk: critical` because FFmpeg writes files. Step 1 creates `./x_video_out/` and writes `x_native_landscape.mp4` there with `-n`, so an existing output and `demo_source.mov` are not overwritten.
- If the output already exists, FFmpeg prints that the file exists and does not replace it. On some FFmpeg builds that refusal still exits with status 0, so do not rely on the exit code alone.
- No network access, accounts, API keys, or uploads are required.

## Sources and related skills

- Upstream MIT skill (pinned revision `14619c7dd95345dc8d88f8372c11cc6f90607635`): https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/skills/x-phoenix-native-video-packager/SKILL.md
- Optional companion MCP server: https://github.com/rhinorescuejason-cpu/social-video-packager-mcp
