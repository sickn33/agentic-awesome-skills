---
name: ffmpeg-bgm-auto-duck-loop
description: "Loop any short background music track to match voiceover duration locally with FFmpeg: fade-in/fade-out, speech-triggered sidechaincompress auto-ducking, -14 LUFS loudness, and -n writes."
category: audio
technologies: [aac, ffmpeg, ffprobe, wav]
risk: critical
source: https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/tree/c107adc11f706711fafdbc393473787505cfa948/skills/ffmpeg-bgm-auto-duck-loop
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
upstream_commit: c107adc11f706711fafdbc393473787505cfa948
source_type: community
date_added: "2026-12-22"
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, audio-mixing, bgm, sidechaincompress, auto-ducking, lufs, voiceover, shorts]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/c107adc11f706711fafdbc393473787505cfa948/LICENSE"
---

# FFmpeg Seamless BGM Loop & Sidechain Auto-Ducking Skill

## Overview

Use this deterministic local FFmpeg workflow when placing a shorter background music stem (`bgm_loop.wav`, such as a 10–30 second instrumental loop) underneath a spoken voiceover (`voiceover.wav`) so the music loops automatically to the exact voiceover runtime, applies smooth fade-in and fade-out ramps, ducks dynamically under speech via `sidechaincompress`, and normalizes the final stereo mix toward `-14 LUFS` / `-1.0 dBTP`. All processing runs strictly locally with `ffmpeg` and `ffprobe`, writing new files under `./audio_mix/` with `-n` (no-clobber) so source stems are never modified.

## When to Use

