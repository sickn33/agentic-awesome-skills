# Codex skills you can install and use in a project

Codex skills give your agent a repeatable procedure for tasks such as planning a change or debugging a test. Each skill lives in a folder with a `SKILL.md` file and can include scripts and examples.

- **Know which skill you need?** [Install one skill](#direct-install-and-plugins) and try it on a small task.
- **Want a set of related skills?** [Compare Codex plugins](plugins.md) and pick a pack.
- **Want Codex to choose skills for your codebase?** [Set up local AAS Core](#aas-core-with-codex) to review its selection before installing anything.
- **Still comparing skills?** [Match a starter skill to your task](#best-starter-skills-for-codex-cli).

## Direct install and plugins

For a discovery-only result in the official AAS Core plugin, open the
skill's catalog link and expand **Install from GitHub**. The page uses
the skill's source folder and release to prepare commands for your project.
If GitHub CLI cannot find that folder, use the
[Git or ZIP option](getting-started.md#if-github-cli-cannot-find-a-skill).

Start in a Git repository with [GitHub CLI](https://cli.github.com/) installed and signed in. Preview the instructions for [concise-planning](https://aaskills.tech/skill/concise-planning/), a skill that turns a feature request into a checklist.

```bash
gh skill preview sickn33/agentic-awesome-skills skills/concise-planning/SKILL.md@v23.10.0
```

Review the files and any scripts first. If you approve, install the same release for this project.

```bash
gh skill install sickn33/agentic-awesome-skills skills/concise-planning/SKILL.md --agent codex --scope project --pin v23.10.0
```

### Verify the install

Check for `.agents/skills/concise-planning/SKILL.md` in the repository. Open a new Codex session in that project. In Codex CLI, run `/skills` and select the skill or type its name with `$`.

```text
$concise-planning Plan a CSV export for the orders table. Include a test
for commas inside a field. Give me the checklist before editing files.
```

In the Codex app, ask Codex to use the concise-planning skill with the same request. Check that the plan covers quoting, a test with a value like `Rome, Italy`, and how to verify the export. If the skill is missing, check the project root and restart Codex. See the [Codex skills documentation](https://learn.chatgpt.com/docs/build-skills) for discovery and scope.

## AAS Core with Codex

For hosted discovery, [install the official AAS Core plugin for Codex and ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6ae34d602f74819183e75f3190913fd3). The [AAS Core plugin guide](https://aaskills.tech/plugins/aas-core/) includes a sample prompt and explains why some skills are available for discovery only. The steps below configure the complete local catalog.

> [!IMPORTANT]
> AAS Core and its catalog are distributed through GitHub Releases. npm publication of `aas_core` is permanently disabled. These examples use release `v23.10.0`. Keep that version throughout setup, selection and planning.

## Track your progress

- [ ] Steps 1–2: preview and approve the exact configuration; save the runtime integrity.
- [ ] Step 3: search and read a skill through this client.
- [ ] Step 4: review the selected IDs and approve saving the manifest.
- [ ] Step 5: validate the manifest and inspect the plan.
- [ ] Step 6: review the separate installation preview, approve installation, and verify your task result.

If already configured, begin at step 3. If a step fails, keep its error and resume there after resolving it. Keep one release and catalog identity throughout the flow.

## Before you start

- Install Codex and confirm it starts normally.
- Open a bash or zsh terminal inside the project you want to work on. Keep this terminal open for the commands below.
- [Prepare the GitHub release checkout](getting-started.md#prepare-the-github-release-checkout) with Git 2.25+ and Node.js 22+. Keep its absolute path in `AAS_SOURCE`. After preparing the checkout, AAS configuration and catalog discovery work locally.

The default Codex configuration is `~/.codex/config.toml`. If you use a custom `CODEX_HOME`, set `AAS_CONFIG` to that directory's absolute `config.toml` path instead.

These shell examples are for macOS and Linux. On native Windows, use PowerShell syntax, absolute Windows paths and the same preview/approval steps; see [Windows setup](aas-core.md#native-windows-and-codex). Do not paste bash variable assignments into PowerShell.

## 1. Preview the MCP configuration

Set the paths and preview the proposed change. Create the parent directories for the configuration and cache first. The preview itself does not write the host configuration or install the managed runtime.

<!-- aas-agent-setup:codex:preview -->
```bash
AAS_CONFIG="$HOME/.codex/config.toml"
AAS_CACHE="$HOME/.cache/aas"
AAS_BACKUP="$HOME/.aas-mcp-backups"
mkdir -p "$(dirname "$AAS_CONFIG")" "$(dirname "$AAS_CACHE")"

node "$AAS_SOURCE/tools/bin/aas.js" mcp configure \
  --host codex --scope user --version 23.10.0 \
  --config "$AAS_CONFIG" --cache-root "$AAS_CACHE" \
  --backup-dir "$AAS_BACKUP"
```
<!-- /aas-agent-setup -->

Look for `status: "approvalRequired"`, `approvalDigest`, the exact runtime version and the proposed managed `aas` section. Check that the configuration and cache paths are the ones you intended. The backup directory protects an existing configuration when you approve its replacement. If preview returns an error, resolve it before continuing.

## 2. Approve the change you inspected

Replace the placeholder with the preview's actual `approvalDigest`, then run the same command with approval. Keep every other argument unchanged. If the preview becomes stale, preview again and review the new digest.

<!-- aas-agent-setup:codex:approve -->
```bash
AAS_APPROVAL="PASTE_THE_PREVIEW_APPROVAL_DIGEST"
node "$AAS_SOURCE/tools/bin/aas.js" mcp configure \
  --host codex --scope user --version 23.10.0 \
  --config "$AAS_CONFIG" --cache-root "$AAS_CACHE" \
  --backup-dir "$AAS_BACKUP" \
  --approve "$AAS_APPROVAL"
```
<!-- /aas-agent-setup -->

Expect `status: "configured"` or `"alreadyConfigured"`. Retain the returned `runtime.integrity` for the plan command below. AAS installs or verifies a content-addressed runtime and edits its managed MCP section; it preserves unrelated host settings and keeps a backup when replacing an existing file.

## 3. Verify the connection in Codex

Run `codex mcp get aas` in your terminal, then open a fresh Codex session and run `/mcp`.

Confirm that `aas` connects and exposes `search_skills`, `get_skill`, `compose_stack` and `inspect_stack`. The terminal command shows configuration; a successful tool call in the client proves the connection. If `aas` is missing, check which configuration path the client uses and restart it. If it cannot connect, inspect its reported error rather than adding a second server entry.

Send this short connection check:

```text
Use the local AAS MCP to search for systematic-debugging, then read that skill
with get_skill including its full content. Report its exact ID and catalog
version. Do not install anything or change project files.
```

You should receive actual tool results and the skill content. A directory existing on disk is not enough.

For a focused search, tell Codex which parts of your stack are required.
This also works with the hosted plugin on catalogs with technology filters.

```text
Use AAS Core to find a guide for authentication with the Azure SDK in Rust.
Keep both Azure and Rust as required technologies. Compare the readable
guides and show which one covers credentials for my app. Do not install anything.
```

In the tool call, look for `"tags":["tech-azure","tech-rust"]`. Adding
`"categories":["identity-access"]` narrows the task. If the SDK is optional,
ask Codex to [broaden the search](aas-core.md#narrow-a-search-explicitly).

## 4. Get your first project selection

Give Codex your task and constraints, then paste this request:

```text
Work autonomously. Inspect this project and identify its primary capability
areas. Evaluate architecture/runtime, languages/frameworks, domain behavior,
data/storage, integrations, testing/quality, security/privacy, user experience
and accessibility, deployment/operations, and maintenance; mark dimensions that
are not applicable. Search the complete AAS catalog for each applicable area,
paginate or refine the searches, and read and compare plausible candidates.
Choose non-redundant skill IDs that cover the applicable capabilities and report
catalog gaps. Do not optimize for the smallest stack. Use compose_stack with
these exact IDs, a project profile, and target codex:project to return a schema 2
manifest. Use inspect_stack and show me the result and selection rationale.
Do not install skills or write files yet.
```

Success means the agent has read real skills, returned `aas-stack.json` and obtained a valid inspection result. The agent chooses; Core checks IDs, structure and catalog identity. Validity does not establish semantic fit or safety to apply.

Review the exact IDs and requirements. Once you approve saving the selection, ask the agent to write the returned manifest unchanged to `aas-stack.json` in this project. MCP returns it in memory; the client saves it. Do not use a manifest from another release or substitute a sample manifest for the actual tool result.

## 5. Validate and preview the project plan

In the same terminal, replace the integrity placeholder with `runtime.integrity` from step 2. `AAS_PROJECT` must be the absolute path to the existing project directory containing your reviewed manifest.

<!-- aas-agent-setup:codex:plan -->
```bash
AAS_PROJECT="$PWD"
AAS_INTEGRITY="PASTE_RUNTIME_INTEGRITY_FROM_CONFIGURATION"

node "$AAS_SOURCE/tools/bin/aas.js" stack validate --manifest "$AAS_PROJECT/aas-stack.json"

node "$AAS_SOURCE/tools/bin/aas.js" stack plan \
  --manifest "$AAS_PROJECT/aas-stack.json" \
  --target codex:project --target-root "$AAS_PROJECT" \
  --cache-root "$AAS_CACHE" --runtime-integrity "$AAS_INTEGRITY" \
  --out "$AAS_PROJECT/aas-plan.json"
```
<!-- /aas-agent-setup -->

A `valid` result confirms the manifest structure. For an imported or edited stack, [check the pinned catalog and every skill ID](aas-core.md#validate-and-preview-the-plan) before planning. Use `stack validate --catalog` when available or MCP `inspect_stack` on v23.0.0. Stop if either check fails.

After `stack plan` returns `planned`, review `aas-plan.json`, or import it together with the manifest into [Workbench](https://aaskills.tech/workbench/). Planning writes only the requested plan artifact and leaves target skills unchanged. Core apply and recovery remain experimental.

## 6. Use the reviewed skills

Prepare the separate direct-installer dry run from the exact selected IDs:

<!-- aas-agent-setup:codex:install -->
```bash
node "$AAS_SOURCE/tools/bin/aas.js" stack install-preview \
  --manifest "$AAS_PROJECT/aas-stack.json" --cache-root "$AAS_CACHE" \
  --destination "$AAS_PROJECT/.agents/skills"
```
<!-- /aas-agent-setup -->

This command returns an installation command; it does not execute it. Run the returned command with `--dry-run`, review the destination and selected IDs, and check the commit against the release. If missing, add `--commit <full-sha>` and preview again. Keep that pin when removing `--dry-run` after approval. The destination is this project's `.agents/skills` directory. Keep the generated destination or choose the actual skill directory your client reads. The direct installer distributes complete skill bundles; it does not apply the Core plan.

Reopen the client if needed and ask it to use a selected skill on your original task. Check the resulting test, review or artifact. That is your first useful use, beyond merely producing a valid manifest.

The [Core reference](aas-core.md) explains evidence exports, advanced configuration and trust boundaries.

## Best starter skills for Codex CLI

Choose the Codex skill that addresses the next decision in your project. For the CSV example above, a useful plan and a passing test answer different questions.

| What you need | Skill to inspect | How to check its work |
| --- | --- | --- |
| Clarify the export requirements | [brainstorming](https://aaskills.tech/skill/brainstorming/) | Confirm who opens the CSV, in which program and with which delimiter. |
| Plan an agreed feature | [concise-planning](https://aaskills.tech/skill/concise-planning/) | Check that the plan covers quoting, compatibility and tests. |
| Protect the expected behavior | [test-driven-development](https://aaskills.tech/skill/test-driven-development/) | Verify a round trip preserves `Rome, Italy` as one field. |
| Check the patch locally | [lint-and-validate](https://aaskills.tech/skill/lint-and-validate/) | Ask for the actual check commands, exit results and any skipped checks. |

If existing exports already lose data, start with [a debugging comparison](choosing-agent-skills.md) to isolate the failure. Once the checks pass, [pr-writer](https://aaskills.tech/skill/pr-writer/) can help prepare a pull request using the GitHub CLI. Approve publication separately.

## Example Codex CLI prompts

With AAS Core configured:

```text
Inspect this parser project, search and read the complete AAS catalog, and choose the exact skill IDs you judge most useful for designing and testing the change. Use compose_stack with a project profile, show me the schema 2 aas-stack.json, inspect it, and preview the plan; do not apply it.
```

After installing or activating a chosen skill, direct invocation still works:

```text
Use $concise-planning to break this feature request into an implementation checklist.
```

```text
Use $test-driven-development to add tests before changing this parser.
```

```text
Use $pr-writer to draft a pull request summary and checklist. Do not publish it.
```

## What to do next

- Start with [`aas-core.md`](aas-core.md) for setup, trust boundaries, and the stack lifecycle.
- Read [AI skills for coding agents](ai-agent-skills.md) if you want a framework for choosing between broad and curated skill libraries.
- Read [Codex plugins and Claude Code packs](plugins.md) to compare installation options.
- Use [`workflows.md`](workflows.md) when you want step-by-step execution patterns for common engineering goals.
- Return to [`README.md`](../../README.md) for the full compatibility matrix.
