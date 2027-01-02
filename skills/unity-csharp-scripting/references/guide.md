# unity-csharp-scripting

## Patterns

### 1. Serialized fields that survive refactors

```csharp
using UnityEngine;
using UnityEngine.Serialization;

public class Turret : MonoBehaviour
{
    [SerializeField, Range(0.1f, 5f)] private float fireInterval = 0.5f;

    // Renamed from "range": without this attribute every scene and prefab loses the value.
    [FormerlySerializedAs("range")]
    [SerializeField] private float maxRange = 12f;

    [System.Serializable]
    public class Stats { public int hp = 100; public int armor = 0; }

    [SerializeField] private Stats stats = new();
}
```

### 2. A coroutine you can stop exactly

```csharp
private Coroutine _spawnLoop;

private void OnEnable()  => _spawnLoop = StartCoroutine(SpawnLoop());
private void OnDisable() { if (_spawnLoop != null) StopCoroutine(_spawnLoop); }

private System.Collections.IEnumerator SpawnLoop()
{
    var wait = new WaitForSeconds(1f);   // allocate once, reuse
    while (true) { Spawn(); yield return wait; }
}

private void Spawn() { }
```

For `async`/`await` with `Awaitable`, the full execution order and custom yield
instructions, read [`references/lifecycle-and-coroutines.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting/references/lifecycle-and-coroutines.md).

## Gotchas

- **`?.` and `??` on a destroyed object.** Unity overrides `==` so a destroyed object equals
  `null`, but `?.`, `??` and `is null` skip that override and see a live reference. Use
  `if (target)` or `target == null` for anything derived from `UnityEngine.Object`.
- **Renaming a serialized field wipes its saved values.** Add `[FormerlySerializedAs("old")]`
  (namespace `UnityEngine.Serialization`) when you rename.
- **"Missing script" after a refactor.** The `.meta` stayed behind, was regenerated, or the
  class name no longer matches the file name. The checker reports all three.
- **Physics in `Update`.** Forces or `MovePosition` outside `FixedUpdate` jitter and depend on
  frame rate. Read input in `Update`, apply it in `FixedUpdate`.
- **Order between objects.** All `Awake` calls finish before any `Start`, but the order among
  `Awake`s (and among `Start`s) is undefined unless Script Execution Order is set. Do
  cross-object wiring in `Start`.
- **Coroutines stop when the GameObject is deactivated.** `SetActive(false)` kills them;
  setting only the component's `enabled = false` does not. Restart in `OnEnable` if needed.
- **An `async` method keeps running after its object is destroyed.** Pass
  `destroyCancellationToken` to `Awaitable` waits (they then throw
  `OperationCanceledException`), and await each `Awaitable` instance only once: they are
  pooled.
- **Obsolete warnings on `FindObjectOfType`/`FindObjectsOfType`.** Use `FindAnyObjectByType`
  or `FindObjectsByType(FindObjectsSortMode.None)` on 6.3. From 6.4, `FindFirstObjectByType`
  and the `FindObjectsSortMode` overload are obsolete too: use `FindAnyObjectByType` and
  `FindObjectsByType<T>()`. All of them scan the scene; cache the result.
- **Repeated `GetComponent` in hot paths.** Cache stable references in `Awake`, and profile
  before treating an occasional lookup as the bottleneck.
- **The first `Update` can run in the same frame as `Start`.** Guard fields that other objects
  set later.

## References

- Read [`references/agent-checks.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting/references/agent-checks.md) before compiling or testing a project from the command
  line: Unity CLI commands, batch-mode commands, test assembly files, log locations and how to
  read NUnit results.
- Read [`references/lifecycle-and-coroutines.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting/references/lifecycle-and-coroutines.md) when ordering matters across callbacks, or
  for coroutine yield instructions, `CustomYieldInstruction` and the `Awaitable` equivalents
  of coroutine waits.
- [`scripts/check_unity_project.py`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting/scripts/check_unity_project.py): review the pinned source and dependencies before use. If unavailable, compare moved assets with their original .meta GUIDs, check script names and inspect the Editor for missing references. Report the automated check as unverified.

## Related skills

- `unity-physics`: `Rigidbody`, collisions and `FixedUpdate` motion.
- `unity-input-system`: reading player input into these scripts.
- `unity-scriptableobjects`: sharing data between scripts without singletons.

## Version notes

Last verified: 2026-11-30, against Unity 6000.3.29f1.

- `FindObjectsOfType` is obsolete in 6.3; `FindFirstObjectByType` and
  `FindObjectsByType(FindObjectsSortMode)` become obsolete in 6.4. Source: Unity C# reference
  source, `Runtime/Export/Scripting/UnityEngineObject.bindings.cs` at tags 6000.3.29f1 and
  6000.4.12f1 (https://github.com/Unity-Technologies/UnityCsReference).
- `?.`/`??` caveat: Scripting API `Object` page
  (https://docs.unity.com/en-us/engine/6000.3/script-reference/unityengine/object).
- Event order: https://docs.unity.com/en-us/engine/6000.3/manual/scripting/managing-update-order/execution-order
- Unity CLI 1.1.0 and `com.unity.pipeline` 1.0.1. Exit codes:
  https://docs.unity.com/en-us/unity-cli/reference/output-formats. Commands:
  https://docs.unity3d.com/Packages/com.unity.pipeline@1.0/manual/index.html
- Test runner command line (`-runTests` does not support `-quit`):
  https://docs.unity.com/en-us/engine/6000.3/manual/programming-environment/test-framework-introduction/reference-command-line
