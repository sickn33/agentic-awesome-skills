---
name: "godot-tilemap"
description: "Godot 4.8 tile maps with TileMapLayer and TileSet: atlas sources, data layers, terrain autotiling and set_cell or local_to_map at runtime."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-tilemap/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot TileMap (4.x TileMapLayer)

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-tilemap/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-tilemap). Match the project’s engine version. Test the smallest playable case before integrating.

Author tile levels with `TileMapLayer` + `TileSet`, attach per-tile collision and data,
autotile with terrains, and edit cells at runtime. Targets **Godot 4.8**, where
`TileMapLayer` replaces the deprecated `TileMap` node (see Version notes).

## When to use

- 2D levels on a tile grid, configuring a `TileSet` (collision, navigation, custom data,
  terrains), or reading/writing tiles from code.
- Migrating a `TileMap` node (one node, many layers) to `TileMapLayer` nodes.

**When *not* to use:** moving the player across tiles → `godot-2d-movement`; general
bodies and raycasts → `godot-physics`; generation algorithms → `procedural-gen`; level
design practice → `level-design`; 3D grids → `godot-3d-essentials` (GridMap).

## Core workflow

1. **One `TileMapLayer` per layer** (background, walls, foreground), grouped under a
   `Node2D`. All layers share one `TileSet` saved as an external `.tres`.
2. **Build the TileSet.** With a connected editor use the TileSet panel. Otherwise,
   generate the `.tres` with a headless tool script (Pattern 1). Read back the source ID,
   atlas coordinates and layer names to verify the saved resource.
3. **Add data layers on the TileSet**: physics layers (collision polygons plus their
   collision layer/mask bits), navigation layers, occlusion, and typed custom data layers
   (`damage: int`, `is_ladder: bool`).
4. **Place tiles from code** with `set_cell`, `set_cells_terrain_connect` or
   `set_cells_terrain_path`. The cells in a `.tscn` are an encoded `tile_map_data`
   byte array. Use a generator script or the editor's painting tools.
5. **Per-layer collision/navigation** are on by default (`collision_enabled` /
   `navigation_enabled` = `true` on each `TileMapLayer`); turn them off on decorative layers
   that should not collide or carry navigation.
6. **Check before you finish.**
   - Check each texture and script path in the saved resource against the project tree,
     including letter case. Confirm that the imported atlas opens in the editor.
   - Prove the tiles behave with a headless test (Pattern 4): on a fresh checkout run
     `godot --headless --path . --import` first so the tile texture is imported, then
     `godot --headless --path . --script res://tests/test_tiles.gd`, and read the exit
     code. For a visual check use `godot --path . --debug-collisions` and inspect
     seams and wall shapes. With no editor available, report which checks ran and which
     tiles still need an engine test.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
