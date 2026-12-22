---
name: ffmpeg-screen-recording-zoom-polish
description: "Polish raw OBS or QuickTime screen recordings locally with FFmpeg: slate framing, timed 1.35x UI zoom punch-ins, silence detection, -14 LUFS audio, 16:9 and 9:16 exports, and -n writes."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-21"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, screen-recording, demo, zoom, lanczos, lufs, h264, vertical-video]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/c107adc11f706711fafdbc393473787505cfa948/LICENSE"
---

# Screen Recording Demo Polish & Timed Zoom (FFmpeg) Skill

## Overview

Polish a raw desktop screen recording (for example from OBS or QuickTime) into launch-ready `16:9` (`1920x1080`) and `9:16` (`1080x1920`) product demo MP4s using only local `ffmpeg` and `ffprobe`. The workflow probes the source and flags long dead-air pauses, frames the capture on a dark slate canvas with `lanczos` scaling, applies a deterministic timed `1.35x` UI zoom punch-in via a split-crop-overlay filtergraph, normalizes narration to `-14 LUFS`, exports a matching `9:16` vertical teaser positioned in the vertical safe zone, and verifies codecs, dimensions, and loudness. All writes go to new files under `./demo_work/` with `-n` (no-clobber) so the source recording is never modified.

## When to Use

- Use when a developer or product builder has a local screen walkthrough (`raw_demo.mp4`) and wants a crisp, framed `16:9` demo video plus a `9:16` vertical teaser for READMEs, launch posts, or short-form video platforms without GUI editors.
- Use when you need a timed `1.35x` punch-in on a UI region (such as a terminal, code panel, or button) while keeping text sharp (`flags=lanczos`, `yuv420p`, `crf 17`-`18`).
- Do **not** use for X-specific downscaling and 512 MB packaging checks (use `x-phoenix-native-video-packager`), YouTube Shorts opening hook audits (use `youtube-shorts-originality-firstframe-audit`), or multilingual dub cue alignment (use `local-video-multilang-dub-sync`).

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`:
```bash
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -version | head -n 1
```
- A local screen recording named `raw_demo.mp4` that the user owns or has permission to edit. Run the commands from the directory containing `raw_demo.mp4`.
- Confirm before publishing that the raw capture contains no API keys, private browser tabs, tokens, or personal emails.

## How It Works

### Step 1: Probe Capture Specs & Detect Dead-Air Pauses

Inspect the source resolution, frame rate, codecs, and duration, then scan for silent gaps (`>= 0.45s` below `-35 dB`):

```bash
ffprobe -v error -show_entries format=duration -show_entries stream=codec_type,codec_name,width,height,r_frame_rate -of json raw_demo.mp4
ffmpeg -hide_banner -i raw_demo.mp4 -af "silencedetect=noise=-35dB:d=0.45" -f null -
```

Review any silent pauses longer than `0.8s` (for example build waits or page loads) if you want to trim them before framing.

### Step 2: Frame Capture on a 16:9 Canvas With Timed 1.35x UI Zoom & -14 LUFS Audio

Place the capture inside a `1920x1080` dark slate backdrop (`#0b1020`) at `1760x990` (`80px` horizontal and `45px` vertical breathing room), split the normalized foreground stream, crop a static `1/1.35` UI region on the zoomed branch and Lanczos-scale it back to `1760x990`, then overlay the zoomed branch onto the base foreground strictly during `t=3..7s`:

```bash
mkdir -p demo_work
ffmpeg -n -i raw_demo.mp4 \
  -filter_complex "
    color=c=#0b1020:s=1920x1080:r=30[bg];
    [0:v]fps=30,scale=1760:990:force_original_aspect_ratio=decrease:flags=lanczos,pad=1760:990:(ow-iw)/2:(oh-ih)/2:color=#0b1020,setsar=1,split=2[fg_base][fg_src];
    [fg_src]crop=w='trunc(iw/1.35/2)*2':h='trunc(ih/1.35/2)*2':x='trunc(iw*0.10/2)*2':y='trunc(ih*0.08/2)*2',scale=1760:990:flags=lanczos,setsar=1[fg_zoom];
    [fg_base][fg_zoom]overlay=0:0:enable='between(t,3,7)'[fg];
    [bg][fg]overlay=(W-w)/2:(H-h)/2:shortest=1[v]
  " \
  -map "[v]" -map "0:a?" \
  -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart demo_work/launch_demo_16x9.mp4
```

