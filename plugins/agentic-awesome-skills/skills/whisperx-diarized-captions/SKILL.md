---
name: whisperx-diarized-captions
description: "Run WhisperX (BSD-2-Clause) locally for forced phoneme word-level alignment and pyannote speaker diarization, generating speaker-labeled 9:16 safe-zone ASS/SRT captions with FFmpeg."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-11"
author: rhinorescuejason-cpu
tags: [whisperx, ffmpeg, diarization, subtitles, captions, podcast, youtube-shorts, video]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/ea11fcbb9f043e5ff7712f0cfb04f597667815a4/LICENSE"
---

# WhisperX Word-Level Alignment & Speaker-Diarized Captions

## Overview

This skill guides an agent through a reproducible, 100% local workflow for multi-speaker podcasts, interviews, and dual-host clips using **m-bain/whisperX** (BSD-2-Clause) and **FFmpeg**.

Unlike single-speaker transcription or basic `.srt` extraction, it combines Whisper transcription with **wav2vec2 forced phoneme alignment** (exact word-level timestamps) and optional **pyannote speaker diarization** (`SPEAKER_00`, `SPEAKER_01`, ...), then formats speaker-distinct `1080x1920` `.ass` and clean `.srt` captions positioned inside the cross-platform `9:16` UI safe zone (YouTube Shorts, TikTok, and Instagram Reels).

## When to Use

- Use when the user asks to transcribe a multi-speaker podcast, interview, or webinar clip with exact word-level timestamps and speaker labels/colors.
- Use when the user wants speaker-switching vertical captions (`9:16`) exported locally as `.srt` + `.ass` (and optionally burned into video) without per-minute cloud caption SaaS fees.
- Do **not** use for single-speaker dead-air silence removal and karaoke highlighting (use `faster-whisper-karaoke-silence-cutter`), HLS subtitle manifest auditing (`hls-subtitle-rendition-group-audit`), or broadcast audio loudness mastering alone (pair with `ffmpeg-lufs-voiceover-mastering` for `-14 LUFS` mastering).

## Prerequisites

- Local `ffmpeg` (with `libx264`) and `ffprobe` on `PATH`.
- Check for `libass` before attempting hard-burn: `ffmpeg -hide_banner -filters | grep -E " (ass|subtitles) "`. If `libass` is absent in the host FFmpeg build, deliver the synced `.srt` and `.ass` sidecar files instead of failing mid-render.
- Isolated Python virtual environment (`.venv`) with `whisperx` installed (`pip install whisperx`). Never silently install packages into system Python.
- **For speaker diarization (`--diarize`):** The user must provide a read-only Hugging Face token via the `HF_TOKEN` environment variable and accept model terms for `pyannote/speaker-diarization-community-1`. Never hardcode, commit, or echo `HF_TOKEN` into tracked files or logs.
- Readable local input media (`input.mp4` or `input.wav`) and a writable working directory (`work/`) for **new** output files (never overwrite source footage).
- Note on network access: First run downloads Whisper, wav2vec2 alignment, and (if `--diarize` is enabled) pyannote model weights from Hugging Face unless cached locally; all inference and subtitle rendering run locally.

## How It Works

### 1. Preflight & input inspection

1. Inspect the input media streams, duration, and resolution:
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,channels,sample_rate -of default=noprint_wrappers=1 "input.mp4"
   ```
2. Check whether host `ffmpeg` includes `ass`/`subtitles` (`libass`) so you know upfront whether Step 4 burns captions or delivers sidecar files.
3. Create a working directory (`mkdir -p work`) and extract a clean 16 kHz mono WAV track when feeding video containers (always pass `-n` to prevent accidental overwrites):
   ```bash
   ffmpeg -hide_banner -n -i "input.mp4" -vn -ac 1 -ar 16000 -c:a pcm_s16le "work/audio_16k.wav"
   ```

### 2. Run WhisperX word-level forced alignment (+ optional speaker diarization)

Run `whisperx` inside the user's `.venv`:

- **NVIDIA GPU (CUDA, recommended for multi-speaker podcasts):**
  ```bash
  whisperx "work/audio_16k.wav" \
    --model large-v2 \
    --diarize --min_speakers 2 --max_speakers 2 \
    --highlight_words True \
    --hf_token "$HF_TOKEN" \
    --output_dir work/
  ```
- **macOS / CPU fallback (no GPU, omit `--diarize` if no `HF_TOKEN` is set):**
  ```bash
  whisperx "work/audio_16k.wav" \
    --model small --compute_type int8 --device cpu \
    --highlight_words True \
    --output_dir work/
  ```
- For non-English recordings, pass `--language <code>` (for example `--language es`, `--language de`, `--language ja`) so WhisperX loads the matching wav2vec2 phoneme alignment model.

### 3. Map speaker IDs & audit proper nouns before rendering

1. Inspect `work/audio_16k.json` to verify word-level `start`/`end` timestamps and assigned `speaker` tags (`SPEAKER_00`, `SPEAKER_01`, ...).
2. Present a short sample of each speaker's first 2–3 utterances and ask the user to map `SPEAKER_00` / `SPEAKER_01` to real names or distinct subtitle styles/colors (for example, `#FFFFFF` for Host and `#FFD166` for Guest).
3. Correct any misheard brand names, acronyms, or technical terms directly in `work/audio_16k.json` before generating subtitle deliverables.

