# ldraw-find-constructions-and-parts

## Search the knowledge base first

```sh
./ldraw-agent knowledge search 'sideways glazing attachment' --limit 5
./ldraw-agent knowledge show technic:service-platform
./ldraw-agent examples 'retained chain' --family flex
./ldraw-agent knowledge search 'spacecraft silhouette' --scope inspiration
```

- It searches current agent guidance (by heading) and registered example lessons with SQLite FTS5 BM25; it needs no library, renderer, network or credentials.
- Results give the source path, section/line, source hash, matched excerpt, scope and limitations. **Open that source before adapting it.** Rank is relevance, not geometry validation or export approval.
- Default scope: guidance, construction lessons and tutorials. Explicit scopes: `inspiration`, `diagnostic`, `research`, `archive`, `hold`; `all` is for auditing. Retired/held entries resolve by exact ID so their reason is visible; that does not authorize export. A changed registered model is held until its review is reconciled.
- Empty results stay empty: broaden the role deliberately or use raw discovery. Never fill a list from a weaker source.
- `examples` is the examples-only view; `--family` filters (families include `recipe`, `snot`, `submodel`, `vehicle`, `spaceship`, `aircraft`, `technic`, `mechanism`, `flex`, `reference`); `--details` selects detail packages. Family is a filter, not a technique to copy. `knowledge show FAMILY:KEY` resolves aliases.
- `--diversify source|none`: `source` (default for `--family spaceship`) interleaves the best match per source model first; `none` keeps relevance order.
- Retrieve a few role-specific lessons and compare interfaces, scale and limits. Adapt a lesson's principle; do not copy a whole example.

## Reviewed real-set submodels

```sh
./ldraw-agent examples --family submodel
./ldraw-agent examples --family submodel --details 'side studs'
./ldraw-agent knowledge show submodel:KEY
```

Each package README owns the lesson, scope, corrected descriptions and limits; its `GUIDE.md` explains what the parent supplies and where the database description is wrong. Search by the actual interface (side-stud skin, clip mounting, radial core, hinge, parent transform). Inspiration, held and diagnostic entries need deliberate selection and cannot bypass export checks.

## Raw discovery over real sets

When curated knowledge lacks a role, search parts, models or submodels. Whole models inform proportions; submodels reveal construction; parts supply shapes and interfaces. Raw results are not admitted examples.

```sh
./ldraw-agent discover index
./ldraw-agent discover search submodels 'rack steering' --construction all --engine fts --limit 5
./ldraw-agent discover search parts 'jet engine housing' --engine fts --limit 6
./ldraw-agent discover search models 'a passenger train with a locomotive and carriages' --engine fts \
  --limit 5 --report output/train-inspiration.json
./ldraw-agent discover search submodels 'street lamp' --engine fts --limit 5 --report output/lamps.json
./ldraw-agent discover parts output/lamps.json --limit 12
```

- `--engine jev` (semantic rerank, default) needs `bin/jev-rerank`, `data/ldraw-info.db` and a nonempty `TYPESAFE_API_KEY`. Only after explicit approval for this paid network probe and subsequent searches, verify it once (check the key without printing it):

  ```sh
  bin/jev-rerank --db "data/ldraw-info.db" \
    --table-field PARTS_DESCRIPTIONS_JEV.full_description \
    --query 'brick' --top 1 --candidates 1 --model jev-1.13.0 \
    --no-score-cache --timeout 10 --retries 0 --json
  ```

  Require a successful exit, a nonempty result and a positive `stats.api_calls`. If it fails, say why and continue with **explicit** `--engine fts` (there is no silent fallback); record that results are keyword/BM25 ranked.
- `--construction` picks the filter deliberately: `system` (default for raw discovery), `technic-structure` (static Technic supports), `mechanism` (includes partial assemblies such as a rack whose pinion is in the parent), `all`. Never infer a technique from the subject.
- Filters: `--min-parts`, `--max-parts`, `--max-technic-share` (default 0.5; `0` for none), `--parent-cap`, `--all-families`. `--pool 60` and `--candidates 500` (3000 broadens; 0 scores all) bound the search. Choose a bounded candidate count. For hard roles supply both `--yes` and `--no` criteria.

### Compare actual images and dimensions

AAS example updated 2027-01-01. Start with a fresh output directory. Use a submodel ID from the saved lamp search in place of the sample ID throughout, and review its real images before writing the decision.

```sh
./ldraw-agent discover catalog output/lamps.json --outdir output/lamp-references --jobs 2
./ldraw-agent discover show submodel-2bd03fab63ff8deee3a007d0
./ldraw-agent discover prepare submodel-2bd03fab63ff8deee3a007d0 \
  --outdir output/lamp-references --contacts all \
  --views home front back right left top bottom
```

Open the catalog's `index.html`. Images are framed independently in source-local orientation: compare listed dimensions and parent transforms, not apparent size. Each card holds `source.mpd` (dependency-closed, namespaced, attribution kept), `preview.mpd`, `extraction.json` (hash, renames, repairs), `card.json` (BOM, fittings, bounds, parent placements, diagnostics, contacts, review status) and `renders/`. `contacts none` is the catalog default; request `all` on a selected assembly before reuse.

### Reuse, adapt or study the technique

