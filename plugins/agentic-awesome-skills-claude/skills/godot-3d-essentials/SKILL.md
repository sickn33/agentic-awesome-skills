---
name: "godot-3d-essentials"
description: "Godot 4.8 3D scene setup: Camera3D, lights, WorldEnvironment (sky, ambient, tonemap, fog), StandardMaterial3D, GridMap and local vs global transforms, with a headless scene check."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-3d-essentials/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot 3D Essentials (4.x)

## When to Use

Godot 4.8 3D scene setup: Camera3D, lights, WorldEnvironment (sky, ambient, tonemap, fog), StandardMaterial3D, GridMap and local vs global transforms, with a headless scene check. Use when a 3D scene renders black or washed out, a mesh is invisible, or a child rotates on the wrong axis. Not for spatial shaders (`godot-shaders`), bodies and raycasts (`godot-physics`) or camera feel (`camera-systems`).

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-3d-essentials/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-3d-essentials). Match the project’s engine version. Test the smallest playable case before integrating.

Assemble a 3D scene that shows what it should in the running game: a current camera, real
lights, an environment, materials and GridMap blockouts. Targets **Godot 4.8**; read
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
7. **Verify in a trusted local project copy.**
   - Check scene resource paths and IDs, the active camera for each viewport, lighting and the sky resource. For each expected mesh check visibility, layer overlap with the camera mask and near/far clipping.
   - Run `godot --headless --path . --quit-after 30 --scene res://level.tscn` with the actual scene path. Check exit status and both output streams. This checks startup only.
   - Inspect a frame on the target renderer. For a Compatibility preview on Linux with Xvfb, create a fresh empty shots directory and run `xvfb-run -a godot --path . --rendering-driver opengl3 --write-movie shots/f.png --quit-after 3 res://level.tscn`. Report untested renderer combinations.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
