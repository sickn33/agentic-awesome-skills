---
name: reify-deterministic-3d
description: "Build, simulate, debug, and verify deterministic 3D C++23 games with the Reify CLI and 29 stdio MCP tools. Use when authoring or verifying Reify ABI v3 game plugins."
category: game-development
technologies: [C++, CMake, Vulkan, Metal, WebAssembly]
risk: critical
source: https://github.com/reify-engine/reify-agent-skill/blob/9d6963a970781d54678cb7968fc2cd9578de7726/claude-code/SKILL.md
source_type: community
source_repo: reify-engine/reify-agent-skill
upstream_commit: 9d6963a970781d54678cb7968fc2cd9578de7726
date_added: "2026-12-30"
author: moonsunkim
tags: [game-development, cpp23, determinism, mcp, vulkan, metal]
license: Apache-2.0 OR MIT
license_source: https://github.com/reify-engine/reify-agent-skill/blob/9d6963a970781d54678cb7968fc2cd9578de7726/LICENSE
---

# Reify Deterministic 3D Game Engine

## Overview

Guide coding agents through creating, compiling, replaying, inspecting, and gate-verifying deterministic 3D C++23 games with **Reify v0.3.0** (`Apache-2.0 OR MIT`). Unlike GUI-centered engine skills for Unity, Unreal, or Godot, this skill targets a headless C++23 SDK with a frozen 208-byte C ABI (`abi_v3.h`), 18 selective-link CMake modules, bit-exact `.aei3` input-tape replay across `x86_64` and `ARM64`, and causal pixel/input diagnostics (`reify inspect`, `reify why-invisible`, `reify why-ignored`, `reify diff`, `reify gate`).

## When to Use

- The user wants to scaffold, build, or debug a deterministic C++23 2D/3D game plugin targeting Reify `v0.3.0` (`AeGameV3` ABI).
- The user wants to verify bit-exact `.aei3` input-tape replay, diagnose a missing 3D mesh (`why-invisible`) or ignored control (`why-ignored`), or produce a SHA-256 verification receipt (`receipt.sha256`) with `reify gate`.
- For Unity, Unreal, Godot, or browser Three.js projects, use a skill specific to those engines instead.

## Prerequisites

- **Supported hosts**: macOS Apple Silicon (`arm64`, native Metal) or Linux `x86_64` (Ubuntu 24.04+, offscreen Vulkan 1.4). Windows native builds are not supported in `v0.3.0`.
- **Toolchain**: C++23 compiler (Clang 18+ or GCC 13+), CMake 3.24+, Ninja, and Python 3.10+ (for `verify.py` and the optional `reify_mcp_server.py` stdio adapter).
- **SDK installation (ask the user before installing or making network requests)**:
  - macOS via Homebrew: `brew install reify-engine/tap/reify`
  - Or download the pinned `v0.3.0` release archive and `SHA256SUMS.txt` from `https://github.com/reify-engine/reify/releases/tag/v0.3.0`, verify the SHA-256 checksum locally, and extract to a workspace prefix before adding `bin/reify` to `PATH`.
- **Local writes and side effects**: `reify new-game` overwrites an existing target folder; `reify build` compiles C++ into `./build`; `reify run` and `reify gate` write `.aei3` tapes, JSON reports, and `receipt.sha256` files locally. No paid API keys or external cloud accounts are required.

## How It Works

### 1. Verify the installed SDK and ABI boundary

Confirm the installed CLI and ABI layout hash before modifying project files. Do not guess struct offsets or CLI flags; read the installed SDK headers (`<SDK_PREFIX>/include/ae/abi_v3.h`) or local reference docs (`<SDK_PREFIX>/share/reify/`).

```sh
reify --version
reify abi
reify --list-commands
```

Expected ABI v3 layout hash: `0x2aef63a7477ad85e` (208 bytes, 21 function pointers).

### 2. Scaffold and implement a flat-POD game plugin

Use a new or empty output path for `reify new-game`, because it overwrites existing directories. If the path already contains files, list every file the command would overwrite and get explicit user confirmation before running it.

```sh
reify new-game --name my_game --out ./my_game --modules 'core;sim;ui;audio'
```

Enforce the core Reify determinism and ABI invariants inside `src/game_v3.cpp`:

