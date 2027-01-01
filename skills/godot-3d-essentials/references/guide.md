# godot-3d-essentials

## Patterns

### 1. Sun and environment from code

```gdscript
func _ready() -> void:
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-50, -30, 0)   # pointing down: -X tilt
    sun.shadow_enabled = true
    add_child(sun)

    var env := Environment.new()
    env.background_mode = Environment.BG_SKY
    env.sky = Sky.new()
    env.sky.sky_material = ProceduralSkyMaterial.new()
    env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
    env.tonemap_mode = Environment.TONE_MAPPER_AGX
    var world_env := WorldEnvironment.new()
    world_env.environment = env
    add_child(world_env)
```

Only one `WorldEnvironment` applies per world: the first one keeps control and a later one
is ignored without a runtime message (the editor shows a node warning).

### 2. A material from code

```gdscript
func tint(mesh: MeshInstance3D, color: Color) -> void:
    var mat := StandardMaterial3D.new()
    mat.albedo_color = color
    mat.roughness = 0.6
    mesh.material_override = mat   # wins over surface and mesh materials
```

### 3. Fill a GridMap from code

```gdscript
@onready var grid: GridMap = $GridMap   # mesh_library and cell_size set on the node

func build_floor(width: int, depth: int, item_id: int) -> void:
    for x in width:
        for z in depth:
            var cell := Vector3i(x, 0, z)
            if item_id >= 0 and grid.get_cell_item(cell) == -1:
                grid.set_cell_item(cell, item_id)
```

## Gotchas

- **Fine in the editor, dark or flat in the game** → the editor preview sun and environment
  were doing the lighting. Put a light and a `WorldEnvironment` in the scene.
- **Meshes are black** → nothing lights them. With no `Environment`, Forward+ and Mobile still
  add flat ambient from `rendering/environment/defaults/default_clear_color`, but
  Compatibility adds none, so the same scene is dim grey on desktop and black on web. An
  `Environment` with ambient `Disabled` or a black colour background does the same.
- **Plain grey screen** → no current camera, so you only see the clear colour; or the camera
  sits inside a mesh, whose back faces are culled.
- **Wrong camera renders** → a camera in an instanced sub-scene also has `current = true`.
  Keep `current` on one camera, or call `make_current()` after the scene loads.
- **A mesh is missing** → its `layers` do not overlap the camera's `cull_mask`, it is past
  `far`, or an imported mesh has flipped normals (try `cull_mode = CULL_DISABLED` to test).
- **`look_at()` errors and does nothing** → the target equals the node's position, the up
  vector is parallel to the view direction (looking straight down with `Vector3.UP`), or the
  node is not in the tree yet; use `look_at_from_position()` before `add_child()`.
- **Local vs global mix-ups** → `position`/`rotation` are parent-relative; `look_at()` and
  `global_position` are world space.
- **Non-uniform scale distorts collision and lights** → scale the mesh resource or use uniform
  scale on bodies.
- **Washed-out or blown highlights** → the tonemapper is `Linear` (no tonemapping) or glow
  thresholds are low; switch to AgX or Filmic and lower `glow_intensity`.
- **GridMap places nothing** → no `MeshLibrary` assigned, or the item id is not in it.

## References

- Read `references/scene-and-environment.md` for Transform3D math, camera projection and
  picking, the light table (including AreaLight3D costs), every Environment option, material
  fields, building a `MeshLibrary`, and baked or real-time GI.
- Verify scene startup separately from rendered output as in step 7.

## Related skills

- `game-visuals` can help choose lighting and reflection techniques for the active renderer.
- `camera-systems`: orbit, follow and first-person camera feel.
- `godot-physics`: 3D bodies, CharacterBody3D, areas and raycasts.
- `godot-shaders`: spatial shaders.
- `godot-animation`: AnimationTree for 3D characters.
- `gamedev-performance-optimization`: draw calls, lights, LOD and frame budget.
- `fps-shooter`: a full 3D game on top of these pieces.

## Version notes

[Godot 4.8 migration](https://docs.godotengine.org/en/4.8/tutorials/migrating/upgrading_to_godot_4.8.html)

`Node3D` no longer calls `_enter_world` or `_exit_world`. Handle
`NOTIFICATION_ENTER_WORLD` and `NOTIFICATION_EXIT_WORLD` in `_notification` instead.

New 4.8 projects turn on multi-bounce ambient occlusion
(`rendering/lights_and_shadows/multi_bounce_occlusion/enabled`). It changes how Forward+ scenes
with SSAO or ambient occlusion maps look, so match the setting before comparing an upgraded
project with a new one.

Upstream verification: 2026-12-16 on Godot 4.8-stable: `assets/check_3d_scene.gd` passes the repo's
headless test, its GDScript snippets were compile-checked on a 4.8 headless binary,
with errors only for names your project supplies, the notes below match the 4.8 class reference and renderer source, and the
step 7 `xvfb-run ... --write-movie` command wrote PNG frames.

- `AreaLight3D` and the dedicated MeshLibrary editor are new in 4.7.
- The AgX tonemapper exists since 4.4.
- No-environment ambient: Forward+/Mobile fall back to the default clear colour
  (`render_scene_data_rd.cpp`); Compatibility has no fallback (`rasterizer_scene_gles3.cpp`).
- Sources: [Godot releases](https://github.com/godotengine/godot/releases),
  [Godot 4.7 release page](https://godotengine.org/releases/4.7),
  [Environment and post-processing](https://docs.godotengine.org/en/stable/tutorials/3d/environment_and_post_processing.html),
  [render_scene_data_rd.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/servers/rendering/renderer_rd/storage_rd/render_scene_data_rd.cpp),
  [rasterizer_scene_gles3.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/drivers/gles3/rasterizer_scene_gles3.cpp).
