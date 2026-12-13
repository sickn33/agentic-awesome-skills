---
name: "godot-export"
description: "Exports Godot 4.7 projects: templates, export_presets.cfg for desktop, Web and Android, command-line exports and web COOP/COEP headers."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-export/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot Export & Builds (4.x)

## When to Use

Exports Godot 4.7 projects: templates, export_presets.cfg for desktop, Web and Android, command-line exports and web COOP/COEP headers. Use on "No export template found", a blank web build, a SharedArrayBuffer error or files missing after export. Not for tests in CI (`godot-gdscript-headless-testing`), store uploads (`steam-publish`, `itch-publish`) or netcode (`godot-multiplayer`).

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-export/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-export). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Turn a project into builds from export presets on the command line, then prove the build
runs. Targets **Godot 4.7**; export templates must match the editor version exactly, so
read `config/features` in `project.godot` and the CI's Godot version first.

## Workflow

1. **Read `export_presets.cfg`.** Each `[preset.N]` has a `name` (what the CLI wants), a
   `platform` and an `export_path`. If the file is missing, create presets in
   *Project > Export* or ask the user to; avoid hand-writing a full preset from nothing.
2. **Install matching templates** (*Editor > Manage Export Templates*, or unpack the
   `.tpz` so its files land in the folder the error message names, for example
   `~/.local/share/godot/export_templates/4.7.2.stable/` on Linux). `--export-pack` needs
   none.
3. **Export from the CLI**, from the project folder, into a folder that already exists:
   `godot --headless --export-release "<preset name>" build/<platform>/<file>`.
4. **Per platform:** Web needs COOP/COEP headers only when the preset's *Thread Support* is
   on (off by default); Android needs SDK paths and a keystore; macOS needs signing and
   notarization to pass Gatekeeper.
5. **Verify before you finish:**
   - The export command exits 0 and the output file exists. A non-zero exit always means
     failure (missing template, unknown preset, unwritable path); the reason is in the log.
   - Smoke-run the exported data without templates: `godot --headless --path <project> --export-pack "<preset>" build/game.pck`,
     then `godot --headless --main-pack build/game.pck --quit-after 300 > run.log 2>&1` and
     `grep -nE "SCRIPT ERROR|^ERROR:" run.log`. This catches files the preset's filters left
     out and `res://` writes, because it loads only what was packed.
   - For a Linux or server build, run the binary itself the same way:
     `./build/linux/game.x86_64 --headless --quit-after 300`.
   - Platforms you cannot run here (consoles, iOS, a signed macOS app, phones): ask the user
     to launch the build on the device and report whether it starts, saves and loads.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Gotchas · References · Related skills