- Use when you have a local voiceover stem (`voiceover.wav`) and a shorter background music loop (`bgm_loop.wav`) and want the music looped to exact runtime, cleanly faded out at the end, and automatically ducked whenever speech occurs.
- Use when batch-finishing audio beds for Shorts, Reels, TikToks, or explainer videos locally from a coding agent with zero external APIs or GUI DAWs.
- Do **not** use for strict two-pass broadcast podcast mastering (`>10 min` long-form — use `ffmpeg-lufs-voiceover-mastering`), multilingual dub cue alignment (use `local-video-multilang-dub-sync`), or generating music tracks themselves.

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`:
```bash
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -version | head -n 1
```
- Local input files `voiceover.wav` and `bgm_loop.wav` in the working directory (or replace filenames with the user's actual paths).
- Confirm permission to use both local recordings and write the agreed new outputs. Work in a fresh directory, keep existing files untouched and stop on missing tools or an invalid duration.

## How It Works

### Step 1: Probe Exact Voiceover Duration & Compute Fade-Out Start

Measure `voiceover.wav` duration with `ffprobe` and compute a 2.0-second trailing fade-out start time (clamped at `0` for very short clips):

```bash
VO_DUR=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 voiceover.wav)
LC_ALL=C; export LC_ALL
awk -v d="$VO_DUR" 'BEGIN { exit !(d ~ /^[0-9]+([.][0-9]+)?$/ && d > 0) }' || exit 1
FADE_LEN=$(awk -v d="$VO_DUR" 'BEGIN { print (d < 2 ? d : 2) }')
FADE_START=$(awk -v d="$VO_DUR" 'BEGIN { s = d - 2.0; if (s < 0) s = 0; printf "%.3f", s }')
echo "Voiceover duration: ${VO_DUR}s | BGM fade-out starts at: ${FADE_START}s"
```

### Step 2: Loop BGM, Sidechain-Duck Under Speech, Fade Out & Master Toward `-14 LUFS`

Loop `bgm_loop.wav` with `-stream_loop -1`, trim to exact `${VO_DUR}`, apply `0.6s` fade-in and `2.0s` fade-out, trigger `sidechaincompress` from the high-passed speech track (`highpass=f=80`), mix with `normalize=0`, and write a new stereo file (`-ac 2 -n`) into `./audio_mix/`:

```bash
mkdir audio_mix || exit 1
ffmpeg -n -i voiceover.wav -stream_loop -1 -i bgm_loop.wav \
  -filter_complex "
    [0:a]aresample=48000,highpass=f=80,asplit=2[vo_mix][vo_sc];
    [1:a]aresample=48000,atrim=0:${VO_DUR},asetpts=PTS-STARTPTS,volume=0.28,afade=t=in:st=0:d=0.6,afade=t=out:st=${FADE_START}:d=${FADE_LEN}[bgm_trimmed];
    [bgm_trimmed][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=25:release=320:makeup=1[bgm_ducked];
    [vo_mix][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11[out]
  " \
  -map "[out]" -c:a aac -b:a 192k -ac 2 -ar 48000 audio_mix/final_mix_lufs14.m4a
```

*(Optional video mux: to attach the finished mix onto an existing MP4 without re-encoding video frames, add `-i video.mp4` as input `2`, pass `-map 2:v:0 -map "[out]" -c:v copy -shortest -movflags +faststart`, and write `audio_mix/final_video_lufs14.mp4`.)*

### Step 3: Verify Exact Duration & Measured Integrated Loudness

```bash
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 audio_mix/final_mix_lufs14.m4a
ffmpeg -hide_banner -i audio_mix/final_mix_lufs14.m4a -af loudnorm=I=-14:TP=-1.0:LRA=11:print_format=summary -f null - 2>&1 | tail -n 14
```

Confirm:
1. Output duration matches `$VO_DUR` within `<= 0.08s`.
2. `Input Integrated` is near `-14 LUFS` and `Input True Peak` is `<= -1.0 dBTP`.

## Examples

- **2s BGM loop under an 8.0s voiceover containing a 3.0s pause (`2.5s-5.5s`):**
  1. Step 1 outputs `VO_DUR=8.000000s` and `FADE_START=6.000s`.
  2. Step 2 loops the 2.0s BGM stem 4 times to cover the full 8.0s voiceover, fades in for `0.6s`, fades out from `6.0s` to `8.0s`, and ducks the music bed during active speech while letting it recover during the silent pause.
  3. Step 3 confirms `8.000000s` duration and prints the `loudnorm` measurement summary for verification.

## Limitations

- `-stream_loop -1` repeats hard from the end of `bgm_loop.wav` back to sample `0`; trim the BGM loop cleanly on a musical bar boundary first to avoid audible loop seams.
- `sidechaincompress=threshold=0.03` expects speech levels typical of normal narration (roughly `-22 dBFS` to `-12 dBFS`). Very quiet raw mic recordings below `-30 dBFS` may fail to cross `threshold=0.03` unless pre-gained or the threshold is lowered.
- Single-pass `loudnorm=I=-14:TP=-1.0:LRA=11` applies dynamic gain and can deviate by `1–2 LU` on short clips with long silent stretches (for example, `-12.4 LUFS` observed on an 8s synthetic dual-sine clip with a 3s silent gap). For tight broadcast tolerance (`-14.0 +/- 0.5 LUFS`) or long-form podcasts, run a two-pass linear `loudnorm` (`ffmpeg-lufs-voiceover-mastering`).
- On some FFmpeg builds (observed on FFmpeg 9.0.1, macOS), `-n` refuses to overwrite an existing output file and leaves it byte-identical while still returning exit status `0`; verify timestamps or increment output filenames (`_v2`) when iterating.

## Safety and Side Effects

- **Local only:** Uses only local `ffmpeg`, `ffprobe`, and `awk`; no network calls, external APIs, or accounts are used.
- **Non-destructive writes:** `risk: critical` because FFmpeg writes local audio files. Step 2 requires a fresh working directory, creates `./audio_mix/` and writes `final_mix_lufs14.m4a` with `-n` (no-clobber); input stems are never modified.

## Sources and Related Skills

- Upstream MIT skill (pinned revision `c107adc11f706711fafdbc393473787505cfa948`): https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/c107adc11f706711fafdbc393473787505cfa948/skills/ffmpeg-bgm-auto-duck-loop/SKILL.md
- Optional companion MCP server for loudness QC: https://github.com/rhinorescuejason-cpu/video-qc-mcp
