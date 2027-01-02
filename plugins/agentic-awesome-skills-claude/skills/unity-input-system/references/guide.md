# unity-input-system

### 1. Project-wide actions, polled

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

public class PlayerControls : MonoBehaviour
{
    private InputAction _move, _jump;

    private void Awake()
    {
        _move = InputSystem.actions.FindAction("Player/Move");
        _jump = InputSystem.actions.FindAction("Player/Jump");
    }

    private void Update()
    {
        Vector2 move = _move.ReadValue<Vector2>();       // continuous value
        if (_jump.WasPressedThisFrame()) { /* jump */ }  // edge, true for one frame
    }
}
```

### 2. Callbacks and map switching

```csharp
private InputActionMap _player, _ui;

private void Awake()
{
    _player = InputSystem.actions.FindActionMap("Player");
    _ui = InputSystem.actions.FindActionMap("UI");
}

private void Start() => _ui.Disable();   // project-wide actions enable every map at startup

private void OnEnable()  => _player.FindAction("Attack").performed += OnAttack;
private void OnDisable() => _player.FindAction("Attack").performed -= OnAttack;

private void OnAttack(InputAction.CallbackContext ctx) { /* attack once per press */ }

public void OpenMenu()  { _player.Disable(); _ui.Enable(); }
public void CloseMenu() { _ui.Disable(); _player.Enable(); }
```

### 3. `PlayerInput` with Send Messages

`PlayerInput` with Behavior = Send Messages calls `On<ActionName>(InputValue)` on scripts on
the same GameObject: `void OnMove(InputValue v) => _move = v.Get<Vector2>();`,
`void OnJump(InputValue v) { if (v.isPressed) Jump(); }`. Broadcast Messages also reaches
children; Invoke Unity Events and Invoke C# Events need no naming convention.

## Verify

- **No Editor needed:** parse the `.inputactions` JSON and confirm every name your code passes
  to `FindAction`/`FindActionMap` exists (for `"Player/Jump"`, a map `Player` with an action
  `Jump`), and that composites have all their parts. Confirm `activeInputHandler` matches
  the code.
- **Tests:** the package's `InputTestFixture` adds virtual devices and presses controls from
  code. List `com.unity.inputsystem` under `"testables"` in `Packages/manifest.json` and add
  `Unity.InputSystem` and `Unity.InputSystem.TestFramework` to the test `.asmdef` (assembly
  setup is in `unity-csharp-scripting`):

  ```csharp
  using NUnit.Framework;
  using UnityEngine.InputSystem;

  public class JumpInputTests : InputTestFixture
  {
      [Test]
      public void SpaceTriggersJump()
      {
          var keyboard = InputSystem.AddDevice<Keyboard>();
          var jump = new InputAction("Jump", InputActionType.Button, "<Keyboard>/space");
          int performed = 0;
          jump.performed += _ => performed++;
          jump.Enable();

          Press(keyboard.spaceKey);

          Assert.That(performed, Is.EqualTo(1));
      }
  }
  ```

- **Unity CLI with the game running:** `unity command runtime simulate_key` injects a key
  press (for example `Space`) through the Input System into the running app, if
  `unity command --query simulate` lists it for your target. Read the effect back with
  `unity command script eval`, and check the flags with `--help`.
- **Hardware.** Use Window > Analysis > Input Debugger on a connected device to check
  that the physical control reaches the expected action. Exercise a press, hold, release
  and reconnect where relevant. Identify bindings verified only by simulation.

## Gotchas

- **No input at all.** `activeInputHandler` is `0`, or the action or map was never enabled.
  Project-wide actions and `PlayerInput`'s default map start enabled; actions from any other
  asset do not.
- **Gameplay actions fire while a menu is open.** Project-wide actions enable every map at
  startup, including when `PlayerInput` uses that asset. Disable the maps you do not want in
  `Start` (pattern 2).
- **`FindAction` returns null.** The name or `Map/Action` path does not exist in that asset,
  or you edited a different asset than the one assigned as project-wide actions (Project
  Settings > Input System Package).
- **`InvalidOperationException` about the `UnityEngine.Input` class.** Old `Input.GetAxis`/
  `GetKey` code runs while `activeInputHandler` is `1`. Port it, or set `2` while you migrate.
- **Buttons read 0 with `ReadValue`.** Presses are edges. Use `performed` or
  `WasPressedThisFrame()`, and read actions in `Update`: `WasPressedThisFrame` in
  `FixedUpdate` misses presses or sees them twice.
- **Send Messages handlers never fire.** The script must be on the same GameObject as the
  `PlayerInput`; Broadcast Messages reaches children.
- **Handlers run twice.** `OnEnable` subscribed again without an `OnDisable` unsubscribe.
- **Touch or gamepad not detected.** The device is not in any control scheme the
  `PlayerInput` allows, or a 2D Vector composite is missing a part.
- **No Input System in a new 6.7 project.** Projects made from a template include it; an
  empty project does not, so add it with the Package Manager. On 6.7 its version follows
  the Editor; the 1.20.x registry versions are for Unity 6.6 and earlier.

## References

- Read `references/rebinding.md` when adding "press a key to rebind", saving and loading
  binding overrides, or split-screen local multiplayer with `PlayerInputManager`.

## Related skills

- `input-systems`: engine-neutral input architecture, buffering and remapping design.
- `unity-csharp-scripting`: the MonoBehaviour around these handlers and test assemblies.
- `unity-physics`: applying the input vector to a rigidbody.

## Version notes

Last verified: 2026-12-16 against the Unity 6.7 package docs and release notes. The package
source checks below are from 2026-11-30. No Unity Editor was run.

- Unity 6.7 makes the Input System a core package, released with the Editor; the 1.20.x
  package is the version for Unity 6.6 and earlier (6000.7.0f1 release notes, Input changes).
  Its manual for 6.7 (https://docs.unity3d.com/Packages/com.unity.inputsystem@6.7/manual/index.html)
  says template projects include it and empty projects do not, and its Installation and
  Testing pages still describe Active Input Handling and `InputTestFixture`.
- `com.unity.inputsystem` 1.20.2 (released 2026-12-03, minimum Unity 6000.0) is the latest
  version in the Unity package registry (https://packages.unity.com/com.unity.inputsystem).
  The project-wide actions template, `activeInputHandler` values 0/1/2 and `InputTestFixture`
  were checked in the 1.20.1 package source and its `Documentation~` pages (Testing,
  set-up-test-assemblies, write-tests).
- Manual: https://docs.unity3d.com/Packages/com.unity.inputsystem@1.20/manual/index.html
- `runtime simulate_key` is a `com.unity.pipeline` command, checked against 1.0.1:
  https://docs.unity3d.com/Packages/com.unity.pipeline@1.0/manual/index.html
