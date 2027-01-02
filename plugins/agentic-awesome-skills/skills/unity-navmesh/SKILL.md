---
name: "unity-navmesh"
description: "Unity 6.3 LTS pathfinding with the AI Navigation package: NavMeshSurface baking, NavMeshAgent, NavMeshLink jumps and runtime rebakes."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-navmesh/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/LICENSE"
---

# Unity NavMesh (AI Navigation)

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-navmesh/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-navmesh). Match the project’s engine version. Test the smallest playable case before integrating.

Give NPCs pathfinding in Unity 6.7 LTS (6000.7) and 6.3 LTS (6000.3) with the AI Navigation
package 2.0: bake walkable surfaces, move agents around obstacles, and prove the mesh and
paths exist by reading them back.

> **Version trap:** the old built-in Navigation window (Object and Bake tabs, the "Navigation
> Static" flag) is gone. Baking is component-based: a `NavMeshSurface`
> (`Unity.AI.Navigation`, package `com.unity.ai.navigation`) holds the bake settings and the
> baked data. The package's **Window > AI > Navigation** only edits agent types and areas.
> The runtime API (`NavMeshAgent`, `NavMesh`, `NavMeshObstacle`) stays in `UnityEngine.AI`.

## When to use

- An agent needs to walk, chase or patrol to a target; a level needs a baked surface;
  doors or crates should block paths at runtime; you need to know whether a target is
  reachable.
- The project has `com.unity.ai.navigation`, a `NavMeshSurface`, or scripts using
  `UnityEngine.AI`.

**When not to use:** the decision of when and where to move → `game-ai` or
`ai-behavior-trees-utility-ai`; force-driven or kinematic movement that is not pathfinding →
`unity-physics`. If Unity's official `initialize-ai-navigation` skill is installed and an
Editor is connected, it can add and bake the components for you; this skill still owns the
agent code and the checks.

## Workflow

1. **Gate on the package.** Look for `com.unity.ai.navigation` in
   `Packages/packages-lock.json`, not only `manifest.json`: a package the Editor has not
   resolved yet produces the same "type not found" errors as one that was never added. If it
   is missing, ask before adding it to `manifest.json`.
2. **Take inventory before adding anything.** Grep the scenes for `NavMeshSurface`,
   `NavMeshAgent`, `NavMeshObstacle`, `NavMeshLink` and the deprecated `OffMeshLink`. Agent
   types (radius, height, step, slope) and area names live in
   `ProjectSettings/NavMeshAreas.asset` (`m_Settings`, `areas`).
3. **Bake the surface.** Pick one path:
   - Unity CLI with a ready Editor: no command bakes a `NavMeshSurface` yet.
     `navmesh bake_surfaces` is a stub that always fails in `com.unity.pipeline` 1.0 and 1.1, and
     `navmesh bake` is the old built-in bake. Use another path below, then verify with the
     CLI (step 6).
   - Procedural or streamed levels: call `surface.BuildNavMesh()` after the geometry exists
     (pattern 3). Nothing is saved to disk.
   - With editor access, select the GameObject with `NavMeshSurface` and use **Bake**,
     then verify the saved asset (step 6). Flag a pending bake if the editor is offline.
   Re-bake whenever geometry, `NavMeshModifier`s or agent settings change.
4. **Add a `NavMeshAgent`** whose agent type matches the baked one, spawned on the mesh.
   Drive it with `SetDestination`; detect arrival with `pathPending` and `remainingDistance`.
5. **Block paths at runtime** with `NavMeshObstacle` and `carving = true` instead of a rebake.
   Bridge separate islands (ledges, gaps) with a `NavMeshLink`.
6. **Verify** with the checks below.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Patterns · Verify · Gotchas
