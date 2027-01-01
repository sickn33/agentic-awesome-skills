# unity-navmesh

## Patterns

### 1. Chase with a re-path timer

```csharp
using UnityEngine;
using UnityEngine.AI;

[RequireComponent(typeof(NavMeshAgent))]
public class Chaser : MonoBehaviour
{
    [SerializeField] private Transform target;
    [SerializeField] private float repathInterval = 0.2f;
    private NavMeshAgent _agent;
    private float _nextRepath;
    private bool _requested;

    private void Awake() => _agent = GetComponent<NavMeshAgent>();

    private void Update()
    {
        if (!target || !_agent.isActiveAndEnabled || !_agent.isOnNavMesh || _agent.pathPending || Time.time < _nextRepath) return;
        _nextRepath = Time.time + repathInterval;
        _requested = _agent.SetDestination(target.position);
    }

    // pathPending guards the frames before the first path exists.
    public bool HasArrived() =>
        target && _requested && _agent.isActiveAndEnabled && _agent.isOnNavMesh &&
        !_agent.pathPending && _agent.pathStatus == NavMeshPathStatus.PathComplete &&
        _agent.remainingDistance <= _agent.stoppingDistance;
}
```

### 2. Check reachability before committing

```csharp
public static bool CanReach(NavMeshAgent agent, Vector3 destination)
{
    var path = new NavMeshPath();
    return agent.isActiveAndEnabled && agent.isOnNavMesh &&
        agent.CalculatePath(destination, path) && path.status == NavMeshPathStatus.PathComplete;
}
```

### 3. Bake at runtime and bridge a gap

```csharp
using Unity.AI.Navigation;
using UnityEngine;

public class LevelNav : MonoBehaviour
{
    [SerializeField] private NavMeshSurface surface;

    // Call after spawning the level geometry.
    public void Rebuild() => surface.BuildNavMesh();

    // One-way drop from a ledge to the floor below.
    public NavMeshLink AddDrop(Vector3 ledge, Vector3 landing)
    {
        var link = gameObject.AddComponent<NavMeshLink>();
        // Points are local to this GameObject; the link ignores its scale.
        Quaternion toLocal = Quaternion.Inverse(transform.rotation);
        link.startPoint = toLocal * (ledge - transform.position);
        link.endPoint = toLocal * (landing - transform.position);
        link.agentTypeID = surface.agentTypeID;
        link.width = 1f;
        link.bidirectional = false;
        return link;
    }
}
```

## Verify

Say which path you used.

- **Unity CLI with a ready Editor:** after the bake, read the mesh and a real path back:

  ```bash
  unity command script eval --code 'var t = UnityEngine.AI.NavMesh.CalculateTriangulation(); return "triangles=" + t.indices.Length / 3;'
  unity command script eval --code 'var p = new UnityEngine.AI.NavMeshPath(); UnityEngine.AI.NavMesh.CalculatePath(GameObject.Find("Enemy").transform.position, GameObject.Find("Player").transform.position, UnityEngine.AI.NavMesh.AllAreas, p); return p.status.ToString();'
  ```

  Zero triangles means nothing is baked or loaded. In Play mode, also read
  `agent.isOnNavMesh` and `agent.pathStatus` for each agent. Find current command names with
  `unity command --query navmesh`.
- **No CLI:** a baked surface stores a reference in the scene file. Grep the `.unity` for the
  surface's `m_NavMeshData:` line; `{fileID: 0}` means it was never baked or was cleared, and a
  `guid:` means baked data exists (check that asset file is present). Then write a PlayMode
  test that loads the scene, calls `NavMesh.CalculatePath` between two known points and
  asserts `PathComplete`; run it as described in `unity-csharp-scripting`.
- **Movement.** In a PlayMode test, wait a bounded time for `pathPending` to clear
  and `pathStatus` to be `PathComplete`. Verify arrival within stopping distance.
  Include a blocked route to prove the agent recovers or stops within a timeout.

## Gotchas

- **Looking for the Bake tab or Navigation Static.** Removed with AI Navigation 2.0. Bake
  from a `NavMeshSurface`.
- **Routes through a forest vanished after a re-bake.** Since AI Navigation 2.0.16 a bake
  includes the trees painted on a terrain. Keep a tree out with a `NavMeshModifier` set to
  Remove Object on its prefab.
- **Agent does not move or warps to the origin.** It is not on the baked mesh, or no surface
  is baked or enabled (only enabled surfaces on active GameObjects load their data). Snap the
  spawn with `NavMesh.SamplePosition` and move it with `agent.Warp`, not the Transform.
- **`PathPartial`.** The target may be on another island. Check area restrictions first. Add a `NavMeshLink` or extend the
  geometry so one surface covers both; a partial path only reaches the near edge.
