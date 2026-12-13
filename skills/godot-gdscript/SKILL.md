---
name: "godot-gdscript"
description: "GDScript 2.0 for Godot 4.7: static typing, @export and @onready, await and coroutines, and porting 3.x code."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-gdscript/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot GDScript (4.x)

## When to Use

GDScript 2.0 for Godot 4.7: static typing, @export and @onready, await and coroutines, and porting 3.x code. Use for .gd parse errors ("Cannot infer the type"), a coroutine that never resumes, a null @onready variable or upgrade breakage. Not for signals (`godot-signals-groups`), scenes (`godot-nodes-scenes`), C# (`godot-csharp`) or CI tests (`godot-gdscript-headless-testing`).

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-gdscript/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-gdscript). Match the project’s engine version. Test the smallest playable case before integrating.

Write typed GDScript that parses on the project's Godot version and behaves the way the
engine schedules it, then prove every script compiles. Targets **Godot 4.7**; read
`config/features` in `project.godot` and keep an older project on its own version.

## Workflow

1. **Match the project's version and settings.** Check `config/features` and any
   `debug/gdscript/warnings/*` entries in `project.godot`: a warning set to Error (2) fails the
   parse, and `inference_on_variant` is an error by default.
2. **Type by default.** Annotate members, parameters and returns; use `:=` only when the
   right side has a static type (see Gotchas). Typed code catches mistakes at parse time and
   runs faster.
3. **Put code in the right callback.** `_init()`: no tree, no children. `_ready()`: after
   the children, only the first time the node enters the tree (`request_ready()` re-arms
   it). `_physics_process()`: movement and physics. `_process()`: visuals and UI.
4. **Write coroutines defensively.** Anything after `await` may run frames later, or never.
5. **Verify before you finish** (paths are relative to this skill's folder):
   - On a fresh checkout, import first: `godot --headless --path <project> --import`.
   - Run `godot --headless --path <project> --script <this skill>/assets/check_scripts_compile.gd`.
     It loads every `.gd` with autoloads and `class_name` types registered; exit 1 lists each
     `BROKEN` file under the engine's parse error and line. Fix the first error in a file
     first; later ones are often follow-ons.
   - Run the main scene briefly and read the log, because Godot exits 0 after runtime errors:
     `godot --headless --path <project> --quit-after 300 > run.log 2>&1`, then
     `grep -nE "SCRIPT ERROR|^ERROR:" run.log`.
   - For behaviour, write a test with `godot-gdscript-headless-testing`. If
     `godot-nodes-scenes` is installed,
     `python3 ../godot-nodes-scenes/scripts/check_godot_project.py <project>` catches broken
     `preload()`/`load()` paths.

## Patterns

### 1. A typed node script

```gdscript
class_name Spinner
extends Node2D

@export var speed_deg: float = 90.0
@export_range(0.0, 10.0, 0.5) var wobble := 2.0
@onready var sprite: Sprite2D = $Sprite2D   # resolved just before _ready()

func _ready() -> void:
    sprite.modulate = Color.AQUA

func _process(delta: float) -> void:
    rotation_degrees += speed_deg * delta
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Gotchas · References · Related skills
