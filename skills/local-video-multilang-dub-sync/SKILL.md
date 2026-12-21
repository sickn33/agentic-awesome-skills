---
name: local-video-multilang-dub-sync
description: "Align dubbed voiceover segments to the original video timeline locally with FFmpeg atempo time-fitting (0.85x-1.25x), adelay cue placement, ducked-bed mixing, and A/V drift and loudness checks."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: '2026-12-21'
author: rhinorescuejason-cpu
tags: [ffmpeg, ffprobe, dubbing, voiceover, atempo, adelay, audio-video-sync, lufs, multilingual]
license: 'MIT'
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/LICENSE"
license_attribution: "Copyright (c) 2026 ShortsCutAI (shortscutai.com); MIT notice retained verbatim in LICENSE."
upstream_commit: "14619c7dd95345dc8d88f8372c11cc6f90607635"
---

# Local Multilingual Video Dubbing & `atempo` Sync Guard Skill

## Overview

When dubbing a video into another language (for example with Mimvox, VoxCPM2, ElevenLabs, or Fish Audio), translated sentences regularly run **15%-35% longer or shorter** than the original slot, which can cause overlapping speech or drift. This skill is a deterministic local FFmpeg alignment runbook: measure each synthesized dub segment, time-fit it to its cue window with pitch-preserving `atempo`, place it at the cue's millisecond offset with `adelay`, mix it over a ducked original/music bed, normalize the mix, and audit A/V duration drift and loudness with `ffprobe`. The core workflow needs only local `ffmpeg` and `ffprobe`. The video stream is copied (`-c:v copy`), and outputs are written as new files under `./dub_work/` with `-n`.

## When to Use

- Use when the user has a local video and one or more already-synthesized dub segments (from a local or cloud TTS tool) and wants each segment fitted to its original cue window and placed at the right offset, without re-encoding the video.
- Use when a translated dub runs longer than its slot and the user wants a pitch-preserving speed-up within `1.25x`, or a flag to shorten the translation when more than `1.25x` would be needed.
- Do **not** use for generating the translated speech itself, for lip-syncing a speaker's mouth to new audio, or for two-pass loudness mastering of voiceover plus music (see `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- Local `ffmpeg` and `ffprobe` on `PATH`.
- A local video named `source_video.mp4` that the user owns or has permission to edit, and synthesized dub segments such as `dub_work/seg_01.wav`. Run the commands from the directory that contains `source_video.mp4`.
- The cue window for each segment (`cue_start` and `cue_end`, so `slot_duration_sec = cue_end - cue_start`).

## Guardrails (Confirm With User First)
1. **Consent & Rights:** Only dub videos and clone voices for which the user owns full rights or explicit written permission.
2. **Human Speech Naturalness Clamp:** Never stretch speech faster than **`1.25x`** or slower than **`0.85x`** with `atempo`. If a translation exceeds `1.25x` of the target slot, **shorten the translated script first** rather than producing chipmunk audio!
3. **Non-Destructive Writes:** Always pass `-n` (no-clobber) and write dubbed files to `./dub_work/`.

## How It Works

### 4-Step Deterministic Dub Alignment Pipeline

### Step 1: Measure Each Synthesized Dub Segment Against Its Target Cue Window
For every cue (`slot_duration_sec = cue_end - cue_start`), probe the generated TTS audio file:
```bash
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 dub_work/seg_01.wav
```
Compute `ratio = tts_duration / slot_duration_sec`:
- If `ratio <= 1.0`: Keep `ratio = 1.0` (natural breathing room; never slow speech unnecessarily).
- If `1.0 < ratio <= 1.25`: Apply pitch-preserving `atempo=<ratio>` in Step 2.
- If `ratio > 1.25`: Flag the cue to rewrite the translation 15-25% tighter before rendering.

### Step 2: Time-Fit Each Dubbed Cue & Align to Exact Millisecond Offset
Example fitting a `3.90s` Spanish TTS cue into a `3.30s` slot (`ratio = 1.182`) starting at `t = 1.500s` (`1500ms`), mixed cleanly over a ducked original/music bed (`-18dB`):
```bash
mkdir -p dub_work
ffmpeg -n -i source_video.mp4 -i dub_work/seg_01.wav \
  -filter_complex "
    [0:a]volume=0.12[bed];
    [1:a]atempo=1.182,adelay=1500|1500,aresample=48000[dub1];
    [bed][dub1]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11[aout]
  " \
  -map 0:v:0 -map "[aout]" \
  -c:v copy -c:a aac -b:a 192k -ar 48000 \
  -shortest -movflags +faststart dub_work/dubbed_es_v1.mp4
```
*(For multi-cue videos, chain each `[i:a]atempo=...,adelay=<ms>|<ms>[dubi]` and sum all streams inside one `amix=inputs=N:duration=first:normalize=0` filtergraph before the single final `loudnorm` pass.)*

