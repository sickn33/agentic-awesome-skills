---
name: "ldraw-find-constructions-and-parts"
description: "Research before and during planning: find construction lessons with knowledge search and knowledge show, browse reviewed real-set examples (examples --family, --details), inspect a reference's evidence and adapt its principle."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Find constructions and parts

## When to Use

Research before and during planning: find construction lessons with knowledge search and knowledge show, browse reviewed real-set examples (examples --family, --details), inspect a reference's evidence and adapt its principle, and answer specific part questions (search parts, part CODE, dimensions, SQL, regex, lexical and semantic ranking, categories) without reading library .dat files. Use when choosing how to build a role in the brief, looking up a part number or its studs, sockets and size, or checking whether a part exists.

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use local knowledge search or explicitly choose `--engine fts` for discovery. The default Jev engine may send queries off-device and incur charges. Use it only with approval for the data and budget. Never print the API key.

Find how to build a role before choosing pieces: search the local knowledge base, compare a few lessons, fall back to raw discovery over real sets when curated knowledge lacks the role, and answer specific part questions (a filename, variant, substitute, dimension or interface) with the database tools. **Construction knowledge comes first**: never assemble a design piece by piece from part searches, and **never read, search or parse library `.dat` files** (`data/ldraw/parts/`, `data/ldraw/p/`).

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Search the knowledge base first · Reviewed real-set submodels · Raw discovery over real sets
