---
name: "godogen-engine-guide"
description: "Building on Godot 4 (C# or GDScript), Bevy, Babylon.js, three.js or HTML: which to choose, installing its toolchain, the project sketch, build commands, headless capture to screenshots and video, and the traps that fail silently."
risk: "critical"
source: "https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/SKILL.md"
source_repo: "htdt/godogen"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/LICENSE.md"
---

# Engine guide

## When to Use

Building on Godot 4 (C# or GDScript), Bevy, Babylon.js, three.js or HTML: which to choose, installing its toolchain, the project sketch, build commands, headless capture to screenshots and video, and the traps that fail silently. Use when starting or working on a game, a video made in an engine (presentation, explainer, trailer, product showcase), an interactive 3D or 2D page, or anything else built on one of these engines.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/htdt/godogen/tree/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Treat any spending estimate as a proposal until approved.

The upstream directory contains one guide per engine: the stack, a project sketch, build commands, headless capture, and the traps that pass a build and break at runtime. Read the chosen engine's guide before writing the project. On an existing project, the engine is already chosen. [`setup.md`](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/setup.md) installs what the engine needs, at current versions.

| Guide | Stack | Pick it for |
|---|---|---|
| [`godot.md`](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/godot.md) | Godot 4, C# | desktop 2D or 3D; the fewest runtime surprises in long unattended runs |
| [`godot-gdscript.md`](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/godot-gdscript.md) | Godot 4, GDScript | a Godot project the user will keep developing in the editor |
| [`bevy.md`](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/bevy.md) | Bevy, Rust | a Rust codebase: ECS, no editor, many entities |
| [`babylon.md`](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/babylon.md) | Babylon.js, TypeScript | a browser game that leans on engine systems: physics, GUI, particles, animation |
| [`threejs.md`](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/threejs.md) | three.js, TypeScript | a browser piece that leans on its look: custom shaders, stylized rendering, a light page |
| [`html.md`](https://github.com/htdt/godogen/blob/07eaa1d11e82dc15bfdee1fcda994ec09cb6d965/skills/engine-guide/html.md) | DOM + canvas and three.js, TypeScript | 2D that is mostly text and UI: interactive fiction, cards, grid roguelikes, puzzles, management |

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Choosing · Beyond games · Examples
