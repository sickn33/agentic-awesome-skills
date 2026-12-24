---
name: shifty
description: "Design Shifty object tweens that remain continuous when an interaction changes target midway."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [shifty, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Shifty numeric tweens

## When to Use

Design Shifty object tweens that remain continuous when an interaction changes target midway.

## Prerequisites

List numeric properties, units, initial state and desired duration in milliseconds. Choose which component owns the Tweenable instance.

## How It Works

1. Use matching from and to keys and a render callback that maps values to the view. Keep the last rendered state independently of the original target.
2. On interruption, capture that state before stopping the old tween. Start the replacement from the captured values and guard completion callbacks with a generation ID. Handle cancellation separately from success.

## Examples

> Reverse a drawer moving from 0 to 240 pixels when it reaches 90.

### Verification

The closing tween starts at 90 and ends at 0. The earlier completion callback cannot mark the drawer open after reversal.

## Limitations

Position continuity alone does not preserve velocity. Avoid overshooting easings for bounded values and honor reduced-motion settings.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/jeremyckahn/shifty/tree/cfef1157a8f9278e7ca4d4e5723c53faad8ed31e)
