---
name: voxcpm-local-voice-design-clone
description: "Run OpenBMB/VoxCPM (Apache-2.0) and VoxCPM2 locally for 48 kHz multilingual Voice Design, controllable voice cloning, optional word timestamps, and FFmpeg loudness-ready narration export."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-12"
author: rhinorescuejason-cpu
tags: [voxcpm, tts, voice-design, voice-cloning, audio, ffmpeg, speech-synthesis, video]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/ea11fcbb9f043e5ff7712f0cfb04f597667815a4/LICENSE"
---

# VoxCPM2 Local Voice Design & Controllable Cloning

## Overview

This skill guides an agent through a reproducible, 100% local text-to-speech workflow using **OpenBMB/VoxCPM** (Apache-2.0) with **openbmb/VoxCPM2** weights (Apache-2.0, ~2B parameters, ~30 languages, native `48 kHz` audio output via AudioVAE V2).

Unlike hosted per-character cloud TTS APIs or paid MCP voice wrappers, VoxCPM2 runs locally for commercial-ready narration across three modes: **Voice Design** (synthesize a voice persona from a natural-language description with zero reference audio), **Controllable Cloning** (clone timbre from an authorized short reference clip while steering style/pacing), and **Ultimate Cloning** (reference clip plus exact transcript for highest speaker similarity), with optional word/character timestamps and clean `48 kHz` WAV handoff to FFmpeg mastering.

## When to Use

- Use when the user asks for local, offline-capable, Apache-2.0 commercial-ready voiceover synthesis (`48 kHz` WAV) across ~30 languages without per-character cloud TTS lock-in.
- Use when the user wants **Voice Design** from a text description (`--control` / parenthesized style prompt) or **authorized voice cloning** from a clean short reference WAV.
- Do **not** use for hosted paid Beatra MCP voice cloning (use `voice-cloning-studio`), standalone broadcast loudness mastering (pair with `ffmpeg-lufs-voiceover-mastering` after synthesis), single-speaker silence removal and karaoke captions (use `faster-whisper-karaoke-silence-cutter`), or multi-speaker podcast diarization (use `whisperx-diarized-captions`).

## Prerequisites

- **Python & PyTorch:** Python `>= 3.10` and `< 3.13`, PyTorch `>= 2.5.0`, installed inside an **isolated virtual environment** (`.venv`). Never silently install packages into system Python.
- **Hardware:** NVIDIA CUDA GPU (`CUDA >= 12.0`) recommended for the ~2B VoxCPM2 model; CPU/MPS execution is supported via the Web Demo `--device` flag or upstream C++ runtimes (`llama.cpp-omni` / `audio.cpp`), but inference will be slower on CPU.
- **Local media tooling:** `ffmpeg` and `ffprobe` on `PATH` for reference clip preparation and `48 kHz` output verification.
- **Voice rights & consent (mandatory):** Only clone voices the user owns or has explicit written permission to clone. Never commit reference WAVs, personal voice prints, or tokens into Git.
- **Network note:** First run downloads `openbmb/VoxCPM2` weights from Hugging Face (or optional ModelScope mirror) unless pre-cached locally; all synthesis and audio inspection run locally afterward.

## How It Works

### 1. Preflight environment & prepare reference audio (when cloning)

1. Verify Python version and local FFmpeg/FFprobe availability before creating `.venv`:
   ```bash
   python3 --version
   ffmpeg -version | head -n 1
   ffprobe -version | head -n 1
   ```
2. With user confirmation, create an isolated `.venv` and install `voxcpm` (add `voxcpm[timestamps]` only if word/character alignment timestamps are needed):
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install voxcpm
   ```
3. Create a working directory (`mkdir -p work`). If the user supplied a reference voice recording for cloning, inspect it and export a clean mono PCM WAV clip (always pass `-n` so original audio is never overwritten):
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_name,sample_rate,channels -of default=noprint_wrappers=1 "reference_raw.wav"
   ffmpeg -hide_banner -n -i "reference_raw.wav" -ac 1 -ar 48000 -c:a pcm_s16le "work/ref_clean.wav"
   ```
   *(VoxCPM2 natively accepts `16 kHz`–`48 kHz` clean speech references and outputs `48 kHz` studio WAV via AudioVAE V2.)*

### 2. Synthesize narration (CLI or Python API)

Choose the mode that matches the user's request and record the software version and pass an explicit `--seed` (or `seed=`) when supported for repeat comparisons; generate 1–3 seed candidates when tuning Voice Design tone.

- **Mode A — Voice Design (no reference audio required):**
  ```bash
  voxcpm design \
    --text "VoxCPM2 brings studio-quality multilingual speech synthesis." \
    --control "Calm, articulate documentary narrator, warm baritone, steady pacing" \
    --seed 42 \
    --output "work/take_seed42.wav"
  ```
- **Mode B — Controllable Voice Cloning (authorized reference audio):**
  ```bash
  voxcpm clone \
    --text "This narration matches our authorized host voice." \
    --reference-audio "work/ref_clean.wav" \
    --output "work/clone.wav"
  ```
- **Mode C — Ultimate Cloning (reference audio + exact reference transcript for maximum similarity):**
  ```bash
  voxcpm clone \
    --text "This narration uses prompt-text alignment for maximum similarity." \
    --prompt-audio "work/ref_clean.wav" \
    --prompt-text "Exact verbatim transcript of the reference clip." \
    --reference-audio "work/ref_clean.wav" \
    --output "work/clone_hifi.wav"
  ```
