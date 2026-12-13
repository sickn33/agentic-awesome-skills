---
name: "unreal-behavior-trees"
description: "Unreal Engine 5 (UE 5.8) NPC AI with Behavior Trees, Blackboards, EQS and StateTree: decorators with Observer Aborts, C++ BTTask nodes and running trees from an AIController."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/unreal/unreal-behavior-trees/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Unreal Behavior Trees, EQS and StateTree

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/unreal/unreal-behavior-trees/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/unreal/unreal-behavior-trees). Match the project’s engine version. Test the smallest playable case before integrating.

Author NPC decision-making in UE5: a Behavior Tree reads a Blackboard, decorators gate
branches, services keep keys fresh, EQS picks locations or targets, and an AIController runs
it all. StateTree is the alternative for mode-based AI. Targets **UE 5.8**.

## When to use

- Creating or fixing `BT_`/`BB_` assets, decorators, services, custom `BTTask`/`BTService`/
  `BTDecorator` C++ nodes, or the AIController that runs the tree.
- Writing or debugging EQS queries (`EQS_` assets, Run EQS Query, the EQS Testing Pawn).
- Building AI with StateTree (`ST_` assets, `UStateTreeAIComponent`) or mixing it with a BT.

**When *not* to use:** writing your own behavior-tree or utility-AI runtime, outside Unreal's
assets → `ai-behavior-trees-utility-ai`. Choosing an AI architecture or engine-neutral
steering and pathfinding → `game-ai`. The pawn and controller classes themselves →
`unreal-cpp-gameplay`.

## Behavior Tree or StateTree?

Both ship in UE 5.8 and Behavior Trees are not deprecated. Default: **keep whatever the
project already uses**. For a new AI, pick StateTree when the behavior is a set of modes with
explicit transitions (patrol, alert, combat), and a Behavior Tree when it is a priority list
that must re-evaluate when Blackboard values change. They also combine: the BT task
`Run State Tree` (`UBTTask_RunStateTree`) runs a StateTree inside a branch, and StateTree has
its own Run Env Query task for EQS. StateTree on an AI needs the **StateTree** and
**GameplayStateTree** plugins and a `UStateTreeAIComponent` on the AIController, with an asset
that uses the StateTree AI Component schema. Ask before adding a second system beside the
first.

## Workflow

1. **Read the project first.** Check `EngineAssociation` in the `.uproject` (this skill targets
   5.8). List existing AI assets and classes so you extend them instead of duplicating:
   `find Content -name "BT_*" -o -name "BB_*" -o -name "EQS_*" -o -name "ST_*"` and
   `grep -rn "AAIController\|RunBehaviorTree\|UStateTreeAIComponent" Source`. C++ AI code needs
   `"AIModule"` in the module's `*.Build.cs`.
2. **Blackboard (`BB_`) first.** One typed key per fact the AI remembers (`TargetActor`,
   `LastKnownLocation`, `bIsInvestigating`). The tree references this asset.
3. **Run it from the controller.** The pawn's AIController calls `RunBehaviorTree(BT)` in
   `OnPossess`; that also initializes the Blackboard. Set the pawn's *Auto Possess AI* to
   "Placed in World or Spawned" and its *AI Controller Class*.
4. **Shape the tree.** Root Selector for priorities (combat, else investigate, else patrol);
   Sequences for steps that must all succeed. Put a Blackboard decorator on each priority
   branch and set **Observer Aborts** so a key change interrupts the running branch.
5. **Keep keys fresh with services** on the branch that needs them (perception, distance
   checks). A service ticks only while its branch is active.
6. **Use EQS for "where" and "which" questions** (cover point, nearest pickup): add a **Run EQS
   Query** task, set its Query Template and the Blackboard key that receives the best item, and
   pass parameters through Query Config.
7. **Write custom nodes in C++ only when the built-ins can't do it**; read the reference below.
8. **Check it (see Verify).**

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Patterns · Verify · Gotchas
