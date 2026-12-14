---
name: faster-whisper-karaoke-silence-cutter
description: "Trim dead air (>0.35s pauses) with breath padding and generate 9:16 safe-zone word-highlighted ASS karaoke captions locally using faster-whisper (MIT) and FFmpeg."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-09"
author: rhinorescuejason-cpu
tags: [ffmpeg, faster-whisper, subtitles, karaoke, silence-removal, youtube-shorts, video]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/d30c965d7d5443cb662c360ba0a5f7669b809fd6/LICENSE"
---

# Faster-Whisper + FFmpeg Silence Cutter & Karaoke Captions

## Overview

This skill guides an agent through a reproducible, 100% local workflow to tighten talking-head pacing and produce mobile-safe word-highlighted captions for vertical `9:16` videos (YouTube Shorts, TikTok, and Instagram Reels) using **SYSTRAN/faster-whisper** (MIT) and **FFmpeg**.

Unlike cloud-only transcription or programmatic React/Remotion rendering skills, it targets raw recorded `.mp4`/`.mov` footage directly on disk: it extracts word-level timestamps, trims dead-air pauses longer than `0.35s` while keeping natural breath padding (`0.08s–0.14s`), generates a `1080x1920` `.ass` karaoke subtitle file positioned inside the cross-platform UI safe zone, and optionally burns captions when `libass` is compiled into FFmpeg.

## When to Use

- Use when the user asks to remove awkward pauses/dead air (`> 0.35s`) from a talking-head video and produce word-by-word highlighted `.ass` karaoke captions for `9:16` Shorts, TikTok, or Reels.
- Use when the user wants a zero-subscription local pipeline instead of per-clip cloud SaaS tools.
- Do **not** use for multi-speaker speaker-ID diarization (use a diarization pipeline such as WhisperX instead), HLS subtitle manifest auditing, or broadcast loudness mastering alone (pair with `ffmpeg-lufs-voiceover-mastering` for `-14 LUFS` audio mastering).

## Prerequisites

- Local `ffmpeg` (with `libx264`, `trim`, `atrim`, `concat`, `silencedetect`) and `ffprobe` on `PATH`.
- Check for `libass` before attempting hard-burn: `ffmpeg -hide_banner -filters | grep -E " (ass|subtitles) "`. If `libass` is unavailable in the host FFmpeg build, complete the silence-trimmed MP4 and deliver the synced `.ass` sidecar file instead of failing mid-render.
- Isolated Python virtual environment (`.venv`) with `faster-whisper` installed (`pip install faster-whisper`). Never silently install packages into system Python.
- Readable local input video (`input.mp4`) and a writable working directory (`work/`) for **new** output files (never overwrite source footage).
- Note on network access: `faster-whisper` downloads model weights once on first run from Hugging Face unless cached locally; all inference and video rendering run locally.

## How It Works

### 1. Preflight & input inspection

1. Inspect the input stream dimensions, frame rate, and duration:
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of default=noprint_wrappers=1 "input.mp4"
   ```
2. Check whether host `ffmpeg` includes `ass`/`subtitles` (`libass`) so you know upfront whether Step 4 burns captions or outputs a sidecar `.ass`.
3. Create a working directory (`mkdir -p work`) and select a non-colliding output filename (e.g., `work/output_shorts.mp4`). Always pass `-n` to `ffmpeg` unless the user explicitly approves overwriting an existing file.

### 2. Extract word-level timestamps with `faster-whisper`

Run `faster-whisper` inside the user's `.venv` with `word_timestamps=True` and save exact word intervals to `work/words.json`:

```python
import json
from faster_whisper import WhisperModel

model = WhisperModel("small", device="cpu", compute_type="int8")  # use "cuda" + "float16" if NVIDIA GPU available
segments, info = model.transcribe("input.mp4", word_timestamps=True, vad_filter=True)

