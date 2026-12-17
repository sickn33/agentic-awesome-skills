# 3. Buildings, streets and districts

In buildings.py, create separate functions for houses, shops and towers. Parameterize width, depth, floors, roof type and palette. Derive window counts from usable space after margins. Reduce the number of openings if a bay will not fit. Place doors at sidewalk level.

Preview ten seeds in a row using flat colors. Check roofs, intersections and repetition. In street.py, use each building's footprint to advance along the lot, rotate the opposite row to face the street and reject identical adjacent variants. Try a 200 m street with sidewalks, curbs, lamps every 25 m, trees and cars. Keep entrances and intersections clear. Instance repeated elements. Build long features such as fences procedurally to preserve proportions and texture density.

Inspect the street in sunlight from eye level and overhead. Then assemble blocks in district.py, keeping approved street seeds stable.

# 4. Characters and creatures

- Align front, side and back views at the same height under even light against a light gray background. For humanoids, use an A-pose with limbs apart and hands empty. Start from a supplied model, a sculpt or an authorized generator such as Tripo or Hunyuan3D. Obtain authorization before sending assets externally.
- Import the GLB and keep the original. Check facing direction, foot contact and agreed height. Apply rotation and scale on a static copy before rigging. Preserve bind transforms for an existing skeleton. Look for duplicates, inconsistent normals, holes and disconnected islands. Preserve intentional seams and keep clothing separate from the body.
- Reduce a copy to the target budget, for example 20,000 triangles. Compare front and back views, UVs, materials and silhouette against the original. Retain deformation loops around joints.
- For a human-scale figure, overlay a 5 cm grid on front and side views. Derive X and Z from the front and Y from the side. Align hips, spine, neck, head, shoulders, elbows, wrists, knees and ankles. Check local axes and symmetry. Use engine-compatible names and .L/.R suffixes.
- After binding, test raised arms, a step and a head turn. Render every pose. If a sleeve pulls the torso, isolate the responsible vertex groups, transfer weights from the correct body region, remove distant influences and normalize. Repeat the same poses before animating.