1. **Flat POD `State` (`alignas(64)`)**: Keep all authoritative simulation state in one `std::is_trivially_copyable_v<State>` struct owned by the host. Zero pointers, zero `std::string`/`std::vector`, and zero `static` sidecar maps or vectors (otherwise `load_state`, `reify explore`, and `reify fork-patch` lose state). Zero-initialize with `std::memset` in `create_v3`, name padding fields explicitly, and validate a stack copy in `load_state` before `std::memcpy`.
2. **Zone-A deterministic math**: Inside `create_v3`, `step_v3`, `bot_policy`, and `extract_entities`, use integer math or `ae::core::det_*` (`ae/core/det_math.hpp`, `ae/core/fixed_math.hpp`, `ae/core/prng.hpp`, `ae/core/hash.hpp`). Do not call `<cmath>`/`libm`, wall clocks, user threads, or unordered hash maps.
3. **0-based audio tick indexing**: Simulation runs at 60 Hz with 48 kHz audio (800 samples per tick). When emitting audio for tick `T`, pass `pre_step_tick` (`s.tick - 1` after increment) to `ae_clock_event_sample(&s.clock, pre_step_tick, 0u)`.
4. **Universal font handling**: Installed SDKs bundle zero regional `.ttf`/`.otf` files. Built-in ASCII fallback renders automatically; for non-ASCII UTF-8 scripts, pass `--font <path.ttf>` or set `font.path` in `scene_manifest.json`.
5. **Coordinate and color contracts**: Right-handed `+Y` up, `-Z` forward, `xyzw` quaternions, column-major 4x4 matrices. 2D draw calls use `0xAABBGGRR`; HUD contrast slots (`AeHudSlotV2`) use `0xRRGGBBAA` (`ae_hud_rgba_to_argb()`).

### 3. Build, replay, inspect, and gate-verify

```sh
reify build --project ./my_game --jobs 4

EXT=$([ "$(uname -s)" = Darwin ] && echo dylib || echo so)
GAME="./my_game/build/bin/libmy_game.${EXT}"

reify run --game "$GAME" --mode bot --seed 42 --ticks 180 --record ./run.aei3
reify run --game "$GAME" --mode replay --input ./run.aei3
```

When a 3D entity is missing or an input has no effect, prefer structured causal diagnostics over blind visual guessing:

```sh
reify why-invisible --game "$GAME" --assets ./my_game/scene_manifest.json --entity 42 --tick 10 --seed 42
reify inspect --game "$GAME" --assets ./my_game/scene_manifest.json --tick 10 --seed 42 --pixel 320,180
reify why-ignored --game "$GAME" --tape ./run.aei3 --tick 15
```

Run the project verification suite to confirm replay determinism, fuzzing, and policy checks:

```sh
python3 ./my_game/verify.py
```

Exit code `0` with `partial_gate_run: false` and `promotion_authorized: true` confirms all enabled gates passed and writes a SHA-256 integrity digest (`receipt.sha256`). Report exact exit codes and JSON stderr diagnostics if any step fails or cannot run on the host GPU.

## Examples

Illustrative workflow (not a measured benchmark output on your machine):

```text
User request: Create a deterministic 3D Reify prototype and verify why entity 42 is hidden at tick 10.
Inputs: Installed Reify v0.3.0 SDK, workspace folder ./my_game, scene_manifest.json with entity 42.
Expected result:
- reify build exits 0 and emits libmy_game.{dylib|so}
- bot and replay runs output identical 64-hex state_chain_sha256 digests
- reify why-invisible returns structured JSON identifying the exact reason code (e.g. OCCLUDED with occluder entity ID and fragment count)
- python3 ./my_game/verify.py exits 0 and writes receipt.sha256
```

## Limitations

- Native Windows execution is not supported in `v0.3.0`; Linux `x86_64` rendering is verified for offscreen Vulkan 1.4 rather than arbitrary desktop WSI drivers.
- Three of the 18 CMake modules (`jit`, `continuum`, `consensus`) are standalone/experimental primitives; `ae::consensus` is a transport-agnostic in-memory rollback state kernel (`64`-byte `SessionAnchor`), not a turnkey UDP/NAT networking stack.
- `receipt.sha256` is a tamper-evident SHA-256 integrity digest of the gate report, not a cryptographic code-signing certificate or visual-quality score.
- Do not claim cross-architecture parity unless both target architectures were actually built and compared on the same `.aei3` tape.

## Safety and side effects

- **Risk level `critical`**: Commands write project directories, compile native C++ shared libraries (`dlopen` plugins), and execute local simulation binaries.
- Never run `reify new-game --out <dir>` on an existing directory without explicit user confirmation after listing every file it would overwrite.
- Do not pipe remote shell installers directly into `sh` or `bash`; inspect pinned release checksums (`SHA256SUMS.txt`) and obtain user approval before installing the SDK or configuring `.mcp.json`.
- All CLI and stdio MCP operations stay local to the workspace and do not transmit source code or credentials to external endpoints.

## Sources and related skills

- Official engine repository (`Apache-2.0 OR MIT`): https://github.com/reify-engine/reify
- Upstream skill repository (pinned commit `9d6963a970781d54678cb7968fc2cd9578de7726`): https://github.com/reify-engine/reify-agent-skill
- Official MCP Registry listing: `io.github.reify-engine/reify` (`v0.3.0`)
- Zero-install WebAssembly simulation demo: https://reify-engine.dev/play/
- Reference manual and causal visibility benchmark: https://reify-engine.dev/docs/ and https://github.com/reify-engine/rgb-vs-causal-3d-bench