words = []
for seg in segments:
    for w in seg.words or []:
        words.append({"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})

with open("work/words.json", "w", encoding="utf-8") as f:
    json.dump({"language": info.language, "duration": info.duration, "words": words}, f, ensure_ascii=False, indent=2)
```

### 3. Audit dead air (> 0.35s) and compute padded keep-segments

1. Inspect gaps between consecutive words in `work/words.json` (cross-checked against `ffmpeg -hide_banner -i "input.mp4" -af "silencedetect=noise=-40dB:d=0.35" -f null -` when helpful).
2. Whenever a silent gap exceeds `0.35s`, split into keep-segments and retain **`0.08s–0.14s` natural breath padding** around speech edges so consonants are never clipped.
3. Build a synchronized FFmpeg `trim`/`atrim` + `concat` filtergraph (adjusting segment timestamps to match the computed keep-list):

   ```bash
   ffmpeg -hide_banner -n -i "input.mp4" \
     -filter_complex "[0:v]trim=0.00:1.60,setpts=PTS-STARTPTS[v0];[0:a]atrim=0.00:1.60,asetpts=PTS-STARTPTS[a0];[0:v]trim=2.40:4.00,setpts=PTS-STARTPTS[v1];[0:a]atrim=2.40:4.00,asetpts=PTS-STARTPTS[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[vc][ac]" \
     -map "[vc]" -map "[ac]" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k "work/trimmed.mp4"
   ```

### 4. Generate safe-zone `.ass` karaoke captions & verify output

1. Re-map `work/words.json` timestamps onto the trimmed timeline, chunk lines to **3–5 words max**, and emit `work/captions.ass` with `PlayResX: 1080`, `PlayResY: 1920`, active-word `{\k<centiseconds>}` karaoke tags, and **`MarginV: 480`, `MarginR: 190`** (keeping text inside the `56%–74%` vertical safe band, clear of YouTube Shorts / TikTok / Reels bottom 24% and right 17% UI danger zones).
2. If host `ffmpeg` supports `libass`, burn captions onto a new file (`-n`):
   ```bash
   ffmpeg -hide_banner -n -i "work/trimmed.mp4" \
     -vf "ass=work/captions.ass" \
     -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy "work/output_shorts.mp4"
   ```
   If `libass` is absent, deliver `work/trimmed.mp4` + `work/captions.ass` and inform the user clearly.
3. Run read-only post-export verification and report exact measured figures:
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_name,width,height -of default=noprint_wrappers=1 "work/trimmed.mp4"
   ffmpeg -hide_banner -i "work/trimmed.mp4" -af "silencedetect=noise=-40dB:d=0.35" -f null -
   ```
   Confirm zero unintended gaps `>= 0.35s` remain (and optionally hand off to `ffmpeg-lufs-voiceover-mastering` to normalize final audio to `-14 LUFS`).

## Examples

```text
User request: Cut dead air over 0.35s from talking_head.mp4 and generate vertical karaoke captions for YouTube Shorts.
Inputs: ./talking_head.mp4 (1080x1920, 30 fps, H.264/AAC, 45.0s)
Illustrative expected result:
- Created ./work/words.json, ./work/captions.ass (MarginV=480, MarginR=190), and ./work/output_shorts.mp4 (original untouched)
- Verified post-export audit (illustrative): Duration tightened from 45.0s -> 38.4s, zero silences >= 0.35s remaining, captions inside 9:16 safe zone
```

## Limitations

- On long videos with dozens of jump cuts, huge inline `filter_complex` strings can hit shell argument limits; write the filtergraph to a file and pass `-filter_complex_script work/cuts.txt` instead.
- Host FFmpeg builds compiled without `libass` (for example some minimal Homebrew or distro builds) cannot run the `ass=` video burn filter; the workflow falls back to exporting the trimmed video plus `.ass` sidecar file.
- Automatic speech-to-text occasionally mishears niche brand names or technical acronyms; review `work/words.json` before burning permanent captions.
- Only processes media the user owns or has explicit permission to edit.

## Safety and side effects

- **Local shell execution & disk writes (`risk: critical`):** Runs local Python (`faster-whisper`) and `ffmpeg` commands and writes intermediate/output files to `work/`.
- Always quote shell paths, use `-n` to prevent accidental overwrites, and confirm before overwriting existing files or deleting originals.
- Install Python dependencies only inside an isolated `.venv` with user confirmation; never exfiltrate user video or audio files to external servers.

## Sources and related skills

- Upstream MIT repository (pinned revision `d30c965d7d5443cb662c360ba0a5f7669b809fd6`): [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/d30c965d7d5443cb662c360ba0a5f7669b809fd6/skills/faster-whisper-karaoke-silence-cutter/SKILL.md)
- Companion documentation & free local 9:16 safe-zone overlay checker: [ShortsCutAI — Faster-Whisper Silence Cutter & Karaoke Captions](https://shortscutai.com/skills/faster-whisper-karaoke-silence-cutter.html) · [9:16 Safe-Zone Checker](https://shortscutai.com/calculators/shorts-safe-zone-checker.html)
- Upstream transcription engine (MIT): [SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper)
- Related merged skill: `ffmpeg-lufs-voiceover-mastering`
