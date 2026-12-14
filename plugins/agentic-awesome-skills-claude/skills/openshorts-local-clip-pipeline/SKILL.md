---
name: openshorts-local-clip-pipeline
description: "Deploy and operate mutonby/openshorts (MIT) locally via Docker Compose for watermark-free long-to-short 9:16 video clipping, active face-tracking or split-screen podcast framing, and FFmpeg safe-zone/loudness QA."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-14"
author: rhinorescuejason-cpu
tags: [openshorts, docker, ffmpeg, video, youtube-shorts, podcast, clipping, subtitles]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/e28e30500f322e6c51a38f9f13b82f1f34b97699/LICENSE"
---

# OpenShorts (MIT) Self-Hosted Long-to-Shorts Clip Pipeline

## Overview

This skill guides an agent through standing up and operating **mutonby/openshorts** (MIT) locally via **Docker Compose** to convert long-form YouTube videos, webinars, and multi-speaker podcasts into watermark-free `1080x1920` (`9:16`) vertical Shorts with viral moment detection, smart reframing (`TRACK`, `SPLIT`, `SCREENCAST`, `GENERAL`), and word-level captions, followed by read-only `ffprobe` / `loudnorm` and safe-zone QA.

Unlike per-minute cloud clipping SaaS or raw FFmpeg silence-trimming scripts, OpenShorts automates full long-to-short extraction (MediaPipe + YOLOv8 face tracking, two-speaker stacked split-screen, and `faster-whisper` captions) on your own hardware using either a user-supplied Gemini API key or a local OpenAI-compatible LLM (`LLM_BASE_URL` such as Ollama/LM Studio/vLLM).

## When to Use

- Use when the user asks to self-host a watermark-free, long-to-short `9:16` video clipping pipeline locally via Docker Compose (CPU default or optional NVIDIA NVENC GPU).
- Use when the user wants automated active-speaker face-tracking (`TRACK`) or stacked two-speaker podcast framing (`SPLIT`) on long recordings without per-minute cloud seat fees.
- Do **not** use for single-clip silence trimming only (use `faster-whisper-karaoke-silence-cutter`), multi-speaker phoneme diarized `.ass`/`.srt` export alone (use `whisperx-diarized-captions`), local voice synthesis (use `voxcpm-local-voice-design-clone`), or standalone `-14 LUFS` audio mastering (pair with `ffmpeg-lufs-voiceover-mastering`).

## Prerequisites

- **Docker Engine & Docker Compose:** `docker` and `docker compose` available on `PATH`, with at least **8 GB RAM** available on the host (expect ~5–8 minutes per 8-minute video on CPU, or ~1 minute with an NVIDIA NVENC GPU and 8 GB+ VRAM).
- **Local QA tooling:** `ffmpeg` and `ffprobe` on `PATH` for post-export stream inspection and loudness measurement.
- **LLM / API key choice (confirm with user before launch):**
  - Default upstream path uses a user-supplied **Google Gemini API key** entered in the local Settings UI (`http://localhost:5175`), or
  - 100% local transcript-only moment detection via an OpenAI-compatible local server (`LLM_BASE_URL`, e.g., Ollama, LM Studio, or vLLM).
  - Optional keys (ElevenLabs, fal.ai, Upload-Post) are strictly opt-in. Never hardcode, print, or commit `.env` secrets or API keys into Git.
- **Rights & privacy:** Only process videos the user owns or has explicit permission to repurpose.
- **Network note:** Building images (`docker compose up --build`) pulls container layers and model weights on first run; if a Gemini key is configured, transcript/frame analysis calls Google's API unless `LLM_BASE_URL` points to a local server.

## How It Works

### 1. Preflight host tooling & clone repository (with user confirmation)

1. Verify Docker, Docker Compose, and FFmpeg/FFprobe availability before cloning or building images:
   ```bash
   docker --version
   docker compose version
   ffmpeg -version | head -n 1
   ffprobe -version | head -n 1
   ```
2. With explicit user confirmation, clone `mutonby/openshorts` into a fresh workspace and initialize `.env` from `.env.example` without committing `.env`:
   ```bash
   git clone https://github.com/mutonby/openshorts.git
   cd openshorts
   cp .env.example .env
   ```
   - Confirm `.env` is gitignored before adding any optional variables (such as `LLM_BASE_URL` for a local Ollama/LM Studio server).

### 2. Launch local stack (CPU default or optional NVIDIA NVENC GPU)

- **CPU default launch:**
  ```bash
  docker compose up --build
  ```
- **Optional NVIDIA GPU acceleration (only if `nvidia-smi` and NVIDIA Container Toolkit are present):**
  1. Create a local `docker-compose.override.yml` next to `docker-compose.yml` enabling `args: { GPU: "1" }` and `capabilities: [gpu, video]` on the `backend` service (per upstream docs, `GPU: "1"` adds ~2 GB for cuBLAS/cuDNN and `onnxruntime-gpu`, and `video` is required for NVENC).
  2. Set the GPU variables in `.env`:
     ```env
     WHISPER_DEVICE=cuda
     FFMPEG_ENCODER=auto
     ASR_GPU_CONCURRENCY=1
     ```
  3. Build and start detached, then inspect backend logs on the first job to verify the selected encoder (`h264_nvenc` or automatic `libx264` fallback) and transcription device:
     ```bash
     docker compose up --build -d
     docker compose logs --tail=60 backend
     ```