### Step 3: Audit A/V Duration Drift & Loudness
Verify the dubbed export has zero video re-encoding loss and `-14 LUFS` integrated loudness, then print both stream durations with `ffprobe`, subtract the audio duration from the video duration, and compare the absolute difference to 120 ms:
```bash
ffprobe -v error -show_entries stream=codec_type,codec_name,duration -of json dub_work/dubbed_es_v1.mp4
```
The printed stream durations let you compute the video-versus-audio duration difference. Optionally, the companion MCP servers `astra-video-guard` (`av-audit dub_work/dubbed_es_v1.mp4 --json`) and `video-qc-mcp` (`check_loudness`) can run these checks instead; they are optional and not required, because the core workflow needs only local `ffmpeg` and `ffprobe`. To measure loudness locally, use `ffmpeg -i dub_work/dubbed_es_v1.mp4 -af ebur128=peak=true -f null -`.

### Step 4: Pair With Safe-Zone Translated Subtitles
If publishing dubbed Shorts/Reels, keep translated `.ass` subtitles inside the `9:16` safe zone.

## Examples

```text
User request: Fit this 3.90 s Spanish dub segment into the 3.30 s slot that starts at 1.5 s in my vertical video, keep the original audio as a quiet bed, and check sync and loudness.
Inputs: source_video.mp4 (local, authorized), dub_work/seg_01.wav (3.90 s), cue window 1.500 s to 4.800 s, ffmpeg and ffprobe on PATH
Expected result (illustrative): Step 1 reports the segment duration so ratio = 3.90 / 3.30 = 1.182 can be computed; Step 2 writes dub_work/dubbed_es_v1.mp4 with the video stream copied, the sped-up dub placed from about 1.5 s, and the mixed audio normalized; Step 3 prints video and audio stream durations so the A/V drift can be checked against 120 ms.
```

## Limitations

- Step 2 is written for one dub segment (`seg_01.wav`) with fixed example values (`atempo=1.182`, `adelay=1500|1500`). Other cues need those values replaced with the measured ratio and offset, and multiple cues need the documented multi-input `amix` edit.
- The bed is ducked with a fixed `volume=0.12` (about -18.4 dB) for the whole video, not only while the dub is speaking. If the original speech should stay audible outside dubbed cues, the user needs a different ducking approach.
- The dubbed segment is mixed on top of the ducked bed; the original speech in the bed is attenuated, not removed or replaced.
- `amix` with `duration=first` ends the mix when the bed ends, and `-shortest` stops at the shortest mapped stream. If the source audio track is shorter than the video, the output can end early; compare the output durations with the source.
- `adelay` delays are in milliseconds; `adelay=1500|1500` delays both stereo channels by 1500 ms.
- Single-pass `loudnorm` aims at `-14 LUFS`, but the measured result can differ; check it with `ebur128`. `loudnorm` can also resample internally, so confirm the output sample rate.
- Step 3 prints stream durations only. Frame counts, loudness and the actual placement of the dubbed segment need the additional checks described above.
- The `0.85x`-`1.25x` clamp is a workflow choice for natural-sounding speech, not a measured perceptual threshold.
- Observed in a synthetic test run (FFmpeg 9.0.1, macOS): the bed-only audio before the dubbed segment measured about 2.5 dB louder (RMS) than the bed-only audio after it, while the same mix rendered without `loudnorm` had identical bed levels before and after. This is consistent with single-pass `loudnorm` applying time-varying (dynamic) gain. If a constant bed level matters, consider two-pass `loudnorm` or a linear normalization outside this command, and re-check the result.
- Observed in the same run: the output integrated loudness was `-13.4 LUFS` by `ebur128` and `-14.62 LUFS` by the `loudnorm` measurement pass, with true peak about `-9.2 dBFS`. Treat `-14 LUFS` as a target to verify, not a guaranteed result.
- Observed in the same run: re-running Step 2 when `dub_work/dubbed_es_v1.mp4` already existed printed `File 'dub_work/dubbed_es_v1.mp4' already exists. Exiting.`, left the existing output and the sources unchanged, and still returned exit status 0.
- This skill does not synthesize speech, translate scripts, or publish anything.

## Safety and side effects

- `risk: critical` because FFmpeg writes files. Step 2 creates `./dub_work/` (if missing) and writes `dubbed_es_v1.mp4` there with `-n`, so an existing output is not overwritten, and `source_video.mp4` is only read.
- If the output already exists, FFmpeg prints that the file exists and does not replace it. On some FFmpeg builds that refusal still exits with status 0, so do not rely on the exit code alone.
- No network access, accounts, API keys, or uploads are required for the core workflow.

## Sources and related skills

- Upstream MIT skill (pinned revision `14619c7dd95345dc8d88f8372c11cc6f90607635`): https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/14619c7dd95345dc8d88f8372c11cc6f90607635/skills/local-video-multilang-dub-sync/SKILL.md
- Optional companion MCP server for A/V sync drift audits: https://github.com/rhinorescuejason-cpu/astra-video-guard
- Optional companion MCP server for loudness QC: https://github.com/rhinorescuejason-cpu/video-qc-mcp
