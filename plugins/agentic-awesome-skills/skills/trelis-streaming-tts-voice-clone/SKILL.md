---
name: trelis-streaming-tts-voice-clone
description: "Set up Trelis/streaming-text-to-speech-1-en (Apache-2.0, Qwen3-TTS 0.6B) for 240ms clocked English voice cloning with SHA-256 safetensors verification, spoken-form normalization, and -14 LUFS FFmpeg mastering."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2026-12-30"
author: rhinorescuejason-cpu
tags: [tts, voice-cloning, streaming-audio, qwen3-tts, apache-2, ffmpeg, lufs, narration]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/288e8e44623b5c56383e4a6684b326c3e0569d51/LICENSE"
---

# Trelis Streaming TTS (Apache-2.0) Real-Time English Voiceover and Clone Skill

## Overview

When building local English narration or low-latency voice-agent pipelines without copyleft or revenue-gated weights, **Trelis/streaming-text-to-speech-1-en** (`Apache-2.0`, fine-tuned from `Qwen/Qwen3-TTS-12Hz-0.6B-Base`) emits **24 kHz audio on an 80 ms frame clock with a fixed 240 ms (3-tick) lookahead**, stops cleanly on short 1–3 word turns, and clones global English accents from a 3–10 second reference clip. This skill covers isolated venv setup, pinned Hugging Face snapshot downloads with `SHA256SUMS.txt` verification, non-destructive (`-n`) 24 kHz reference prep, spoken-form preprocessing, and `-14 LUFS` FFmpeg mastering.

## When to Use

- Use when a developer or English-language creator needs permissive `Apache-2.0` local streaming TTS or authorized English voice cloning with predictable 240 ms lookahead.
- Use when preparing clean mono 24 kHz reference audio and mastering exported 24 kHz narration up to 48 kHz `-14 LUFS` for YouTube, Shorts, or podcasts.
- Do not use for non-English languages (this model is strictly English-only), and never clone any voice without explicit owner consent.

## Prerequisites and Guardrails (Confirm With User First)

1. **Consent & Voice Rights:** Only clone your own voice or a voice with explicit written permission.
2. **Confirm Environment & Weight Downloads:** Ask the user before creating `.venv-trelis-tts`, installing PyTorch/Transformers dependencies, or downloading model weights from Hugging Face.
3. **Safetensors Integrity:** Upstream weights ship strictly as `.safetensors` with `SHA256SUMS.txt` (zero pickle files). Verify hashes before loading weights.
4. **Non-Destructive Audio Writes:** Always pass `-n` (no-clobber) to FFmpeg so source recordings and previous renders in `./tts_out/` are never overwritten.

## How It Works

### Step 1: Prepare an Isolated Python Environment and Verify Pinned Weights

Confirm with the user before creating the venv and installing pinned packages (`torch>=2.6`, `transformers==5.27.1`, `safetensors`, `huggingface-hub`, `soundfile`, `scipy`, `soxr`):

```bash
python3 -c 'import sys; assert sys.version_info >= (3,11)' || exit 1
python3 -m venv .venv-trelis-tts
source .venv-trelis-tts/bin/activate
pip install --upgrade "torch>=2.6" "transformers==5.27.1" "safetensors>=0.4" "huggingface-hub>=2.4.0" "numpy>=2.0" "scipy>=1.14" "soundfile>=0.13" "soxr>=0.5"
```

Download the pinned model and tokenizer snapshots, then verify `SHA256SUMS.txt`:

```bash
python3 - <<'PY'
from huggingface_hub import snapshot_download
import subprocess
model_dir = snapshot_download("Trelis/streaming-text-to-speech-1-en", revision="d896c53277a6cdca8d5e429cf6ee1699470a4f25")
tok_dir = snapshot_download("Qwen/Qwen3-TTS-Tokenizer-12Hz", revision="7dd38ad4e9bad454aae9cd937d0cd577604fe229")
print("MODEL_DIR:", model_dir)
print("TOKENIZER_DIR:", tok_dir)
subprocess.run(["shasum", "-a", "256", "-c", "SHA256SUMS.txt"], cwd=model_dir, check=True)
PY
```

The model manifest does not authenticate the tokenizer. Check the tokenizer files against trusted upstream digests for the pinned revision before inference. Stop if unavailable or mismatched.

### Step 2: Prepare a Clean 3–10s 24 kHz Mono Voice Reference (Non-Destructive)

- **Zero-prep start:** Use one of the 3 bundled voices inside `<MODEL_DIR>/voices/`: `aoife.flac` (Irish), `oliver.flac` (British), or `maya.flac` (American).
- **Authorized custom voice clip:** Trim leading silence and resample non-destructively (`-n`) to 24 kHz mono PCM WAV, and record its exact verbatim transcript for ICL mode:

```bash
mkdir -p tts_out
ffmpeg -n -i raw_ref_voice.wav -ss 0 -t 8 \
  -af "highpass=f=80,silenceremove=start_periods=1:start_threshold=-40dB" \
  -ac 1 -ar 24000 -c:a pcm_s16le tts_out/ref_voice_24k.wav
```

### Step 3: Normalize Text to Spoken-Form English and Apply Recommended Inference Parameters

Because 240 ms clocked streaming speaks before seeing the full sentence, expand numbers, prices, and codes into spoken English beforehand (e.g., `"twenty-four dollars and fifty cents"` instead of `"$24.50"`, `"order seven seven four nine"` instead of `"order #7749"`), keeping natural punctuation (`!`, `?`, `...`).

Recommended production parameters from the upstream model card (used with the reference runtime modules `delayed_streams_mouth.py` and `en_spoken_normalizer.py` in `https://huggingface.co/spaces/Trelis/streaming-text-to-speech-1-en`):
- `lead_mode="icl_multiturn"`, `lead_frames=3` (240 ms lookahead, 80 ms frame clock, 24 kHz output)
- `do_sample=True`, `temperature=0.80`, `top_k=50`, `repetition_penalty=1.05`, `subtalker_dosample=False`

Use a reviewed local copy of the reference runtime to synthesize the approved script with the selected reference and transcript. Save mono 24 kHz PCM to a new `tts_out/narration_24k.wav`. Verify the sample rate and listen for transcription errors. If the runtime is unavailable or the output already exists, stop before mastering.

### Step 4: Resample and Master Narration to 48 kHz `-14 LUFS` (Read-Back Verified)

Upsample rendered 24 kHz narration (`tts_out/narration_24k.wav`) to 48 kHz AAC and normalize non-destructively (`-n`) to `-14 LUFS` / `-1.0 dBTP`:

```bash
ffmpeg -n -i tts_out/narration_24k.wav \
  -af "highpass=f=80,loudnorm=I=-14:TP=-1.0:LRA=11" \
  -c:a aac -b:a 192k -ar 48000 tts_out/narration_48k_lufs14.m4a

ffmpeg -hide_banner -i tts_out/narration_48k_lufs14.m4a -af "ebur128=peak=true" -f null - 2>&1 | tail -n 18
```

## Examples

Verified local Step 2 and Step 4 FFmpeg commands on `ffmpeg 9.0.1` (`macOS arm64`) against a synthetic 9.0s 44.1 kHz stereo WAV containing 0.4s of leading silence:
1. Step 2 trimmed leading silence and wrote `ref_voice_24k.wav`: `pcm_s16le`, `24000 Hz`, `channels=1`, `duration=8.000000s`, `384,078 bytes`.
2. Step 4 mastered and upsampled into `narration_48k_lufs14.m4a`: `aac`, `48000 Hz`, `159.9 kbps`, `duration=8.000000s`.
3. `ffmpeg -af "ebur128=peak=true" -f null -` measured `Integrated loudness: I: -14.0 LUFS`, `True peak: -9.2 dBFS`.

## Limitations

- Strictly English-only; multilingual dubbing requires a separate model.
- Very quiet source recordings below `-40 dB` average level can be stripped by `silenceremove=start_threshold=-40dB`; check input level first if your mic recording is unusually quiet.
- Live GPU/CPU PyTorch model inference requires downloading the pinned Hugging Face weights and Space runtime modules (`delayed_streams_mouth.py`, `en_spoken_normalizer.py`).

## Safety and Side Effects

- **Explicit user confirmation:** Confirm before creating `.venv-trelis-tts`, installing Python packages, or downloading multi-hundred-MB Hugging Face snapshots.
- **No pickle deserialization:** Upstream ships `.safetensors` with `SHA256SUMS.txt` verification.
- **Non-destructive audio processing:** Both Step 2 and Step 4 enforce `-n` no-clobber writes and leave raw voice files intact.

## Sources and Related Skills

- Upstream MIT skill, pinned at `288e8e44623b5c56383e4a6684b326c3e0569d51`: https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/288e8e44623b5c56383e4a6684b326c3e0569d51/skills/trelis-streaming-tts-voice-clone/SKILL.md
- Upstream Apache-2.0 model: https://huggingface.co/Trelis/streaming-text-to-speech-1-en
- Skill reference page: https://shortscutai.com/skills/trelis-streaming-tts-voice-clone
- Related loudness mastering skill: `ffmpeg-lufs-voiceover-mastering`
