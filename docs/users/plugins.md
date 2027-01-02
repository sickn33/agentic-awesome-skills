# Codex plugins for skill discovery and installation

Codex plugins can connect your agent to a service or give it a collection of skills. In Agentic Awesome Skills, the choice depends on what you want Codex to do.

| Goal | Start here | What you get |
| --- | --- | --- |
| Find and compare skills | [AAS Core for Codex and ChatGPT](https://aaskills.tech/plugins/aas-core/) | Read-only access to the hosted catalog |
| Use several related skills | [Install a Codex pack](#codex-plugin-surface) | A collection of skills for a workflow |
| Use one specific skill | [Install a single Codex skill](codex-cli-skills.md#direct-install-and-plugins) | One project folder with its own `SKILL.md` |
| Use Claude Code | [Claude Code marketplace](#claude-code-plugin-surface) | A root plugin or a focused pack for Claude Code |

## Codex plugin surface

### Search the catalog with AAS Core

[Open the official AAS Core plugin](https://chatgpt.com/plugins/plugin_asdk_app_6ae34d602f74819183e75f3190913fd3) and follow the installation prompts. Start a new conversation and try this request.

```text
Use AAS Core to compare systematic-debugging and test-driven-development
for a failing CSV import. Show the difference in their first steps and
flag any instructions you could not read.
```

AAS Core can search and compare skills. The hosted service cannot install files in your project. If it can only show a listing, ask for the [catalog link and matching GitHub release](aas-core.md#when-core-lists-a-skill-but-cannot-open-it). Review the files under **Install from GitHub** before deciding whether to install the skill locally. To use several skills together, review the [available packs](https://aaskills.tech/plugins/).

When a name has several meanings, give the agent the task as well.

```text
Use AAS Core to find readable skills about concurrency in the Go programming
language. Check which guides cover goroutines and channels. Do not install anything.
```

On catalogs with technology filters, `tech-go` limits the search to Go
skills even when the word “go” occurs in unrelated prose. Ask the agent to
check the guide before choosing. See [Core search examples](aas-core.md#search-examples-for-ambiguous-requests).

### Install the Essentials pack in Codex CLI

The **Essentials** pack includes both skills from the example. Review the [pack files](../../plugins/aasb-essentials/) and the source you plan to add. In a terminal with marketplace support, register this release of the AAS marketplace.

```bash
codex plugin marketplace add sickn33/agentic-awesome-skills --ref v23.10.0
```

1. Open `/plugins` in Codex CLI and find **Agentic Awesome Skills**.
2. Select **Essentials** (`aasb-essentials`), review the permissions and choose **Install**.
3. Start a new session. Check the enabled plugin and ask Codex to use systematic-debugging to reproduce a failing test before proposing edits.

Adding the marketplace only makes its plugins available to install. If you cannot see a pack, check the marketplace and your workspace policy in the [Codex plugins guide](https://learn.chatgpt.com/docs/plugins). You can also [install an individual skill](codex-cli-skills.md) where your workspace permits it.

## What a plugin is in this repo

In Agentic Awesome Skills, a plugin is a packaged, installable distribution of skills plus the metadata a host tool needs to expose that distribution through its plugin or marketplace flow.

Plugins are useful when you want:

- a marketplace-style install instead of copying files into `.claude/skills/` or `.agents/skills/`
- a narrower install surface for a team or role
- a safer default distribution for plugin ecosystems
- a stable workflow package that can eventually include skills, app integrations, MCP configuration, hooks, and assets

Plugins are **not** different content formats. They still ship `SKILL.md` playbooks. The difference is the packaging, install surface, and filtering.

## Core orchestration vs delivery surfaces

For Codex and Claude Code, start with [AAS Core](aas-core.md) when you want the agent to choose from catalog evidence. Core exposes read-only local MCP tools and keeps validation, planning, and approved changes in the CLI.

Once the desired stack is clear, plugins and direct installs are two supported delivery surfaces. They do not replace Core and Core is not another plugin bundle.

## Full library install vs plugin install

### Full library install

[Prepare a release checkout](getting-started.md#prepare-the-github-release-checkout) to inspect the full catalog. Review the files you need before copying skills into an agent directory.

Choose the full library when you want:

- the largest available catalog
- repo-only skills that are still being hardened for plugin distribution
- direct filesystem control over the installed tree

### Plugin install

Use the plugin marketplace, repo-local metadata, or portable package when you want a curated, installable distribution:

- **Claude Code** uses `.claude-plugin/marketplace.json` and `.claude-plugin/plugin.json`
- **Codex** uses `.agents/plugins/marketplace.json` and `plugins/agentic-awesome-skills/.codex-plugin/plugin.json`
- **Agent Plugins clients** load a specialized bundle's root `plugin.json` and discover its skills from the fixed `skills/` directory

Choose the plugin route when you want:

- marketplace-friendly installation
- a cleaner starter surface
- plugin-safe filtering by default
- domain-specific installs such as `AAS Web App Builder`, `AAS Security Engineer`, or `AAS Data Analytics & Business Intelligence`

## What `plugin-safe` means

Not every skill in the repository is immediately suitable for plugin publication.

`plugin-safe` means the published plugin excludes skills that still need hardening, portability cleanup, or explicit setup metadata. In practice, plugin-safe filtering avoids shipping skills that rely on:

- host-specific local paths
- undeclared manual setup
- assumptions that are acceptable in the full repository but too brittle for marketplace distribution

This is why the **full library** can be larger than the **plugin-safe** subset. That difference is expected and intentional.

The important rule is:

- the repository remains the source of truth for the complete library
- plugins publish the hardened subset that is ready for marketplace-style installation

## Root Plugin Vs Specialized Plugins

The repository now ships two plugin shapes.

### Root plugin

The root plugin is the broad installable distribution for each host:

- **Claude Code root plugin**: install the plugin-safe AAS library through the Claude marketplace entry
- **Codex root plugin**: expose the plugin-safe AAS library through the Codex plugin surface

Use the root plugin when you want the widest plugin-safe install without picking a specialty bundle. Treat it as an advanced breadth-first option, not the best default for most users.

### Specialized plugins

Specialized plugins are smaller, role-based or workflow-based distributions generated from the same repository. They are the recommended default when a user can name the job they want Claude Code, Codex, or another supported skills host to help with. Examples include:

- `AAS Web App Builder`
- `AAS Security Engineer`
- `AAS Data Analytics & Business Intelligence`
- `AAS Documents & Presentations`
- `AAS Agent & MCP Builder`

Use a specialized plugin when you want:

- a lighter starting point
- a team-specific plugin install
- a curated subset instead of the broad root plugin
- a plugin with a clear promise, such as building web apps, auditing security, maintaining OSS repos, automating documents, or creating growth content

## Portable Agent Plugins surface

The [Agent Plugins specification](https://agent-plugins.org/specification) defines a shared package floor for Agent Skills and MCP server configuration. A portable AAS bundle has this shape:

```text
plugins/agentic-bundle-<bundle-id>/
├── plugin.json
└── skills/
    └── <skill-id>/
        └── SKILL.md
```

The root `plugin.json` targets the canonical `1.0.0` schema. It deliberately does not copy the host-specific `skills` or `interface` fields used by Codex: Agent Plugins discovers components from fixed locations and its manifest schema is closed.

AAS generates this portable manifest only when every skill in the bundle is plugin-safe for both existing host targets and can be represented as a unique immediate child of `skills/`. Canonical qualified paths are flattened in the generated package without changing their instruction bodies; a basename collision fails the packaging gate. AAS-specific frontmatter such as provenance and risk is preserved as string values under the standard `metadata` field instead of leaking non-standard top-level keys. If any condition fails, the generator omits `plugin.json` instead of making a false portability claim. The per-bundle status in [Bundles](bundles.md) shows that result.

These packages are currently **skills-only**. They do not bundle AAS Core's MCP server, credentials, hooks, or a portable `mcp.json`. Installation and enablement remain client-owned parts of the ecosystem, so use the instructions for your [compatible client](https://agent-plugins.org/compatible-clients) and point it at the desired `plugins/agentic-bundle-*` directory.

`AAS Agent & MCP Builder` is the first public-directory flagship. Its version-controlled [submission dossier](../plugin-submissions/aas-agent-mcp-builder/) contains listing copy, public policy and support URLs, starter prompts, and reviewer-reproducible positive and negative evaluations. The dossier being ready does not mean the plugin is already public: OpenAI Platform review and the verified publisher's final publish action remain separate steps.

The broad Codex and Claude root plugins remain host-specific because their filtered skill sets are not identical. They intentionally do not have a root Agent Plugins manifest. Choose a portable specialized bundle when cross-client packaging matters.

## Claude Code plugin surface

Claude Code uses the repository's root `.claude-plugin` metadata.

Relevant files:

- `.claude-plugin/marketplace.json`
- `.claude-plugin/plugin.json`

Typical install flow:

```text
/plugin marketplace add sickn33/agentic-awesome-skills
/plugin install agentic-awesome-skills
```

Claude Code bundle plugins are also published through the same marketplace metadata, so you can install a focused bundle instead of the root plugin if you prefer.

## Which path should you choose?

Choose **AAS Core first** if:

- you want Codex or Claude to search the complete catalog and preserve its exact selection
- you want a reviewable `aas-stack.json` and preview plan before any change
- you want read-only MCP discovery separated from approval-gated CLI operations

Choose the **full library** if:

- you want the biggest catalog
- you are comfortable installing directly into skills directories
- you want repo-only skills that are not yet published as plugins

Choose the **root plugin** if:

- you want the broad installable plugin-safe distribution
- you prefer marketplace-style installation
- you are an advanced user who wants a broad plugin-safe catalog

Choose a **specialized plugin** if:

- you want a smaller role-based install
- you are onboarding a team around one domain
- you want plugin convenience without the breadth of the root plugin
- you want the plugin itself to communicate a clear job, audience, and workflow
- you want one package directory that compatible Agent Plugins clients can load without host-specific manifest fields

The hosted [specialized plugin landing page](https://aaskills.tech/plugins/) is the quickest way to compare the current AAS plugin packs.

## Related guides

- [AAS Core](aas-core.md)
- [Getting Started](getting-started.md)
- [FAQ](faq.md)
- [Claude Code skills](claude-code-skills.md)
- [Codex skills](codex-cli-skills.md)
- [Bundles](bundles.md)
- [Specialized Plugin Roadmap](specialized-plugin-roadmap.md)
- [Usage](usage.md)
- [AAS Agent & MCP Builder submission dossier](../plugin-submissions/aas-agent-mcp-builder/)

## Consolidated offer

Use the [plugin migration guide](plugin-migration.md) for replacements of overlapping historical packs. Retired IDs are activation lookup aliases, not duplicate marketplace plugins or automatic host migrations.
