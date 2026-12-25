# Frequently Asked Questions (FAQ)

**Got questions?** You're not alone! Here are answers to the most common questions about Agentic Awesome Skills.

---

From the release checkout, `node "$AAS_SOURCE/tools/bin/aas.js" stack install-preview --manifest <file> --destination <skill-directory>` prepares a direct-installer dry run from the agent-selected IDs. It does not execute installation or choose skills; destination names must satisfy the installer's filename restrictions. See [the manifest handoff](aas-core.md#use-the-reviewed-selection).

> Follow the [GitHub installation guide](getting-started.md#install-and-update-without-npm). For the installer commands below, first [prepare a source checkout](getting-started.md#use-the-installer-from-a-github-checkout).

## General Questions

### Are Antigravity Awesome Skills and Agentic Awesome Skills the same project?

Yes. Antigravity Awesome Skills was renamed Agentic Awesome Skills (AAS). Some directories still show both names. Check that the source resolves to [sickn33/agentic-awesome-skills](https://github.com/sickn33/agentic-awesome-skills) and use [aaskills.tech](https://aaskills.tech/) for the current catalog. You only need one installation. For a specific version, compare the [release tag](https://github.com/sickn33/agentic-awesome-skills/releases) and skill files before updating.

### What is AAS Core?

AAS Core is the versioned control plane that gives Codex or Claude complete local catalog access and turns the agent's exact selection into a reproducible project stack. The agent inspects the repository, searches and reads skills, chooses exact IDs, and uses `compose_stack` to propose `aas-stack.json`. The `aas` CLI then validates the manifest and previews an immutable plan.

AAS Core is the product; the approved `aas-stack.json` and immutable plan are its durable artifacts. Skills and the catalog provide content and evidence, MCP and CLI are interfaces, Workbench is a review surface, and plugins, bundles, workflows, and installers provide curation or distribution around Core. Start with [AAS Core](aas-core.md).

### Is AAS Core fully certified?

Core supports complete local catalog search and inspection, agent-owned selection, reproducible composition, manifest validation, and plan preview. Transactional apply/recovery safety remains outside the supported claim.

`stack apply` and `stack recover` are experimental, disabled by default, and are not supported preview safety claims. The recommended public flow stops after reviewing `stack validate` and `stack plan` output.

### How do I use the skills after reviewing a plan?

Use the supported direct installer with the same exact IDs, pinned release and intended directory. Review its `--dry-run` output, then repeat without that flag when installation is authorized. It uses its own ownership format and does not consume a Core plan. [From selection to use](../../README.md#from-selection-to-use) gives a complete example; [worked cases](workflows.md#recorded-worked-cases) show observed results and limits.

On `main`, `stack plan` infers `--target` when the validated manifest has exactly one target; multiple targets require an explicit choice. Runtime version already comes from the manifest. Cache path, target directory and npm integrity remain explicit, and the runtime's catalog must match the manifest's catalog. No parameter omission enables writes to the target. These refinements are unreleased.

### Does AAS upload my repository or use another model?

No. The agent inspects the project using its normal local capabilities. AAS MCP only exposes the complete bundled or verified local catalog and validates agent-selected IDs; it does not scan the repository, rank skills, or enforce selection policy. MCP is local stdio, read-only, offline-capable, and contains no model credentials or telemetry.

### What are "skills" exactly?

Skills are specialized instruction files that teach AI assistants how to handle specific tasks. Think of them as expert knowledge modules that your AI can load on-demand.
**Simple analogy:** Just like you might consult different experts (a lawyer, a doctor, a mechanic), these skills let your AI become an expert in different areas when you need them.

### Do I need to install every skill?

**No.** With AAS Core, ask the agent to inspect the project and choose the exact skills from the [complete catalog](https://aaskills.tech/core/). On a broad direct install, all skills may be present locally while the host loads only the skills it invokes.

The direct installer keeps its historical full-catalog default for other hosts,
but Antigravity requires an exact selection, metadata filter, or explicit
`--all` consent because its watched directory can overload the host. Use
`audit --skills <ids>` to read an exact selection and its bundled files without
executing them, then use the same `--skills` selection with `--dry-run` before
installation.

Use [Starter Packs](bundles.md) as human-curated presets when you want a fixed starting point.

If you want a narrower install surface for **Claude Code** or **Codex**, use the new plugin distributions documented in [plugins.md](plugins.md) instead of the full library install.

### What is the difference between Bundles and Workflows?

- **Bundles** are curated recommendations grouped by role or domain.
- **Workflows** are ordered execution playbooks for concrete outcomes.

Use bundles when you are deciding _which skills_ to include. Use workflows when you need _step-by-step execution_.

Start from:

- [bundles.md](bundles.md)
- [workflows.md](workflows.md)

### What is the difference between skills, AAS MCP, and the CLI?

- **Skills** are reusable `SKILL.md` playbooks that guide an AI assistant through a workflow.
- **AAS MCP** is the local, read-only discovery and composition interface to AAS Core. It exposes every catalog skill, reads requested content, validates agent-selected IDs, and checks or compares manifests.
- **The `aas` CLI** manages explicit lifecycle operations such as catalog status/update, MCP configuration, stack validation, planning, and diagnostics.

Other MCP servers may grant access to APIs, services, databases, or hosted systems. AAS MCP has a narrower boundary: it does not install, apply, update catalogs, scan repositories, or modify configuration through tool calls.

For the longer explanation, read [skills-vs-mcp-tools.md](skills-vs-mcp-tools.md).

### Which AI tools work with these skills?

- ✅ **Claude Code** (Anthropic CLI)
- ✅ **Gemini CLI** (Google)
- ✅ **Codex CLI** (OpenAI)
- ✅ **Cursor** (AI IDE)
- ✅ **Antigravity IDE**
- ✅ **OpenCode**
- ✅ **Kiro CLI** (Amazon)
- ✅ **Kiro IDE** (Amazon)
- ✅ **AdaL CLI**
- ⚠️ **GitHub Copilot** (partial support via copy-paste)

### Are these skills free to use?

**Yes.** Original code and tooling are licensed under MIT, and original documentation/non-code written content is licensed under CC BY 4.0.

- ✅ Free for personal use
- ✅ Free for commercial use
- ✅ You can modify them

See [../../LICENSE](../../LICENSE), [../../LICENSE-CONTENT](../../LICENSE-CONTENT), and [../sources/sources.md](../sources/sources.md) for attribution and third-party license details.

### How do these skills avoid overflowing the model context?

Some host tools (for example custom agents built on Jetski/Cortex + Gemini) might be tempted to **concatenate every `SKILL.md` file into a single system prompt**.  
This is **not** how this repository is designed to be used, and it will almost certainly overflow the model’s context window if you concatenate the whole repository into one prompt.

Instead, hosts should:

- use `skills_index.json` as the **canonical array-format manifest** for discovery;
- use `data/skills_index.json` as the compatibility mirror in `data/` when needed;
- validate each discovered `path` against `SKILLS_ROOT` before reading; and
- load individual `SKILL.md` files **only when a skill is invoked** (e.g. via `@skill-id` in the conversation).

Manifest contract references:

- [`schemas/skills-index.v1.schema.json`](../../schemas/skills-index.v1.schema.json)
- [`discovery-manifest.md`](discovery-manifest.md)

For a concrete example (including pseudo‑code) see:

- [`docs/integrations/jetski-cortex.md`](../integrations/jetski-cortex.md)

### Do skills work offline?

The skill files themselves are stored locally on your computer, but your AI assistant needs an internet connection to function.

### Does the hosted web app write anything back to the repository?

No. The public site is a static GitHub Pages deploy.

- The maintainer `Sync Skills` flow is local-development only and is not a public production endpoint.
- Browser save/star interactions are intentionally local-first for now. Until the project has a real backend contract, treat them as browser-local state rather than shared repository writes.

---

## Security & Trust

### What do the Risk Labels mean?

We classify skills so you know what you're running. These values map directly to the `risk:` field in every `SKILL.md` frontmatter:

- ⚪ **`unknown`**: Legacy or unclassified content. Review the skill manually before use.
- 🟢 **`none`**: Pure reference or planning content — no shell commands, no mutations, no network access.
- 🔵 **`safe`**: Non-destructive guidance such as read-only commands, planning, code review, and analysis.
- 🟠 **`critical`**: Skills that modify files, drop data, use network scanners, or perform destructive actions. **Use with caution.**
- 🔴 **`offensive`**: Security-focused offensive techniques (pentesting, exploitation). **Authorized use only** — always confirm the target is in scope.

### Can these skills hack my computer?

A Markdown file is not a running process, but calling it “just text” is not a
sufficient security model. A loaded skill can instruct an agent to run commands,
use credentials, access the network, or modify files. Installation alone is not
evidence that any of that happened; execution logs and resulting system changes
are. Review the exact skill and every bundled file before use, keep agent
permissions narrow, and require confirmation for consequential actions. See
[Security, trust, and antivirus alerts](security-and-antivirus.md).

---

## Installation & Setup

### How do I start with AAS Core?

Prepare the [GitHub release checkout](getting-started.md#prepare-the-github-release-checkout), then follow the [Codex](codex-cli-skills.md) or [Claude Code](claude-code-skills.md) guide to configure the local MCP, verify the connection and preview a stack. AAS Core and its catalog are distributed through GitHub Releases. npm publication of `aas_core` is permanently disabled. If you already know which skill you need, you can [install it directly](getting-started.md#install-one-skill-from-github).

### Where should I install the skills?

It depends on how you install:

- **Using the installer CLI (`node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --skills brainstorming --dry-run`)**:
  The default target is `~/.agents/skills/` for Antigravity's global library.
  On current `main` every destination requires `--skills`, a metadata filter or
  explicit `--all` consent before cloning. Pin the verified release commit with
  `--commit <full-sha>` for the final preview and installation.
- **Using a tool-specific flag**:
  Use `--claude`, `--cursor`, `--gemini`, `--codex`, `--kiro`, or `--antigravity` to target the matching tool path automatically.
- **Using a manual clone or custom workspace path**:
  `.agent/skills/` is still a good universal workspace convention for Antigravity/custom setups.

Use the exact GitHub release tag in the [installation guide](getting-started.md#install-and-update-without-npm).

**Using git clone:**

```bash
git clone --depth 1 --branch v16.7.0 https://github.com/sickn33/agentic-awesome-skills.git ./aas-review-16.7.0
git -C ./aas-review-16.7.0 rev-parse HEAD
```

Keep the review checkout outside active skill directories; v16.7.0 resolves to `c91abcfb9c52ac8a7c1292cc0326f459106cde1d`. For direct skill distribution, the installer on `main` requires Git 2.25+ and uses a shallow partial clone plus sparse checkout of complete canonical skill trees, after release identity verification. This optimization is unreleased; 16.7.0 still uses a full temporary checkout. See the [storage comparison](../maintainers/distribution-efficiency.md). Manual `git clone` remains appropriate when you want the full repository history or plan to contribute from the same checkout. For Codex or Claude users who want project-specific agent selection with reproducible state, start with AAS Core instead of treating a full-library install as the primary product path.

For Antigravity, ask a Codex or Claude agent with the read-only AAS Core MCP
configured to inspect the project and choose exact IDs, then preview the selected
set with `node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --antigravity --skills <ids> --dry-run`.
The agent chooses the IDs; AAS MCP validates them without installing. The complete catalog
requires the explicit `node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --antigravity --all --dry-run` preview
because it can exhaust context or trigger a truncation crash loop.

**Tool-specific paths:**

- Claude Code: `.claude/skills/`
- Gemini CLI: `.gemini/skills/`
- Codex CLI: `.codex/skills/`
- Cursor: `.cursor/skills/` or project root

**Claude Code plugin marketplace alternative:**

```text
/plugin marketplace add sickn33/agentic-awesome-skills
/plugin install agentic-awesome-skills
```

This repository now includes `.claude-plugin/marketplace.json` and `.claude-plugin/plugin.json` so Claude Code can install the same skill tree through the plugin marketplace.

**Codex plugin alternative:**

This repository also includes repo-local plugin metadata for Codex:

- `.agents/plugins/marketplace.json`
- `plugins/agentic-awesome-skills/.codex-plugin/plugin.json`

That path exposes the new plugin-safe Codex root plugin plus generated bundle plugins. For the full explanation, read [plugins.md](plugins.md).

**Portable Agent Plugins alternative:**

Cross-host-safe specialized bundles also include a standard Agent Plugins 1.0 `plugin.json` at the bundle root. Compatible clients discover the included skills from the adjacent `skills/` directory. AAS omits that root manifest when a bundle does not satisfy the portable flat-layout gate, and the host-specific full-library roots remain separate.

### Why do I not see `Sync Skills` on the hosted website?

Because the public site is a static GitHub Pages catalog, not a maintainer control surface.

`Sync Skills` is only meant for local maintainer/development runs behind the Vite dev server, and it stays hidden unless the local environment explicitly enables it.

### What does `Public catalog mode` mean?

It means you are looking at the published static catalog build.

In that mode:

- catalog browsing and skill detail pages work normally
- dev-only `/api/refresh-skills` behavior is not available
- anything that would require a backend or mutable server state is intentionally disabled or reduced to local-only behavior

### Are saves/stars global or just local?

Right now they are local to your browser.

The app may show optional read-only community counts when configured, but clicking save/star does not create a shared server-side vote. Until the project ships a real backend write contract with abuse controls, treat saves as a personal local bookmark signal.

### What does `plugin-safe` mean?

Plugin-safe means the published Claude Code and Codex plugins only include the subset of skills that is ready for packaged distribution. Agent Plugins portability is a stricter package-level claim: the bundle must also have a standard root manifest and directly discoverable immediate skill directories.

Skills can stay repo-only for a while if they still need:

- portability cleanup
- explicit setup metadata
- additional hardening for plugin ecosystems

So it is normal for the **full library** to be larger than the **plugin-safe** plugin subset. The repository stays the complete source of truth; plugins publish the hardened subset.

### Does this work with Windows?

**Yes.** Use the same standard install flow as other platforms:

```bash
node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --antigravity --skills brainstorming --dry-run
```

If you have an older clone created around the removed symlink workaround,
reinstall into a fresh directory or rerun the installer with an exact selection.

For AAS Core MCP configuration, native Windows 10 and 11 with Node.js 22 are supported preview targets. A preview failure with `AAS_ADAPTER_WINDOWS_ACL_FAILED` refers to the Codex/Claude configuration directory or file checked with PowerShell `Get-Acl`, not the AAS cache and not `icacls`. Read the returned `path`, `phase`, `status`, and bounded diagnostic; correct the named configuration-path ownership problem, then rerun preview. Never add `--approve` before an approval digest is produced. See the [AAS Core Windows notes](aas-core.md#native-windows-and-codex).

### I hit a truncation or context crash loop on Windows. How do I recover?

If Antigravity or a Jetski/Cortex-based host keeps reopening into:

> `TrajectoryChatConverter: could not convert a single message before hitting truncation`

use the dedicated Windows recovery guide:

- [`windows-truncation-recovery.md`](windows-truncation-recovery.md)

It includes:

- the manual cleanup steps for broken Local Storage / Session Storage / IndexedDB state
- the default Antigravity Windows paths to back up first
- an optional batch script adapted from [issue #274](https://github.com/sickn33/agentic-awesome-skills/issues/274)

### I hit context overload on Linux or macOS. What should I do?

If Antigravity becomes unstable only when the full skills library is active, switch to the activation flow instead of exposing every skill at once:

- [agent-overload-recovery.md](agent-overload-recovery.md)

That guide shows how to run `scripts/activate-skills.sh` from a cloned copy of this repository so only the bundles or skill ids you need stay active in `~/.agents/skills`.

### I use OpenCode with `.agents/skills`. Should I install the whole library?

Usually no. For OpenCode and other hosts that read from `.agents/skills`, start with a reduced install instead of copying the full library:

```bash
node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --path .agents/skills --category development,backend --risk safe,none --dry-run
```

You can narrow further with `--tags` or exclude values with a trailing `-`:

```bash
node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --path .agents/skills --tags debugging,typescript- --dry-run
```

To manage a reproducible exact set and inspect every install, update, or removal without writing:

```bash
node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --path .agents/skills --skills frontend-design,backend-dev-guidelines --dry-run
```

Compare the tag and commit with GitHub Releases before approving installation.

Add `--commit <full-sha>` and preview again. Keep the commit when you remove `--dry-run` after review.

To review a Core stack manifest or immutable plan visually, use the hosted [Skill Workbench](https://aaskills.tech/workbench). It imports the JSON in browser memory and checks the supported artifact structure; it does not assemble a stack, generate install commands, access the filesystem, or install skills.

The filter rules are:

- comma-separated values are ORed within one flag
- exclusions use a trailing `-`, for example `legal-`
- `--risk`, `--category`, and `--tags` combine with AND
- `--skills` accepts exact names, ids, or nested paths; unknown or ambiguous values fail closed
- exact selection and metadata filters combine with AND

For a release with technology filters, add `--category animation --tags tech-blender`
to a dry run to preview animation skills for Blender. Use `--tags tech-blender`
alone to span all categories. The installer reads category and technology
memberships from the selected release's index. On migrated releases,
`--category web-development` still selects members of that retired category
through their `former_category` value. When a legacy index omits categories,
the installer reads the skill's own category. An index without technology
memberships still supports exact selection with `--skills`. Preview the IDs
with `--dry-run` before installing. The installer accepts
any included tag in a comma-separated list. [Core search](aas-core.md#narrow-a-search-explicitly)
requires every tag in its array.

This keeps the installed skill set smaller and reduces the chance of context overload in OpenCode-style runtimes.

### OpenCode on Windows crashes with Bun or enters repeated compaction loops after adding many skills. What should I do?

Treat this as two separate problems:

- **Binary crash on startup (`bun.exe` segfault):** this is usually an OpenCode runtime issue, not a skill-content issue. Verify OpenCode can run without this repository loaded first.
- **Compaction/summary loops after loading many skills:** this is usually context overload from too many active skills at once.

Practical mitigation:

1. Start with a reduced install in `.agents/skills`:

```bash
node "$AAS_SOURCE/tools/bin/install.js" --tag v22.0.0 --path .agents/skills --category development,backend --risk safe,none --dry-run
```

2. Avoid loading large autonomy/conductor-style skills until the base flow is stable.
3. Add skills incrementally and retest after each addition.
4. If loops continue, follow the overload recovery guide: [agent-overload-recovery.md](agent-overload-recovery.md)

### Gemini CLI hangs after a few turns or says "This is taking a bit longer, we're still on it". What should I do?

Start with a quick isolation check:

1. Start a brand-new Gemini CLI conversation.
2. Try one prompt with no skills at all.
3. Try the same task again with only one small skill such as `brainstorming`.
4. Temporarily reduce your active skill set to 2-5 skills and retry.

How to interpret the result:

- If plain Gemini CLI hangs even without skills, the problem is likely on the Gemini CLI/runtime side rather than this repository.
- If plain Gemini works, but hangs only when skills are present or after several turns, the likely cause is conversation/context growth.

In that case:

- keep a much smaller active set
- start fresh conversations more often
- use the overload guide: [agent-overload-recovery.md](agent-overload-recovery.md)

### How do I update skills?

For installer-managed skills, [verify the new release](getting-started.md#install-and-update-without-npm)
and preview all IDs you want to keep. Check replacements and removals, then use
the same tag, full commit SHA and selection for the approved installation.
Keep a source checkout separate from the active skills directory.

---

## Using Skills

> **💡 For a complete guide with examples, see [usage.md](usage.md)**

### How do I invoke a skill?

Use the `@` symbol followed by the skill name:

```bash
@brainstorming help me design a todo app
```

### Can I invoke a whole bundle like `@Essentials` or `/web-wizard`?

No. Bundles are curated lists of skills, not standalone invokable mega-skills.

Use them in one of these two ways:

- pick individual skills from the bundle and invoke those directly
- install the dedicated Claude Code or Codex bundle plugin if you want a marketplace-scoped subset
- use the activation scripts if you want only that bundle's skills active in Antigravity

Preview one bundle at a time with the [activation helper](agent-overload-recovery.md) that supports `--dry-run`.
The `--clear` option archives the entire active directory when applied.

```bash
./scripts/activate-skills.sh --dry-run --clear Essentials
./scripts/activate-skills.sh --dry-run --clear "Web Wizard"
```

### Can I use multiple skills at once?

**Yes!** You can invoke multiple skills:

```bash
@brainstorming help me design this, then use @writing-plans to create a task list.
```

### How do I know which skill to use?

With AAS Core, describe the project outcome and constraints, then ask the agent to search and read the full catalog, choose exact IDs, and call `compose_stack`. Review the agent's rationale and proposed IDs before accepting the stack.

For manual discovery:

1. **Browse the catalog**: Check the [Skill Catalog](../../CATALOG.md).
2. **Search**: `ls skills/ | grep "keyword"`.
3. **Use a preset**: Start from [Bundles](bundles.md).

---

## Troubleshooting

### My AI assistant doesn't recognize skills

**Possible causes:**

1. **Wrong installation path**: Check your tool's docs. Try `.agent/skills/`.
2. **Restart Needed**: Restart your AI/IDE after installing.
3. **Typos**: Did you type `@brain-storming` instead of `@brainstorming`?

### A skill gives incorrect or outdated advice

Please [Open an issue](https://github.com/sickn33/agentic-awesome-skills/issues)!
Include:

- Which skill
- What went wrong
- What should happen instead

---

## Contribution

### I'm new to open source. Can I contribute?

**Absolutely!** We welcome beginners.

- Fix typos
- Add examples
- Improve docs
  Check out [CONTRIBUTING.md](../../CONTRIBUTING.md) for instructions.

### My PR failed "Quality Bar" check. Why?

The repository enforces automated quality control. Your skill might be missing:

1. A valid `description`.
2. Clear usage guidance or examples.
3. The expected PR template checklist in the PR body.

Run `npm run validate` locally before you push, and make sure you opened the PR with the default template so the Quality Bar checklist is present.

### My PR failed "security docs" check. What should I do?

Run the security docs gate locally and address the findings:

```bash
npm run security:docs
```

Common fixes:

- Replace risky examples like `curl ... | bash`, `wget ... | sh`, `irm ... | iex` with safer alternatives.
- Remove or redact token-like command-line examples.
- For intentional high-risk guidance, add explicit justification via:

```markdown
<!-- security-allowlist: reason and scope -->
```

### My PR triggered the `skill-review` automated check. What is it?

Since v8.0.0, GitHub automatically runs a `skill-review` workflow on any PR that adds or modifies a `SKILL.md` file. It reviews your skill against the quality bar and flags common issues — missing sections, weak triggers, or risky command patterns. The workflow now uses Tessl Review; fork PRs may need maintainer manual review when GitHub withholds repository secrets. Successful reviews are keyed to the changed skill content, so unrelated pushes and base-branch refreshes reuse the result without spending more Tessl credits. If the monthly credit quota is unavailable, the workflow requests an exact-head maintainer review rather than returning a false automated pass.

**If it reports findings:**

1. Open the **Checks** tab on your PR and read the `skill-review` job output.
2. Address any **actionable** findings (missing "When to Use", unclear triggers, blocked security patterns).
3. Push a new commit to the same branch — the check reruns automatically.

You do not need to close and reopen the PR. Informational or style-only findings do not block merging.

### Do community PRs need generated files like `CATALOG.md` or `skills_index.json`?

**No.** Community PRs should stay **source-only**.

Do **not** include generated registry artifacts like:

- `CATALOG.md`
- `skills_index.json`
- `data/*.json`

Maintainers regenerate and canonicalize those files on `main` after merge. If you touch docs, workflows, or infra, run `npm run validate:references` and `npm test` locally instead.

### Can I update an "Official" skill?

Check the provenance metadata and subtree instructions in `skills/<skill-id>/SKILL.md`. Vendor origin does not imply a shared `skills/official/` directory. Preserve attribution and licensing; open an issue first when a change needs upstream synchronization.

---

## Pro Tips

- Start with `@brainstorming` before building anything new
- Use `@systematic-debugging` when stuck on bugs
- Try `@test-driven-development` for better code quality
- Explore `@skill-creator` to make your own skills

**Still confused?** [Open a discussion](https://github.com/sickn33/agentic-awesome-skills/discussions) and we'll help you out! 🙌

## Why is my old plugin pack no longer listed?

Overlapping packs are consolidated into one destination per job. See the [replacement table](plugin-migration.md). Your installed copy is not deleted automatically: install and verify its replacement before disabling the old pack. Old IDs remain activation lookup aliases, not installable duplicate plugins. Source changes reach installations in the next published release.
