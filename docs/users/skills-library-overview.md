# Agentic Awesome Skills library overview

Agentic Awesome Skills (AAS), formerly Antigravity Awesome Skills, organizes reusable instructions in `skills/<skill-id>/SKILL.md`. [Search the catalog](https://aaskills.tech/core/) for a task or [browse all skills by ID](https://aaskills.tech/directory/).

For counts by category and declared risk, see the [catalog research report](https://aaskills.tech/research/) and its [downloadable JSON data](https://aaskills.tech/research/catalog.json). The report describes a specific catalog snapshot. Check its version before comparing it with another release.

## How the library is organized

The catalog combines the folder path, metadata from `SKILL.md` and
[reviewed category assignments](../../data/category-overrides.json).
The category in the index can differ from a contributor's original label.

| Field | Purpose |
| --- | --- |
| `name` | Name declared by the skill. Use the catalog `id` for selection. |
| `description` | Short purpose and trigger summary shown in search surfaces |
| `category` | One primary outcome, counted once in the catalog |
| `technologies` | Optional list of programs, languages, platforms and frameworks the skill works with |
| `former_category` | Optional retired filter for saved searches, excluded from category counts |
| `tags` | Free-form keywords for search |
| `risk` | One of `none`, `safe`, `critical`, `offensive`, or `unknown` |
| `source` / `source_type` | Provenance of the skill content |
| `date_added` | Recorded addition date, when supplied |

Use the files from the same release when comparing catalog records.

- [`CATALOG.md`](../../CATALOG.md) — human-readable catalog grouped by category.
- `skills_index.json` — the legacy compatibility manifest (documented in [`discovery-manifest.md`](discovery-manifest.md)).
- [`data/catalog.json`](../../data/catalog.json) — structured records including tags and triggers.

## Capability areas

Start with the result you need. Add a technology only when it matters.
For example, FFmpeg is relevant to both video editing and audio mastering.
Use [the category and technology filters](aas-core.md#search-examples-for-ambiguous-requests)
to separate those tasks. A guide that works across tools may have no technology label.

| What you want to do | Where to start |
| --- | --- |
| Plan a feature, diagnose a regression or review a patch | [Choosing skills for development](choosing-agent-skills.md) |
| Check a landing page or design a signup experiment | [Marketing skills](marketing-skills.md) |
| Combine design, infrastructure, data or quality skills by role | [Starter bundles](bundles.md) |
| Follow a sequence across development, review and testing | [Workflows](workflows.md) |
| Understand the scope of a security-related skill | [Security skills](security-skills.md) |

## Risk labels

Read the declared risk as a guide to what you should inspect. A label cannot establish that the skill is safe in your environment.

| Risk | Meaning |
| --- | --- |
| `none` | No elevated risk declared |
| `safe` | Typically local or low-impact operations |
| `critical` | Privileged, destructive, or high-impact operations (code execution, deployments, pipelines) |
| `offensive` | Offensive security or penetration testing. Review scope and authorization first. |
| `unknown` | No clear classification available |

Check the [instructions and bundled files](security-and-antivirus.md) at the exact revision you plan to use.

Read [`SECURITY_GUARDRAILS.md`](../../docs/SECURITY_GUARDRAILS.md) and the [`security-guardrails`](../../docs/contributors/security-guardrails.md) contributor guide before invoking anything marked `critical` or `offensive`.

## How to find the right skill

1. **Search the full catalog** — with AAS Core running, use `search_skills`/`get_skill`; see the [usage guide](usage.md).
2. **Browse the generated catalog** — [`CATALOG.md`](../../CATALOG.md) groups skills by their primary outcome. In releases with technology filters, combine the outcome with one or more tools. For example, choose *Animation & motion* and *Blender* to find Blender animation guides.
3. **Use bundles as editorial shortlists** — see [bundles](bundles.md) for curated packs like the Web Wizard.
4. **Use the tool-specific guides** — [Claude Code](claude-code-skills.md), [Codex CLI](codex-cli-skills.md), [Cursor](cursor-skills.md), and [Gemini CLI](gemini-cli-skills.md) include starter picks.

## Distribution surfaces

- [Direct installation](getting-started.md#install-one-skill-from-github) copies the reviewed skills you select.
- [Plugins and packs](plugins.md) group skills for supported agents. A pack may include only a subset of the catalog.
- [Local AAS Core](aas-core.md) lets the agent inspect a complete catalog and return a selection for review. Installation happens separately.
- [AAS Core for Codex and ChatGPT](https://aaskills.tech/plugins/aas-core/) provides hosted search and comparison. Some entries expose only discovery information.

## Related pages

- [Usage guide](usage.md) — compose and use a skill stack.
- [AAS Core](aas-core.md) — agent-owned catalog search and selection.
- [Discovery manifest](discovery-manifest.md) — the machine-readable `skills_index.json` contract.
- [Bundles](bundles.md) — curated skill packs.
- [Security skills](security-skills.md) — guidance for security-relevant skills.