- **Agents ignore new geometry.** The mesh is baked data. Runtime props need a carving
  `NavMeshObstacle` or a `BuildNavMesh()`.
- **An NPC with a Rigidbody jitters or drifts.** The agent and a non-kinematic `Rigidbody`
  both move the Transform. Make the body kinematic while the agent is in control.
- **An agent with a `NavMeshObstacle` on the same GameObject spins or slides.** It avoids
  itself. Enable only one at a time, for example switch the agent off and the obstacle on
  when the NPC stops for good.
- **Agent size does not match the baked agent type.** It gets stuck in gaps or floats. Keep
  the agent's type, radius and height consistent with the surface's agent type.
  With several agent types, check that `agent.agentTypeID` equals `surface.agentTypeID`, and
  query with a `NavMeshQueryFilter` that sets both `agentTypeID` and `areaMask`.
- **Everyone takes the door, or nobody avoids the water.** Mark the area with a
  `NavMeshModifier` or `NavMeshModifierVolume` and re-bake. Block it for one agent with
  `agent.areaMask &= ~(1 << NavMesh.GetAreaFromName("Door"))`, or make it less attractive with
  `agent.SetAreaCost(NavMesh.GetAreaFromName("Water"), 3f)` (at least 1). Check each lookup before using it. An unknown name returns -1, so stop before shifting a bit or assigning a cost. A cost changes the route, not the speed, and disabling the agent resets it.
- **`OffMeshLink` in old scenes.** Deprecated in AI Navigation 2.0 and gone from the Add
  Component menu. Replace it with `NavMeshLink`, which adds Transform endpoints and an
  `activated` flag.
- **`SetDestination` every frame for many agents.** Wasted path queries; re-path on a timer
  (pattern 1) or when the target moved more than a threshold.
- **Agents jitter against each other.** Tune `avoidancePriority` and the obstacle avoidance
  quality, or use an obstacle for blockers that never move.

## References

- AI Navigation manual: https://docs.unity3d.com/Packages/com.unity.ai.navigation@2.0/manual/index.html
  (read the `NavMeshSurface`, `NavMeshLink` and "Use NavMesh Agent with other components"
  pages when changing bake settings or mixing agents with physics).

## Related skills

- `game-ai`: engine-neutral decisions (FSM, steering, perception) that use this movement.
- `unity-csharp-scripting`: the MonoBehaviour around the agent, test assemblies and the
  `.meta` checker.
- `tower-defense`, `fps-shooter`: genres that combine pathfinding with gameplay.

## Version notes

Last verified: 2026-11-30. On 2026-12-16 the runtime API and package versions below were
checked again for Unity 6.7 against the 6000.7.0f1 source, release notes and upgrade guide.
No Unity Editor was run.

- AI Navigation 2.0.17 (released 2026-11-23) is the latest 2.0 package for Unity 6000.0 and
  later, per the Unity package registry (https://packages.unity.com/com.unity.ai.navigation),
  and the version Unity 6000.7.0f1 ships.
  `NavMeshSurface.m_NavMeshData`, `NavMeshLink` properties and `BuildNavMesh` were checked in
  the 2.0.17 package source.
- `OffMeshLink` deprecation: https://docs.unity3d.com/Packages/com.unity.ai.navigation@2.0/manual/whats-new.html
- `navmesh bake_surfaces` is a stub that always fails in `com.unity.pipeline` 1.0.1 and
  1.1.0:
  https://docs.unity3d.com/Packages/com.unity.pipeline@1.1/manual/commands/baking.html
- Runtime API checked in the Unity C# reference source at tags 6000.3.28f1 and 6000.7.0f1,
  `Modules/AI/` (`NavMesh.CalculateTriangulation`, `CalculatePath`, `SamplePosition`,
  `NavMeshAgent.isOnNavMesh`).
- Areas, costs and agent types were checked on 2026-12-27 against Unity's docs, not in an Editor:
  https://docs.unity3d.com/Packages/com.unity.ai.navigation@2.0/manual/AreasAndCosts.html
- Unity 6.7 makes the experimental jobs API `UnityEngine.Experimental.AI` (`NavMeshQuery`,
  `NavMeshWorld`) obsolete. Its replacement is `Unity.AI.Navigation.LowLevel` (`NavWorld`,
  `NavQueryBuffer`), with renamed types and no automatic upgrade; wrap version-specific code
  in `#if UNITY_6000_7_OR_NEWER`. This skill does not use either API. Source:
  [Upgrade to Unity 6.7](https://docs.unity.com/en-us/engine/6000.7/manual/upgrade-guides/upgrade-guide-unity67).
