# threejs-gltf-loading

### 3. Cross-fade between clips

```js
const actions = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
let current = actions.Idle ?? Object.values(actions)[0];
if (!current) throw new Error("Cross-fading requires animation clips");
current.play();

function transitionTo(name, duration = 0.3) {
  if (!Object.hasOwn(actions, name)) return;
  const next = actions[name];
  if (!next || next === current) return;
  next.reset().play();                      // rewind and clear an old fade
  current.crossFadeTo(next, duration, false);
  current = next;
}
```

### 4. Compressed geometry and textures

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader()
  .setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG)) // glTF-only WASM build (r185+)
  .setKTX2Loader(new KTX2Loader().detectSupport(renderer))             // needs the renderer
  .setMeshoptDecoder(MeshoptDecoder);
// Share this one loader for every model so decoders and workers are created once.
```

On releases before r185, or when the host does not serve the bundled files, copy
`examples/jsm/libs/draco/` and `libs/basis/` from the installed `three` and pass those folders
to `setDecoderPath` / `setTranscoderPath`.

### 5. Find a named part

```js
const wheels = [];
gltf.scene.traverse((node) => {
  if (node.name.startsWith('Wheel')) wheels.push(node);
});
// In the loop: for (const w of wheels) w.rotation.x += dt * 4;
```

### 6. Shrink a model without losing the parts code needs

```bash
# Meshopt, WebP textures at most 1024 px; no flattening, named joins or instancing.
npx @gltf-transform/cli optimize in.glb out.glb \
  --compress meshopt --texture-compress webp --texture-size 1024 \
  --flatten false --join-named false --instance false
npx @gltf-transform/cli validate out.glb
```

`optimize` flattens the hierarchy and joins meshes, named ones included, by default. In a
model without animations it also replaces five or more nodes that use the same mesh
(identical copies count, because it deduplicates first) with one unnamed GPU-instanced node
(`EXT_mesh_gpu_instancing`). That cuts draw calls, but code that looks up `Wheel_FL` or
animates a door node then finds nothing. Keep the three flags above for any model that
code reaches into. Empty marker nodes (sockets, spawn points) are still pruned unless you
also pass `--join false --prune false`, and meshopt quantization moves the mesh of a named
node that has children onto a new unnamed child, so look that mesh up among the children.
The output needs `setMeshoptDecoder` (Pattern 4).

## Verify

1. **File check**: `npx @gltf-transform/cli validate model.glb` for each new or changed
   file; fix reported errors before debugging loader code.
2. **Build**: `npm run build` (or `npx tsc --noEmit`) passes.
3. **Runtime probe**. In a test entry point, expose `scene` and `mixer` on `window`
   (`Object.assign(window, { scene, mixer })`). Wait for the asset to load, then run the
   expression below through Playwright `page.evaluate`. Compare the result to a capture
   of the model in motion. Keep the test globals out of production.

```js
(async () => {
  const before = window.mixer?.time ?? null;
  await new Promise((r) => setTimeout(r, 500));
  const meshes = [];
  window.scene.traverse((o) => { if (o.isMesh) meshes.push(o.name || o.type); });
  return { meshes: meshes.length, mixerAdvanced: before !== null && window.mixer.time > before };
})();
```

   Expect a non-zero mesh count and, for animated models, `mixerAdvanced: true`, then check a screenshot for
   scale and orientation.

## Gotchas

- **Model loads but nothing shows** → PBR materials with no light or environment (see
  `threejs-materials-lighting`), or the scale is off by 100 (a centimetre export). Log the
  bounding box from Pattern 1.
- **`gltf` is undefined outside the callback** → `load` is asynchronous. Use `loadAsync`,
  or assign shared references inside the callback.
- **Animation never moves** → `mixer.update` is not called each frame, it is given
  milliseconds, or `play()` was never called.
- **404 for `draco_*` or `basis_*` files, or a decode error** → the decoder files are not
  served, or come from another three.js release. Serve the copies from the installed
  `three` and point the loader at them.
- **`No DRACOLoader instance provided`**, **`setKTX2Loader must be called before loading
  KTX2 textures`** or **`setMeshoptDecoder must be called before loading compressed files`**
  → the file uses `KHR_draco_mesh_compression`, `KHR_texture_basisu` or meshopt
  compression; attach the decoder (Pattern 4).
- **`.hasFeature() called before the backend is initialized`** → `KTX2Loader.detectSupport`
  ran on a `WebGPURenderer` before `await renderer.init()` finished.
- **Adding the same model twice moves it** → an `Object3D` has one parent. Clone it, and use
  `SkeletonUtils.clone` for skinned meshes (see the reference).
- **Clones animate together, or only one moves** → a plain `.clone()` shares the skeleton;
  use `SkeletonUtils.clone` and a separate mixer per clone.
- **Named parts vanish after `gltf-transform optimize`** → the default flatten, join and
  instance steps merged them. Re-run with `--flatten false --join-named false --instance false`.
- **Baked offsets fight runtime control** → exporters can bake scale or rotation into child
  nodes. Dump names and local transforms first; re-parent a part under a fresh `Object3D`
  for a clean pivot, or ask for a re-export with applied transforms.

## References

- Read [`references/loaders-and-animation.md`](../references/loaders-and-animation.md) for a
  `LoadingManager` progress bar across many loaders, spawning many animated enemies with
  `SkeletonUtils.clone`, `AnimationAction` looping and blending detail, decoder hosting
  notes, and exporter checklists to hand to an artist.

## Related skills

- `threejs-scene-setup`: renderer, camera and loop.
- `threejs-materials-lighting`: lighting and environment so PBR models look right.
- `create-game-assets`: briefing, sourcing and checking the 3D assets themselves.
- `fps-shooter`: a 3D genre that builds on these skills.

## Version notes

Last verified: 2026-12-27 against three r188 (npm `three@0.188.0`, published 2026-12-21).
`@gltf-transform/cli` 4.5.1 was checked 2026-11-30 and is still the latest release.

- r185: `DRACOLoader` and `KTX2Loader` default to their bundled decoder folders;
  `DRACO_GLTF_CONFIG` added; `DRACOLoader.setDecoderConfig()` deprecated (removal planned
  for r194). r183: `KHR_meshopt_compression` supported next to `EXT_meshopt_compression`.
  r181: `KTX2Loader.detectSupportAsync()` deprecated.
- r188 ships the same DRACO and Basis decoder files as r187 and needs no change here. The
  patterns loaded DRACO, KTX2 with Meshopt, and an animated, cloned character on both.
- gltf-transform 4.5.1 `optimize` defaults: `--compress meshopt`, `--flatten true`,
  `--join true`, `--join-named true`, `--instance true` (`--instance-min 5`),
  `--simplify true`, `--texture-compress auto`, `--texture-size 2048`.
  `--texture-compress ktx2` needs the `ktx` command from KTX-Software 4.4.0 or newer on
  `PATH`.
- Sources: [r188 release notes](https://github.com/mrdoob/three.js/releases/tag/r188),
  [r188 DRACOLoader.js](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/loaders/DRACOLoader.js),
  [r188 GLTFLoader.js](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/loaders/GLTFLoader.js),
  [glTF Transform CLI](https://gltf-transform.dev/cli), `npx @gltf-transform/cli optimize --help`.
