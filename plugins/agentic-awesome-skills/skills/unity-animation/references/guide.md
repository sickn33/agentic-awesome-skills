# unity-animation

### 2. Wait for the state you just triggered

```csharp
private System.Collections.IEnumerator AfterAttack()
{
    yield return null;   // let the Animator start the transition
    // During a transition the current state is the one being left; read the next one.
    AnimatorStateInfo info = _anim.IsInTransition(0)
        ? _anim.GetNextAnimatorStateInfo(0)
        : _anim.GetCurrentAnimatorStateInfo(0);
    yield return new WaitForSeconds(info.length);   // approximate inside blend trees
}
```

### 3. Build a controller from editor code

Put this in an `Editor` folder. Run it from a menu item, from the Unity CLI with
`unity command script eval --code 'BuildLocomotionController.Build();'`, or in batch mode with
`-executeMethod BuildLocomotionController.Build`.

```csharp
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

public static class BuildLocomotionController
{
    [MenuItem("Tools/Build Locomotion Controller")]
    public static void Build()
    {
        if (!AssetDatabase.IsValidFolder("Assets/Animation"))
            AssetDatabase.CreateFolder("Assets", "Animation");

        var path = AssetDatabase.GenerateUniqueAssetPath("Assets/Animation/Player.controller");
        var controller = AnimatorController.CreateAnimatorControllerAtPath(path);
        controller.AddParameter("Speed", AnimatorControllerParameterType.Float);
        controller.AddParameter("IsGrounded", AnimatorControllerParameterType.Bool);
        controller.AddParameter("Jump", AnimatorControllerParameterType.Trigger);

        AnimatorStateMachine sm = controller.layers[0].stateMachine;
        AnimatorState locomotion = sm.AddState("Locomotion");   // assign a clip or blend tree as its motion
        AnimatorState jump = sm.AddState("Jump");
        sm.defaultState = locomotion;

        AnimatorStateTransition toJump = locomotion.AddTransition(jump);
        toJump.hasExitTime = false;   // react to the trigger at once
        toJump.duration = 0.1f;
        toJump.AddCondition(AnimatorConditionMode.If, 0f, "Jump");

        AnimatorStateTransition back = jump.AddTransition(locomotion);
        back.hasExitTime = true;      // return when the jump clip nearly ends
        back.exitTime = 0.9f;

        AssetDatabase.SaveAssets();
    }
}
```

## Verify

- **No Editor needed:** grep the `.controller` for `m_AnimatorParameters` and the state
  names, and compare them with every string or `StringToHash` argument in the scripts. A typo
  does nothing at runtime, so this catches the most common bug for free.
- **Unity CLI with a ready Editor:** `unity command animation.animator get_controller` reads a
  controller's full structure (find its flags with `--help`). In Play mode, read live state:
  `unity command script eval --code 'var a = GameObject.Find("Player").GetComponent<Animator>(); return a.GetCurrentAnimatorStateInfo(0).IsName("Locomotion") + " speed=" + a.GetFloat("Speed");'`
- **No CLI:** a PlayMode test can instantiate the character prefab, set a parameter, wait a
  few frames and assert `GetCurrentAnimatorStateInfo(0).IsName(...)`; see
  `unity-csharp-scripting` for the test setup.
- **Visual quality.** Capture the transition at ordinary speed and frame by frame.
  Record which transition fired. For sliding, measure a planted foot's world displacement
  between contact and lift. Separate state entry from any remaining visual check.

## Gotchas

- **A trigger fires late or "sticks".** A trigger stays set until a transition consumes it.
  If none can consume it now, it fires later at a surprising moment. `ResetTrigger` when the
  moment passes, or use a `Bool` for sustained states.
- **Misspelled parameter names do nothing.** No exception is thrown. Cache hashes and compare
  against the controller YAML (Verify).
- **Transition feels laggy.** `Has Exit Time` waits for the clip to reach its exit time.
  Turn it off for condition-driven transitions (jump, hit).
- **Character slides or will not move.** `Apply Root Motion` is on while code also moves the
  Transform, or the other way round. Choose root motion or scripted movement per character.
- **Upper-body layer overrides the whole body.** Assign an Avatar Mask, pick Override or
  Additive, and set the layer weight.
- **`CrossFade` takes far longer than expected.** Its duration is normalized to the state's
  length. `CrossFadeInFixedTime` takes seconds.
- **IK does nothing.** IK only applies inside `OnAnimatorIK`, needs IK Pass on the layer, and
  needs a Humanoid Avatar.
- **A re-enabled character restarts its animation.** Deactivating the GameObject resets
  its Animator; on re-enable it starts again in the default state with default parameters.
  Set `animator.keepAnimatorStateOnDisable = true` when that is not wanted, or reset the
  parameters yourself when you take the object from the pool.

## References

- Read [`references/blend-trees-and-ik.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-animation/references/blend-trees-and-ik.md) when setting up 1D or 2D blend trees, layers with
  Avatar Masks, humanoid IK (`OnAnimatorIK`, look-at, foot IK), or additive reference poses.

## Related skills

- `unity-csharp-scripting`: the MonoBehaviour and coroutine timing used above, and tests.
- `unity-physics`: moving the body that the animation shows.
- `game-ai`: deciding when to play which state.

## Version notes

Last verified: 2026-11-11, against Unity 6000.3.28f1. On 2026-12-16 the same APIs and values
were checked again in the 6000.7.0f1 C# reference source and are unchanged. No Unity Editor
was run.

- `AnimatorControllerParameterType` values (Float 1, Int 3, Bool 4, Trigger 9) and the editor
  API in pattern 3 (`CreateAnimatorControllerAtPath`, `AddParameter`, `AddState`,
  `AddTransition`, `AddCondition`, `hasExitTime`, `exitTime`, `duration`), the model `.meta`
  `animationType` values (Human is 3) and `Animator.keepAnimatorStateOnDisable` were checked in the
  Unity C# reference source at tags 6000.3.28f1 and 6000.7.0f1 (`Modules/Animation/ScriptBindings/`,
  `Editor/Mono/Animation/`, `Editor/Mono/StateMachine.bindings.cs`).
- `animation.animator get_controller` is a `com.unity.pipeline` command, checked against
  1.0.1: https://docs.unity3d.com/Packages/com.unity.pipeline@1.0/manual/index.html
- Manual: https://docs.unity.com/en-us/engine/6000.3/manual and Scripting API `Animator`.
