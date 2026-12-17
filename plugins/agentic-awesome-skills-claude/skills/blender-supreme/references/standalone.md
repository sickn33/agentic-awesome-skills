# Working without external specialists

Use the relevant steps below with the main workflow. These are manual or bpy procedures. They do not imply that a third-party checker ran. Keep the requested output and disclose missing verification.

## API and scene

Set the executable path for the host. Check the installed version, scene units and active camera before changing a file. For example, run this inside Blender's Python environment on the working copy.

```python
import bpy
scene = bpy.context.scene
print(bpy.app.version_string, scene.unit_settings.system, scene.unit_settings.scale_length)
print(scene.camera.name if scene.camera else None, len(scene.objects))
print([o.name for o in scene.objects if o.type == "MESH"][:20])
```

Prefer bpy.data and explicit collection links for background work. For an operator check its poll() result in the current mode, select only intended objects and set the active object. Inspect available RNA properties before using version-specific options. If an operation depends on an unavailable editor, use a data API equivalent or identify the live step still needed. Save a separate output, reopen it in a fresh process and compare the inventory.

## Product, nodes and UVs

Use the part manifest and assembly checks in SKILL.md. Start from the outer silhouette and place cutouts before finishing edges. Set bevel width below the smallest adjacent clearance. Check shading at grazing angles. For procedural repetition expose spacing, count and seed. Test one instance, the expected count and a dense case. Check attribute domains and instance transforms before realizing geometry on an export copy.

Place seams along inconspicuous edges, unwrap and check with a square grid. Compare texel density across adjacent pieces. Inspect overlaps, padding and UV bounds against the target, allowing intentional mirrored or tiled layouts. Check the exported maps under neutral light.

## Simulation, compositing and editing

For physics, confirm unit scale, collision shapes, initial separations and frame rate. Test a short range from the simulation start. Adjust solver steps for tunneling and invalidate stale caches after input changes. Bake only after the motion is stable. Reopen and sample the cache at start, impact and rest.

For compositing, retain an untouched beauty pass, confirm pass names and alpha handling, and compare the composite with the original at the same exposure. For editing, order image sequences numerically, check for missing frames, align clip frame rates and audio, then preview across cuts. Verify the encoded file's duration, first and last frames and audio sync. See [cinematography](cinematography.md).

## Batch operations

Build a source-to-output list and reject collisions before processing. Test one representative input. Run each file in a fresh background process with --python-exit-code 1. Capture exit status and output path per file. Reopen outputs before marking success. Retry only failed items after correcting the cause.

## QA and review

Isolate the intended asset and run the bundled scripts/measure.py as shown in SKILL.md. Compare world dimensions and triangle count with the brief. If unavailable, inspect dimensions and evaluated mesh statistics in Blender. Inspect front, side and three-quarter views in shaded and wireframe modes. Check for detached parts, clipping, duplicate surfaces, inverted normals, loose vertices, zero-area faces, missing material slots and unresolved images. Use Select Non-Manifold in mesh Edit Mode for expected closed solids. Inspect deformation at pose extremes when rigged.

For printing check wall thickness and slicer scale. For a game or web asset verify UVs, budget and reimport. For stills check rendered contact shadows, focus and highlights. Record what you inspected, unresolved issues and any intentional exceptions. Never infer a full QA pass from the measurement report.
