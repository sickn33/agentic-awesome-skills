---
name: "blender-godot-export"
description: "Godot-specific Blender export favoring GLTF/GLB with correct scale, materials, animation clips, and collision shapes via MCP."
risk: "safe"
source: "https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/.claude/skills/godot-export/SKILL.md"
source_repo: "arjun988/blender-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/LICENSE"
---

# Godot Export

## Scope and limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/.claude/skills/godot-export/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/arjun988/blender-skills/tree/7b6c2b12b00c9774d4e504f785db32ce9761f250/.claude/skills/godot-export). Work on a copy of the scene. Check the Blender version and available MCP operations before making edits.

GLTF/GLB first. Clean nodes. Godot-friendly materials and animation.

## When to Use

- Shipping meshes/animations to Godot 4.x
- GLB single-file props and characters
- Simple collision companions

## Pre-Flight

1. `asset-optimization` PASS
2. Apply transforms; Y-up friendly hierarchy
3. Materials metallic-roughness compatible

## Format

| Case | Format |
|------|--------|
| Default | GLB |
| Editable sidecar textures | GLTF separate |

## Settings

```
Format: GLB
+Y Up
Apply Modifiers: ON (when final)
Animation: include when needed
```

## Hierarchy

- Root empty or object named for scene root
- Avoid deep useless empties
- Keep collision meshes clearly named `COL_` / `UCX_` style

## Materials

- Principled BSDF → GLTF PBR
- Pack images or keep relative paths consistent
- Emission only where intended

## Animation

- NLA or actions exported as clips
- Name actions `AN_[Clip]`
- Root motion documented if used

## Verify in Godot

- [ ] Scale
- [ ] Import materials
- [ ] Animation libraries
- [ ] Collision shapes

## Constraints

### MUST DO
- Prefer GLB unless project says otherwise
- Test import once
- Keep naming consistent with `naming-conventions.md`

### MUST NOT DO
- Rely on Blender-only shader nodes that do not export

## Reference Guide

| Topic | Reference | Load When |
|-------|-----------|----------|
| Godot Checklist | [`references/godot-checklist.md`](https://github.com/arjun988/blender-skills/blob/7b6c2b12b00c9774d4e504f785db32ce9761f250/.claude/skills/godot-export/references/godot-checklist.md) | When needed |