```sh
./ldraw-agent discover review submodel-2bd03fab63ff8deee3a007d0 \
  --catalog output/lamp-references --decision adapt --viewed-views home front right top \
  --note 'The globe and tall moulded post suit this pavement; reserve the post base and check its connection to the scene.'
./ldraw-agent discover example submodel-2bd03fab63ff8deee3a007d0 \
  --catalog output/lamp-references --output output/my-lamp-example \
  --title 'Globe street lamp' --scale minifigure \
  --lesson 'Use a dedicated post and globe to keep a narrow street fitting legible.' \
  --placement-notes 'Preserve source orientation and measure the exposed base; reserve the complete globe envelope above the pavement.'
./ldraw-agent discover recipe street-lantern --height 7 --colour 0 --accent 71 --output output/lamp.plan.json
```

- Decisions: `reuse`, `adapt`, `technique` or `reject`; list only the views you actually opened. Changed artifacts invalidate the review.
- `discover example` exports an editable plan (`assets` plus a positioning wrapper) for a reference with passing checks, matching BOM, a contact inspection and a reuse/adapt review. Its `source_origin` anchor is not a connector. It does not certify buildability.
- Wrong scale or invalid source: rebuild the technique with real parts and your own interfaces (`discover recipe` changes courses and palette, not part scale).
- In process notes, record the precedent, modules studied, what was copied or rebuilt, and what each contributes.

## Read real assemblies, not labels

- **Prefer the actual assembly over its label.** Expand the physical inventory and read the source before assigning roles: the W16's "V8" label, double-bevel gears on parallel axes and a cam-driven engine are counterexamples. Embedded DATs with numeric descriptions may be important gears.
- A whole shock DAT and a split rod/cylinder/spring have different physical boundaries: never count internal primitives as loose parts or silently change the BOM.
- **Keep selection, frame and occurrence identity together.** Record model hash, exact `FILE` section, occurrence paths, composed transforms and colours. Hierarchical paths from the source motion studies (ldraw-mecha), like `84/16`, are not Nova `--occurrence` indices: get current indices with `inspect`/`connectors` on the same selection. Extracting a section changes its frame; transform axes and anchors too.
- **A visible support may be an incomplete interface.** List fixed supports, moving members, inputs/outputs and omitted neighbours (a rack without its pinion, a gearbox without bearings). Coaxial proximity is not rigid coupling, torque transfer or retention.
- **Missing evidence is a reason to inspect.** A disconnected-looking drivetrain may be rounded rotations, embedded parts, shadow gaps or skipped contacts (the Mustang audit: 29 contacts raw vs 921 after a bounded correction). Record unresolved couplings rather than inventing connectors. Never silently normalize real scale/shear or introduce reflections.
- **Keep observation and qualification together:** what was measured, what the source checked, what was inferred, what changes in this model. Motion-study conventions (spring scaling, hub projection, prescribed timing, added gears) must not become Nova construction rules.

## Answer a specific part question

| Question | Method |
|---|---|
| known filename or literal description fragments | `search parts` (SQL over `PARTS_DESCRIPTIONS`) |
| filename family or text pattern | `rg` over the exported TSV snapshot |
| keywords with lexical ranking | `discover search parts --engine fts` |
| purpose, appearance, semantic relevance | `discover search parts --engine jev`, or `bin/jev-rerank` |
| minifigure parts or accessories | `catalog parts --category minifig` or a subgroup |
| dimensions and local extents | `dimensions PART...`; size filters on `search parts` |
| attachment details of an identified part | `part`, `connectors`, `snap`, renders |
| how to build a structure | guides, `knowledge`, examples and recipes |

```sh
./ldraw-agent search parts 3023 --field part --match exact
./ldraw-agent search parts 'brick 2 x 4' --limit 8
./ldraw-agent search parts 'Minifig Shield%' --field description --match like --limit 8
./ldraw-agent search parts 'slope' --dimensions --min-size 20 8 20 --max-size 80 48 80 --limit 8
./ldraw-agent dimensions 3001.dat 3023 3659
./ldraw-agent export-parts-descriptions
rg -i -m 20 -- 'minifig.*(shield|helmet)' data/parts-descriptions-full.tsv
./ldraw-agent discover search parts 'a heraldic shield for a castle' --engine fts --limit 6
./ldraw-agent catalog parts 'shield' --category minifig --limit 8
./ldraw-agent part-board 4079 3829c01 3039p34 30150 --outdir output/fittings
```

- `search parts`: `--field part|description|both` (default both); `--match terms` (default: every literal term), `exact` (whole field, with or without `.dat`), `like` (SQLite `%` and `_`). Exact filenames rank first. `--offset`, `--limit` paginate. No installed-library check.
- Dimensions are DB bounding boxes and category estimates in local-axis LDU: they include studs and decoration and are not body heights or connection planes.
- The TSV export (`data/parts-descriptions-full.tsv`, Git-ignored) is a snapshot; `--force` refreshes it after the DB changes. Never dump it into context.
- Categories are fallible hints (`catalog categories`; prefixes include subgroups). `catalog parts --measure` and `technic catalog --connectors` inspect installed geometry explicitly.
- Read-only SQL is fine for supplemental tables, bounded: `sqlite3 -readonly -header -column data/ldraw-info.db "SELECT alias, keywords FROM PART_KEYWORDS WHERE keywords LIKE '%Castle%' LIMIT 8;"`. `COLORS` lists codes, not manufactured availability; the BrickLink/Rebrickable tables are empty.
- A high score, category or cached dimension does not establish fit, strength or availability. Then return to the construction and review workflow: render the exact filenames and inspect with `part`.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/guides/find-references.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/references/docs-agent-guides-find-references.md)
- [docs/agent/guides/part-information.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/references/docs-agent-guides-part-information.md)
- [examples/submodel-atlas/README.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/references/examples-submodel-atlas-README.md)
