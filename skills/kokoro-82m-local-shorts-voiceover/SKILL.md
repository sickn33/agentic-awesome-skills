---
name: kokoro-82m-local-shorts-voiceover
description: "Run hexgrad/kokoro (Apache-2.0, 82M params) locally on laptops for fast zero-subscription YouTube Shorts voiceovers, then concatenate and master 24 kHz WAVs to 48 kHz -14 LUFS via FFmpeg."
category: media
risk: critical
source: community
source_repo: rhinorescuejason-cpu/ai-video-agent-skills
source_type: community
date_added: "2027-01-01"
author: rhinorescuejason-cpu
tags: [tts, kokoro, voiceover, apache-2, shorts, ffmpeg, lufs, local-audio]
license: "MIT"
license_source: "https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/6872d2c257644ae0b2337415983a65679680fa4b/LICENSE"
---

# Kokoro-82M (Apache-2.0) Local Laptop Voiceover Skill for YouTube Shorts

## Overview

When a creator or coding agent wants fast, commercially permissive (`Apache-2.0`) local voiceovers on a standard laptop without GPU clusters or monthly TTS subscriptions, **Kokoro-82M** (`hexgrad/kokoro`, 82 million parameters) synthesizes natural 24 kHz speech locally via `pip install kokoro`. This skill covers isolated virtual-environment setup, chunked 24 kHz WAV synthesis into `./kokoro_out/`, non-destructive (`-n`) FFmpeg concatenation with leading-silence removal, 48 kHz upsampling, and `-14 LUFS` loudness mastering + read-back verification.

## When to Use

- Use when generating English narration locally on consumer laptops/CPUs with permissive `Apache-2.0` model weights and zero per-character API fees.
- Use when stitching Kokoro's sequential 24 kHz WAV chunks into a single broadcast-ready 48 kHz `-14 LUFS` track for YouTube Shorts, Reels, or TikTok.
- Do not use for arbitrary zero-shot voice cloning (Kokoro-82M uses built-in voice presets such as `af_heart`).

## Prerequisites and Guardrails (Confirm With User First)

1. **Confirm Environment & Weight Downloads:** Ask the user before installing `espeak-ng`, creating `.venv-kokoro`, installing `kokoro>=0.9.4` and `soundfile`, or downloading Kokoro-82M weights from Hugging Face.
2. **Permissive License Scope:** Both `hexgrad/kokoro` and `hexgrad/Kokoro-82M` weights are `Apache-2.0`.
3. **Non-Destructive Audio Writes:** Write all generated WAV chunks and final masters into `./kokoro_out/` using FFmpeg `-n` (no-clobber) so previous takes are never overwritten.

## How It Works

### Step 1: Install `espeak-ng` and `kokoro` in an Isolated Virtual Environment

Confirm with the user before installing system and Python dependencies:

```bash
# macOS (Homebrew): brew install espeak-ng
# Ubuntu/Debian:    sudo apt-get install -y espeak-ng
python3 -m venv .venv-kokoro
source .venv-kokoro/bin/activate
pip install --upgrade "kokoro>=0.9.4" soundfile
```

### Step 2: Synthesize Sequential 24 kHz WAV Chunks From `script.txt`

Use `KPipeline` (`lang_code="a"` for American English, `"b"` for British English) and a built-in voice preset such as `af_heart`:

```python
from pathlib import Path
from kokoro import KPipeline
import soundfile as sf

out_dir = Path("kokoro_out")
out_dir.mkdir(exist_ok=True)
script_text = Path("script.txt").read_text(encoding="utf-8")

pipeline = KPipeline(lang_code="a")
parts = []
for i, (_gs, _ps, audio) in enumerate(pipeline(script_text, voice="af_heart")):
    wav_path = out_dir / f"part_{i:03d}.wav"
    sf.write(str(wav_path), audio, 24000)
    parts.append(wav_path.name)

(out_dir / "concat.txt").write_text("\n".join(f"file '{p}'" for p in parts), encoding="utf-8")
print(f"Wrote {len(parts)} chunks into {out_dir}")
```

### Step 3: Concatenate, Trim Leading Silence, Resample to 48 kHz and Master to `-14 LUFS`

Stitch all 24 kHz WAV chunks cleanly and master non-destructively (`-n`) into `kokoro_out/voiceover_48k_lufs14.m4a`:

```bash
ffmpeg -n -hide_banner -f concat -safe 0 -i kokoro_out/concat.txt \
  -af "highpass=f=80,silenceremove=start_periods=1:start_threshold=-40dB,loudnorm=I=-14:TP=-1.0:LRA=11" \
  -c:a aac -b:a 192k -ar 48000 kokoro_out/voiceover_48k_lufs14.m4a
```

### Step 4: Verify Duration, Sample Rate, and Integrated Loudness Read-Back

```bash
ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_name,sample_rate,bit_rate \
  -of compact kokoro_out/voiceover_48k_lufs14.m4a

ffmpeg -hide_banner -i kokoro_out/voiceover_48k_lufs14.m4a -af "ebur128=peak=true" -f null - 2>&1 | tail -n 18
```

- Confirm `sample_rate=48000`, integrated loudness (`I:`) near `-14.0 LUFS`, and true peak `<= -1.0 dBFS`.

## Examples

Verified Step 3 and Step 4 locally on `ffmpeg 9.0.1` (`macOS arm64`) using two synthetic 24 kHz mono WAV chunks (`3.3s` with `0.3s` leading silence + `2.5s`, total `5.8s`):
1. Step 3 concatenated both chunks, trimmed the `0.3s` leading silence, resampled to 48 kHz AAC, and wrote `voiceover_48k_lufs14.m4a` (`duration=5.500021s`, `113,292 bytes`, `sample_rate=48000`, `161.5 kbps`).
2. Step 4 `ebur128` read-back measured `Integrated loudness: I: -13.9 LUFS`, `LRA: 0.1 LU`, `True peak: -9.0 dBFS`.

## Limitations

- Kokoro-82M uses built-in voice presets rather than arbitrary zero-shot voice cloning.
- Very quiet speech chunks below `-40 dB` average level can be trimmed by `silenceremove=start_threshold=-40dB`; inspect input level first if your source is unusually quiet.
- Live Step 2 synthesis requires installing `espeak-ng`, `kokoro`, and downloading Kokoro-82M weights from Hugging Face.

## Safety and Side Effects

- **Explicit user confirmation:** Confirm before installing `espeak-ng`, creating `.venv-kokoro`, or downloading model weights.
- **Non-destructive audio processing:** Step 3 enforces FFmpeg `-n` (no-clobber) so existing output files are never overwritten; Step 4 is strictly read-only (`-f null -`).

## Sources and Related Skills

- Upstream MIT skill, pinned at `6872d2c257644ae0b2337415983a65679680fa4b`: https://github.com/rhinorescuejason-cpu/ai-video-agent-skills/blob/6872d2c257644ae0b2337415983a65679680fa4b/skills/kokoro-82m-local-shorts-voiceover/SKILL.md
- Upstream Apache-2.0 library & weights: https://github.com/hexgrad/kokoro
- Skill reference page: https://shortscutai.com/skills/kokoro-82m-local-shorts-voiceover
- Related loudness mastering skill: `ffmpeg-lufs-voiceover-mastering`
