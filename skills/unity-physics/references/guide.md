# unity-physics

## Patterns

### 1. Force-based movement in `FixedUpdate` with a speed clamp (3D)

```csharp
using UnityEngine;

[RequireComponent(typeof(Rigidbody))]
public class Mover : MonoBehaviour
{
    [SerializeField] private float accel = 30f, maxSpeed = 8f;
    private Rigidbody _rb;
    private Vector3 _input;
    private void Awake() => _rb = GetComponent<Rigidbody>();

    // Call from the input adapter each Update, including zero on release.
    public void SetMove(Vector2 axes) =>
        _input = Vector3.ClampMagnitude(new Vector3(axes.x, 0f, axes.y), 1f);

    private void FixedUpdate()
    {
        Vector3 flat = new(_rb.linearVelocity.x, 0f, _rb.linearVelocity.z);
        Vector3 proposed = flat + _input * (accel * Time.fixedDeltaTime);
        Vector3 target = Vector3.ClampMagnitude(proposed, Mathf.Max(0f, maxSpeed));
        _rb.AddForce(target - flat, ForceMode.VelocityChange);
    }
}
```

This bounds the horizontal velocity requested by the motor. Contacts and other
forces can still change it during simulation. Check diagonal input near the limit
and verify that a jump retains its vertical velocity.

`ForceMode`: `Force` and `Acceleration` are continuous (mass-scaled vs not); `Impulse` and
`VelocityChange` are instant (mass-scaled vs not; use them for jumps).

### 2. Ground check that ignores triggers (3D)

```csharp
[SerializeField] private LayerMask groundMask;   // only the Ground layer

private bool IsGrounded() =>
    Physics.Raycast(transform.position, Vector3.down, out RaycastHit _, 1.1f,
                    groundMask, QueryTriggerInteraction.Ignore);
```

### 3. Kinematic platform that carries resting bodies (3D)

```csharp
// isKinematic Rigidbody: MovePosition moves it through the solver, so bodies on top ride along.
private void FixedUpdate() =>
    _rb.MovePosition(_rb.position + Vector3.right * (2f * Time.fixedDeltaTime));
```

## 2D physics (Rigidbody2D)

Same rules, different types. The traps a 3D habit walks into:

| 3D | 2D equivalent | Difference that bites |
|---|---|---|
| `Rigidbody.isKinematic` | `Rigidbody2D.bodyType` (`Dynamic`, `Kinematic`, `Static`) | `Rigidbody2D.isKinematic` is obsolete; set `bodyType` |
| `OnCollisionEnter(Collision)` | `OnCollisionEnter2D(Collision2D)` | a 3D-named method on a 2D object never runs, with no error |
| `OnTriggerEnter(Collider)` | `OnTriggerEnter2D(Collider2D)` | same |
| `Physics.Raycast` → `bool` + `out RaycastHit` | `Physics2D.Raycast` → `RaycastHit2D` | test `if (hit)` or `hit.collider != null` |
| ray starting inside a collider misses it | `Physics2D.queriesStartInColliders` is on by default | a ground ray cast from the player's centre hits the player itself |
| `RaycastNonAlloc` | `Physics2D.Raycast(origin, dir, contactFilter, results, distance)` | the 2D `*NonAlloc` methods are deprecated in Unity 6 |
| `Vector3 angularVelocity` (rad/s) | `float angularVelocity` (degrees/s) | unit change |

