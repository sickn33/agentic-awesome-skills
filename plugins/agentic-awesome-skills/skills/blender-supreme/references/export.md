# 7. Export and verification

Work on a copy. Record bounds, orientation, counts and actions before conversion. Exclude helpers and backdrops. Reimport into a clean scene and compare the same measurements. Report reimport and testing in the target application separately.

| Target | Preparation | Verification |
|---|---|---|
| Web / GLB | Evaluate static modifiers and keep a named node per part. Bake incompatible procedural shaders. For a lighter version try 100,000 triangles and 1024 px maps. Compress only with supported decoders. | Compare both file sizes in bytes. Inspect materials, transparency, dimensions and names in the viewer. |
| Unity or Unreal / FBX | Export the mesh, armature and requested clips. Start with export scale 1, disable Add Leaf Bones and check unit and axis conversions. | Check height, bones, triangles, root motion and duration. Play every clip to detect lost poses or tracks. |
| Roblox / FBX | Start below 20,000 triangles per mesh. Verify current limits for the asset type before treating them as binding. | Measure after import and check automatic resizing and pivots. |
| 3D printing / STL | For a single part, build a closed solid with a flat base, outward normals and no internal faces. Adapt the example 2 mm wall thickness to the material and process. | Check non-manifold edges, self-intersections and thickness with 3D Print Toolbox or equivalent. STL is unitless. Convert to mm once and verify in the slicer that 0.20 m reads as 200 mm. |

If a check fails, correct the export copy and repeat the comparison. Preserve the armature and shape keys throughout conversion.