### 3. Configure keys & generate 9:16 clips in the local UI

1. Direct the user to open `http://localhost:5175` in their browser.
2. Have the user enter their own API key in **Settings** (or confirm `LLM_BASE_URL` local LLM mode so the dashboard skips asking for a Gemini key).
3. Submit an authorized long-form video in **Clip Generator** and verify layout selection matches the source:
   - Single talking head -> `TRACK` (MediaPipe + YOLOv8 active face tracking);
   - Two-speaker podcast/interview -> `SPLIT` (both speakers stacked vertically with captions on the seam);
   - Tutorial / demo -> `SCREENCAST` (screen over presenter).

### 4. Post-export safe-zone & loudness QA (read-only)

1. Inspect each exported `9:16` MP4 with `ffprobe` to verify dimensions (`1080x1920`), H.264 video stream, frame rate, and AAC/PCM audio stream:
   ```bash
   ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate,channels -of default=noprint_wrappers=1 "export_9x16.mp4"
   ```
2. Check integrated loudness and true peak before uploading to YouTube Shorts, TikTok, or Instagram Reels:
   ```bash
   ffmpeg -hide_banner -i "export_9x16.mp4" -af "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=summary" -f null -
   ```
   - Report measured `width x height`, `duration`, `Input Integrated LUFS`, and `Input True Peak dBTP`. If audio sits outside `-14 LUFS` / `<= -1.0 dBTP`, hand off to the sibling **`ffmpeg-lufs-voiceover-mastering`** skill.
3. Check that burned-in captions stay clear of platform UI danger zones (top `14%`, bottom `24%`, right `17%`; caption sweet spot `56%–74%` vertical height).

## Examples

```text
User request: Set up OpenShorts locally with Docker Compose on CPU to clip our 20-minute two-speaker podcast into watermark-free 9:16 Shorts and verify the exported clip specs.
Inputs: Host with Docker 29.x + Docker Compose v5.x + 16 GB RAM, authorized podcast.mp4, user-supplied Gemini key (or local Ollama LLM_BASE_URL)
Illustrative expected result:
- Cloned mutonby/openshorts, initialized untracked .env from .env.example, launched local UI at http://localhost:5175
- Generated SPLIT two-speaker 9:16 clip (original source untouched)
- Verified post-export QA (illustrative): codec_name=h264, 1080x1920, 30/1 fps, aac 48000 Hz, Input Integrated -21.8 LUFS / -16.1 dBTP -> flagged for -14 LUFS mastering via ffmpeg-lufs-voiceover-mastering
```

## Limitations

- **CPU render speed:** CPU-only containers typically take ~5–8 minutes per 8-minute source video; NVIDIA NVENC reduces this to ~1 minute but requires 8 GB+ VRAM and NVIDIA Container Toolkit.
- **Image & model footprint:** First-time `docker compose up --build` downloads multi-GB Docker images and ML weights (plus ~2 GB extra when `GPU: "1"` is enabled).
- **Local LLM scope:** Per upstream docs, pointing `LLM_BASE_URL` to a local LLM handles transcript-only viral moment selection, while frame-aware visual features still require a multimodal Gemini key.
- **Content rights:** Only process media the user owns or has explicit permission to clip and redistribute.

## Safety and side effects

- **Container build, local service & network calls (`risk: critical`):** Clones a remote Git repository, builds and runs Docker containers exposing `http://localhost:5175`, downloads container/model weights on first run, and sends transcripts/frames to external AI APIs if the user supplies cloud API keys (unless configured for a local `LLM_BASE_URL`).
- Always confirm with the user before cloning, running `docker compose up --build`, or enabling GPU overrides.
- Never hardcode, echo, or commit `.env` files or API keys (Gemini, ElevenLabs, fal.ai, Upload-Post) into version control or logs.
- Never overwrite original source recordings; keep post-export `ffprobe` / `ffmpeg -f null -` QA commands strictly read-only.

## Sources and related skills

- Upstream MIT repository (pinned revision `e28e30500f322e6c51a38f9f13b82f1f34b97699`): [rhinorescuejason-cpu/ai-video-agent-skills](https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/e28e30500f322e6c51a38f9f13b82f1f34b97699/skills/openshorts-local-clip-pipeline/SKILL.md)
- Companion guide & free local 1080x1920 9:16 safe-zone overlay checker: [ShortsCutAI — OpenShorts Local Clip Pipeline](https://shortscutai.com/skills/openshorts-local-clip-pipeline) · [9:16 Safe-Zone Checker](https://shortscutai.com/calculators/shorts-safe-zone-checker)
- Upstream open-source project (MIT): [mutonby/openshorts](https://github.com/mutonby/openshorts)
- Related merged skills: `ffmpeg-lufs-voiceover-mastering`, `faster-whisper-karaoke-silence-cutter`, `whisperx-diarized-captions`, `voxcpm-local-voice-design-clone`
