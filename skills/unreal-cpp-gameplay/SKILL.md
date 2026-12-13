---
name: "unreal-cpp-gameplay"
description: "Unreal Engine 5 (UE 5.8) C++ gameplay code: UCLASS and UPROPERTY reflection, the Gameplay Framework, GC-safe pointers, Build.cs and command-line builds."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/unreal/unreal-cpp-gameplay/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Unreal C++ Gameplay

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/unreal/unreal-cpp-gameplay/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/unreal/unreal-cpp-gameplay). Match the project’s engine version. Test the smallest playable case before integrating.

Write UE5 gameplay C++ that compiles the first time, survives garbage collection and is
testable from a terminal. Targets **UE 5.8**.

## When to use

- Creating or fixing C++ gameplay classes (`AActor`, `APawn`, `ACharacter`, `AGameModeBase`,
  `UActorComponent`), reflection macros, or a module's `*.Build.cs`.
- Diagnosing compile, UHT, linker or Live Coding problems, and crashes from freed `UObject`s.
- Writing C++ automation tests and running them headless.

**When *not* to use:** designer-facing visual logic → `unreal-blueprints`. Input assets and
bindings → `unreal-enhanced-input`. Behavior Trees and EQS → `unreal-behavior-trees`. Cooking
and packaging → `unreal-packaging`. Building Unreal Engine itself from source is not covered;
follow Epic's source-build instructions for the engine's GitHub repository.

## Workflow

1. **Read the project.** `EngineAssociation` in the `.uproject` gives the engine version; the
   `Modules` list and `Source/<Module>/<Module>.Build.cs` give module names and dependencies;
   existing base classes in `Source/` tell you what to extend. Match the existing API macro
   (`MYGAME_API`) and folder layout (`Public/`, `Private/`).
2. **Declare reflected types correctly.** The prefix matches the base (`A` actors, `U` other
   `UObject`s and components, `F` structs, `E` enums, `I` interfaces). `GENERATED_BODY()` is
   the first line in the body and `#include "Name.generated.h"` is the last include.
3. **Make every `UObject` pointer GC-visible.** Members that hold a `UObject` are
   `UPROPERTY()` with `TObjectPtr<T>`; non-owning references are `TWeakObjectPtr<T>`. This is
   the most common source of random crashes.
4. **Create default components in the constructor** with `CreateDefaultSubobject`, attach with
   `SetupAttachment`, and set `RootComponent`. Runtime components use `NewObject` plus
   `RegisterComponent`.
5. **Put logic where the framework expects it.** Rules and default classes in the GameMode
   (server only), per-player state in PlayerState, input and UI ownership in the
   PlayerController, the body in the Pawn or Character, reusable behavior in components.
6. **Add module dependencies** to `PublicDependencyModuleNames` (or `Private...` when only the
   `.cpp` files use them) whenever you include another module's headers, for example
   `EnhancedInput`, `AIModule`, `Niagara`, `UMG`.
7. **Build and test from the command line (see Verify).** Use Live Coding (Ctrl+Alt+F11) only
   for function-body edits while the editor is open.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Verify · Gotchas · References
