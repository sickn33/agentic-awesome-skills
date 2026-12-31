---
name: "unity-input-system"
description: "Wires Unity 6.3 LTS player input with the Input System package: .inputactions assets, action maps, PlayerInput and control schemes."
risk: "safe"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-input-system/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/38c4a0267b7fc7e454a53186992ba30d209f04ac/LICENSE"
---

# Unity Input System

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-input-system/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/unity/unity-input-system). Match the project’s engine version. Test the smallest playable case before integrating.

Read input through the Input System package (`com.unity.inputsystem`), which replaces the
legacy `Input.GetAxis`/`Input.GetKey` Input Manager. Targets Unity 6.7 LTS (6000.7), where
the Input System is a core package that ships with the Editor, and Unity 6.3 LTS (6000.3),
where projects use the 1.20.x package from the registry.

## When to use

- Movement, jump and fire input; action maps and control schemes; a `PlayerInput`
  component; reading a `Vector2` from a stick or WASD; one set of actions for gamepad,
  keyboard and touch; the Unity rebinding API.
- `Packages/manifest.json` lists `com.unity.inputsystem`, or the project has an
  `*.inputactions` asset.

**When not to use:** input architecture across engines (buffering, remapping screens,
dead-zone design) → `input-systems`; moving the character once you have the vector →
`unity-physics` / `unity-csharp-scripting`.

## Workflow

1. **Read Active Input Handling from the file.** `ProjectSettings/ProjectSettings.asset` has
   `activeInputHandler: 0` (old Input Manager only), `1` (Input System only) or `2` (both).
   The package receives nothing at `0`, and any leftover `Input.GetAxis` call throws at `1`.
   Grep `Assets/` for `Input.Get` before choosing `1`; changing the value restarts the Editor,
   so tell the user.
2. **Reuse the project-wide actions.** New Unity 6 projects usually ship
   `Assets/InputSystem_Actions.inputactions`, assigned as project-wide actions, with a
   `Player` map (`Move`, `Look`, `Attack`, `Interact`, `Crouch`, `Jump`, `Previous`, `Next`,
   `Sprint`) and a `UI` map. Add to it rather than creating a second asset.
3. **Edit the asset as JSON when the Editor is closed.** An `.inputactions` file is JSON:
   `maps[].actions[]` (`name`, `type`, `expectedControlType`) and `maps[].bindings[]`
   (`path` such as `<Keyboard>/space`, `action`, `groups` for control schemes, `isComposite`
   and `isPartOfComposite` for WASD). Give each new action and binding a fresh `id` GUID like
   the existing entries, keep the file valid JSON, and re-read it after writing.
4. **Choose one way to read it:**
   - **Project-wide actions in code**, `InputSystem.actions.FindAction("Player/Move")`: no
     asset reference to wire and the actions start enabled. The default for new code.
   - **`PlayerInput` component** when the project already uses it, or for local co-op
     (`PlayerInputManager` gives each joining device its own player).
   - **An `InputActionReference` or a separate asset** when a tool or system needs its own
     actions; you `Enable()` and `Disable()` them yourself.
5. **Switch action maps for context** (gameplay vs menu) instead of guarding every handler.
6. **Verify** with the checks below.

## Patterns

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.
