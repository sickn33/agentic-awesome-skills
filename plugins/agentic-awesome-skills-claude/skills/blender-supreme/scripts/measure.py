"""Measure evaluated mesh instances in world space without changing the blend."""
import json
import sys
from pathlib import Path
import bpy

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(args) != 1:
    raise SystemExit("Expected -- NEW_REPORT.json")
scene = bpy.context.scene
scale = scene.unit_settings.scale_length if scene.unit_settings.system != 'NONE' else 1.0
rows = []


def bounds(points):
    lo = [float("inf")] * 3
    hi = [-float("inf")] * 3
    for point in points:
        for i, x in enumerate(point):
            lo[i] = min(lo[i], x)
            hi[i] = max(hi[i], x)
    return dict(min_m=lo, max_m=hi, size_m=[b-a for a, b in zip(lo, hi)])


for item in bpy.context.evaluated_depsgraph_get().object_instances:
    obj = item.object
    if obj.type != 'MESH' or not obj.data.vertices:
        continue
    matrix = item.matrix_world.copy()
    box = bounds((matrix @ v.co) * scale for v in obj.data.vertices)
    rows.append(dict(name=obj.name, instance=item.is_instance,
                     triangles=len(obj.data.loop_triangles), **box))

if not rows:
    raise RuntimeError("No mesh vertices in the active view layer")
report = dict(scene=scene.name, frame=scene.frame_current,
              units=scene.unit_settings.system, metres_per_unit=scale,
              triangles=sum(r["triangles"] for r in rows), meshes=rows,
              **bounds(r[key] for r in rows for key in ("min_m", "max_m")))
payload = json.dumps(report, indent=2, allow_nan=False)
with Path(args[0]).open("x", encoding="utf-8") as stream:
    stream.write(payload + "\n")
print("World size (m)", report["size_m"], "triangles", report["triangles"])
