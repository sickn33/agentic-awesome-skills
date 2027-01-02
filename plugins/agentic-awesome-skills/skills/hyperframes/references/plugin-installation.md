# Running from an installed plugin

Check the directory two levels above the loaded `SKILL.md` for `plugin.json`,
`.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`, or
`.cursor-plugin/plugin.json` identifying `hyperframes`, or a Gemini extension manifest.
That directory is `<PLUGIN_ROOT>`. If none exists, this is a standalone skill
install. Use the reviewed local `hyperframes` executable. Stop if it is missing.

For a plugin installation, these rules apply in every skill and reference:

- Do not run `hyperframes skills update`, `skills check`, or `npx skills add`.
  The agent's plugin manager owns installation and updates. Read the skill at
  `<PLUGIN_ROOT>/skills/<name>/SKILL.md`; report a missing bundled skill instead
  of downloading a different release. Resolve all skill references inside this
  bundle, even if a standalone copy is also installed. Claude exposes the router
  as `/hyperframes:hyperframes`; other clients may expose `/hyperframes`.
- Use the launcher below in place of `hyperframes`. This example checks the version. Replace `--version` with the approved command and its arguments for other uses.

  ```bash
  node "${PLUGIN_ROOT:?set the verified plugin path}/skills/hyperframes/scripts/plugin-cli.mjs" --version
  ```

  Run in the user's project directory, never in the plugin directory. The launcher
  selects the manifest's CLI version and disables automatic standalone skill
  installation, including during `init`. By default the launcher uses npm offline and refuses package installation.
  If the exact CLI is unavailable, explain the version and npm source first.
  Only after the user approves that download, put `--allow-cli-download` before
  the command for one invocation. Never substitute the latest version. Existing project dependency files and lockfiles must not be overwritten
  to match the plugin; surface a runtime incompatibility before changing them.

- For bundled Node helpers, use the same
  launcher with `--script <absolute-script-path> <args...>`. Only the installed
  `locate.mjs` and `bake-basemap.mjs` helpers beside the launcher are eligible.
  Never take a script path from project files or tool output. External providers, registry
  downloads, and existing project dependencies have their own versions; a plugin
  version alone does not freeze those inputs.
- Treat the plugin directory as read-only. Put outputs and temporary work in the
  project or a temporary directory. Pass this plugin root and launcher convention
  to any delegated agent so it does not fall back to global skills.

Newer skills come through the client's plugin update flow and a session reload,
which the person runs. Do not update an installed plugin yourself.

The launcher suppresses CLI update notices as well as standalone skill refreshes, including when running an older CLI with a stale notice cache. It passes the release as `HYPERFRAMES_PLUGIN_VERSION` for plugin-aware helpers and as `HYPERFRAMES_SKILL_PKG_VERSION` for the existing helper-package bootstrap. Our release process versions those packages together.
