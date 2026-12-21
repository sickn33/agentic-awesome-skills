---
name: motion-animation
description: "Design interruptible React enter and exit transitions with Motion and diagnose missing exits."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-14"
tags: [motion-animation, frontend]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/3a1467f63272cfe943f8945a4e71821192cb9674/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #3204. Code and third-party material have separate terms."
---

# Motion for React transitions

## When to Use

Design interruptible React enter and exit transitions with Motion and diagnose missing exits.

## Prerequisites

Check whether the project imports motion/react or an older framer-motion entry point. Trace which parent survives a route or state change.

## How It Works

1. Place AnimatePresence outside the conditional. Give its direct motion child a stable record key and specify initial, animate and exit values. Use mode="wait" only for a single child at a time.
2. Move focus out of departing content before hiding it. Use useReducedMotion to remove travel and avoid leaving an invisible interactive layer during the exit.

## Examples

> Replace a details panel while the previous panel is fading out.

### Verification

Switch A to B to C rapidly. After settling, only C should be focusable. With reduced motion, C should appear without a slide.

## Limitations

An unmounted presence boundary cannot coordinate exits. For frame-indexed video use remotion-markup.

## Safety and side effects

Use supplied examples or an authorized local project in read-only mode. Return a proposed change and its checks. Keep private inputs local and label any checks you could not perform.

## Sources and related skills

[Project reference at a fixed revision](https://github.com/motiondivision/motion/tree/9d1c2fb5098b6f3e21da411954164d2df16d1bd6)
