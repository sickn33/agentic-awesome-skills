# godot-tilemap

### 1. Generate a TileSet `.tres` in code

```gdscript
# res://tools/make_tileset.gd
# Run: godot --headless --path . --script res://tools/make_tileset.gd
extends SceneTree

func _initialize() -> void:
    if FileAccess.file_exists("res://tiles/world_tileset.tres"):
        push_error("Choose a new output path to preserve the existing TileSet")
        quit(1)
        return
    var tile_set := TileSet.new()
    tile_set.tile_size = Vector2i(16, 16)
    tile_set.add_physics_layer()
    tile_set.set_physics_layer_collision_layer(0, 1 << 1)   # bit 2 ("walls")
    tile_set.add_custom_data_layer()
    tile_set.set_custom_data_layer_name(0, "damage")
    tile_set.set_custom_data_layer_type(0, TYPE_INT)

    var atlas := TileSetAtlasSource.new()
    atlas.texture = load("res://art/tiles.png")
    if atlas.texture == null or atlas.texture.get_width() < 48 or atlas.texture.get_height() < 32:
        push_error("Import an atlas at least 48 by 32 pixels before generating tiles")
        quit(1)
        return
    atlas.texture_region_size = Vector2i(16, 16)
    tile_set.add_source(atlas, 0)                  # add before creating tiles
    atlas.create_tile(Vector2i(2, 1))              # column 2, row 1 of the texture
    var wall := atlas.get_tile_data(Vector2i(2, 1), 0)
    wall.add_collision_polygon(0)
    wall.set_collision_polygon_points(0, 0, PackedVector2Array([
        Vector2(-8, -8), Vector2(8, -8), Vector2(8, 8), Vector2(-8, 8)]))  # cell-centred
    wall.set_custom_data("damage", 0)

    var err := ResourceSaver.save(tile_set, "res://tiles/world_tileset.tres")
    print("saved tileset: ", error_string(err))
    quit(0 if err == OK else 1)
```

Add the source to the TileSet before `create_tile`, so the tile's data knows the TileSet's
physics and custom data layers. Polygon points are relative to the cell centre.

### 2. Mouse position to a cell, then read custom data

```gdscript
extends TileMapLayer

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventMouseButton and event.pressed:
        # event.position is in viewport pixels and ignores Camera2D scroll/zoom.
        var local_event := make_input_local(event) as InputEventMouseButton
        var cell := local_to_map(local_event.position)
        var data := get_cell_tile_data(cell)       # TileData or null
        if data:
            var dmg: int = data.get_custom_data("damage")
            print("Cell %s deals %d damage" % [cell, dmg])
```

### 3. Place, erase and autotile at runtime

```gdscript
func place_wall(cell: Vector2i) -> void:
    set_cell(cell, 0, Vector2i(2, 1))     # source 0, atlas tile at column 2, row 1

func dig(cell: Vector2i) -> void:
    erase_cell(cell)                      # same as set_cell(cell, -1)

func fill_with_grass(cells: Array[Vector2i]) -> void:
    set_cells_terrain_connect(cells, 0, 0, true)   # terrain set 0, terrain 0
```

### 4. Headless test: a placed wall has collision and data

```gdscript
# res://tests/test_tiles.gd
extends SceneTree

func _initialize() -> void:
    var layer := TileMapLayer.new()
    layer.tile_set = load("res://tiles/world_tileset.tres")
    root.add_child(layer)
    layer.set_cell(Vector2i(0, 0), 0, Vector2i(2, 1))
    var data := layer.get_cell_tile_data(Vector2i(0, 0))
    var failed := 0
    if data == null:
        failed += 1
        push_error("wall tile missing: wrong source id or atlas coords?")
    elif data.get_collision_polygons_count(0) == 0:
        failed += 1
        push_error("wall tile has no collision polygon on physics layer 0")
    elif not data.has_custom_data("damage") or data.get_custom_data("damage") != 0:
        failed += 1
        push_error("Expected a wall with damage set to zero")
    print("Results: %d failed" % failed)
    quit(1 if failed > 0 else 0)
```

## Gotchas

- **`TileMap` node is deprecated since 4.3.** Use one `TileMapLayer` per layer. Old calls
  with a leading `layer` argument (`set_cell(layer, ...)`) do not apply to `TileMapLayer`.
- **`local_to_map` needs layer-local coordinates.** Convert a world position with
  `to_local(...)` first. A mouse event's `position` is in viewport pixels, so it breaks as
  soon as a `Camera2D` scrolls or zooms; use `make_input_local(event)` or
  `get_local_mouse_position()`.
- **`get_cell_tile_data` returns `null`** for empty cells and non-atlas sources; check
  before `get_custom_data`.
- **Custom data is typed and named.** Reading a layer name that doesn't exist errors;
  define the layer on the TileSet first.
- **"Cannot create tile. The tile is outside the texture..."** → the atlas has no texture
  yet, the coordinates fall outside it, or a tile already covers that space. Set
  `texture` and `texture_region_size` before `create_tile`.
- **Terrains need every combination defined.** `set_cells_terrain_connect` places odd or
  placeholder tiles when the TileSet's peering bits are incomplete.
- **Runtime edits are batched** to the end of the frame. Call `update_internals()` only if
  you must read updated internals immediately (expensive in loops).
- **Collision not working?** Check `collision_enabled` on the layer, that the tile has a
  polygon on a physics layer, and that the physics layer's bits match your bodies' masks.

## References

- Read `references/tileset-and-terrains.md` when you need atlas vs scene-collection
  sources, the per-tile data layer types, terrain set modes and painting, coordinate
  helpers, Y-sorting, runtime tile-data overrides, or the TileMap-to-TileMapLayer
  migration steps.

## Related skills

- `godot-2d-movement` for characters that walk on these tiles.
- `godot-physics` for the collision layers/masks tile collisions take part in.
- `procedural-gen` for generating the cell layout.
- `create-game-assets` for drawing the tile sheet.
- `level-design` / `roguelike` for design practice and grid-based genres.

## Version notes

Last verified: 2026-12-16 against Godot 4.8-stable: the notes below match the 4.8 class
reference, and its GDScript snippets were compile-checked on a 4.8 headless binary,
with errors only for names your project supplies (API cheat sheets were checked name by name against the 4.8 class reference).

- `TileMap` has been deprecated in favor of `TileMapLayer` since 4.3.
- `TileMapLayer.tile_map_data` is stored as a `PackedByteArray` in scenes.

Sources: [TileMapLayer @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/modules/tilemap/doc_classes/TileMapLayer.xml),
[TileSet @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/modules/tilemap/doc_classes/TileSet.xml),
[TileSetAtlasSource @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/modules/tilemap/doc_classes/TileSetAtlasSource.xml),
[tile_map_layer.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/modules/tilemap/tile_map_layer.cpp),
[Using TileMaps](https://docs.godotengine.org/en/stable/tutorials/2d/using_tilemaps.html).
