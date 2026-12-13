---
name: ffmpeg-lufs-voiceover-mastering
description: "Master voiceovers and optional BGM locally to -14 LUFS (-1.0 dBTP) with two-pass FFmpeg EBU R128 loudnorm, sidechain ducking, and final loudness verification."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-07"
author: rhinorescuejason-cpu
tags: [ffmpeg, audio, voiceover, lufs, youtube-shorts, podcast, mastering]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/b3e59a6e4fba5992d669a5094f8948c20512a44d/LICENSE"
---

# FFmpeg -14 LUFS Voiceover & BGM Ducking Mastering

## Overview

This skill guides an agent through local, broadcast-consistent audio mastering for spoken voiceovers (YouTube Shorts, TikTok, Reels, explainers, and podcasts) using **FFmpeg** two-pass EBU R128 loudness normalization (`loudnorm`) and optional sidechain background-music ducking.

Unlike generic transcription or cloud TTS skills, it operates strictly on local audio files you already possess, avoids single-pass dynamic pumping artifacts, and verifies the exported file's measured loudness (`LUFS`) and true peak (`dBTP`) before finishing.

## When to Use

Process only authorized voice and music tracks. Keep originals separate and compare the final encoded file against the delivery target. A platform-specific loudness requirement takes precedence over the example target.

- Use when the user asks to normalize, master, or level a voiceover, podcast track, or Shorts narration to `-14 LUFS` (YouTube / TikTok / Reels) or `-16 LUFS` (stereo podcasts).
- Use when the user wants to blend a spoken voice track with a background music file so the music ducks cleanly underneath speech.
- Do **not** use for audio transcription or speech-to-text (use an audio transcription skill instead) or for removing heavy studio reverb/bleed that requires neural source separation.

## Prerequisites

- Local `ffmpeg` (version 5.0+ recommended, compiled with `loudnorm`, `acompressor`, and `sidechaincompress` filters) and `ffprobe` installed on `PATH`.
- Readable local input audio file(s) provided by the user (e.g., `voice.wav` or `voice.mp3`, plus optional `bgm.mp3`).
- Writable target directory for a **new** output file path (never overwrite original source files without explicit confirmation).
- No network access, API keys, or paid services are required; all processing runs 100% locally.

## How It Works

### 1. Inspect inputs and confirm targets

1. Verify `ffmpeg -version` and confirm the user's input file paths exist and are readable via `ffprobe`.
2. Confirm the loudness target if unspecified:
   - Default for YouTube / Shorts / TikTok / Reels: `I=-14`, `TP=-1.0`, `LRA=7`.
   - For stereo podcast feeds when requested: `I=-16`, `TP=-1.0`, `LRA=7`.
3. Choose a new non-colliding output filename (e.g., `voice_mastered_14lufs.wav` or `.mp3`). Always pass `-n` (do not overwrite) unless the user explicitly approves replacing an existing output file.

### 2. Clean speech and run two-pass EBU R128 normalization

1. **Pass 1 (Measure only — writes no audio file):**
   Apply gentle rumble removal (`highpass=f=80`), light dynamic control (`acompressor`), and inspect loudness JSON metrics:

   ```bash
   ffmpeg -hide_banner -i voice.wav \
     -af "highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=10:release=120,loudnorm=I=-14:TP=-1.0:LRA=7:print_format=json" \
     -f null -
   ```

2. Extract `input_i`, `input_tp`, `input_lra`, `input_thresh`, and `target_offset` from the Pass 1 JSON block.
3. **Pass 2 (Linear mastering export):**
   Feed the exact measured values back into `loudnorm` with `linear=true` and write a clean 48 kHz master (replace `<MEASURED_*>` with values captured from Pass 1):

   ```bash
   ffmpeg -hide_banner -n -i voice.wav \
     -af "highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=10:release=120,loudnorm=I=-14:TP=-1.0:LRA=7:measured_I=<MEASURED_I>:measured_TP=<MEASURED_TP>:measured_LRA=<MEASURED_LRA>:measured_thresh=<MEASURED_THRESH>:offset=<TARGET_OFFSET>:linear=true" \
     -ar 48000 voice_mastered_14lufs.wav
   ```