### 4. Export 9:16 safe-zone multi-speaker ASS/SRT captions & verify

1. Generate both:
   - `work/captions_diarized.srt` (clean speaker-prefixed closed captions for YouTube SEO and accessibility), and
   - `work/captions_diarized.ass` (`PlayResX: 1080`, `PlayResY: 1920`) with:
     - **3–5 words max per cue**, forcing a clean line break on every speaker switch so viewers immediately track dialogue;
     - Separate `[V4+ Styles]` definitions per speaker (e.g., `SpeakerA`, `SpeakerB`) using high-contrast outlines;
     - **`MarginV: 480`, `MarginR: 190`**, locking captions inside the `56%–74%` vertical safe band clear of YouTube Shorts, TikTok, and Instagram Reels top (`14%`), bottom (`24%`), and right (`17%`) UI overlays.
2. If host `ffmpeg` includes `libass` and the user requested burned-in video captions, render to a **new** file (`-n`):
   ```bash
   ffmpeg -hide_banner -n -i "input.mp4" \
     -vf "ass=work/captions_diarized.ass" \
     -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a copy "work/output_diarized.mp4"
   ```
   If `libass` is unavailable, deliver `work/captions_diarized.srt` and `work/captions_diarized.ass` and inform the user clearly.
3. Run read-only post-export verification and report exact measured figures:
   - Total detected speaker count and cue count;
   - Percentage of words with valid phoneme-aligned `start`/`end` timestamps (call out any unaligned words honestly);
   - Confirm zero negative-duration or overlapping cues within the same speaker track, and run `ffprobe` on `work/output_diarized.mp4` if burned.

## Examples

```text
User request: Transcribe our 2-host podcast clip (interview_9x16.mp4) with speaker-colored captions safe for YouTube Shorts and Reels.
Inputs: ./interview_9x16.mp4 (1080x1920, 30 fps, H.264/AAC, 62.0s), HF_TOKEN set in shell environment
Illustrative expected result:
- Created ./work/audio_16k.wav, ./work/audio_16k.json, ./work/captions_diarized.srt, ./work/captions_diarized.ass (MarginV=480, MarginR=190, SpeakerA=#FFFFFF, SpeakerB=#FFD166), and ./work/output_diarized.mp4 (original untouched)
- Verified post-export audit (illustrative): 2 speakers detected (SPEAKER_00=Host, SPEAKER_01=Guest), 148/150 words phoneme-aligned (98.7%), 34 cues generated with zero same-speaker overlaps
```

## Limitations

Speaker clusters are provisional labels. Do not infer identity or sensitive traits from a voice. Check overlapping speech and speaker changes manually with authorized audio, and keep intermediate tracks private.

- Running `--model large-v2 --diarize` on CPU is significantly slower than NVIDIA CUDA; on CPU-only machines, prefer `--model small --compute_type int8` for shorter clips or run diarization only when multi-speaker attribution is required.
- Speaker diarization via `pyannote` requires a user-owned Hugging Face token (`HF_TOKEN`) and manual acceptance of model terms on Hugging Face; without it, WhisperX still performs word-level forced alignment without speaker labels.
- Heavy simultaneous cross-talk (multiple speakers talking over each other) can still cause occasional word-to-speaker attribution errors that require quick review in `work/audio_16k.json`.
- Host FFmpeg builds compiled without `libass` cannot hard-burn `.ass` captions and will fall back to delivering sidecar `.srt` and `.ass` files.
- Only processes media the user owns or has explicit permission to transcribe and edit.

## Safety and side effects

- **Local shell execution & disk writes (`risk: critical`):** Runs local Python (`whisperx`) and `ffmpeg` commands, reads `HF_TOKEN` from the shell environment when `--diarize` is used, and writes intermediate/output files to `work/`.
- Always quote shell paths, pass `-n` to `ffmpeg`, and confirm before overwriting existing files or deleting originals.
- Never hardcode, print, or commit `HF_TOKEN` into scripts, markdown, or Git history.
- Install Python packages only inside an isolated `.venv` with user confirmation; never upload user audio or video files to external servers.

## Sources and related skills

- Upstream MIT repository (pinned revision `ea11fcbb9f043e5ff7712f0cfb04f597667815a4`): [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/ea11fcbb9f043e5ff7712f0cfb04f597667815a4/skills/whisperx-diarized-captions/SKILL.md)
- Companion documentation & free local 9:16 safe-zone overlay checker: [ShortsCutAI — WhisperX Diarized Captions](https://shortscutai.com/skills/whisperx-diarized-captions) · [9:16 Safe-Zone Checker](https://shortscutai.com/calculators/shorts-safe-zone-checker)
- Upstream alignment engine (BSD-2-Clause): [m-bain/whisperX](https://github.com/m-bain/whisperX)
- Related merged skills: `faster-whisper-karaoke-silence-cutter`, `ffmpeg-lufs-voiceover-mastering`
