---
name: lume
description: "Diagnose invisible LUME custom elements, camera placement and sizing in a web component scene."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [lume, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# LUME scene troubleshooting

## When to Use

Diagnose invisible LUME custom elements, camera placement and sizing in a web component scene.

## Prerequisites

Inspect the host dimensions, installed LUME version and registration of lume-scene and the intended child elements. Separate server markup from browser initialization.

## How It Works

1. Check that the parent has measurable height. Identify the active camera and compare its orientation and clipping planes with a simple centered box before investigating imported geometry.
2. Reduce the scene to one known-size object with suitable lighting. Restore ancestor transforms, model scale and materials one at a time. Check resizing and a second mount for stale listeners.

## Examples

> A product preview vanishes when moved into a collapsible panel.

### Verification

Compare host bounds before and after expansion. If height stays zero, resolve the layout constraint before changing the camera. Verify the reference box after reopening.

## Limitations

A visible box does not establish that external assets loaded. Without WebGL support, retain a static accessible fallback and report the limitation.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/lume/lume/tree/6336e365f1c02af6316017bcd6d7f79bd2efe13b)
