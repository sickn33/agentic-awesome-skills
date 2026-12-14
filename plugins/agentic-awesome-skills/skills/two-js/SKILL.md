---
name: two-js
description: "Design a Two.js vector scene with predictable group pivots and frame-rate-independent playback."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [two-js, frontend]
---

# Two.js scene updates

## When to Use

Design a Two.js vector scene with predictable group pivots and frame-rate-independent playback.

## Prerequisites

Record the renderer, drawing dimensions and intended pivot. Separate group-local shape coordinates from the translation of the whole group.

## How It Works

1. Create geometry once, then add the shapes to a common group. Offset children around the intended pivot. Apply rotation in radians to the group instead of rotating each child in place.
2. Use the update event time delta in milliseconds to integrate angular speed. Handle the first missing delta and define a policy for long background pauses. Unbind the handler on teardown.

## Examples

> Rotate two dots around their midpoint once every four seconds.

### Verification

At one second the group angle should advance by π/2 at both 30 and 60 fps. The distance between dots stays constant.

## Limitations

Renderer-specific effects can differ between SVG, Canvas and WebGL. A frame counter alone makes speed depend on refresh rate.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/jonobr1/two.js/tree/47dc4f43974fc439a5f74bb800362a17bd5779e4)
