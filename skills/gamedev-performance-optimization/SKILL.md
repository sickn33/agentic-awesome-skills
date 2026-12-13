---
name: "gamedev-performance-optimization"
description: "Finds and fixes game frame-rate problems by measurement in Godot, Unity, Unreal or Roblox: CPU- vs GPU-bound, then the biggest fix (draw calls, pooling, GC spikes)."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/performance-optimization/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Performance optimization

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/performance-optimization/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/performance-optimization). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

The loop: **set a budget, measure, find the one bottleneck, fix it, measure again, report the
numbers.** Guesses usually target the wrong system, so nothing changes until a profiler or a
frame-time capture says where the time goes. This skill is the cross-engine method and the
fixes that recur; each engine's profiler is listed below and in the reference.

## When to use

- The frame rate is low or uneven, or a target (60 FPS desktop, 30 or 60 on mobile) is missed.
- Hitches: first-time effects, loading mid-game, periodic GC pauses, big fights.
- Choosing what to optimize, setting budgets, or adding a performance check to CI.

**Not this skill:** physics stability (`physics-tuning`), install or download size
(`unity-build-size`), network latency (`roblox-networking`, `godot-multiplayer`), shader maths
(`shader-programming`).

## Core workflow

1. **Turn the complaint into a number.** Target FPS gives the budget: 60 FPS is 16.67 ms, 30 is
   33.3 ms, 120 is 8.33 ms. Find a repeatable worst-case scene and save it (a test level, a
   recorded input, a fixed seed).
2. **Uncap before measuring.** VSync and frame caps hide headroom: a 4 ms frame and a 15 ms
   frame both show 60 FPS. Godot `--disable-vsync` (and `--max-fps 0`); Unity
   `QualitySettings.vSyncCount = 0` with `Application.targetFrameRate = -1` on desktop; Unreal
   `r.VSync 0` and `t.MaxFPS 0`. Then read frame time in ms, not FPS.
3. **Profile a release-like build on target hardware.** Editor and debug builds add overhead
   and skip compiler optimization; use a Godot release export, a Unity Development build with
   the profiler attached, or an Unreal Development or Test build.
4. **Split CPU from GPU.** Compare main-thread, render-thread and GPU time. The side closest to
   the frame time is the bottleneck; fixing the other side changes nothing.
5. **Fix the single biggest cost**, preferring doing less work (cache, partition space, run less
   often) over polishing a hot line. Then apply the matching fix below.
6. **Re-measure the same scene on the same machine**, three runs each, and keep or revert on
   the numbers.
7. **Set budgets** per subsystem and per asset so the fix stays fixed, and add the frame-time
   check to CI where the engine allows it.
8. **Report** the scene, hardware, build type, before and after (average and p95 or p99 frame
   time), the bottleneck and the fix. Say what was measured headless or in the editor and what
   still needs the user's device.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Gotchas · References · Related skills
