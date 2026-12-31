# unreal-enhanced-input

### Add the context and bind (C++ Character)

```cpp
void AMyCharacter::PawnClientRestart()
{
    Super::PawnClientRestart();               // runs on the owning client after possession
    if (APlayerController* PC = Cast<APlayerController>(GetController()))
        if (ULocalPlayer* LP = PC->GetLocalPlayer())
            if (auto* Subsystem = LP->GetSubsystem<UEnhancedInputLocalPlayerSubsystem>())
                Subsystem->AddMappingContext(DefaultMappingContext, /*Priority*/ 0);
}

void AMyCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
    Super::SetupPlayerInputComponent(PlayerInputComponent);
    // Don't name the parameter InputComponent: that shadows AActor::InputComponent.
    if (auto* EIC = Cast<UEnhancedInputComponent>(PlayerInputComponent))
    {
        EIC->BindAction(MoveAction, ETriggerEvent::Triggered, this, &AMyCharacter::Move);
        EIC->BindAction(JumpAction, ETriggerEvent::Started,   this, &ACharacter::Jump);
        EIC->BindAction(JumpAction, ETriggerEvent::Completed, this, &ACharacter::StopJumping);
    }
}

void AMyCharacter::Move(const FInputActionValue& Value)
{
    const FVector2D Axis = Value.Get<FVector2D>();   // IA_Move is Axis2D
    AddMovementInput(GetActorForwardVector(), Axis.Y);
    AddMovementInput(GetActorRightVector(),   Axis.X);
}
```

### Blueprint equivalent

```text
Event Possessed (or the PlayerController's BeginPlay)
  -> Get Controller -> Cast To PlayerController -> Get Local Player
  -> Enhanced Input Local Player Subsystem -> Add Mapping Context (IMC_Default, 0)
EnhancedInputAction IA_Move (Triggered) -> Action Value X/Y -> Add Movement Input
```

## Verify

Say which of these you ran.

1. **Compile** the module (`Build.bat`/`Build.sh` as in `unreal-cpp-gameplay`) and fix errors;
   a missing `EnhancedInput` dependency shows up here as unresolved symbols.
2. **Validate assets:** `UnrealEditor-Cmd <Project>.uproject -run=DataValidation -unattended`.
3. **Regression test (optional but cheap once written):** a functional test in a test map can
   inject an action with the subsystem's input injection functions (for example
   `InjectInputForAction`) and assert the pawn moved. Run it with
   `UnrealEditor-Cmd <Project>.uproject -ExecCmds="Automation RunTest Project.Functional Tests;Quit" -unattended -nullrhi -ReportExportPath="<dir>"`
   (swap `-nullrhi` for `-RenderOffscreen` if the map needs a renderer).
4. **Test the binding itself.** Injecting an action skips its physical mapping. In PIE
   use `showdebug enhancedinput` to inspect active contexts, priorities and values.
   Try a press and release, then remove and re-add the context. Verify one response per
   intended event. Repeat in the owning client's window for multiplayer bugs. State
   which devices or bindings still need a physical check.

## Gotchas

- **No input at all:** the context was never added, it was added before the pawn had a local
  player, or a UI-only input mode is set (`SetInputMode` with UI only).
- **Works in single player, dead on a client or after respawn:** the context was added in
  `BeginPlay` before possession, so `GetController()` was null. Add it in `PawnClientRestart`
  or the PlayerController.
- **`Get<FVector2D>()` is always zero:** the action's Value Type isn't Axis2D.
- **Fires every frame:** `Triggered` repeats while held with the default Down trigger; use
  `Started`/`Completed`, or a Pressed or Tap trigger.
- **A key works in one mode and not another:** a higher-priority context maps the same key and
  consumes it. Adjust priorities or `RemoveMappingContext` when leaving the mode.
- **Combo trigger corrupts or misfires:** it is deprecated in 5.8 as unreliable. Build combos
  with your own sequence logic on `Started` events.
- **Boolean action bound to touch stays true after release (before 5.8):** touch keys carry
  the screen position as their value, and older versions evaluated that instead of the pressed
  state. 5.8 fixed it; on older engines bind touch to `Started`/`Completed`.
- **Rebinding edits the IMC asset:** that changes the default for everyone and isn't saved per
  player. Use User Settings (see the reference).

## References

- Read `references/cpp-setup.md` for a complete third-person Character (header, source,
  Build.cs, the IMC asset checklist) and the runtime rebinding steps with
  `UEnhancedInputUserSettings`.
- Epic docs: [Enhanced Input](https://dev.epicgames.com/documentation/unreal-engine/enhanced-input-in-unreal-engine),
  [Input Overview](https://dev.epicgames.com/documentation/unreal-engine/input-overview-in-unreal-engine).

## Related skills

- `input-systems`: engine-neutral input design and rebinding policy.
- `unreal-cpp-gameplay`: the Character, PlayerController and module setup.
- `game-ui-ux` with `unreal-blueprints`: menus that use these actions.

## Version notes

Reviewed the 5.9 release notes on 2026-12-14. The examples are based on 5.8
documentation. Check the specified engine version in the editor before shipping.

- In 5.9, Common UI activatable widgets can change active Enhanced Input modes.
  When input disappears after a menu, log focus and mappings before opening it,
  while it owns focus and after closing it twice. Check whether the controller
  still receives menu-mode input before adding another mapping context.
- 5.8 unified Common UI with Enhanced Input, deprecated Combo and fixed boolean
  touch actions. Triggers and modifiers retain state across mapping rebuilds.
- [UE 5.9 release notes](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5-9-release-notes?application_version=5.9),
  [UE 5.8 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-8-release-notes?application_version=5.8),
  [Enhanced Input docs, debug commands and injecting input](https://dev.epicgames.com/documentation/unreal-engine/enhanced-input-in-unreal-engine).
