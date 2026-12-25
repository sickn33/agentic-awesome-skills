---
name: motion-canvas
description: "Plan generator-based Motion Canvas scenes and diagnose unexpected overlap or pauses."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [motion-canvas, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Motion Canvas scene timing

## When to Use

Plan generator-based Motion Canvas scenes and diagnose unexpected overlap or pauses.

## Prerequisites

Identify the scene generator, node refs, project frame rate and narration cues. Distinguish durations in seconds from frame numbers.

## How It Works

1. Create nodes before dereferencing them. In makeScene2D, use yield* for a blocking tween and yield* all(...) for concurrent properties. Avoid two simultaneous writers on one signal.
2. Build a cue sheet by summing sequential durations and taking the longest parallel branch. Check that named waitUntil cues exist on the project timeline.

## Examples

> Move a label for two seconds while fading it in for half a second, then pause for one second.

### Verification

The fade ends at 0.5 seconds and motion ends at 2 seconds. With waitFor(1) after the parallel group, the next beat starts at 3 seconds.

## Limitations

Missing timeline cues can change timing. A React composition uses different scheduling semantics. Use remotion-markup for that case.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/motion-canvas/motion-canvas/tree/7b91435c301d530351dcf5ebb91dd139c002e405)
