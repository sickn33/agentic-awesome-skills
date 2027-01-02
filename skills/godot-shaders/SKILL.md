---
name: "godot-shaders"
description: "Godot 4.8 Shading Language syntax and pipeline: canvas_item, spatial and particle shaders, built-ins, ShaderMaterial wiring, a headless compile check and 3.x porting."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-shaders/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot Shaders (4.x)

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-shaders/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-shaders). Match the project’s engine version. Test the smallest playable case before integrating.

Write `.gdshader` files in the Godot Shading Language, wire them to materials, and prove
they compile. Targets **Godot 4.8** (see Version notes). The effect technique (the maths
of a dissolve, outline, toon ramp) lives in `shader-programming`; this skill covers
Godot's syntax, built-ins and pipeline.

## When to use

- Writing or porting `.gdshader` code, fixing a `SHADER ERROR`, wiring a
  `ShaderMaterial`, picking render modes, or setting uniforms from code.

**When *not* to use:** cross-engine shading technique → `shader-programming`;
`StandardMaterial3D`, lights and environment → `godot-3d-essentials`. `GPUParticles`
node properties (as opposed to a `particles` shader) are outside this skill.

## Core workflow

1. **Pick the shader type** on the first line: `shader_type canvas_item;` for anything
   `CanvasItem` (Sprite2D, TextureRect, Control) or `shader_type spatial;` for 3D meshes.
   `particles`, `sky`, `fog` and `texture_blit` (4.7+, for `DrawableTexture2D`) exist too.
2. **Write the output the type expects:** `COLOR` in `canvas_item`; `ALBEDO`, `EMISSION`,
   `ROUGHNESS`, `METALLIC` in `spatial`. `vertex()` moves geometry; `light()` replaces
   lighting.
3. **Expose tunables as `uniform`s** with hints (`source_color` for colors, `hint_range`
   for sliders) so they show in the Inspector and are color-managed.
4. **Wire the material.** In a `.tscn` this is plain text, so no Inspector clicks are
   needed:

   ```ini
   [ext_resource type="Shader" path="res://fx/scroll.gdshader" id="1_fx"]

   [sub_resource type="ShaderMaterial" id="ShaderMaterial_fx"]
   shader = ExtResource("1_fx")
   shader_parameter/scroll_speed = 0.5

   [node name="Water" type="Sprite2D" parent="."]
   material = SubResource("ShaderMaterial_fx")
   ```

   From code: `material.set_shader_parameter("scroll_speed", 0.5)`.
5. **Check before you finish.**
   - In a trusted project copy without directory links, save Pattern 4 to a fresh test path. Compare the enumerated paths with the expected shader inventory. Require exit zero, a matching nonzero count and no engine or compiler errors in either stream.
     ```bash
     godot --headless --path . --script res://tests/compile_shaders.gd
     ```
     Headless uses a dummy renderer that still runs Godot's shader compiler, so syntax,
     unknown built-ins, wrong output variables and bad hints all show up. It does not run
     the GPU driver. When available, run the project's renderer (Forward+, Mobile
     or Compatibility), compare frames in the same lighting and inspect the renderer log.
     Label visual checks that still need hardware.
   - For each scene material, resolve its `ExtResource` ID to the declared path, check the exact filename and verify the shader parameter names. Exercise embedded shaders separately in the scene.
   - If the engine is unavailable, verify resource references and identify the
     uncompiled materials. Include the command above for reproduction.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
