---
name: "godot-ui-control"
description: "Godot 4.7 Control-node API for menus and HUDs: anchors, Containers, Theme and StyleBox, focus neighbours and stretch settings, with a headless layout check."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-ui-control/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot UI / Control nodes (4.x)

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-ui-control/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-ui-control). Match the project’s engine version. Test the smallest playable case before integrating.

Lay out responsive UI with `Control` anchors and `Container` nodes, style it with a
`Theme`, make it navigable by keyboard and gamepad, and prove the layout holds at more
than one screen size. Targets **Godot 4.7** (see Version notes). Design rules (what a good
HUD or menu needs) live in `game-ui-ux`; load both for engine UI work.

## When to use

- HUDs, menus, inventories, dialog boxes or settings screens built from `Control` nodes;
  UI that must adapt to window size; theming; focus navigation for controller/keyboard.

**When *not* to use:** in-world `Node2D`/sprites → `godot-nodes-scenes`; UI tweens →
`godot-animation`; rebinding → `input-systems`; card hands and VN text boxes →
`card-game` / `visual-novel`.

## Core workflow

1. **Read the stretch settings first.** `project.godot` `[display]` holds
   `window/size/viewport_width`/`viewport_height` (base size, default 1152x648),
   `window/stretch/mode` (`canvas_items` is the usual choice for UI-heavy games) and
   `window/stretch/aspect` (`expand` lets UI use extra width or height). Layout bugs on
   other screens usually start here.
2. **Use `Control` nodes for UI**, not `Node2D`, and put HUDs under a `CanvasLayer` so the
   game camera does not move them.
3. **Anchor top-level panels; let Containers place their children.** Outside containers,
   set anchors with presets (`set_anchors_and_offsets_preset()`). Inside a `VBoxContainer`,
   `HBoxContainer`, `GridContainer` or `MarginContainer`, the container owns position and
   size; steer it with `size_flags_*`. In a `.tscn`, a Full Rect panel reads:

   ```ini
   [node name="PauseMenu" type="Control"]
   anchors_preset = 15
   anchor_right = 1.0
   anchor_bottom = 1.0
   grow_horizontal = 2
   grow_vertical = 2
   ```

   Keep whatever `layout_mode` line Godot wrote; it records whether anchors or a parent
   container drive the node.
4. **Style with one `Theme`.** Set a project-wide theme with `gui/theme/custom="res://ui/theme.tres"`
   in `project.godot`, or assign `theme` on the top Control; children inherit it. Use
   per-node `add_theme_*_override` only for exceptions.
5. **Wire focus.** Give the first button focus when a menu opens (`grab_focus()`), keep
   `focus_mode = FOCUS_ALL` on anything a gamepad must reach, and set
   `focus_neighbor_*` only where the automatic geometry guess is wrong.
6. **Connect signals** (`pressed`, `toggled`, `text_submitted`, `value_changed`).
7. **Check before you finish.**
   - Run the layout test (Pattern 4) headless:
     `godot --headless --path . --script res://tests/test_ui_layout.gd` and read the exit
     code. It flags controls pushed off-screen and menus with nothing focused, at each size.
   - Run the `godot-nodes-scenes` skill's `scripts/check_godot_project.py <project-dir>` if you edited
     `.tscn`/`.tres` files (themes, StyleBoxes, fonts).
   - For a picture, on a machine with a GPU (not `--headless`), capture frames and look
     at them: `godot --path . --resolution 2560x1080 --write-movie $OUT/menu.png --quit-after 3 --scene res://ui/main_menu.tscn`
     writes numbered PNGs next to that path. Repeat at 1280x720.
   - With no Godot binary (`godot`, `godot4` or `$GODOT_BIN`), ask the user to run these
     and paste the output or screenshots. Ask the user to try the menu with a gamepad
     and report any button that cannot be reached.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Patterns · Gotchas · References
