---
name: "godot-signals-groups"
description: "Godot 4.7 signals and node groups: typed signals, connect() with Callables, one-shot and deferred connections, event-bus autoloads and call_group broadcasts."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-signals-groups/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot Signals & Groups (4.x)

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-signals-groups/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-signals-groups). Match the project’s engine version. Test the smallest playable case before integrating.

Decouple nodes with signals and act on many nodes at once with groups, instead of
hard-coding references between scenes. Targets **Godot 4.8** (see Version notes).

## When to use

- A node must announce "something happened" (player died, item picked up, wave
  cleared) without holding references to its listeners.
- A whole category of nodes needs one call ("pause all enemies", "save every
  checkpoint").

**When *not* to use:** general GDScript syntax → `godot-gdscript`; scene structure and
autoload registration → `godot-nodes-scenes`.

## Core workflow

1. **Decide the direction.** A child or sub-scene *emits* upward; the parent *connects*.
   The child stays reusable and ignorant of who listens. Calling down into a child you own
   is a plain method call, not a signal.
2. **Declare typed signals** on the emitter and `emit()` exactly the declared arguments.
3. **Connect with a Callable** (`sig.connect(_on_sig)`). Use `CONNECT_ONE_SHOT` for
   fire-once and `bind()` to pass extra context.
4. **Editor connections and groups are plain text in the `.tscn`**, so you can read and
   write them without the Node dock:

   ```ini
   [node name="Goblin" type="CharacterBody2D" parent="Enemies" groups=["enemies"]]

   [connection signal="pressed" from="UI/StartButton" to="." method="_on_start_pressed"]
   ```

   `from`/`to` are paths relative to the scene root, and the `method` must exist on the
   `to` node's script.
5. **Use groups for broadcast**: `add_to_group()`, then `get_tree().call_group(...)` or
   iterate `get_nodes_in_group(...)`.
6. **For cross-scene events, put signals on an autoload** (event bus, see the reference).
7. **Check before you finish.**
   - If you edited `.tscn` connections, run the `godot-nodes-scenes` skill's
     `scripts/check_godot_project.py <project-dir>`; it reports `[connection]` entries
     whose `from`/`to` node does not exist. It does not check method names, and Godot does
     not report a missing one either (see Gotchas).
   - Prove the wiring at runtime with a headless test (Pattern 4), or smoke-run the scene
     and grep the log:

     ```bash
     godot --headless --path . --fixed-fps 60 --quit-after 300 --scene res://level.tscn > run.log 2>&1
     grep -nE "^ *(SCRIPT ERROR|ERROR):" run.log   # signal errors print as ERROR: lines
     ```

     Trace a specific emission, receiver and effect. Reload the scene and check the count.
     Duplicate connections and stale listeners often surface only on the second run.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