For a kinematic 2D character, `Rigidbody2D.Slide` moves the body along surfaces with gravity
and slope limits, which saves writing your own cast-and-slide loop. Patterns for the ground
check with a `ContactFilter2D`, one-way platforms and `Slide` are in
[`references/physics-2d.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-physics/references/physics-2d.md).

## Verify

Pick the first path that is available and say which one you used.

- **Unity CLI with a ready Editor** (`unity status --project-path <project>` reports
  `ready`): run `unity recompile --project-path <project>` for compile errors, then read the
  state back instead of eyeballing it, for example
  `unity command script eval --code 'return Physics2D.GetIgnoreLayerCollision(LayerMask.NameToLayer("Player"), LayerMask.NameToLayer("Enemy"));'`
  or a body's `bodyType`, `collisionDetectionMode` and `linearVelocity` after a few seconds of
  Play mode (`unity command editor.playmode start`). Commands change between CLI releases:
  find the current name with `unity command --query <word>` and its flags with `--help`.
- **PlayMode test, with or without the CLI:** build the case in code (a floor, a falling
  body, `yield return new WaitForSeconds(1f)`, assert the body rests above the floor or the
  callback count is 1). Run it with `unity test <project> --mode PlayMode`, or without the
  CLI in batch mode: `-batchmode -projectPath <project> -runTests -testPlatform PlayMode
  -testResults <file>` (no `-quit`; the test runner exits by itself). Read the NUnit XML, not
  just the exit code. Test-assembly setup is in `unity-csharp-scripting`.
- **Contact behavior.** Count entries per body across fixed steps. Record the resting
  height and residual velocity, then repeat from a higher drop. Visual checks can catch
  interpolation jitter even when the physics trace is stable.

## Gotchas

- **`OnCollisionEnter` never fires on a `CharacterController`.** `Move` bypasses the
  rigidbody system and reports through `OnControllerColliderHit`. Adding a Rigidbody does not
  fix it; the two are separate movement modes.
- **Trigger callbacks never fire.** One of the two colliders needs a rigidbody (2D: a
  `Rigidbody2D`, and `simulated` on), and both colliders must be enabled. Two static colliders
  never report.
- **No collision messages between two kinematic bodies, or kinematic vs static.** With the
  default 3D Contact Pairs Mode Unity only reports when one body is dynamic. Make one dynamic,
  use a trigger, or change Contact Pairs Mode. In 2D, turn on `useFullKinematicContacts` on
  the kinematic `Rigidbody2D`.
- **A ground or line-of-sight ray stops on a trigger volume.** Queries hit triggers by
  default in both engines. Pass `QueryTriggerInteraction.Ignore` (3D) or a `ContactFilter2D`
  with `useTriggers = false` (2D), or turn off Queries Hit Triggers.
- **2D ground check is always true.** The ray starts inside the player's own collider and
  `queriesStartInColliders` returns it. Exclude the player's layer from the mask, or start the
  ray just below the collider.
- **Obsolete warnings on `velocity`, `drag`, `angularDrag`.** Unity 6 renamed them
  `linearVelocity`, `linearDamping`, `angularDamping` in both 3D and 2D (2D also has
  `linearVelocityX`/`Y`). They still compile with warnings; `PhysicMaterial` →
  `PhysicsMaterial` is a hard error.
- **Setting `transform.position` on a dynamic body.** It teleports and skips collision. If
  you do write the Transform, queries see the old position until the next step; call
  `Physics.SyncTransforms()` (2D: `Physics2D.SyncTransforms()`) once before a same-frame query.
- **A resting body hangs in mid-air after its floor moves.** Sleeping bodies wake on
  collisions and forces, but a static collider moved by its Transform may not wake them. Call
  `WakeUp()`. A collider that moves every frame should get a kinematic rigidbody instead of
  staying static.
- **Fast objects pass through walls.** Raise Collision Detection from `Discrete`. 3D
  `Continuous` sweeps only against static colliders; `Continuous Dynamic` also against other
  continuous dynamic bodies; `Continuous Speculative` against everything and cheaper. 2D has
  `CollisionDetectionMode2D.Continuous`. For bullets, a cast along the path is often better.
- **A concave `MeshCollider` on a moving body.** Concave mesh colliders can only be static or
  kinematic, and two concave colliders never collide. Enable Convex or build a compound
  collider from primitives, and keep scale uniform.
- **Part of a compound body drifts away.** A compound collider has one rigidbody, on the root.
  An extra rigidbody on a child makes it a separate body.
- **Nothing moves, raycasts still hit.** `Time.timeScale = 0` stops the simulation; queries
  still read collider geometry. In 2D also check `Physics2D.simulationMode`: with `Script`,
  nothing moves until you call `Physics2D.Simulate`.

## References

- Read [`references/physics-2d.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-physics/references/physics-2d.md) when writing 2D movement, ground checks, one-way platforms
  or kinematic `Slide` controllers.
- Read [`references/raycasting-and-joints.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-physics/references/raycasting-and-joints.md) when you need 3D cast variants (`SphereCast`,
  `RaycastAll`, `OverlapSphere`, non-allocating buffers), `LayerMask` bit math or 3D joints.

## Related skills

- `physics-tuning`: engine-neutral feel, timestep, mass ratios, stability.
- `unity-csharp-scripting`: the `FixedUpdate`/`Update` split, test assemblies, the `.meta`
  checker.
- `unity-tilemap-2d`: tilemap colliders and composite colliders.
- `unity-navmesh`: agent movement that is not force-driven.

## Version notes

Last verified: 2026-11-30, against Unity 6000.3.29f1. On 2026-12-16 the APIs below were
checked again in the 6000.7.0f1 C# reference source: the renames, their obsolete states and
the Physics Core 2D namespace are the same in 6.7. No Unity Editor was run.

- Unity 6 renames (3D and 2D `velocity`/`drag`/`angularDrag`, `Rigidbody2D.isKinematic`,
  the 2D `*NonAlloc` queries, `Physics2D.OverlapCollider` → `Overlap`) are obsolete warnings
  with an API Updater path in 6.3; `PhysicMaterial` is an error. Source: Unity C# reference
  source at tag 6000.3.29f1, `Modules/Physics/ScriptBindings/*.deprecated.cs` and
  `Modules/Physics2D/ScriptBindings/Physics2D.deprecated.cs`
  (https://github.com/Unity-Technologies/UnityCsReference/tree/6000.3.29f1).
- Unity 6.3 also ships a separate low-level 2D API, `UnityEngine.LowLevelPhysics2D`
  (`PhysicsWorld`, `PhysicsBody`), with its own worlds; it is not the `Rigidbody2D` system.
  Unity 6.5 renamed it Physics Core 2D, namespace `Unity.U2D.Physics`. Use it only when the
  project already does (its scripts use `LowLevelPhysics2D` or `Unity.U2D.Physics`);
  `Rigidbody2D` advice does not affect those bodies.
- Unity CLI 1.1.0 (2026-11-25) and the `com.unity.pipeline` package
  1.0.1 (2026-11-19); command names can change between releases.
  https://docs.unity.com/en-us/unity-cli and
  https://docs.unity3d.com/Packages/com.unity.pipeline@1.0/manual/index.html
- Manual: https://docs.unity.com/en-us/engine/6000.3/manual/unity-editor/editor-settings-reference/comp-manager-group/class-physics2dsettings
  and Scripting API pages for `Rigidbody2D`, `Physics2D`, `Rigidbody`, `Physics`.