### 3. Optional BGM sidechain ducking

When the user also provides a background music track (`bgm.mp3`), attenuate the music bed (`volume=-18dB`) and duck it underneath the mastered voice track using `sidechaincompress`, then write a new intermediate mix. The limiter reduces sample peaks without auto makeup gain. Measure the combined mix and run the same two-pass normalization on it without the speech-only filters before claiming it meets the target:

```bash
ffmpeg -hide_banner -n -i voice_mastered_14lufs.wav -i bgm.mp3 \
  -filter_complex "[0:a]asplit=2[v_sc][v_mix];[1:a]volume=-18dB[bgm_low];[bgm_low][v_sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=250[bgm_ducked];[v_mix][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=2,alimiter=limit=0.89:level=0[out]" \
  -map "[out]" -ar 48000 mix_ducked.wav
```

### 4. Verify the exported audio

Run a read-only `loudnorm` measurement pass on the final output file and report the measured `Integrated Loudness (LUFS)`, `True Peak (dBTP)`, `LRA (LU)`, and output path to the user:

```bash
ffmpeg -hide_banner -i voice_mastered_14lufs.wav \
  -af "loudnorm=I=-14:TP=-1.0:LRA=7:print_format=json" \
  -f null -
```

Success criteria: measured integrated loudness within `+/- 0.5 LU` of target (`-14.0 LUFS` default) and `input_tp <= -1.0 dBTP`. If verification cannot run or drifts outside tolerance, report the exact measured figures rather than claiming compliance. Measure the final mix separately when one was requested. Use the actual exported path in the verification command.

## Examples

```text
User request: Master my 58-second YouTube Shorts narration voice.wav with bgm.mp3 ducked underneath for mobile speakers.
Inputs: ./voice.wav (mono 48 kHz spoken track), ./bgm.mp3 (stereo royalty-free music bed)
Illustrative expected result:
- Created ./voice_mastered_14lufs.wav and ./mix_mastered_14lufs.wav (originals untouched)
- Verified post-export audit (illustrative): Integrated = -14.1 LUFS, True Peak = -1.1 dBTP, LRA = 5.4 LU, Duration = 58.2s
```

## Limitations

- Cannot repair severe digital clipping, heavy room echo, or loud overlapping background voices; recommend dedicated denoising or re-recording when source SNR is poor.
- On very short clips (< 3 seconds), EBU R128 integrated loudness estimation can be unstable; FFmpeg may fall back from linear to dynamic normalization.
- Output bitrate/codec must match the user's downstream platform (use lossless `.wav` when importing into an NLE, or AAC `-c:a aac -b:a 192k` for direct MP4 muxing).
- Do not infer loudness compliance from Pass 1 alone; always report Pass 4 post-export measurements.

## Safety and side effects

- **Local file writes (`risk: critical`):** Runs local `ffmpeg` shell commands and writes new audio files to disk.
- Always quote shell paths, use `-n` to prevent accidental overwrites, and ask for explicit user confirmation before overwriting any existing file or deleting intermediate tracks.
- Never transmit user audio files over the network or run untrusted remote scripts.

## Sources and related skills

- Upstream MIT repository (pinned revision `b3e59a6e4fba5992d669a5094f8948c20512a44d`): [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/b3e59a6e4fba5992d669a5094f8948c20512a44d/skills/ffmpeg-lufs-voiceover-mastering/SKILL.md)
- Companion documentation & free creator tools: [ShortsCutAI — FFmpeg -14 LUFS Voiceover Mastering](https://shortscutai.com/skills/ffmpeg-lufs-voiceover-mastering.html)
- FFmpeg official filters documentation: [FFmpeg loudnorm & sidechaincompress](https://ffmpeg.org/ffmpeg-filters.html)
