# godot-export

### 1. Command-line exports

```bash
mkdir -p build/windows build/linux build/web          # Godot will not create the folder
godot --headless --export-release "Windows Desktop" build/windows/game.exe
godot --headless --export-release "Linux"           build/linux/game.x86_64
godot --headless --export-release "Web"             build/web/index.html
godot --headless --export-debug   "Windows Desktop" build/windows/game_debug.exe
godot --headless --export-pack    "Linux"           build/game.pck   # .zip for a ZIP pack
godot --headless --export-patch   "Linux"           build/patch1.pck --patches build/game.pck
```

### 2. Detect the build at runtime

```gdscript
func _ready() -> void:
    if OS.has_feature("dedicated_server") or DisplayServer.get_name() == "headless":
        start_server_only()           # skip rendering and UI
    if OS.has_feature("web"):
        apply_web_settings()
    if OS.has_feature("demo"):        # a custom tag set in one preset's Features
        limit_content()
```

### 3. Write paths that survive export

```gdscript
const SAVE_PATH := "user://savegame.json"   # res:// is read-only inside a .pck

func _ready() -> void:
    print(OS.get_user_data_dir())           # where user:// lives on this platform
```

### 4. Know what went wrong for players

A release export hides script errors that the editor and debug exports log:

| In GDScript | Editor, debug export | Release export |
| --- | --- | --- |
| Engine method on a typed variable that is `null` or freed (`sprite.hide()`) | Logged, the function stops | **The game closes**, nothing logged |
| Property or script method on `null`, method on an untyped `null`, bad index, missing key | Logged, the function stops | Gives `null`, nothing logged, the next line runs |
| `assert()` | Logged, the function stops | Removed |
| `push_error()`, engine errors | Logged | Logged |

A crash also takes the end of the log with it, because a release build writes `print()` output in
blocks. Before you ship, set these under `[application]` in `project.godot`:

```ini
config/version="1.0.0"
run/flush_stdout_on_print=true
```

Then print the version in an autoload's `_ready()` and one line per important event (level
loaded, item picked up, save written). Every line now goes to disk at once, so don't print every
frame. The next start rotates `godot.log`. With consent, request only a redacted excerpt from the relevant run. Remove paths, identifiers, private data and secrets. Share a debug build only with authorized testers.

## Gotchas

- **`No export template found at the expected path`** → templates are missing or for another
  version (including beta/rc). Install the exact version; 4.7 can download one platform's
  templates instead of the full set.
- **`Invalid export preset name: ...`** → names are case- and space-sensitive; the output
  then lists the presets it found. Quote the name.
- **`Can't open file for writing`** → the output folder does not exist. `mkdir -p` first.
- **A file is missing only in the build** → files Godot does not import (`.txt` and other
  unrecognised extensions) are not exported unless listed in the preset's *Filters to export
  non-resource files* (`include_filter="*.txt"`). `.json` is a resource and exports by
  default. A `.csv` is imported as a translation, so the raw file is not in the build; to
  read it with `FileAccess`, set its import to *Keep File (exported as is)* in the Import
  dock. Resources excluded by `exclude_filter` vanish too.
- **Saving works in the editor, fails in the build** → the game writes under `res://`. Use
  `user://`.
- **Web build: blank page or `SharedArrayBuffer` error** → *Thread Support* is on and the host
  does not send `Cross-Origin-Opener-Policy: same-origin` and
  `Cross-Origin-Embedder-Policy: require-corp`. Turn threads off, enable the host's option
  (itch.io has one), or use the PWA option that adds the headers. `file://` never works.
- **Web build looks different** → web always uses the Compatibility renderer.
- **C# project will not export to web** → not supported in Godot 4; see `godot-csharp`.
- **A player's game closes and `godot.log` shows no error** → a release export says nothing when
  it crashes: the crash handler and `NOTIFICATION_CRASH` are only in debug builds. An empty log,
  or one that stops in the middle of a line, usually means a crash, and it came after the last
  line you can read. Look for a `null` or freed object in the code that runs next (Pattern 4),
  and test the fix in a release export.
- **"No errors in the new release logs, so it's fixed"** → release exports never log script errors.
  Look for the bug's effect in the logs, or give testers a debug export.
- **Secrets end up in Git** → keystore passwords and encryption keys live in
  `.godot/export_credentials.cfg`, not `export_presets.cfg`. Keep `.godot/` ignored and
  supply secrets in CI through environment variables or a restored file.
- **Shipping a debug build** → `--export-debug` keeps the remote debugger and debug checks;
  ship `--export-release`.

## References

- Read [`references/presets-and-cli.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-export/references/presets-and-cli.md) for the `export_presets.cfg` layout, every useful CLI
  flag, feature tags, web, Android and Apple setup, PCK patches and DLC, and why PCK
  encryption needs custom templates.

## Related skills

- `godot-gdscript-headless-testing`: tests before the export step in CI.
- `godot-multiplayer`: the dedicated-server code you export.
- `godot-csharp`: .NET export limits.
- `steam-publish` / `itch-publish`: getting the build to players.

## Version notes

[Godot 4.8 migration](https://docs.godotengine.org/en/4.8/tutorials/migrating/upgrading_to_godot_4.8.html)

Custom Android templates now use `res://android/build/dataLib/src/main/`
for `res/` and `java/com/godot/game/GodotApp.java`. Check custom copy tasks and reapply
local changes to a matching template.

Last verified: 2026-12-16 with the Godot 4.8-stable CLI: a headless pack export of a test
project ran with `--main-pack`; with no templates installed, a release export exited 1 with
"No export template found"; the flags used are in the 4.8 `--help`; and the GDScript snippets
were compile-checked on 4.8, with errors only for names your project supplies.

Pattern 4 was run on 2026-12-27 with 4.8-stable debug and release exports on Linux. A release
export that crashed left an empty `godot.log`; with `flush_stdout_on_print` it kept every line.
Windows and macOS use the same logger code (`core/io/logger.cpp`) but were not run.

- Web *Thread Support* is off by default since 4.3; web exports always use Compatibility.
- 4.7 adds per-platform template downloads. Confidential export options have lived in
  `.godot/export_credentials.cfg` since at least 4.2.
- Sources: [Godot releases](https://github.com/godotengine/godot/releases),
  [Exporting projects](https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html),
  [Exporting for the Web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html),
  [Command line tutorial](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html),
  [main.cpp @ 4.8-stable](https://github.com/godotengine/godot/blob/4.8-stable/main/main.cpp).
