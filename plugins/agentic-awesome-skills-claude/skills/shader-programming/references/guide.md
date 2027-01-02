# shader-programming

### 1. Sample, tint, combine

```glsl
uniform sampler2D tex;
uniform vec4 tint;          // multiply tints without clipping; (1,1,1,1) is unchanged
in vec2 uv;
out vec4 frag;
void main() {
    vec4 c = texture(tex, uv);   // HLSL: tex.Sample(samp, uv)
    frag = c * tint;
}
```

### 2. Scrolling UVs, frame-rate independent

```glsl
uniform sampler2D tex;
uniform float time;          // seconds since start, supplied by the engine
uniform vec2 scroll_speed;   // UV units per second
in vec2 uv;
out vec4 frag;
void main() {
    vec2 scrolled = fract(uv + scroll_speed * time);  // HLSL: frac(...)
    frag = texture(tex, scrolled);
}
// Drive with an absolute time uniform, not a per-frame accumulator. With mipmaps, fract()
// leaves a thin seam where the UV jumps from 1 to 0; prefer a repeat sampler and drop fract().
```

### 3. Dissolve with a glowing edge

```glsl
// Hide pixels where noise < threshold; tint a thin band at the boundary.
uniform sampler2D tex;
uniform sampler2D noise_tex;     // grayscale noise, 0..1
uniform float amount;            // 0 = fully visible, 1 = fully dissolved
uniform float edge = 0.05;       // width of the glowing edge band
uniform vec4 edge_color;
in vec2 uv;
out vec4 frag;
void main() {
    vec4 c = texture(tex, uv);
    float n = texture(noise_tex, uv).r;
    if (amount <= 0.0) { frag = c; return; }
    if (amount >= 1.0) discard;  // avoid rounding the cut below 1.0
    float width = max(edge, 0.0001);
    float cut = amount * (1.0 + width) - width;
    if (n <= cut) discard;                     // cut away dissolved pixels (all of them at 1)
    float e = smoothstep(cut, cut + width, n);  // 0 at the edge -> 1 inside; keep edge > 0
    frag = vec4(mix(edge_color.rgb, c.rgb, e), c.a); // straight alpha
}
// WRONG: thresholding at `amount` directly — at amount 0 every pixel with
// n < edge is still tinted, so the "fully visible" sprite shows glowing specks.
```

### 4. Fresnel rim light

```glsl
in vec3 world_normal;        // world space, interpolated from the vertex stage
in vec3 view_dir;            // surface -> camera, world space
uniform float power = 3.0;
uniform vec3 rim_color;
out vec4 frag;
void main() {
    // Interpolation does not preserve unit length, even with normalized vertex outputs.
    vec3 normal = normalize(world_normal);
    vec3 view = normalize(view_dir);
    float f = pow(1.0 - clamp(dot(normal, view), 0.0, 1.0), power);
    frag = vec4(rim_color * f, 1.0);   // add to lighting; f peaks at the silhouette
}
```

## Check it

1. **Compile every GLSL file** with `glslangValidator path/to/effect.frag` (the stage comes from
   the suffix: `.vert`, `.frag`). Compile the ES variant too when it ships to the web: put
   `#version 300 es` and `precision highp float;` at the top. For WGSL run
   `naga path/to/shader.wgsl`. For Godot `.gdshader` files use the headless compile check in
   `godot-shaders`.
2. **Check the endpoints numerically** where the effect has parameters: dissolve at `amount` 0
   shows no edge colour and at 1 discards even pure white noise samples. Verify that transparent texels stay transparent at intermediate amounts too. For comparison, a vignette at `strength` 0 leaves the image
   unchanged. Read the maths off the code, or render a test quad in the engine and read pixels
   back.
3. **Compare frames on the target hardware** where available. Check dissolve at 0
   and 1, sprite-edge clipping, texture orientation and shimmer during motion. Report
   desktop and phone results separately. A desktop capture cannot establish mobile GPU
   compatibility.

## Gotchas

