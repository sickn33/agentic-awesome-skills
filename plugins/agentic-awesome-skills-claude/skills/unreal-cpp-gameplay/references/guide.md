# unreal-cpp-gameplay

### Reflected actor with a GC-safe component

```cpp
// Pickup.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Pickup.generated.h"            // last include

UCLASS()
class MYGAME_API APickup : public AActor
{
    GENERATED_BODY()
public:
    APickup();

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Pickup")
    int32 ScoreValue = 10;

    UFUNCTION(BlueprintCallable, Category = "Pickup")
    void Collect();

protected:
    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UStaticMeshComponent> Mesh;  // UPROPERTY keeps it alive and visible to the editor
};
```

### A C++ automation test

```cpp
// Source/MyGame/Private/Tests/ScoreTests.cpp
#include "Misc/AutomationTest.h"

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FScoreAddsTest, "MyGame.Score.Adds",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::ProductFilter)

bool FScoreAddsTest::RunTest(const FString& Parameters)
{
    FScoreBoard Board;                       // plain logic: no world needed
    Board.Add(10);
    TestEqual(TEXT("score after one add"), Board.Total(), 10);
    return true;                             // failed Test* calls still mark the test failed
}
#endif
```

Keep testable rules in plain structs or functions so most tests need no world; use functional
tests in a test map for behavior that needs actors.

## Verify

Say which of these you ran and paste the relevant result lines; "it should compile" is not a
check.

1. **Compile the editor target with the editor closed:**
   `Engine/Build/BatchFiles/Build.bat <Project>Editor Win64 Development -Project="<abs path>.uproject" -WaitMutex`
   (Linux: `Engine/Build/BatchFiles/Linux/Build.sh <Project>Editor Linux Development ...`;
   macOS: `Engine/Build/BatchFiles/Mac/Build.sh <Project>Editor Mac Development ...`). Fix
   every error and every warning in files you touched.
2. **Run the tests headless:**
   `UnrealEditor-Cmd <Project>.uproject -ExecCmds="Automation RunTest MyGame;Quit" -unattended -nullrhi -nosplash -ReportExportPath="<dir>"`.
   `RunTest` takes a full name, a dotted prefix, `Test1+Test2`, or `Group:<name>`. Read the
   JSON report or the `Test Completed` lines in the log, and confirm the expected tests ran: a
   wrong filter runs nothing and still looks clean.
3. **Check integration.** Inspect the reflected class and its properties in a connected
   editor. Run PIE or a test map and match the log category to the expected transition.
   State what still needs editor or target platform testing.
4. **Optional:** with Epic's `unreal-mcp` skill connected to a running editor, its testing
   toolset can discover and run automation tests and return detailed results.

## Gotchas

- **"Cannot open include file ...generated.h" or UHT errors:** the generated include isn't
  last, `GENERATED_BODY()` is missing, or the file was added while the editor ran and project
  files weren't regenerated.
- **Unresolved external symbol:** the module that defines the symbol isn't in `Build.cs`.
  Find the header's path under `Engine/Source/` or `Engine/Plugins/` to get the module name.
- **Random crash on a pointer that "was valid":** a raw `UObject*` member without `UPROPERTY`,
  or a container of them, so GC freed the object. `IsValid()` on a dangling raw pointer does
  not save you.
- **Live Coding after header changes:** new `UPROPERTY`s or functions rely on Object
  Reinstancing, which is on by default but less reliable; pointers cached to reinstanced
  objects go stale. If the editor or Blueprints misbehave afterwards, close the editor and do a
  full build.
- **Building from the IDE or command line while the editor runs:** with Live Coding active the
  build is refused or fights the editor's loaded modules. Close the editor first, or compile
  through Live Coding.
- **`CreateDefaultSubobject` outside the constructor:** asserts. At runtime use `NewObject` and
  `RegisterComponent`, otherwise the component never ticks or renders.
- **Overrides that skip `Super::`** (`BeginPlay`, `Tick`, `EndPlay`,
  `GetLifetimeReplicatedProps`) silently skip engine setup.
- **GameMode logic on a client:** the GameMode exists only on the server. Use GameState or
  PlayerState for data clients must see.

## References

- Read `references/components-and-gc.md` when creating or attaching components at runtime,
  choosing between `TObjectPtr`, `TWeakObjectPtr`, `TStrongObjectPtr` and `FGCObject`, adding
  `USTRUCT`/`UENUM` data, or replicating a property with `OnRep_`.
- Epic docs: [Gameplay Framework](https://dev.epicgames.com/documentation/unreal-engine/gameplay-framework-in-unreal-engine),
  [Write C++ Tests](https://dev.epicgames.com/documentation/unreal-engine/write-cplusplus-tests-in-unreal-engine),
  [Run Automation Tests](https://dev.epicgames.com/documentation/unreal-engine/run-automation-tests-in-unreal-engine).

## Related skills

- `unreal-blueprints`: exposing C++ to designers.
- `unreal-enhanced-input`: binding input in a C++ Pawn or Character.
- `unreal-behavior-trees`: AIControllers and custom BT nodes.
- `unreal-packaging`: cooking and shipping the build.

## Version notes

Reviewed the 5.9 release notes on 2026-12-14. The examples are based on 5.8
documentation. Check the specified engine version in the editor before shipping.

- On Windows use Visual Studio 2022 17.14+ (2026 recommended), MSVC 14.38+
  (14.50 recommended), Windows SDK 10.0.22621.0+ (10.0.26100.0 default).
  VS 2026 uses .NET 10. Linux uses Clang 20.1.8. On macOS use Xcode 16+,
  or 26.1.1 for Mac App Store builds. Check platform-specific requirements before
  updating an existing build machine.
- The `bNoStaticDestructors` build option requires LLVM 20.1 or newer. A Clang
  toolchain can meet the general minimum yet be rejected for this option.
- Since 5.8.4 the editor recognizes Visual Studio 2026 `.slnx` solutions and opens
  them in preference to a `.sln`.
- [UE 5.9 release notes](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5-9-release-notes?application_version=5.9),
  [UE 5.8 release notes, Platform SDK Upgrades](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-8-release-notes?application_version=5.8),
  [5.8.4 hotfix announcement](https://forums.unrealengine.com/t/5-8-4-hotfix-released/2842775)
  and [5.8.4 summary](https://www.digitaldeveloper.io/releases/unreal-engine/5-8-4),
  [Write C++ Tests](https://dev.epicgames.com/documentation/unreal-engine/write-cplusplus-tests-in-unreal-engine).
