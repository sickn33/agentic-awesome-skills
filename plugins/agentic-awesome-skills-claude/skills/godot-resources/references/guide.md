# godot-resources

### 3. Duplicate before mutating shared data

```gdscript
func give_unique_copy(template: ItemResource) -> ItemResource:
    # true = deep: copies nested arrays/dictionaries and *embedded* sub-resources, but
    # sub-resources saved in their own .tres stay shared. Use
    # template.duplicate_deep(Resource.DEEP_DUPLICATE_ALL) to copy those as well.
    var copy: ItemResource = template.duplicate(true)
    copy.value += 5                # mutating the copy won't touch the template .tres
    return copy
```

### 4. Headless check: the file loads as its class and copies are independent

```gdscript
# res://tests/test_items.gd
extends SceneTree

func _initialize() -> void:
    var failed := 0
    var sword := load("res://items/sword.tres") as ItemResource
    if sword == null:
        failed += 1
        push_error("sword.tres did not load as ItemResource")
    else:
        var copy: ItemResource = sword.duplicate(true)
        copy.value += 1
        if copy.value == sword.value:
            failed += 1
            push_error("duplicate(true) shares state with the template")
    print("Results: %d failed" % failed)
    quit(1 if failed > 0 else 0)
```

## Gotchas

- **Resources are shared by reference.** Every `load()` of one path returns the same cached
  object, so mutating it changes every user (and re-saving writes the change into the
  file). Duplicate for per-instance state, or set `resource_local_to_scene = true` for a
  copy per scene instance.
- **A deep copy still changes the original's sub-resource** → `duplicate(true)` only copies
  sub-resources embedded in the file; one saved as its own `.tres` (e.g. a shared
  `stats.tres` inside `goblin.tres`) stays the same object. Use
  `duplicate_deep(Resource.DEEP_DUPLICATE_ALL)` when those must be copied too.
- **`class_name` is required for editor and typed use.** Without it the class is missing
  from "New Resource" and cannot be an `@export` type.
- **`class_name` "not declared" only in headless or CI runs** → the global class cache in
  `.godot/` is missing on a fresh checkout. Run `godot --headless --path . --import` first.
- **`res://` is read-only in exported games.** Write runtime data to `user://`.
  `ResourceSaver.save` to `res://` works only while running from the project folder.
- **Moving a `.gd` or `.tres` outside the editor breaks `ext_resource` paths.** Move the
  `.uid` sidecar with scripts, then verify paths and IDs as in step 6; a uid that still resolves keeps the
  link working.
- **Nodes stored in a Resource don't serialize.** Resources hold data; reference scenes as
  `PackedScene`, not node instances.
- **Cyclic references** (A holds B holds A) can fail to save or load cleanly; keep data
  graphs acyclic or link by id.
- **`preload` vs `load`.** `preload` needs a constant path and loads with the script;
  `load` takes a runtime path. Check `ResourceLoader.exists()` first for optional files.
- **Exported resources are readable.** `.tres` files are converted to binary on export by
  default (`editor/export/convert_text_resources_to_binary`), but anything in the `.pck` can
  be extracted, so keep secrets out of them.

## References

- Read `references/resource-patterns.md` when you need threaded loading with progress,
  `resource_local_to_scene`, `@tool` resources, a custom `ResourceFormatLoader`/`Saver`
  for a new file type, uid handling, or a registry layout for many data files.

## Related skills

- `godot-gdscript` for the `@export` annotations that define resource fields.
- `godot-nodes-scenes` for instancing scenes vs sharing resource data.
- `save-systems` for persisting runtime progress (separate from static data).
- `godot-gdscript-headless-testing` to keep data tests in CI.
- `unity-scriptableobjects` for the equivalent Unity pattern.

## Version notes

[Godot 4.8 migration](https://docs.godotengine.org/en/4.8/tutorials/migrating/upgrading_to_godot_4.8.html)

`ClassDB.can_instantiate` ignores global script classes. To discover registered
`class_name` resources, use `ProjectSettings.get_global_class_list()` and check the script path.

Last verified: 2026-12-16 against Godot 4.8-stable: the notes below match the 4.8 class
reference and source, and its GDScript snippets were compile-checked on a 4.8 headless binary,
with errors only for names your project supplies (API cheat sheets were checked name by name against the 4.8 class
reference).

- `Resource.duplicate_deep()` and `DEEP_DUPLICATE_ALL` exist since 4.5.
- `.uid` sidecar files for scripts and shaders exist since 4.4; commit them.
- The text format writes `script_class` in the `[gd_resource]` header; since 4.6 it no
  longer writes or reads `load_steps`, so older files that carry it still load.

Sources: [Resource @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/doc/classes/Resource.xml),
[resource_format_text.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/scene/resources/resource_format_text.cpp),
[Resources](https://docs.godotengine.org/en/stable/tutorials/scripting/resources.html),
[File paths in Godot projects](https://docs.godotengine.org/en/stable/tutorials/io/data_paths.html).
