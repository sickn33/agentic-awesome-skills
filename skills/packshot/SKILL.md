---
name: packshot
description: "Turn a 3D model file (.glb, .stl, .3mf, .obj, .ply) into a studio product photo or turntable video with one local command."
category: 3d-modeling
technologies: [3mf, glb, gltf, obj, packshot, ply, stl]
risk: critical
source: self
source_type: self
date_added: "2026-12-23"
author: ayu2310
tags: [3d, product-photography, rendering, gltf, stl, 3d-printing]
license: MIT
license_source: "LICENSE"
---

# Packshot

## Overview

Packshot takes a finished 3D file and writes a photo-like picture of it: framed, lit with soft boxes, on a clean backdrop with a real shadow. It is a small path tracer that runs in the Chrome or Edge already installed, out of sight, on the user's own computer. The model is not uploaded.

Distinction from related skills: `blender-rendering` and `blenderapi-cycles-render` drive Blender and give full control over scenes. Packshot needs no Blender and no scene setup, and does only one thing: a single product on a plain backdrop. Canonical project: https://github.com/ayu2310/packshot.

Supported inputs include GLB, self-contained glTF, STL, 3MF, OBJ and PLY. See the [pinned project guide](https://github.com/ayu2310/packshot/blob/8633e2aeaa8d648f0d87c927bc80fdfd93aeba3b/README.md) for format limits.

## When to Use

- The user wants a product shot, hero image, thumbnail, listing picture or turntable of a 3D model or 3D print file.
- You have just made a 3D model and want to see, or show, how it really looks.
- Not for rooms, props, characters in scenes, animation, or changing materials. Use a Blender skill for those.

## Prerequisites

- Node.js 18.3 or newer, and Chrome, Edge or Chromium. Set `CHROME_PATH` if it is not found.
- Network access once, to download the package from GitHub (about 15 MB). Rendering itself works offline.
- A graphics chip is optional. Without one it uses the processor and is much slower, so start with `--size 640x480`.

## How It Works

### 1. Check the input

Use the model file the user named. Prefer `.glb`: it is the only one of these formats that keeps textures, metal and glass here. STEP, FBX and `.blend` files must be exported as `.glb` first.

### 2. Take the photo

Confirm the model, output path and browser with the user. Get permission before downloading the pinned revision into a temporary directory. Review the package, dependencies, hooks and browser launch settings there. Obtain approval for installation, execution and local writes before using the command below. The `-y` flag skips a package prompt and cannot provide that approval. Prefer an already reviewed local copy.

```bash
npx -y github:ayu2310/packshot#8633e2aeaa8d648f0d87c927bc80fdfd93aeba3b model.glb -o photo.png
```

Choose an unused output path. An existing `photo.png` is replaced, so require explicit permission before overwriting it. The command refuses to write over the model.

### 3. Look at the picture and correct it

Open the image yourself before handing it over, and change only what is wrong:

| What you see | Add |
|---|---|
| The back or side is showing | `--turn 150` (degrees; the default is -30) |
| The interesting part is on top | `--tilt 35` (0 = level, 80 = from above) |
| A dark, glass or metal product looks heavy on white | `--look dark` or `--look grey` |
| An `.stl` or `.obj` needs a colour | `--paint "#e8571c"` |
| The backdrop must be a certain colour | `--color "#ffcc00"` |
| It goes on top of another design | `--transparent` (the shadow is kept) |
| All sides matter | `--spin` (writes an `.mp4` and takes minutes) |

Add `--json` to get paths, sizes and times as data. A non-zero exit code means at least one file failed; the message names the file and the reason.

## Examples

```text
User request: Make a listing photo of my printed boat in orange.
Inputs: boat.stl
Command: npx -y github:ayu2310/packshot#8633e2aeaa8d648f0d87c927bc80fdfd93aeba3b boat.stl --paint "#e8571c" -o boat-orange.png
Expected result: boat-orange.png, 1600 x 1200, the boat on a white backdrop with a soft shadow. (Illustrative.)
```

## Limitations

- One product on a plain backdrop. No scenes, props or text.
- It photographs the materials in the file. A model without materials comes out plain.
- `.obj` files lose their separate texture files. A `.gltf` must have everything inside one file. KTX2 textures are not read.
- Glass bends and tints light but does not cast bright patterns on the floor.
- A picture that looks right does not prove that the model is correct or printable.

## Safety and side effects

It downloads and runs code from GitHub (pinned to one commit above), starts an installed browser with a temporary profile, serves the model to that browser on 127.0.0.1 only, writes the picture next to the model or where `-o` says, and deletes the temporary profile. No account, key or paid service is used.

## Sources and related skills

- Project, licence and third-party notices: https://github.com/ayu2310/packshot
- Related: `blender-rendering`, `blenderapi-cycles-render`, `3d-web-experience`
