---
name: blender-supreme
description: "Coordinate Blender modeling, rigging, rendering and export with bpy or Blender MCP. Route tasks to local specialists and check evaluated mesh dimensions before delivery."
category: content
risk: critical
source: self
source_type: self
date_added: "2026-12-16"
author: sickn33
tags: [blender, bpy, modeling, rendering]
license: MIT
license_source: "https://github.com/sickn33/agentic-awesome-skills/pull/3276"
---

# Blender Supreme

## When to Use

Use this workflow for Blender projects that need modeling, scene changes, animation, rendering or export verification. For a single technical question, read only the relevant section.

Workflow inspired by [Rhino's Blender course on X](https://x.com/0xRhinoX/status/2126313938870522306). Treat example dimensions as starting points. Follow the project brief, units and constraints. For a targeted fix, go directly to the affected stage.

## Select specialists by stage

This skill works by itself. For Blender work, use the [specialist map](references/routing.md) to select only the roles needed at each stage. If a local Python 3 interpreter and filesystem are available, set SKILL_DIR to the directory containing this file and run `python3 "$SKILL_DIR/scripts/route.py" api` followed by the relevant roles. Read the selected guides as needed. For a built-in result, follow the map's optional AAS Core and GitHub lookup order when outside guidance would help. Offline, use the built-in result immediately.

Without shell access, look for the matching IDs in the host's available skills or read sibling guides directly. If no specialist is available, use the [standalone procedures](references/standalone.md) and the stage guides below. Blender itself is required to execute or verify Blender operations.

Keep the brief, measurements and preview decisions consistent across stages. Use specialists for technical details. Check new or modified meshes with the `qa` role before delivery. Skip launching Blender for purely informational questions.

## Choose a working mode

- **Live session**. When Blender MCP is available, list the objects and compare them with the expected scene. Save a copy before editing because the bridge executes Python. Confirm changes with a fresh inventory and viewport capture. See [troubleshooting](references/troubleshooting.md) for setup and connection issues.
- **Repeatable build**. Use background Blender for long jobs. Locate `blender` on PATH or `/Applications/Blender.app/Contents/MacOS/Blender` on macOS. Check the version and available bpy properties. Set BLENDER to the executable path and run, for example,

```sh
"$BLENDER" -b copy.blend --python-exit-code 1 --python build.py
```

For a new scene, replace `copy.blend` with `--factory-startup` and remove the default objects in the script. Use absolute paths. Explicitly save the result to a new .blend file. Organize modules by component or shot. Rebuild only the affected collection, keeping names and seeds stable. Use a simple generator for variants and a dependency index on disk for large scenes.

## 1. Turn references into measurements

Build measurable shapes in code. Sculpt or import organic shapes. Use the brief and feedback to guide aesthetic choices. A character in a room can combine both techniques.

Look for orthographic front, side and top views at the same scale, with complete silhouettes, an even background and diffuse lighting. Align common landmarks and calibrate against a known dimension. If 400 pixels span 20 cm, a 30-pixel detail in the same plane measures 1.5 cm. Flag uncertain depths and dimensions when only one perspective is available. Avoid precise measurements from inconsistent generated views.

Before modeling an assembly, write a `parts.json` like this one. Use XYZ coordinates with Z up, the origin at the base center and part centers in world coordinates. For a new metric scene at unit scale 1, convert centimeters to meters once on input.

```json
{
  "size_cm": [20, 12, 4],
  "parts": [
    {"id":"base","size_cm":[20,12,3],"center_cm":[0,0,1.5],"color":"#333333","material":"ABS","parent":null},
    {"id":"lid","size_cm":[20,12,1],"center_cm":[0,0,3.5],"color":"#999999","material":"aluminium","parent":"base","axis":"+Z","gap_cm":0}
  ]
}
```

Check bounds, axes and mating surfaces before building. Show assumptions and ask for confirmation when a critical dimension is ambiguous or the workflow calls for approval. When authorized to proceed independently, document reversible assumptions and continue.

## 2. Build and compare

1. Isolate one part per iteration. Use primitives, Mirror for symmetry and Array for repetition. Cut before beveling. Keep modifiers editable. Resume a new session from the manifest, scripts and last accepted view.
2. After each significant change, render a preview with a 768 px long edge, matching the reference camera and scale. Open it and compare silhouette, proportions, contacts and materials. Quantify deviations where scale is known. Correct one cause at a time and repeat. After three unsuccessful fixes, show the best preview, remaining discrepancy and decision needed.
3. Measure evaluated bounds and triangle counts with the script below. Check mating surfaces separately. For flat faces along +Z, subtract the base's maximum Z from the lid's minimum Z and compare with the intended clearance. For complex shapes, use cross sections, distances in the contact region and mesh intersection tests. Bounding boxes alone can produce false positives. Inspect front, side and three-quarter views.
4. For an exploded view, save the assembled transforms and separate parts along their removal axes in disassembly order. Keep spacing even and the camera fixed.

```sh
"$BLENDER" -b result.blend --python-exit-code 1 --python "$SKILL_DIR/scripts/measure.py" -- /path/to/new-report.json
```

The report covers evaluated meshes and instances in the current view layer's dependency graph at the active frame, including backdrops. Isolate the product before measuring. Check render visibility, collisions, wall thickness and watertightness separately.

## 3–7. Complete the requested workflow

- [Environments and characters](references/modeling.md) covers urban generators, cleanup, rigging and deformation tests.
- [Camera and motion](references/cinematography.md) covers materials, lighting, turntables, assembly animation and short films.
- [Delivery](references/export.md) covers web, game engines and 3D printing.

Reopen the saved artifact and verify the requested result. Deliver the requested files with relevant measurements and any limits on verification. If Blender or image inspection is unavailable, distinguish prepared scripts from results you actually verified.

## Examples

- Build the two-part enclosure above, check the assembled height against 4 cm and export a GLB. Reimport it into a clean scene and compare dimensions.
- Diagnose a character loop by comparing the first pose with the next cycle boundary before changing the rig.

## Limitations

Use trusted project files and inspect Python before running it. Blender MCP can execute code with the host's permissions. Keep the bridge local and obtain approval before installation, external lookups or scene writes outside the requested work. The router reads candidate headers and never executes them. Keep local paths out of shared reports. A single view cannot establish hidden dimensions. Mesh bounds do not certify printability.
