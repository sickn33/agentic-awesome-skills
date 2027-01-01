---
name: "godot-csharp"
description: "C# and .NET in Godot 4.8: partial node classes, the PascalCase lifecycle, [Export] and [Signal], signals as C# events, the .csproj and calling GDScript."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-csharp/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/LICENSE"
---

# Godot C# / .NET (4.x)

## When to Use

C# and .NET in Godot 4.8: partial node classes, the PascalCase lifecycle, [Export] and [Signal], signals as C# events, the .csproj and calling GDScript. Use for .cs scripts in Godot, porting GDScript to C#, a failed build, or a failed web or Android export. Not for GDScript (`godot-gdscript`), Unity C# (`unity-csharp-scripting`) or export presets (`godot-export`).

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-csharp/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/godot/godot-csharp). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Write Godot game code in C# that the source generators accept, then build and run it.
Targets **Godot 4.8 .NET** and **.NET 10**. Read the `.csproj` and any `global.json`
first. `Godot.NET.Sdk/x.y.z` identifies the engine SDK, while `TargetFramework` names
the .NET framework. Keep an older project's toolchain unless migration is requested.

## Workflow

1. **Confirm the toolchain.** Use the Godot .NET editor build and check `dotnet --list-sdks`.
   For 4.8, use the .NET 10 SDK. If using Visual Studio, use VS 2026 or later.
   If startup hangs after a `hostfxr` error on a build worker, confirm `dotnet` is on
   `PATH` and `DOTNET_ROOT` points to its installation. The editor's `--version`
   alone does not start the .NET runtime.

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
   - Check script and scene paths in `.tscn` files and `GD.Load()` calls against the project tree.
     The optional upstream scene checker is absent from the catalog. Never run a similarly named local script by assumption.
   - For behaviour tests in CI, follow `godot-gdscript-headless-testing`; build before the
     test step.


## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Gotchas · References · Related skills
