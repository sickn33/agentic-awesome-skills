---
name: "godot-3d-essentials"
description: "Godot 4.7 3D scene setup: Camera3D, lights, WorldEnvironment (sky, ambient, tonemap, fog), StandardMaterial3D, GridMap and local vs global transforms, with a headless scene check."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-3d-essentials/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot 3D Essentials (4.x)

## When to Use

Godot 4.7 3D scene setup: Camera3D, lights, WorldEnvironment (sky, ambient, tonemap, fog), StandardMaterial3D, GridMap and local vs global transforms, with a headless scene check. Use when a 3D scene renders black or washed out, a mesh is invisible, or a child rotates on the wrong axis. Not for spatial shaders (`godot-shaders`), bodies and raycasts (`godot-physics`) or camera feel (`camera-systems`).

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-3d-essentials/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-3d-essentials). Match the project’s engine version. Test the smallest playable case before integrating.

Assemble a 3D scene that shows what it should in the running game: a current camera, real
lights, an environment, materials and GridMap blockouts. Targets **Godot 4.7**; read
`config/features` and `rendering/renderer/rendering_method` in `project.godot` first,
because Forward+, Mobile and Compatibility differ in what they draw.

## Workflow

1. **Check the renderer** (`rendering/renderer/rendering_method`: `forward_plus`, `mobile`
   or `gl_compatibility`). Mobile and Compatibility (web, low-end) have no SDFGI, SSIL,
   screen-space reflections or volumetric fog, and Mobile also has no SSAO, so do not build
   the look on them for those targets. The reference has the renderer table.
2. **One current `Camera3D` per viewport.** Set `current = true` on the one you want.
   Godot's convention is -Z forward, +Y up.
3. **Light the scene in the scene itself.** The editor viewport's preview sun and preview
   environment (toolbar toggles) do not exist at runtime. Add a `DirectionalLight3D` and a
   `WorldEnvironment` to the main scene, or set
   `rendering/environment/defaults/default_environment`.
4. **Configure the `Environment`:** background (sky or colour), ambient source, tonemapper,
   then post effects. Pick the tonemapper before tuning light energy or glow.
5. **Materials:** `StandardMaterial3D` on `MeshInstance3D.material_override` (all surfaces)
   or `set_surface_override_material(i, mat)`; `ShaderMaterial` for custom looks.
6. **Block out with `GridMap`** and a `MeshLibrary`.
7. **Verify before you finish** (paths are relative to this skill's folder):
   - If `godot-nodes-scenes` is installed, run `python3 ../godot-nodes-scenes/scripts/check_godot_project.py <project>`
     and fix every `ERROR`.
   - Run `godot --headless --path <project> --script <this skill>/assets/check_3d_scene.gd -- res://level.tscn`
     (no scene argument means the main scene). It needs no GPU and exits 1 when there is no
     current camera, nothing lights the meshes, a sky background has no `Sky`, or a mesh is
     hidden by the camera's `cull_mask`, behind the camera or past `far`.
   - To see a frame without a GPU, render one in software with Movie Maker:
     `xvfb-run -a godot --path <project> --rendering-driver opengl3 --write-movie shots/f.png --quit-after 3 res://level.tscn`
     writes `shots/f00000000.png` and up, which you can open and inspect. This draws with
     the Compatibility renderer, so judge Forward+ looks by asking the user for a screenshot.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Patterns · Gotchas · References
