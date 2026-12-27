#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10"]
# ///
"""Make a looping animated WebP, which GitHub shows inside a README (it does not play a committed MP4).

    uv run preview.py build/video.mp4 preview.webp [--from 0] [--dur 8] [--width 800] [--fps 12] [--quality 60]
"""
import argparse, json, subprocess, sys
from pathlib import Path
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument("video")
p.add_argument("out")
p.add_argument("--from", dest="start", type=float, default=0)
p.add_argument("--dur", type=float, default=8)
p.add_argument("--width", type=int, default=800)
p.add_argument("--fps", type=float, default=12)
p.add_argument("--quality", type=int, default=60)
a = p.parse_args()

probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "json", a.video], capture_output=True, text=True)
if probe.returncode:
    sys.exit(probe.stderr.strip())
s = json.loads(probe.stdout)["streams"][0]
w, h = a.width, round(a.width * s["height"] / s["width"] / 2) * 2
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-ss", str(a.start), "-t", str(a.dur), "-i", a.video, "-vf", f"fps={a.fps},scale={w}:{h}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, check=True).stdout
frames = [Image.frombytes("RGB", (w, h), raw[i:i + w * h * 3]) for i in range(0, len(raw) - w * h * 3 + 1, w * h * 3)]
if not frames:
    sys.exit("error: no frames in that range")
frames[0].save(a.out, save_all=True, append_images=frames[1:], duration=round(1000 / a.fps), loop=0, quality=a.quality, method=2)
print(f"{a.out}: {len(frames)} frames, {w}x{h}, {Path(a.out).stat().st_size / 1e6:.1f} MB")
