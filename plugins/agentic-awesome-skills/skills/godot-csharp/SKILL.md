---
name: "godot-csharp"
description: "C# and .NET in Godot 4.7: partial node classes, the PascalCase lifecycle, [Export] and [Signal], signals as C# events, the .csproj and calling GDScript."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-csharp/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Godot C# / .NET (4.x)

## When to Use

C# and .NET in Godot 4.7: partial node classes, the PascalCase lifecycle, [Export] and [Signal], signals as C# events, the .csproj and calling GDScript. Use for .cs scripts in Godot, porting GDScript to C#, a failed build, or a failed web or Android export. Not for GDScript (`godot-gdscript`), Unity C# (`unity-csharp-scripting`) or export presets (`godot-export`).

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-csharp/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/godot/godot-csharp). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Write Godot game code in C# that the source generators accept, build it from the command
line, and check it runs. Targets **Godot 4.7 .NET**, which needs a **.NET 8 or later** SDK
(9 or later for Android). .NET 8 and 9 are out of support since 2026-11-10, so install the
**.NET 10 (LTS)** SDK. Read the `.csproj` first: its `Sdk="Godot.NET.Sdk/x.y.z"` is the
engine version.

## Workflow

1. **Confirm the toolchain.** The project needs the Godot **.NET** editor build (the
   standard build cannot load C#) and a .NET SDK: `dotnet --list-sdks` should show 8.0 or
   later, and 9.0 or later if the project exports to Android. If you install one, use a
   supported SDK (10.0 LTS), not 8.0 or 9.0.
2. **Every script is a `public partial class`** whose name matches its `.cs` file name and
   that extends a Godot type. The generators that wire `[Export]`, `[Signal]` and method
   bindings only work on `partial` classes.
3. **Override lifecycle methods in PascalCase** with `double` delta: `_Ready()`,
   `_Process(double delta)`, `_PhysicsProcess(double delta)`.
4. **Signals:** a `[Signal]` delegate named `XxxEventHandler` becomes the `Xxx` signal, an
   `Xxx` C# event and `SignalName.Xxx`. Emit with `EmitSignal(SignalName.Xxx, ...)`.
5. **Verify before you finish:**
   - Build: `dotnet build <project>.csproj` from the project folder must exit 0 with no
     errors. Godot's runtime does not compile C#, so a headless run uses whatever was built
     last. (`godot --headless --build-solutions --quit` also builds, through the editor.)
   - Smoke run with the .NET editor binary: `godot --headless --path <project> --quit-after 300 > run.log 2>&1`,
     then `grep -nE "SCRIPT ERROR|^ERROR:" run.log`. An unhandled exception in a callback is
     logged as an `ERROR:` with its stack trace and the game keeps running, so the exit code
     stays 0.
   - If `godot-nodes-scenes` is installed, `python3 ../godot-nodes-scenes/scripts/check_godot_project.py <project>`
     catches broken script and scene paths in `.tscn` files.
   - For behaviour tests in CI, follow `godot-gdscript-headless-testing`; build before the
     test step.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Gotchas · References · Related skills
