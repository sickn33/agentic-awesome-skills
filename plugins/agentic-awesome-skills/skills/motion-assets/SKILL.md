---
name: "motion-assets"
description: "Plans and generates the images and video clips an animated website needs with AI image and video models, without wasting money."
risk: "critical"
source: "https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/motion-assets/SKILL.md"
source_repo: "Moh4696/open-3d-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/LICENSE"
---

# Motion assets

## When to Use

Plans and generates the images and video clips an animated website needs with AI image and video models, without wasting money. Covers proposing the concept and asset list with exact prompts and costs before spending, keeping one style across every asset, start and end frames for clips that chain or loop, choosing a model by what it can do, calibrating cost, staying under rate limits, recovering failed jobs, fixing loops and outpaints, and logging every prompt so the project can be rebuilt. Use whenever a site needs generated heroes, characters, product shots, textures, background loops or camera-move clips, or when someone says "use Higgsfield", "use Runway", "use Kling", "use Veo", "generate the assets" or "animate this image".

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/motion-assets/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/Moh4696/open-3d-skills/tree/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/motion-assets). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Generated assets make or break an animated site, and they cost real money per attempt. This skill is the production discipline around the models: decide everything that can be decided before spending, make every asset in one look, generate in the order that lets later assets anchor on earlier ones, check each one with numbers, and write it all down.

## Tools

| Script | What it does |
| --- | --- |
| [`scripts/loop_check.py`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/motion-assets/scripts/loop_check.py) | Scores how well a clip loops, finds the best loop point, trims and cross-fades it |
| [`scripts/paste_back.py`](https://github.com/Moh4696/open-3d-skills/blob/abb53d2322de84e18c644c4fb43bbddd2cb6ca7e/skills/motion-assets/scripts/paste_back.py) | Puts the original pixels back into an outpainted image (outpainting re-renders the middle too) |

Related: `alpha-cutout` (clips that need transparency), `scroll-film` (`prep.py seams` scores joins between chained clips), `cursor-rig` (head-turn clips).

Needs Python 3.9+, `pip install numpy opencv-python-headless`, ffmpeg.

## Before spending anything

Write a short plan and show it to the person paying:

1. **The concept in two sentences**, and what moves on the page.
2. **The asset list**: every image and clip, its size and aspect, its role on the page, and its exact prompt.
3. **The model for each**, chosen by capability (table below), and **the cost** of each and in total. Calibrate first: run one still and one short clip, read what was charged, then estimate the rest from that. Plans and prices change; never quote a price from memory.
4. **What the visitor sees with reduced motion** and on a phone.

Get a yes, then generate.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Choose models by capability · One look across every asset · Generation order
