---
name: "cursor-rig"
description: "Makes a painted or illustrated character turn its head to follow the visitor's cursor, looking like one continuous painting that moves, without a 3D model or face tracking."
risk: "critical"
source: "https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/cursor-rig/SKILL.md"
source_repo: "Moh4696/open-3d-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/LICENSE"
---

# Cursor rig

## When to Use

Makes a painted or illustrated character turn its head to follow the visitor's cursor, looking like one continuous painting that moves, without a 3D model or face tracking. Generates head-pose keyframes with an image-editing model and head-turn clips with an image-to-video model, then builds a pose grid on one fixed body (selected by measured head position, aligned, masked, with optical-flow in-betweens) and plays it with a spring-driven canvas player that also blinks. Use when someone wants a hero character, mascot or portrait whose eyes or face follow the mouse, a "look at the cursor" effect, or an illustration that reacts to the visitor.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/cursor-rig/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/Moh4696/open-3d-skills/tree/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/cursor-rig). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

A character who looks at you is the strongest hero a page can have. Building one in 3D means modelling, rigging and matching a painting's style, and the result never quite looks like the painting. This skill keeps the painting. It renders the head in every direction once, as a grid of poses, and at runtime shows the pose that faces the cursor. With 19 yaw steps and 8 pitch rows, the turn reads as continuous.

## Tools

| File | What it does |
| --- | --- |
| [`scripts/build_rig.py`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/cursor-rig/scripts/build_rig.py) | Turns head-turn clips into `row_N.webp` pose strips, `plate.webp` and `rig.json` |
| [`assets/rig.js`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/cursor-rig/assets/rig.js) | Loads the rig, places a canvas over the head, follows the pointer with a spring, blinks, glances about when idle |

Needs Python 3.9+, `pip install numpy opencv-python-headless`, ffmpeg, an image-editing model and an image-to-video model that accepts start and end frames (see `motion-assets`).

## Pipeline

### 1. The plate

The plate is the character facing forward: the one image every pose is built on. Upscale the source illustration to at least 1440 px tall. If the hero needs to be wider than the character, outpaint the sides for the page, but build the rig on the square or portrait crop around the character. Outpainting models re-render the whole image, so paste the original pixels back over the middle afterwards.

### 2. Keyframes

With an image-editing model, make the head turned to each extreme from the plate: left, right, up, down, and the four diagonals. The prompt must pin everything except the head:

> Same character, same painting, same framing and crop. Only the head turns to look toward the left edge of the image, about 40 degrees. Hair, face, skin, shirt, hands, body pose, background and brush style stay exactly the same. No new objects.

Flick between the plate and each keyframe at full size. Only the head may change. Models that hold framing almost pixel-exact are worth paying for here; a keyframe with a shifted shoulder costs a whole row.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Budget · Accessibility
