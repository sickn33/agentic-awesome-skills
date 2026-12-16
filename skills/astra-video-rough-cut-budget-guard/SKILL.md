---
name: astra-video-rough-cut-budget-guard
description: "Pre-chunk long raw videos locally with FFmpeg/FFprobe (or the zero-dependency MIT astra-video-guard CLI) to stay under GPT-6.3 Astra's 272K input-token pricing cliff, produce bounded rough-cut EDLs, cut directly from the high-res master non-destructively, and verify -14 LUFS & 9:16 safe zones."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-15"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, video, gpt-6-3-astra, codex, editing, proxy, youtube-shorts, podcast]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/d182c02dd52649fb65e296b079d21f61c2ed7b82/LICENSE"
---

# GPT-6.3 Astra Video Rough-Cut & 272K Token Budget Guard

## Overview

This skill guides an agent through preparing long-form raw recordings (podcasts, interviews, talking-head shoots, or product demos) for multimodal rough-cut analysis with **GPT-6.3 Astra** (via Codex, ChatGPT Work, or the OpenAI Responses API) without crossing the **272,000 input-token pricing cliff** (`$8/1M` -> `$16/1M` tiered jump) or burning quota in unbounded Persistent Mode loops.

Instead of uploading an unchunked 4K 45–90 minute master file directly into a single multimodal request, the workflow probes media metadata locally with `ffprobe`, generates lightweight keyframe-aligned analysis proxies with `ffmpeg -n` (or the companion zero-dependency MIT CLI `astra-video-guard`), collects a bounded JSON Edit Decision List (`edl.json`) referencing **original master timestamps**, renders final clips directly from the untouched high-res master, and runs read-only stream and `-14 LUFS` loudness QA.

## When to Use