- **Why split + static crop + overlay:** FFmpeg's `crop` filter evaluates `w` and `h` once at filter initialization and cannot change output frame dimensions per frame. Splitting `[fg_base]` and `[fg_src]`, cropping a static even-dimensioned region on `[fg_src]`, scaling it back to `1760x990`, and toggling it with `overlay=0:0:enable='between(t,3,7)'` guarantees identical branch dimensions and a deterministic timed zoom.
- **Adjusting the zoom target:** Change `x='trunc(iw*0.10/2)*2':y='trunc(ih*0.08/2)*2'` to `x='trunc((iw-ow)/2/2)*2':y='trunc((ih-oh)/2/2)*2'` for a dead-center zoom, or adjust the fractional offsets (keeping `x + w <= iw` and `y + h <= ih`) to target another UI panel. Change `between(t,3,7)` to your desired start/end seconds.
- **Silent recordings (no audio track):** If `raw_demo.mp4` has no audio stream, replace `-af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 192k -ar 48000` with `-an`.

### Step 3: Export a Matching 9:16 Vertical Teaser (1080x1920)

Frame the polished `16:9` window (`980px` wide, height auto-even via `-2`) centered horizontally at `y=460` over a `1080x1920` dark slate backdrop, leaving room above for a headline and below for captions while staying clear of typical top (`14%`), bottom (`24%`), and right-rail UI overlays:

```bash
ffmpeg -n -i demo_work/launch_demo_16x9.mp4 \
  -filter_complex "
    color=c=#0b1020:s=1080x1920:r=30[vbg];
    [0:v]scale=980:-2:flags=lanczos[win];
    [vbg][win]overlay=(W-w)/2:460:shortest=1[v916]
  " \
  -map "[v916]" -map "0:a?" \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -c:a copy -movflags +faststart demo_work/launch_demo_9x16.mp4
```

### Step 4: Verify Codecs, Dimensions, Duration & Integrated Loudness

Confirm both exports use `h264` + `yuv420p` + `aac` (`48000 Hz`) at exact `1920x1080` and `1080x1920` dimensions, and verify integrated loudness is near `-14 LUFS`:

```bash
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,pix_fmt,width,height,r_frame_rate,sample_rate \
  -of json demo_work/launch_demo_16x9.mp4
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_type,codec_name,pix_fmt,width,height,r_frame_rate,sample_rate \
  -of json demo_work/launch_demo_9x16.mp4
ffmpeg -hide_banner -i demo_work/launch_demo_16x9.mp4 -af "ebur128=framelog=quiet" -f null -
```

## Examples

- **10-second 1080p CLI/UI walkthrough (`raw_demo.mp4`) with a 1.5s pause at `4.0s-5.5s`:**
  1. Step 1 reports `1920x1080`, `30/1`, `10.0s`, and logs `silence_start` / `silence_end` around `4.0s-5.5s`.
  2. Step 2 writes `demo_work/launch_demo_16x9.mp4` (`1920x1080`, `h264` `yuv420p`, `aac` `48000 Hz`, `-14.0 LUFS`) with the `1.35x` zoom overlay active strictly during `t=3..7s` and unzoomed framing before `3s` and after `7s`.
  3. Step 3 writes `demo_work/launch_demo_9x16.mp4` (`1080x1920`, `h264` `yuv420p`, audio stream copied).
  4. Step 4 confirms both files' stream metadata and `ebur128` integrated loudness near `-14 LUFS`.

## Limitations

- The zoom transition at `t=3s` and `t=7s` is an instant punch-in/punch-out cut rather than an eased pan-and-zoom animation.
- Single-pass `loudnorm` is fast and deterministic for short demos, but very short clips (`< 3s`) or mostly silent recordings may deviate slightly from `-14.0 LUFS`; use two-pass `loudnorm` if strict broadcast tolerances are required.
- Dead-air pauses detected in Step 1 are reported for review rather than automatically cut, so narration and visual timing stay under the user's control.

## Safety and Side Effects

- **Local only:** Runs only local `ffmpeg` and `ffprobe` commands; no network calls, external APIs, or accounts are used.
- **Non-destructive writes:** Creates `./demo_work/` and writes new MP4 files using `-n` (no-clobber), refusing to overwrite existing outputs and never modifying `raw_demo.mp4`.
- **Privacy:** Screen recordings may capture sensitive tokens, URLs, or personal data; always review the capture before sharing exports externally.
