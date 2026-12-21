---
name: konva
description: "Diagnose Konva canvas editor drift during zoom, dragging and nested group transforms."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [konva, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Konva editor coordinates

## When to Use

Diagnose Konva canvas editor drift during zoom, dragging and nested group transforms.

## Prerequisites

Identify the Stage, Layer and destination Group. Record which coordinate space the model stores and whether the canvas is CSS-scaled.

## How It Works

1. Read the stage pointer and handle a missing value. Convert it to group space with group.getRelativePointerPosition() or apply a copied, inverted absolute transform to the stage point.
2. For pointer-centered zoom, preserve the pre-zoom local anchor. Recompute the translation after scaling and avoid applying device pixel ratio a second time. Persist model coordinates at drag end.

## Examples

> Place a pin at stage point (140, 90) inside a group translated by (20, 10) and scaled by two.

### Verification

Expect local coordinates (60, 40). Project them forward to recover the pointer and repeat after another zoom.

## Limitations

Simple subtraction fails under rotation. Singular transforms have no inverse. Avoid serializing event handlers as part of the drawing model.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/konvajs/konva/tree/b836e3c6a0cdda3995e67a6f8a3acf62213e270b)