- Use when the user wants to analyze long-form raw video/podcast footage (>12 minutes) with GPT-6.3 Astra or another native audio+video model to identify hooks, chapter markers, or continuity issues while controlling API token spend.
- Use when the user wants a deterministic, non-destructive local FFmpeg proxy-to-EDL-to-master-cut pipeline (`probe -> chunk -> edl -> cut -> qc`) where low-res proxies are used for AI inspection and final renders are cut from the original master.
- Do **not** use for full self-hosted Docker long-to-short face-tracking UI clipping (use `openshorts-local-clip-pipeline`), standalone single-clip silence trimming (use `faster-whisper-karaoke-silence-cutter`), diarized `.ass`/`.srt` subtitle generation alone (use `whisperx-diarized-captions`), or standalone `-14 LUFS` audio mastering (hand off to `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- **Local CLI tools:** `ffmpeg` and `ffprobe` available on `PATH`.
- **Optional zero-dependency helper CLI (MIT):** `node` (v18+) if the user prefers running 1-line JSON commands via `rhinorescuejason-cpu/astra-video-guard` (`probe`, `chunk`, `cut`, `qc`) instead of manual FFmpeg commands.
- **Cost & scope confirmation (confirm with user before running):** Confirm chunk duration (default `600s` / 10 minutes), proxy resolution (`720p` default or `480p` for talking-head podcasts), maximum Persistent Mode pass budget (default `1 analysis pass + 1 timestamp sanity pass`), and maximum output clips.
- **Rights & secrets:** Only process footage the user owns or has explicit permission to edit. Never hardcode, echo, or commit API keys in scripts, logs, or prompts.

## How It Works

### 1. Probe master footage locally (read-only)

Inspect duration, file size, resolution, frame rate, and audio stream before creating any proxies or uploading anything:

```bash
ffprobe -v error -show_entries format=duration,size   -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate   -of json "input_master.mp4"
```

- Optional helper CLI equivalent (prints structured JSON including estimated token tier risk):
  ```bash
  node ./bin/astra-video-guard.mjs probe "input_master.mp4" --json
  ```
- If source duration exceeds `12 minutes` (`720s`), proceed to Step 2 so each analysis chunk stays comfortably under the `272K` input-token pricing cliff.

### 2. Build keyframe-aligned lightweight analysis proxies (non-destructive)

Downscale to `720p` (or `480p` for talking-head podcasts) at `24 fps` with forced keyframes at exact segment boundaries (`-force_key_frames`) and `-n` (no-clobber) into a dedicated `./astra_work/` workspace so the original master file is never modified:

```bash
mkdir -p astra_work/proxies astra_work/clips
ffmpeg -n -i "input_master.mp4"   -vf "scale='min(1280,iw)':-2,fps=24"   -c:v libx264 -preset veryfast -crf 28   -force_key_frames "expr:gte(t,n_forced*600)"   -c:a aac -b:a 96k -ac 1   -f segment -segment_time 600 -reset_timestamps 1   "astra_work/proxies/chunk_%03d.mp4"
```

### 3. Run bounded rough-cut analysis & emit a master-timestamp EDL

Analyze one proxy chunk at a time (capping Persistent Mode or agent loops to `1 analysis pass + 1 timestamp sanity pass`) and write a structured Edit Decision List at `astra_work/edl.json` whose `master_start` and `master_end` timestamps map back to the **original master timeline** (`chunk_index * chunk_seconds + local_seconds`):

```json
[
  {
    "clip_id": "clip_01",
    "master_start": "00:04:12.400",
    "master_end": "00:04:58.900",
    "hook_line": "Opening 3-second verbal hook",
    "visual_cue": "Speaker leans in / slide changes",
    "audio_flag": "Clean delivery, slight pause at +18s",
    "recommended_action": "Keep for vertical Short; trim 1.1s pause"
  }
]
```

### 4. Cut directly from the high-res master & run pre-publish QA

1. **Always cut from `input_master.mp4` (never from the low-res proxy)** with frame-accurate re-encoding and `-n` no-clobber protection:
   ```bash
   ffmpeg -n -ss 00:04:12.400 -to 00:04:58.900 -i "input_master.mp4"      -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p      -c:a aac -b:a 192k -movflags +faststart      "astra_work/clips/clip_01.mp4"
   ```
2. **Verify stream integrity and loudness (read-only):**
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels      -of default=noprint_wrappers=1 "astra_work/clips/clip_01.mp4"
   ffmpeg -hide_banner -i "astra_work/clips/clip_01.mp4"      -af "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json" -f null -
   ```
   - Confirm non-zero duration, `yuv420p`, and intact audio stream. If measured loudness sits outside `-14 LUFS` / `<= -1.0 dBTP`, hand off to `ffmpeg-lufs-voiceover-mastering`.
   - If reframing clips to `9:16` (`1080x1920`), keep burned-in captions inside platform safe zones (top `14%`, bottom `24%`, right `17%` clear).

## Examples

```text
User request: Prepare our 45-minute 4K podcast recording for GPT-6.3 Astra hook detection without crossing the 272K token cliff, then render the selected highlights from the master file and check loudness.
Inputs: Host with ffmpeg/ffprobe on PATH, authorized input_master.mp4, chunk duration 600s, target output directory ./astra_work/
Illustrative expected result:
- Probed input_master.mp4 with ffprobe (read-only) and confirmed duration > 720s
- Created keyframe-aligned 720p/24fps proxy chunks in astra_work/proxies/chunk_000.mp4..chunk_004.mp4 via ffmpeg -n (master untouched)
- Collected bounded astra_work/edl.json mapped to original master timestamps
- Rendered astra_work/clips/clip_01.mp4 directly from input_master.mp4 via ffmpeg -n
- Verified post-cut QA (illustrative): h264 1920x1080 yuv420p 30/1 fps, aac 48000 Hz, loudnorm input_i -21.75 LUFS / input_tp -18.03 dBTP -> flagged for -14 LUFS mastering via ffmpeg-lufs-voiceover-mastering
```

## Limitations

- **Token estimation is approximate:** Video/audio token counts depend on FPS, resolution, and provider-side encoding changes; always verify current OpenAI API pricing and inspect actual usage metrics on the first chunk before batching many files.
- **No timeline GUI:** This workflow produces deterministic FFmpeg cuts and JSON EDLs; it does not replace an NLE GUI or animated motion-graphics editor.
- **Local CPU encode time:** Proxy creation and master re-encoding run on local CPU (`libx264`) unless the user explicitly opts into hardware encoders (e.g., VideoToolbox/NVENC).
- **Content rights:** Only process media the user owns or has explicit permission to analyze and cut.

## Safety and side effects

- **Local disk writes & optional external API uploads (`risk: critical`):** Creates proxy and clip MP4 files under `./astra_work/` via local `ffmpeg` commands, and if the user submits proxy chunks to GPT-6.3 Astra / OpenAI APIs, those proxy frames and audio leave the machine and incur API charges.
- Always pass `-n` (no-clobber) to `ffmpeg` and write exclusively to `./astra_work/` so original master footage is never overwritten.
- Confirm chunk duration, pass caps, and external API upload consent with the user before sending any proxy files to a cloud model.
- Never hardcode, echo, or commit API keys in shell commands, scripts, or logs.

## Sources and related skills

- Upstream MIT skill repository (pinned revision `d182c02dd52649fb65e296b079d21f61c2ed7b82`): [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/d182c02dd52649fb65e296b079d21f61c2ed7b82/skills/astra-video-rough-cut-budget-guard/SKILL.md)
- Companion zero-dependency MIT CLI (pinned revision `21c93061059cab1f89269647c9080700922ddf4a`): [rhinorescuejason-cpu/astra-video-guard](https://github.com/rhinorescuejason-cpu/astra-video-guard/tree/21c93061059cab1f89269647c9080700922ddf4a)
- Companion guide & free local calculators: [ShortsCutAI — Astra Rough-Cut Budget Guard](https://shortscutai.com/skills/astra-video-rough-cut-budget-guard) · [GPT-6.3 Astra Video Cost Calculator](https://shortscutai.com/calculators/gpt-6-3-astra-video-cost-calculator) · [9:16 Safe-Zone Checker](https://shortscutai.com/calculators/shorts-safe-zone-checker)
- Related merged skills: `ffmpeg-lufs-voiceover-mastering`, `openshorts-local-clip-pipeline`, `faster-whisper-karaoke-silence-cutter`, `whisperx-diarized-captions`, `voxcpm-local-voice-design-clone`
