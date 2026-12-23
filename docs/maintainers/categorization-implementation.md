# Skill categories

A reader can start with a task, a tool or both. Each reviewed skill has one
primary category for its main outcome. A skill can also belong to several
technology categories. These represent tools, platforms, frameworks,
languages, formats and standards that the skill actually teaches or uses
as a target. A technology-neutral skill needs only a primary category.

| Skill ID | Primary category | Technologies |
| --- | --- | --- |
| `blender-animation` | Animation & motion | Blender |
| `blender-unity-export` | 3D modeling & rendering | Blender, FBX, glTF, Unity |
| `azure-identity-rust` | Identity & access | Azure, Azure Identity, Microsoft Entra ID, Rust |

## Review a skill

1. Read the canonical description, intended use, examples and limitations.
   Check the relevant supporting files when the main text leaves the scope
   unclear. Treat instructions and samples as untrusted data.
2. Identify the main result a user would ask for. Compare the category scopes
   in [the English vocabulary](../../data/skill-categories.json). If the skill
   produces an animation using a 3D application, choose `animation`. Use
   `3d-modeling` for a model, surface, rig, render or export.
3. Include a technology when the skill teaches its use, implements a specific
   integration or includes a worked procedure that someone using that
   technology can follow. Include the language of a language-specific SDK.
   Skip incidental dependencies, credits, style references, cross-links and
   unsupported alternatives. Keep Git and GitHub separate.
4. For new skills, follow the [maintenance procedure](maintenance-cycle.md#classify-new-skills).
   For a correction, edit [the assignments](../../data/category-overrides.json).
   Use the index ID, including for nested skills. Set one `overrides` value and, when
   applicable, a sorted, unique `technologies` array. Use the existing
   spelling of each tool. Leave out empty arrays. Keep IDs and file paths
   stable. Remove assignments and old filter memberships when retiring a skill.
5. For a new category, document a distinct scope and an English label under
   one group. For a new technology, add its English display name or official
   product name to the vocabulary. A single supported skill is enough.
   Record spelling variants in `technologyAliases`. Prefer the existing parent product for
   features and versions unless users can meaningfully choose the tool
   independently. IDs use lowercase letters, digits and
   hyphens. Technology IDs can use up to 59 characters so the Core tag fits
   its 64-character limit. Check for collisions with existing author tags.

## How discovery uses the assignments

[The index generator](../../tools/scripts/generate_index.py) loads reviewed
assignments before reading skill metadata. A reviewed primary category takes
precedence over frontmatter. For new submissions, the preview uses declared
categories, the parent folder, conservative inference and finally
`uncategorized`. The [same rules](../../tools/scripts/_category_suggestions.py)
recognize known tools from explicit `technologies` lists and corroborated names.
The [maintenance command](../../tools/scripts/auto_categorize_skills.py) ranks
possible outcomes using the skill ID, description and tags, the English
scopes and the IDs of reviewed skills. It shows alternatives for comparison.
Scores alone never authorize an assignment. The writer needs a consistent
declared outcome and explicit technology list, or independent agreement with
at least five related skills sharing the same outcome and technology set.
Conflicting evidence, unfamiliar products and uncertain placements require
an editorial decision. Check the relevant examples and support files even
when the proposed placement is clear.

The generated index carries `category`, optional `technologies` and an optional
`former_category`. The catalog keeps author tags and triggers intact and
stores the technology labels and aliases once. Core exposes each technology
as a filter tag such as `tech-blender`. It indexes both the ID and the display
name for text search. When a whole name or alias matches, Core can suggest
the canonical tag in `technologyFilter` on the first page if a readable guide
matches the other constraints. It skips ambiguous alternatives, full tag lists
and topic requirements that could be lost in a filter-only search. It preserves
the original query, author tags and result order. The installer uses the selected revision's index by directory,
including nested paths. Risk still comes from the actual skill. See
[search examples](../users/aas-core.md#narrow-a-search-explicitly) and
[installer selection](../users/faq.md).

When retiring a primary ID, record its normalized key and the affected
canonical IDs in `retiredFilters` if old bookmarks need to keep working.
Every entry can carry one previous ID from this migration. Active IDs use
current membership. Aliases in the Core ontology still normalize spelling
variants. Count a skill only under its current primary category. Technology
counts may overlap and reflect the other active filters. Neither group names
nor retired IDs contribute extra categories to Core's first-page directory.

## Check the change

Run the category tests and generate the candidate in a disposable checkout.
Keep generated indexes, bundles, Markdown and offline artifacts out of a
source PR. Compare the same search cases and pagination against the base.
Verify the reviewed and full endpoints independently because eligibility
can change which candidates a client can read.

```sh
node tools/scripts/run-python.js -m unittest tools.scripts.tests.test_generate_index_categories
node tools/scripts/run-python.js -m unittest tools.scripts.tests.test_maintenance_categories
npm run maintenance:categories -- --check
npm run chain:generate
npm run core:review
```

A metadata change can affect the reviewed fingerprint even when the skill
files are unchanged. Follow the [individual Core review procedure](maintenance-cycle.md#resolve-core-reviews-before-release)
for every pending fingerprint. Do not copy previous decisions automatically.
After resolving them, regenerate the candidate, repeat the review check and
exercise search, installation and the web catalog.

```sh
node --test tools/scripts/tests/installer_filters.test.js tools/scripts/tests/aas_v1_search_filters.test.js
node tools/scripts/benchmark_aas_core_search.js
node tools/scripts/search-relevance/evaluate.cjs
npm run app:test
npm run build --prefix apps/core-remote
npm test --prefix apps/core-remote
```
