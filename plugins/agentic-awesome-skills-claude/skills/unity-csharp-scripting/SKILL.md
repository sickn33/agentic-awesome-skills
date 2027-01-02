---
name: "unity-csharp-scripting"
description: "Writes and fixes Unity 6.3 LTS C# gameplay scripts: MonoBehaviour lifecycle, serialization, .meta/GUID discipline and command-line tests."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/LICENSE"
---

# Unity C# Scripting (MonoBehaviour)

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting). Match the project’s engine version. Test the smallest playable case before integrating.

Write correct gameplay scripts for Unity 6.3 LTS (6000.3), C# 9 on .NET Standard 2.1, keep the
project's `.meta` files intact, and prove the result compiles and behaves without opening the
Editor by hand.

## When to use

- Authoring or fixing a `MonoBehaviour`: lifecycle callbacks, component references,
  serialized fields, coroutines, `async` with `Awaitable`.
- Creating, moving, renaming or deleting scripts and assets from the file system.
- Compiling or testing a Unity project from a terminal or CI, for any Unity skill.
- The project has `Assets/`, `ProjectSettings/` and `*.cs` files.

**When not to use:** rigidbodies and collision response → `unity-physics`; reading player
input → `unity-input-system`; shared data assets and config → `unity-scriptableobjects`;
Animator parameters → `unity-animation`; building players → `unity-build-pipeline`.

## Workflow

The Python tools below live in the pinned upstream repository. Review them before use. If they are unavailable, report the checks left open.

1. **Read the project's versions first.** `ProjectSettings/ProjectVersion.txt` gives the
   Editor version; `Packages/manifest.json` the packages; any `*.asmdef` files tell you which
   assembly a new script lands in. Keep the project's version unless asked to upgrade. On
   a Unity 6 Editor other than 6000.3, check any API you are unsure of in that version's docs:
   grep `https://docs.unity3d.com/<major.minor>/Documentation/ScriptReference/xrefmap.yml` for
   the member, then read its page under
   `https://docs.unity.com/en-us/engine/<major.minor>/script-reference/` (for example
   `unityengine/rigidbody2d/addforce.md`). Before Unity 6, read
   `https://docs.unity3d.com/<major.minor>/Documentation/ScriptReference/<Class>.<Member>.html`
   instead. Package docs are in `Library/PackageCache/<package>@*/Documentation~/`.
2. **Pick the callback by purpose.** `Awake` caches references to its own components;
   `OnEnable`/`OnDisable` subscribe and unsubscribe; `Start` wires things that depend on other
   objects' `Awake`; `FixedUpdate` is physics; `LateUpdate` follows movement (cameras).
3. **Expose tunables with `[SerializeField] private`** so designers can edit them and other
   code cannot. A plain class needs `[System.Serializable]` to show up.
4. **Move every file with its `.meta`.** A `.meta` holds the asset's GUID; a new `.meta` means
   a new GUID and every reference to the old one shows "Missing script". A brand-new file needs
   no `.meta`: Unity writes one on the next import. Keep each `MonoBehaviour` or
   `ScriptableObject` class in a file of the same name.
5. **Run the checker:** `python scripts/check_unity_project.py <project-dir>` (`--json` for
   machine-readable output). Fix every `ERROR` (duplicate or malformed GUIDs, files moved
   without their `.meta`, missing script references) and re-run until it exits 0. Run it from
   the reviewed upstream directory; it needs Python 3.10+ only,
   reads text-serialized assets and never writes. `--help` lists the checks and exit codes.
6. **Compile.** With the Unity CLI and a ready Editor, `unity recompile --project-path
   <project>`; otherwise a batch-mode import and `grep -E "error CS[0-9]{4}"` on its log.
7. **Prove the behavior.** Use EditMode for pure logic and PlayMode for behavior that
   depends on frame progression. Confirm that the intended test ran and the expected
   gameplay effect occurred. Check NUnit XML for missing, skipped or failed tests. Read
   [`references/agent-checks.md`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-csharp-scripting/references/agent-checks.md) for the exact commands, the test `.asmdef` and how to read the
   results. Report which checks ran and which could not.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Patterns · Gotchas · References
