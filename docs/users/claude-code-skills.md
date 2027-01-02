# AAS Core with Claude Code

Connect Claude Code to the local AAS catalog, ask it to inspect your project and choose skills, then review a validated selection before installing anything. You do not need to copy the whole library into your project first.

For a single task, [choose a starter skill](#best-starter-skills-for-claude-code) and [review its files before installation](security-and-antivirus.md). If you already have a stack in mind, [compare the distribution options](#direct-install-and-plugins).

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

- Install Claude Code and confirm it starts normally.
- Open a bash or zsh terminal inside the project you want to work on. Keep this terminal open for the commands below.
- [Prepare the GitHub release checkout](getting-started.md#prepare-the-github-release-checkout) with Git 2.25+ and Node.js 22+. Keep its absolute path in `AAS_SOURCE`. After preparing the checkout, AAS configuration and catalog discovery work locally.

This user-scoped setup uses `~/.claude.json`, the Claude Code user MCP configuration. If you use a custom configuration location, set `AAS_CONFIG` to the actual user MCP JSON file read by that client. Project-scoped `.mcp.json` and Claude Desktop are different configurations.

These shell examples are for macOS and Linux. On native Windows, use PowerShell syntax, absolute Windows paths and the same preview/approval steps; see [Windows setup](aas-core.md#native-windows-and-codex). Do not paste bash variable assignments into PowerShell.

## 1. Preview the MCP configuration

Set the paths and preview the proposed change. Create the parent directories for the configuration and cache first. The preview itself does not write the host configuration or install the managed runtime.

<!-- aas-agent-setup:claude:preview -->
```bash
AAS_CONFIG="$HOME/.claude.json"
AAS_CACHE="$HOME/.cache/aas"
AAS_BACKUP="$HOME/.aas-mcp-backups"
mkdir -p "$(dirname "$AAS_CONFIG")" "$(dirname "$AAS_CACHE")"

node "$AAS_SOURCE/tools/bin/aas.js" mcp configure \
  --host claude --scope user --version 23.10.0 \
  --config "$AAS_CONFIG" --cache-root "$AAS_CACHE" \
  --backup-dir "$AAS_BACKUP"
```
<!-- /aas-agent-setup -->

Look for `status: "approvalRequired"`, `approvalDigest`, the exact runtime version and the proposed managed `aas` section. Check that the configuration and cache paths are the ones you intended. The backup directory protects an existing configuration when you approve its replacement. If preview returns an error, resolve it before continuing.

## 2. Approve the change you inspected

Replace the placeholder with the preview's actual `approvalDigest`, then run the same command with approval. Keep every other argument unchanged. If the preview becomes stale, preview again and review the new digest.

<!-- aas-agent-setup:claude:approve -->
```bash
AAS_APPROVAL="PASTE_THE_PREVIEW_APPROVAL_DIGEST"
node "$AAS_SOURCE/tools/bin/aas.js" mcp configure \
  --host claude --scope user --version 23.10.0 \
  --config "$AAS_CONFIG" --cache-root "$AAS_CACHE" \
  --backup-dir "$AAS_BACKUP" \
  --approve "$AAS_APPROVAL"
```
<!-- /aas-agent-setup -->

Expect `status: "configured"` or `"alreadyConfigured"`. Retain the returned `runtime.integrity` for the plan command below. AAS installs or verifies a content-addressed runtime and edits its managed MCP section; it preserves unrelated host settings and keeps a backup when replacing an existing file.

## 3. Verify the connection in Claude Code

Run `claude mcp get aas` in your terminal, then open a fresh Claude Code session and run `/mcp`.

Confirm that `aas` connects and exposes `search_skills`, `get_skill`, `compose_stack` and `inspect_stack`. The terminal command shows configuration; a successful tool call in the client proves the connection. If `aas` is missing, check which configuration path the client uses and restart it. If it cannot connect, inspect its reported error rather than adding a second server entry.

Send this short connection check:

```text
Use the local AAS MCP to search for systematic-debugging, then read that skill
with get_skill including its full content. Report its exact ID and catalog
version. Do not install anything or change project files.
```

You should receive actual tool results and the skill content. A directory existing on disk is not enough.

## 4. Get your first project selection

Give Claude Code your task and constraints, then paste this request:

```text
Work autonomously. Inspect this project and identify its primary capability
areas. Evaluate architecture/runtime, languages/frameworks, domain behavior,
data/storage, integrations, testing/quality, security/privacy, user experience
and accessibility, deployment/operations, and maintenance; mark dimensions that
are not applicable. Search the complete AAS catalog for each applicable area,
paginate or refine the searches, and read and compare plausible candidates.
Choose non-redundant skill IDs that cover the applicable capabilities and report
catalog gaps. Do not optimize for the smallest stack. Use compose_stack with
these exact IDs, a project profile, and target claude:project to return a schema 2
manifest. Use inspect_stack and show me the result and selection rationale.
Do not install skills or write files yet.
```

Success means the agent has read real skills, returned `aas-stack.json` and obtained a valid inspection result. The agent chooses; Core checks IDs, structure and catalog identity. Validity does not establish semantic fit or safety to apply.

Review the exact IDs and requirements. Once you approve saving the selection, ask the agent to write the returned manifest unchanged to `aas-stack.json` in this project. MCP returns it in memory; the client saves it. Do not use a manifest from another release or substitute a sample manifest for the actual tool result.

## 5. Validate and preview the project plan

In the same terminal, replace the integrity placeholder with `runtime.integrity` from step 2. `AAS_PROJECT` must be the absolute path to the existing project directory containing your reviewed manifest.

<!-- aas-agent-setup:claude:plan -->
```bash
AAS_PROJECT="$PWD"
AAS_INTEGRITY="PASTE_RUNTIME_INTEGRITY_FROM_CONFIGURATION"

node "$AAS_SOURCE/tools/bin/aas.js" stack validate --manifest "$AAS_PROJECT/aas-stack.json"

node "$AAS_SOURCE/tools/bin/aas.js" stack plan \
  --manifest "$AAS_PROJECT/aas-stack.json" \
  --target claude:project --target-root "$AAS_PROJECT" \
  --cache-root "$AAS_CACHE" --runtime-integrity "$AAS_INTEGRITY" \
  --out "$AAS_PROJECT/aas-plan.json"
```
<!-- /aas-agent-setup -->

A `valid` result confirms the manifest structure. For an imported or edited stack, [check the pinned catalog and every skill ID](aas-core.md#validate-and-preview-the-plan) before planning. Use `stack validate --catalog` when available or MCP `inspect_stack` on v23.0.0. Stop if either check fails.

After `stack plan` returns `planned`, review `aas-plan.json`, or import it together with the manifest into [Workbench](https://aaskills.tech/workbench/). Planning writes only the requested plan artifact and leaves target skills unchanged. Core apply and recovery remain experimental.

## 6. Use the reviewed skills

Prepare the separate direct-installer dry run from the exact selected IDs:

<!-- aas-agent-setup:claude:install -->
```bash
node "$AAS_SOURCE/tools/bin/aas.js" stack install-preview \
  --manifest "$AAS_PROJECT/aas-stack.json" --cache-root "$AAS_CACHE" \
  --destination "$AAS_PROJECT/.claude/skills"
```
<!-- /aas-agent-setup -->

This command returns an installation command; it does not execute it. Run the returned command with `--dry-run`, review the destination and selected IDs, and check the commit against the release. If missing, add `--commit <full-sha>` and preview again. Keep that pin when removing `--dry-run` after approval. The destination is this project's `.claude/skills` directory. Keep the generated destination or choose the actual skill directory your client reads. The direct installer distributes complete skill bundles; it does not apply the Core plan.

Reopen the client if needed and ask it to use a selected skill on your original task. Check the resulting test, review or artifact. That is your first useful use, beyond merely producing a valid manifest.

The [Core reference](aas-core.md) explains evidence exports, advanced configuration and trust boundaries. The direct library and plugin options below remain available when you already know which content you want.

## Direct install and plugins

Preview and install selected skills using the [GitHub installation guide](getting-started.md#install-one-skill-from-github).

### Claude Code plugin marketplace

```text
/plugin marketplace add sickn33/agentic-awesome-skills
/plugin install agentic-awesome-skills
```

The Claude marketplace plugin is a plugin-safe filtered distribution of the repo. Skills that still require portability hardening or explicit setup metadata remain available in the repository, but are excluded from the plugin until they are ready.

You can also install a focused bundle plugin instead of the root plugin when you want a narrower starter surface. See [plugins.md](plugins.md) and [bundles.md](bundles.md).

### Verify the install

```bash
test -d .claude/skills || test -d ~/.claude/skills
```

## Best starter skills for Claude Code

For a failing test, inspect [systematic-debugging](https://aaskills.tech/skill/systematic-debugging/) first. For a new feature with unclear requirements, inspect [brainstorming](https://aaskills.tech/skill/brainstorming/). Give Claude a specific decision to make and ask it to show the evidence.

| Project situation | Skill to inspect | Example request for Claude |
| --- | --- | --- |
| A test fails only when the full suite runs | [systematic-debugging](https://aaskills.tech/skill/systematic-debugging/) | Compare the isolated and full runs. Identify which earlier test first changes shared state. Leave files unchanged. |
| A teammate changed an API response | [code-review-checklist](https://aaskills.tech/skill/code-review-checklist/) | Trace one existing caller. Show a concrete compatibility issue or explain what you checked. |
| A patch is ready for local checks | [lint-and-validate](https://aaskills.tech/skill/lint-and-validate/) | Inspect the scripts first. Report the configured read-only checks and any missing tools. |

Use the [skill selection guide](choosing-agent-skills.md) to compare candidates on the same task or [compare Claude Code skill repositories](best-claude-code-skills-github.md) to look beyond the AAS catalog.

## Example Claude Code prompts

With AAS Core configured:

```text
Inspect this security-review project, search and read the complete AAS catalog, and choose the exact skill IDs you judge most useful. Use compose_stack with a project profile, show me the schema 2 aas-stack.json, inspect it, and preview the plan without applying it.
```

After installing or activating a chosen skill, direct invocation still works:

```text
Use @brainstorming to design a new billing workflow for my SaaS.
```

```text
Use @lint-and-validate on src/routes/api.ts and fix the issues you find.
```

```text
Use the pr-writer skill to draft a PR summary and checklist. Do not publish it.
```

## What to do next

- Start with [`aas-core.md`](aas-core.md) for setup, trust boundaries, and the stack lifecycle.
- Start with [`bundles.md`](bundles.md) if you want a role-based shortlist.
- Use [`workflows.md`](workflows.md) if you want step-by-step execution playbooks.
- Compare options in [`best-claude-code-skills-github.md`](best-claude-code-skills-github.md) if you are still evaluating repositories.
- Go back to the main landing page in [`README.md`](../../README.md) when you want the full installation matrix.
