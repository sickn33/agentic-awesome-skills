---
name: "input-systems"
description: "Engine-neutral input architecture with Godot InputMap code: named actions, stick deadzones, buffered presses and rebinding with conflict checks."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/input-systems/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Input systems

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/input-systems/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/input-systems). Match the project’s engine version. Test the smallest playable case before integrating.

Gameplay reads named **actions** (`jump`, `attack`, `move`); bindings from keys, buttons and
touch to those actions are data. Rebinding, multi-device support and most input accessibility
fall out of that one indirection. This skill is the engine-neutral architecture with Godot 4.7
code. For the engine's own input assets use `unity-input-system` or `unreal-enhanced-input`;
Godot's `InputMap` is covered here.

## When to use

- Designing an input layer: actions, per-device bindings, device detection and prompts.
- Stick handling: deadzones, response curves, sensitivity.
- Buffering discrete presses (attack during recovery, dodge, combo links, menu confirm).
- A rebinding screen with conflict handling, saved bindings and reset to defaults.
- Accessible controls: full remap, toggle vs hold, no required chords, adjustable windows.

**Not this skill:** coyote time, jump buffering and variable jump height belong to
`platformer`, which owns the jump controller. Hit-stop and other juice that interact with
buffers are `game-feel`. Writing the bindings file is `save-systems`. Menu focus and
navigation rules are `game-ui-ux`.

## Core workflow

1. **Inventory before editing.** List the existing actions (Godot: the `[input]` section of
   `project.godot`; Unity: the `.inputactions` file; Unreal: `IA_`/`IMC_` assets) and grep
   gameplay code for raw key reads (`is_key_pressed`, `KEY_`, `Input.GetKey`). Raw reads are
   the first thing to replace.
2. **Name actions by intent**, not by key, and give each one a keyboard and a gamepad binding.
   Touch routes through the same actions.
3. **Match the read to the action.** Edge (pressed this frame or tick) for discrete actions,
   held or axis for continuous ones.
4. **Filter analog input** with a radial deadzone and a separate response curve.
5. **Buffer discrete presses** that arrive a little before they are legal, measured in game
   time and consumed when they fire.
6. **Rebinding:** capture the next input, bind the physical key, reject or swap conflicts,
   save, and offer reset to defaults. Keep a way back to the pause menu that cannot be unbound.
7. **Check it yourself, then ask for the device test** (see "Check it" below).

## Patterns

### 1. Actions over raw keys; edge vs held

```gdscript
if Input.is_action_just_pressed("jump"):      # edge: true on the press frame or tick only
    try_jump()
var dir := Input.get_vector("move_left", "move_right", "move_up", "move_down")
# get_vector applies a radial deadzone, rescales past it and caps length at 1,
# so diagonals are not faster. Use get_axis for a single axis.
# WRONG: Input.is_key_pressed(KEY_SPACE): unrebindable, keyboard-only, and a held
# check, so jump re-fires every frame.
```

Engine equivalents: Unity Input System `InputAction` and action maps; Unreal Enhanced Input
Actions plus Mapping Contexts.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Check it · Gotchas · References
