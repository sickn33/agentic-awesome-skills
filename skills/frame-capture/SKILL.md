---
name: "frame-capture"
description: "Records any web page (three.js, WebGL, canvas, GSAP, CSS animation, scroll-driven video) to a perfectly smooth 60 fps MP4 by running the page on a virtual clock, one exact frame at a time."
risk: "critical"
source: "https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture/SKILL.md"
source_repo: "Moh4696/open-3d-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/LICENSE"
---

# Frame capture

## When to Use

Records any web page (three.js, WebGL, canvas, GSAP, CSS animation, scroll-driven video) to a perfectly smooth 60 fps MP4 by running the page on a virtual clock, one exact frame at a time, and puts two recordings against each other as a labelled stacked or side-by-side comparison. Use when someone wants a video of a site, a demo clip for X or YouTube, a scroll-through, a showcase reel of a 3D scene, or a "model A vs model B" comparison video. Also use when a screen recording of an animated page stutters or drops frames.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/Moh4696/open-3d-skills/tree/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Screen recorders capture whatever the GPU managed to draw in real time, so a heavy scene stutters and a scroll-through looks hand-held. This skill records differently. Before the page's own scripts run, its clock is replaced: `performance.now`, `Date.now` and `requestAnimationFrame` read a virtual time, CSS animations and transitions are pinned to it, and every `<video>` is paused and seeked to it. Each output frame advances the clock by exactly 1/60 s, runs one frame, and takes a screenshot. A frame can take two seconds to render and the video still plays at a perfect 60 fps.

## Tools

| Script | What it does |
| --- | --- |
| [`scripts/record.py`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture/scripts/record.py) | Records a URL to MP4 with scroll keys, pointer motion and a ready condition |
| [`scripts/compare.py`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture/scripts/compare.py) | Stacks two clips (or sets them side by side) with labels and rounded panels |
| [`scripts/serve.py`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture/scripts/serve.py) | Static server that answers HTTP Range requests, so videos can seek |

Needs Python 3.9+, `pip install playwright pillow`, `python3 -m playwright install chromium webkit`, and ffmpeg on PATH.

## Run

1. **Serve the page with [`scripts/serve.py`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/frame-capture/scripts/serve.py)**, never `python3 -m http.server`. The built-in server ignores Range requests. The browser then cannot seek any video it serves (`video.seekable` is empty) and every recorded video holds its first frame. `record.py` warns when it sees this.

   ```bash
   python3 scripts/serve.py path/to/site --port 8000
   ```

2. **Make a fast timing pass first.** Ten frames a second shows the choreography in seconds instead of minutes:

   ```bash
   python3 scripts/record.py http://127.0.0.1:8000/ /tmp/check.mp4 --seconds 20 --fps 8 \
     --scroll "0:0 2.5:0 9:40% 12:40% 19:100%" --pointer drift
   ```

   Watch it, adjust the keys, repeat. Only then render the full clip.

3. **Render the final.** `--size` is the CSS viewport and `--dpr` multiplies it. `--size 1920x1080 --dpr 1` makes 1080p; `--size 1280x720 --dpr 1.5` makes the same 1920x1080 with a larger layout. Output is H.264, CRF 16, yuv420p, BT.709 tags, faststart, no audio.

   ```bash
   python3 scripts/record.py http://127.0.0.1:8000/ out.mp4 --seconds 20 --fps 60 \
     --scroll "0:0 2.5:0 9:40% 12:40% 19:100%" --pointer drift --ready "window.__ready === true"
   ```

4. **Look at the result** before handing it over. Pull frames at the moments that matter (`ffmpeg -ss 9 -i out.mp4 -frames:v 1 f.png`) and check them: first frame, every scroll stop, the last frame.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Make the page recordable · Browsers · Comparisons