- **Mixed coordinate spaces** (a world-space normal lit by a view-space light) give subtly wrong
  shading. Convert everything into one space.
- **Unnormalized interpolated vectors** shorten between vertices, so `dot()` drifts. Normalize in
  the fragment stage.
- **V flipped between engines or APIs.** Texture and framebuffer origins differ; a ported
  effect can appear upside down or mirrored.
- **Reversed `smoothstep` edges.** The GLSL spec leaves `smoothstep(e0, e1, x)` undefined when
  `e0 >= e1`, so `smoothstep(1.0, 0.5, d)` may work on one GPU and not another. Write
  `1.0 - smoothstep(0.5, 1.0, d)`.
- **`discard` disables early depth testing** and can cost more on tiled mobile GPUs; use alpha
  blending where the effect allows it.
- **Precision on mobile.** `mediump` time or large UVs shimmer and step. Use `highp` for
  coordinates and time, and wrap time in the engine before it grows large.
- **GLSL is not HLSL.** `mix`/`lerp`, `fract`/`frac`, `texture()`/`.Sample()`, `vec2`/`float2`,
  `M * v`/`mul(M, v)`, and `mod` vs `fmod`, which differ for negative numbers. Keep the source
  engine's multiply order rather than swapping operands by reflex.
- **Outline clipped at the quad edge**: the sprite needs a transparent margin as wide as the
  outline, and atlas frames need UV clamping or neighbours bleed in.
- **A GLSL `ShaderMaterial` renders nothing under three.js `WebGPURenderer`**: that renderer only
  runs node materials (TSL) on both of its backends. Keep `WebGLRenderer` for raw GLSL or port the
  effect to TSL.
- **A PixiJS 8 GL filter given only a fragment shader**: `GlProgram` options need a `vertex`
  string as well. Pass Pixi's default filter vertex shader (exported as `defaultFilterVert`) or
  your own.

## References

- `references/effects.md`: read when you need the GLSL-to-HLSL mapping table, clip-space and
  matrix-order notes for porting, the full 2D outline, vignette and colour-grading shaders,
  per-engine notes (Godot, Unity URP, Unreal, three.js, PixiJS), or the performance checklist.

## Related skills

- `game-visuals` can help translate a desired look into an effect and compare it in motion.
- `godot-shaders`: Godot shading language, built-ins, render modes and a compile check.
- `threejs-materials-lighting`, `pixijs-rendering`: web material and filter wiring.
- `procedural-gen`: the noise that drives dissolve and procedural textures.
- `gamedev-performance-optimization`: measuring what an effect costs per frame.

## Version notes

Last verified: 2026-11-30.

- The seven original upstream GLSL blocks compiled with glslangValidator 16.6.0
  under `#version 330`, and under `#version 300 es` once uniform initializers are removed; with
  initializers the ES compile fails with "cannot initialize this type of qualifier"
  (https://github.com/KhronosGroup/glslang/releases/tag/16.6.0).
- three.js r188 (npm 0.188.0, checked 2026-12-27): `WebGPURenderer` runs node materials only.
- PixiJS 8.23.0: `Filter.from` passes `gl` to `GlProgram.from`, whose options type requires
  `vertex` and `fragment`; `defaultFilterVert` is exported from `src/filters/index.ts`
  (https://github.com/pixijs/pixijs/tree/v8.23.0/src/filters).
- WebGPU in browsers (gpuweb implementation status): Chrome and Edge 113+ on Windows x64, macOS
  and ChromeOS; Chrome 121+ on Android 12+ (ARM, Qualcomm, Intel) and 139+ for Imagination on
  Android 16+; Chrome on Linux 144+ for Intel Gen12+ and 147+ for NVIDIA on Wayland, others
  behind a flag; Safari 26 on macOS, iOS, iPadOS and visionOS; Firefox 141+ on Windows, 145+ on
  macOS 26 and 147+ on all Apple Silicon macOS; Firefox on Linux and Android not yet in stable
  (https://github.com/gpuweb/gpuweb/wiki/Implementation-Status). Keep a WebGL 2 path for a web
  game.
