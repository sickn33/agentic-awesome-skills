# Stable Skills Manifest v1 for Custom Integrations

This page documents the legacy-compatible `skills_index.json` contract used by custom host integrations and lazy loaders.

For Codex and Claude Code, use [AAS Core](aas-core.md) instead of wiring a host directly to this repository manifest. Core exposes every skill in a verified local catalog through bounded, read-only MCP tools for search, inspection, and agent-owned composition. The raw manifest remains useful for integrations that do not have an AAS Core host adapter.

## Manifest contract (v1)

- **Canonical file:** `skills_index.json` at repository root.
- **Mirror file:** `data/skills_index.json` must be an exact compatibility mirror of `skills_index.json`.
- **Format:** JSON array, one object per skill.
- **Schema:** [`schemas/skills-index.v1.schema.json`](../../schemas/skills-index.v1.schema.json)

## Required fields

Each manifest entry includes:

- `id` – skill identifier (same as `@skill-id`).
- `path` – relative skill folder, e.g. `skills/brainstorming`.
- `category` – primary category ID for the outcome of the skill.
- `name` – display name.
- `description` – short purpose/trigger summary.
- `risk` – one of repo risk labels.
- `source` – source of authority/trust metadata.
- `date_added` – ISO date string or `null`.

Additional fields are allowed, and `plugin` metadata is optional.

## Optional category filters

On catalogs with technology filters, `technologies` lists the programs,
platforms, frameworks, languages or formats the skill targets. Treat an absent
list as empty. Use the [English vocabulary](../../data/skill-categories.json)
from the same revision for display labels. For a saved category search, match
either `category` or `former_category` if present. Group and count entries by
`category` only. A retired filter preserves its previous membership.

To find animation guides for Blender, match `category` to `animation` and
look for `blender` in `technologies`. In [Core](aas-core.md#narrow-a-search-explicitly)
the equivalent filter uses `categories: ["animation"]` and `tags: ["tech-blender"]`.

## Recommended host behavior

Stable integrations must not load every skill instruction file up front.

- Read the manifest (`skills_index.json`).
- Resolve only the requested `@skill-id` values from the conversation.
- For each resolved skill, read that one `SKILL.md` lazily.
- Enforce a per-turn maximum so user prompts stay below context limits.
- Validate each resolved path stays under your configured `SKILLS_ROOT`.

This is the main prevention for context truncation and trajectory conversion errors in custom multi-skill hosts. It is not the AAS Core catalog or stack lifecycle contract.

## Why the `data/` mirror exists

`data/skills_index.json` remains for downstream compatibility where clients still read from the `data/` subtree. The stable contract is that both files contain the same payload.

## Quick structure example

```json
{
  "id": "example-animation",
  "path": "skills/example-animation",
  "category": "animation",
  "technologies": ["blender"],
  "name": "example-animation",
  "description": "Plan a walk cycle in Blender.",
  "risk": "none",
  "source": "self",
  "date_added": "2026-02-27"
}
```

## Related docs

- [`docs/users/aas-core.md`](aas-core.md)
- [`docs/integrations/jetski-cortex.md`](../integrations/jetski-cortex.md)
- [`docs/integrations/jetski-gemini-loader/README.md`](../integrations/jetski-gemini-loader/README.md)
- [`docs/users/windows-truncation-recovery.md`](windows-truncation-recovery.md)
