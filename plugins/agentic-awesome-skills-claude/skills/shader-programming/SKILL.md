---
name: "shader-programming"
description: "Engine-neutral shader technique in GLSL with HLSL equivalents: how dissolve, outline, fresnel rim and post effects work, and porting GLSL to HLSL."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/shader-programming/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Shader programming (cross-engine)

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/shader-programming/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/shader-programming). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Shaders run per vertex and per pixel on the GPU. The pipeline, coordinate spaces, UV tricks and
the maths behind common effects port across engines; only the dialect and built-in names
change. This skill owns that technique in GLSL with HLSL equivalents. Load the engine skill
(`godot-shaders`, `threejs-materials-lighting`, `pixijs-rendering`) as well for the syntax,
built-ins and how the material is wired.

## When to use

- Designing or debugging an effect's maths: tint, scroll, dissolve, outline, rim, vignette,
  grading.
- Reasoning about stages, spaces, interpolation and precision.
- Porting a shader between GLSL and HLSL, or between engines.

**Not this skill:** Godot shading language syntax and pipeline (`godot-shaders`), three.js
`ShaderMaterial` vs TSL (`threejs-materials-lighting`), PixiJS filters (`pixijs-rendering`),
particle systems (`unreal-niagara`), post-process stack settings (the engine's renderer docs),
per-pixel cost in a profiler (`gamedev-performance-optimization`).

## Core workflow

1. **Name the stage.** The vertex stage moves vertices to clip space and passes data on; the
   fragment stage runs per pixel and outputs a colour. Most game effects are fragment work.
2. **Pick one space** for lighting maths (world or view) and convert every vector into it.
3. **Drive effects with UVs, uniforms and time.** UVs are 0..1; uniforms are constant per draw;
   varyings are interpolated from vertex to fragment.
4. **Prefer `mix`, `step`, `smoothstep` and `clamp` to branches** on per-pixel values: pixels run
   in lockstep, so a branch that differs between neighbours runs both sides. A branch on a
   uniform is cheap.
5. **Keep texture samples few**; they are usually the main cost.
6. **Compile before looking** (see "Check it").
7. **Ask for a visual check on the target device** with specific questions.

## Patterns

GLSL fragment snippets for desktop `#version 330`; each compiles with `glslangValidator` under
that header. For GLSL ES 3.00 (WebGL 2, three.js `ShaderMaterial`, PixiJS filters) add
`precision highp float;` and set uniform defaults from code: ES rejects `uniform float edge =
0.05;` with "cannot initialize this type of qualifier", while Godot's shading language accepts
it. HLSL forms and the longer effects are in [`references/effects.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/disciplines/shader-programming/references/effects.md).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Check it · Gotchas · References
