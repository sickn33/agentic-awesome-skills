# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless>=4.9", "numpy"]
# ///
"""Prepare a photograph for a film.
  uv run photo.py picture.jpg img/peak [--width 2560] [--ratio 1.7778] [--y 0.5] [--cut] [--map 0a1a2b,2f9a9c,fff3cf]
Writes img/peak.jpg, img/peak-soft.jpg (blurred, small) and, with --cut, img/peak-front.webp: everything
below the skyline, so that type can stand between the sky and the subject. --map recolours by brightness."""
import argparse, pathlib, sys
import cv2
import numpy as np

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("picture"); p.add_argument("out")
p.add_argument("--width", type=int, default=2560); p.add_argument("--ratio", type=float, default=16 / 9)
p.add_argument("--y", type=float, default=.5, help="which part to keep when cropping: 0 top or left, 1 bottom or right")
p.add_argument("--cut", action="store_true"); p.add_argument("--sky", type=float, default=.1, help="this much of the top is certainly sky")
p.add_argument("--ground", type=float, default=.8, help="everything below this is certainly ground")
p.add_argument("--dark", type=int, help="brightness 0-255 below which a point is probably ground; measured if you leave it out")
p.add_argument("--map", help="colours from dark to light, comma separated")
a = p.parse_args()

im = cv2.imread(a.picture)
if im is None: sys.exit(f"error: cannot read {a.picture}")
h, w = im.shape[:2]
if w / h < a.ratio: k = round(w / a.ratio); t = round((h - k) * a.y); im = im[t:t + k]
else: k = round(h * a.ratio); t = round((w - k) * a.y); im = im[:, t:t + k]
if im.shape[1] < a.width: print(f"warning: only {im.shape[1]} px wide after cropping; it will look soft when the camera pushes in")
W = min(a.width, im.shape[1]); H = round(W / a.ratio); im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)

src = im.copy()  # the cut is found in the original colours
if a.map:
    cols = [c.strip().lstrip("#") for c in a.map.split(",")]
    if len(cols) < 2 or any(len(c) != 6 for c in cols): sys.exit("error: --map needs two or more colours such as 0a1a2b,fff3cf")
    L = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(float)
    lo, hi = np.percentile(L, [1, 99.6]); L = np.clip((L - lo) / max(1, hi - lo), 0, 1); xs = np.linspace(0, 1, len(cols))
    im = np.dstack([np.interp(L, xs, [int(c[i:i + 2], 16) for c in cols]) for i in (4, 2, 0)]).astype(np.uint8)

out = pathlib.Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)
save = lambda name, img, *q: (cv2.imwrite(str(name), img, list(q)), print(name))
save(f"{out}.jpg", im, cv2.IMWRITE_JPEG_QUALITY, 88)
save(f"{out}-soft.jpg", cv2.GaussianBlur(cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), W / 300), cv2.IMWRITE_JPEG_QUALITY, 85)

if a.cut:  # the top is sky and the bottom is ground; GrabCut finds the edge between them
    k = max(1, W // 640); s = cv2.resize(src, (W // k, H // k), interpolation=cv2.INTER_AREA); sh, sw = s.shape[:2]
    m = np.full((sh, sw), cv2.GC_PR_BGD, np.uint8); m[:max(2, int(sh * a.sky))] = cv2.GC_BGD; m[int(sh * a.ground):] = cv2.GC_FGD
    v = s.max(axis=2); dark = a.dark or (np.median(v[:int(sh * .3)]) + np.median(v[int(sh * a.ground):])) / 2
    m[(np.arange(sh)[:, None] > sh * a.sky * 2) & (v < dark) & (m == cv2.GC_PR_BGD)] = cv2.GC_PR_FGD
    cv2.grabCut(s, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    g = np.isin(m, (1, 3)).astype(np.uint8)
    _, lab, st, _ = cv2.connectedComponentsWithStats(g); g = (lab == lab[-1, sw // 2]).astype(np.uint8)  # keep what touches the ground
    _, lab, _, _ = cv2.connectedComponentsWithStats(1 - g); g[lab != lab[0, sw // 2]] = 1                # and fill its holes
    A = cv2.GaussianBlur(cv2.resize(g.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), W / 1160)
    A = np.clip((A - .35) / .5, 0, 1); part = g.mean()
    save(f"{out}-front.webp", np.dstack([im, (A * 255).astype(np.uint8)]), cv2.IMWRITE_WEBP_QUALITY, 88)
    print(f"cutout covers {part:.0%} of the picture. Look at it" + ("" if .2 < part < .85 else ": this one has probably failed. Try --sky, --ground and --dark"))