- **Mode D — Batch generation from a line-delimited script file:**
  ```bash
  voxcpm batch --input "work/lines.txt" --output-dir "work/batch_outs"
  ```
- **Python API equivalent (when integrating into an agent script or loading a local weights directory):**
  ```python
  import soundfile as sf
  from voxcpm import VoxCPM

  model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False)
  wav = model.generate(
      text="(Calm documentary narrator, warm baritone)VoxCPM2 runs locally at 48 kHz.",
      cfg_value=2.0,
      inference_timesteps=10,
      seed=42,
  )
  sf.write("work/take_seed42.wav", wav, model.tts_model.sample_rate)
  ```

### 3. Optional word/character timestamps for caption sync

If the user plans to align generated narration directly with subtitles, install the optional timestamps extra (`pip install "voxcpm[timestamps]"`) inside `.venv` and export timing metadata alongside the WAV:

```bash
voxcpm design \
  --text "VoxCPM2 brings studio-quality multilingual speech synthesis." \
  --output "work/take_timed.wav" \
  --timestamps \
  --timestamp-level word \
  --timestamp-language en
```

### 4. Verify 48 kHz output & hand off to loudness mastering

1. Inspect the generated WAV with `ffprobe` and verify sample rate (`48000 Hz`), duration, and non-empty PCM stream:
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_name,sample_rate,channels -of default=noprint_wrappers=1 "work/take_seed42.wav"
   ```
2. Measure integrated loudness and true peak before publishing to YouTube Shorts, TikTok, or Reels:
   ```bash
   ffmpeg -hide_banner -i "work/take_seed42.wav" -af "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=summary" -f null -
   ```
3. Report exact measured values (`sample_rate`, `duration`, `Input Integrated LUFS`, `Input True Peak dBTP`). If loudness sits outside target (`-14 LUFS`, `<= -1.0 dBTP`), hand off `work/take_seed42.wav` to the sibling **`ffmpeg-lufs-voiceover-mastering`** skill for two-pass loudness mastering.

## Examples

```text
User request: Generate a 48 kHz local English voiceover using VoxCPM2 Voice Design (no reference audio) and check if it needs loudness mastering for YouTube Shorts.
Inputs: Script text (~20 words), isolated .venv with voxcpm installed, local ffmpeg/ffprobe
Illustrative expected result:
- Created ./work/take_seed42.wav (and optional candidate ./work/take_seed43.wav) without modifying any source files
- Verified ffprobe output (illustrative): codec_name=pcm_s16le, sample_rate=48000, channels=1, duration=6.84s
- Measured loudness probe (illustrative): Input Integrated -21.8 LUFS, Input True Peak -18.1 dBTP -> flagged for two-pass -14 LUFS / -1.0 dBTP mastering via ffmpeg-lufs-voiceover-mastering
```

## Limitations

- **Hardware & VRAM:** VoxCPM2 is a ~2B diffusion-autoregressive model; CUDA GPU execution is strongly recommended for responsive synthesis, whereas CPU/MPS runs are significantly slower.
- **Stochastic output variation:** Voice Design and style-steered cloning can vary across random seeds; generate 1–3 candidates with explicit `--seed` values and audition before locking a final narration take.
- **Python version ceiling:** Upstream `voxcpm` currently specifies `Python >= 3.10` and `< 3.13` with `PyTorch >= 2.5.0`; hosts running Python 3.13+ need a 3.10–3.12 virtual environment.
- **Consent & provenance:** Voice cloning must only be executed on voices the user owns or has explicit permission to reproduce.

## Safety and side effects

- **Local shell execution, package install & disk writes (`risk: critical`):** Runs local Python (`voxcpm`) and `ffmpeg`/`ffprobe` commands, downloads multi-GB open model weights (`openbmb/VoxCPM2`) on first run unless cached, and writes WAV/timestamp outputs into `work/`.
- Always confirm with the user before creating `.venv`, installing `voxcpm`, or downloading model weights.
- Always quote file paths, pass `-n` to `ffmpeg`, and never overwrite original reference recordings.
- Never commit personal reference WAV files or private voice samples to public repositories.

## Sources and related skills

- Upstream MIT repository (pinned revision `ea11fcbb9f043e5ff7712f0cfb04f597667815a4`): [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/ea11fcbb9f043e5ff7712f0cfb04f597667815a4/skills/voxcpm-local-voice-design-clone/SKILL.md)
- Companion documentation & free local 9:16 safe-zone overlay checker: [ShortsCutAI — VoxCPM2 Local Voice Design & Clone](https://shortscutai.com/skills/voxcpm-local-voice-design-clone) · [9:16 Safe-Zone Checker](https://shortscutai.com/calculators/shorts-safe-zone-checker)
- Upstream TTS framework & weights (Apache-2.0): [OpenBMB/VoxCPM](https://github.com/OpenBMB/VoxCPM) · [openbmb/VoxCPM2](https://huggingface.co/openbmb/VoxCPM2)
- Related merged skills: `ffmpeg-lufs-voiceover-mastering`, `faster-whisper-karaoke-silence-cutter`, `whisperx-diarized-captions`
