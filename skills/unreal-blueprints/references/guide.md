# unreal-blueprints

### Interface call (decoupled)

```text
// BPI_Interactable: function Interact(Instigator: Actor)
// BP_Door, BP_Chest: Class Settings -> Implemented Interfaces -> BPI_Interactable
Player Use pressed -> Line Trace -> Hit Actor -> Interact (Message) [Target = Hit Actor]
// The Message node does nothing on actors that don't implement it, so no Cast is needed.
```

### Dispatcher broadcast (one to many)

```text
BP_Player: Event Dispatcher OnHealthChanged(NewHealth: float)
ApplyDamage -> Set Health -> Call OnHealthChanged(Health)
WBP_HUD Construct -> Get Player Pawn -> Cast To BP_Player -> Bind Event to OnHealthChanged
```

## Verify

Say which of these you ran; describing a graph is not a test.

1. **Compile every Blueprint headless:**
   `UnrealEditor-Cmd <Project>.uproject -run=CompileAllBlueprints -unattended -nullrhi`
   (`UnrealEditor-Cmd.exe` on Windows). Read the summary at the end of the log and every
   `Error` or `Warning` line that names your assets; don't rely on the exit code alone.
2. **Validate assets:** `UnrealEditor-Cmd <Project>.uproject -run=DataValidation -unattended`.
3. **Behavior:** if the project has functional tests or automation tests for this feature, run
   `UnrealEditor-Cmd <Project>.uproject -ExecCmds="Automation RunTest <Filter>;Quit" -unattended -nullrhi -ReportExportPath="<dir>"`
   and read the report. Otherwise ask the user to run PIE with a breakpoint (F9) on the node
   in question, and report whether it hit and the values in the Watch window. Print String on
   each branch is the quick fallback.
4. **Optional:** with Epic's `unreal-mcp` connected, compile the edited Blueprint and read its
   messages through the Blueprints toolset.

## Gotchas

- **Slow loads and huge memory from a small Blueprint:** chains of `Cast To` and hard object
  references pull whole asset trees in with it. Use the Reference Viewer (or Size Map) to see
  what loads, then switch to Interfaces, Dispatchers or soft references.
- **"Accessed None" at runtime:** a reference variable was never set, or the actor it pointed
  to was destroyed. Guard with `Is Valid` where the target can legitimately vanish.
- **Variable missing on the placed instance:** Instance Editable is off; for `Spawn Actor`
  pins also tick Expose on Spawn.
- **Construction Script side effects in the editor:** it runs on every edit, so spawned actors
  pile up and timers misbehave. Move gameplay init to BeginPlay.
- **Interface call does nothing:** the target does not implement it, or you called the
  non-Message version on the wrong type.
- **Dispatcher listener fires after it was destroyed or hidden:** unbind on EndPlay or Destruct.
- **Local variable picks up an unrelated default:** it shares a name with a member variable.
  5.8 refuses such names for new locals, but older Blueprints keep the collision until you
  rename one of them.
- **Blueprint Nativization is gone in UE5:** move hot logic to C++ instead.

## References

- Read [`references/communication.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/skills/unreal/unreal-blueprints/references/communication.md) when choosing between Cast, Interface and Event
  Dispatcher, or when wiring and unbinding a dispatcher and handling soft references.
- Epic docs: [Blueprints Visual Scripting](https://dev.epicgames.com/documentation/unreal-engine/overview-of-blueprints-visual-scripting-in-unreal-engine).

## Related skills

- `unreal-cpp-gameplay`: C++ base classes for Blueprints and when to move logic to C++.
- `unreal-enhanced-input`: input events that feed these graphs.
- `unreal-behavior-trees`: AI decisions that Blueprints trigger.

## Version notes

Last verified: 2026-11-11.

- Current release: UE 5.8 (5.8.4 hotfix, October 2026); UE 5.9 is in Preview.
- 5.8: local variables can no longer reuse a member variable's name; existing collisions must
  be renamed by hand.
- 5.9 Preview: new Python and Editor Utility Blueprint functions create and edit Blueprints,
  graphs, nodes and variables from scripts, and the editor MCP gains a Blueprints toolset.
- Sources: [UE 5.8 release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-8-release-notes?application_version=5.8),
  [UE 5.9 Preview release notes](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-release-notes),
  [Epic unreal-mcp plugin](https://github.com/EpicGames/unreal-engine-skills-for-claude-code-plugin).
