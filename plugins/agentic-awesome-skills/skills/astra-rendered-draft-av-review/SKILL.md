---
name: astra-rendered-draft-av-review
description: "Audit rendered v1 MP4 video drafts locally with FFprobe/FFmpeg for A/V duration drift, black splice frames, and trailing dead air, then render a capped pass-2 v2.mp4 at -14 LUFS with -n."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-24"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, av-sync, blackdetect, silencedetect, video-qc, lufs, shorts]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/37dfd51da9fc29937e5992796dc3331b823ca402/LICENSE"
---

# Rendered Video Draft A/V Sync, Black-Frame & Pass-2 Review Skill

## Overview

When an AI coding or video agent renders a draft MP4 (`./out/v1.mp4`), never publish it blindly — and never loop an agent over full raw videos burning hundreds of thousands of VLM tokens. This deterministic local `ffprobe` + `ffmpeg` workflow inspects the actual rendered MP4 on disk for video/audio duration drift (`> 120 ms`), accidental black splice frames (`>= 0.25s`), and trailing dead air (`>= 0.40s`), builds a compact timestamped defect list, renders at most one capped pass-2 revision (`./out/v2.mp4`) non-destructively (`-n`) with `-14 LUFS` audio normalization, and re-verifies `v2.mp4`.

## When to Use

- Use immediately after any automated video pipeline or agent produces a rendered draft (`./out/v1.mp4`) and before publishing or uploading.
- Use when you want deterministic local timestamps for black frames, trailing silence, or A/V drift rather than asking a VLM to re-watch a full video.
- Do **not** use for pre-chunking raw long footage before rough-cut editing (use `astra-video-rough-cut-budget-guard`) or for two-pass broadcast podcast mastering (use `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`:
```bash
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -version | head -n 1
```
- A rendered draft MP4 at `./out/v1.mp4` (or substitute the user's draft path).

## Guardrails (Confirm With User First)

1. **Hard Revision Cap:** Cap agent self-review to **`<= 1` revision pass** after `v1.mp4` (`v1 -> local audit -> v2`) unless the user explicitly approves another pass.
2. **Non-Destructive Writes:** Never overwrite `v1.mp4`; always write the revised output to `v2.mp4` with FFmpeg `-n` (no-clobber).
3. **Inspect the Rendered Export:** Always probe the actual MP4 on disk rather than relying on script logs or metadata estimates.

## How It Works

### Step 1: Run Deterministic A/V Sync, Black-Frame & Dead-Air Audit

Probe stream durations and codecs, then scan for black frames (`>= 0.25s`) and silence (`>= 0.40s` below `-35 dB`):

```bash
ffprobe -v error -show_entries stream=codec_type,codec_name,pix_fmt,duration -of json ./out/v1.mp4
ffmpeg -hide_banner -i ./out/v1.mp4 \
  -vf "blackdetect=d=0.25:pix_th=0.10" \
  -af "silencedetect=noise=-35dB:d=0.40" \
  -f null -
```

Optionally, the companion zero-dependency CLI/MCP server `astra-video-guard` (`av-audit ./out/v1.mp4 --max-drift-ms 120 --json`) can emit a single structured JSON verdict, but it is optional and not required because `ffprobe` + `ffmpeg` cover the core audit locally.

### Step 2: Build a Bounded Timestamped Fix List for Pass #2

Feed only the structured defects detected in Step 1 into the single revision pass:
- **A/V Duration Drift > `120 ms`:** Re-encode with frame-accurate sync (`-c:v libx264 -pix_fmt yuv420p -c:a aac -ar 48000 -shortest`) instead of `-c copy`.
- **Black Frames (`>= 0.25s`) at Splice Points:** Trim `0.15s`-`0.30s` across the offending splice timestamp or fix keyframe seek order (`-ss` accuracy) before re-rendering.
- **Trailing Dead Air (`>= 0.40s`):** Record the trailing `silence_start` timestamp as `<clean_end_sec>` to clamp output length in Step 3.

### Step 3: Render `v2.mp4` Non-Destructively & Re-Verify

Clamp to `<clean_end_sec>` (replace `5.0` below with the measured trailing `silence_start` from Step 1, or omit `-t` if no trailing dead air exists), normalize audio toward `-14 LUFS`, and write `./out/v2.mp4` with `-n`:

```bash
ffmpeg -n -i ./out/v1.mp4 -t 5.0 \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -af "loudnorm=I=-14:TP=-1.0:LRA=11" -c:a aac -b:a 192k -ar 48000 \
  -shortest -movflags +faststart ./out/v2.mp4
```

Re-verify `./out/v2.mp4` stream sync, integrated loudness, and absence of trailing silence:

```bash
ffprobe -v error -show_entries stream=codec_type,codec_name,pix_fmt,duration,sample_rate -of compact ./out/v2.mp4
ffmpeg -hide_banner -i ./out/v2.mp4 -af "ebur128=peak=true" -f null - 2>&1 | tail -n 10
ffmpeg -hide_banner -i ./out/v2.mp4 -af "silencedetect=noise=-35dB:d=0.40" -f null -
```

## Examples

- **6.0s draft (`./out/v1.mp4`) with a 0.5s mid-clip black frame (`3.0s-3.5s`) and 1.0s trailing dead air (`5.0s-6.0s`):**
  1. Step 1 logs `black_start:3 black_end:3.5 black_duration:0.5` and `silence_start: 4.999937 / silence_end: 6`.
  2. Step 2 flags the mid-clip black splice for source timeline cleanup and sets `<clean_end_sec> = 5.0` to remove trailing dead air.
  3. Step 3 writes `./out/v2.mp4` (`5.000000s` video and audio, `0.000 ms` A/V drift, `h264 yuv420p`, `aac 48000 Hz`, `-14.0 LUFS`, zero trailing silence).

## Limitations

- Step 3's `-t <clean_end_sec>` trims trailing dead air only; internal black frames detected in the middle of `v1.mp4` require removing or re-splicing that segment in the edit command or source timeline.
- Single-pass `loudnorm=I=-14:TP=-1.0:LRA=11` targets `-14 LUFS`, though actual integrated loudness can vary slightly on very short or sparse clips; always inspect the `ebur128` output.
- Intentional creative fades to black (`>= 0.25s`) will trigger `blackdetect`; confirm whether a detected black span is an unintended splice gap before cutting it.
- On some FFmpeg builds (observed on FFmpeg 9.0.1, macOS), `-n` refuses to overwrite an existing output file and leaves it byte-identical while still exiting `0`.

## Safety and Side Effects

- **Local only:** Runs only local `ffmpeg` and `ffprobe`; no network calls, API keys, or cloud uploads.
- **Non-destructive writes:** `risk: critical` because FFmpeg writes local video files. Step 3 writes `./out/v2.mp4` using `-n` (no-clobber) and never modifies `./out/v1.mp4`.

## Sources and Related Skills

- Upstream MIT skill (pinned revision `37dfd51da9fc29937e5992796dc3331b823ca402`): https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/37dfd51da9fc29937e5992796dc3331b823ca402/skills/astra-rendered-draft-av-review/SKILL.md
- Optional companion MCP/CLI for JSON A/V drift audits: https://github.com/rhinorescuejason-cpu/astra-video-guard
- Optional companion MCP for safe-zone and loudness proofs: https://github.com/rhinorescuejason-cpu/video-qc-mcp
