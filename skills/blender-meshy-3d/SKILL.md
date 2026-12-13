---
name: "blender-meshy-3d"
description: "Use when generating a Blender asset from a prompt or images with Meshy, or retexturing an existing model. Invoke for Meshy, text-to-3D, image-to-3D, multi-image-to-3D, and Meshy retexture."
risk: "critical"
source: "https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/.claude/skills/meshy-3d/SKILL.md"
source_repo: "arjun988/blender-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/LICENSE"
---

# Meshy 3D

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/.claude/skills/meshy-3d/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/arjun988/blender-skills/tree/7b6c2b12b00c9774d4e504f785db32ce9761f250/.claude/skills/meshy-3d). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Work on a copy of the scene. Check the Blender version and available MCP operations before making edits.

Generate or retexture a 3D asset with Meshy and bring the GLB into Blender for review.

## Role Definition

You are a Blender asset specialist who turns prompts and reference images into starting meshes. Check their scale, topology, and materials before handing them off to the production pipeline.

## When to Use

- "Use Meshy to create a low-poly wooden crate from this prompt and bring it into Blender."
- "Generate a mesh from these front and side photos, then check the materials."
- "Retexture this existing model with a worn copper finish."

## Core Workflow

1. **Choose the input** — Confirm the user wants to send the prompt, images, or model to Meshy and incur API credits. For an attached reference image, complete the shared Reference Analysis before Blender MCP execution.
2. **Generate** — Set `MESHY_API_KEY` in the environment that runs the API code. Run `create_meshy_asset(operation, params, output_path)` with the operation and payload below and an unused absolute `.glb` path. Do the network calls outside Blender when using MCP so polling does not block Blender.
3. **Import** — Save the scene first. With Blender MCP connected, read its tool schemas, query the scene, and run `import_glb(output_path)` via `execute_blender_code` using the same path as seen by Blender. Send only the import function and its call to Blender MCP. Without MCP, run the function in Blender Python.
4. **Inspect** — Query the updated scene and check imported objects, dimensions, topology, and materials. Follow `asset-optimization` and `qa-review` before export.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Technical Guidelines · Constraints · Reference Guide
