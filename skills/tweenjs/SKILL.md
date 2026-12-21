---
name: tweenjs
description: "Trace CreateJS TweenJS timelines and resolve conflicting target updates or duplicate ticks."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [tweenjs, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# CreateJS TweenJS sequencing

## When to Use

Trace CreateJS TweenJS timelines and resolve conflicting target updates or duplicate ticks.

## Prerequisites

Identify the CreateJS version, target object, Ticker configuration and whether useTicks is enabled. Record who calls stage.update.

## How It Works

1. Sketch the chain with Tween.get(target), to, wait and call. Treat to values as destinations. Sum durations in the selected time unit and place callbacks at explicit boundaries.
2. Inspect other tweens writing the same properties. Use override only when replacing every tween on the target is intended. Ensure the stage paints once per tick and remove owned listeners on disposal.

## Examples

> Fade a badge to alpha 1 in 200 ms, hold 500 ms and fade out in 300 ms.

### Verification

In time mode expect alpha 1 at 200 and 700 ms and alpha 0 at 1000 ms. Replay once and check that completion fires only once per run.

## Limitations

Tick mode changes duration units. Seeking across callbacks can repeat side effects. Keep irreversible actions outside timeline callbacks.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/CreateJS/TweenJS/tree/6df2b9ce7e68d3d824cc490b67cab2bc3204810a)
