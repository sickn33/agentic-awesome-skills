# ldraw-cli-contracts

## Automation contract

- Reports are JSON. Exit **0**: the selected command/checks completed successfully. **1**: validation or coverage failed (or warnings under `--strict`). **2**: bad input, dependency, I/O, conversion, budget or execution failure.
- Read `diagnostics`, `complete`, truncation flags and `physical_validity`, not just the exit code. `study` is informational (read `source_checks_passed`); `extract` can write a failing review artifact with exit 1; empty search results are a successful empty query.
- `--report` writes a report in addition to stdout. Never pipe in a way that loses the first command's exit status; quote paths with spaces.

## Setup and library resolution

- `./setup.sh` installs project-local uv, jev-rerank, ldraw-xray, ldraw-annotator, lsynth-nova, ldraw-mujoco, bun and mpd2glb; downloads `complete.zip` into `data/ldraw`; syncs `.venv`; builds a parts index; checks the committed specification text. `doctor.synthesis` reports LSynth. LeoCAD is your own prerequisite.
- Global `--library` and repeatable `--shadow` go **before** the command. Parts resolve from `--library`, `LDRAW_DIR`, `LDRAWDIR`, then `data/ldraw` (empty variables count as unset). Reference models and descriptions always come from `data/models-annotated/` and `data/ldraw-info.db` in this repository.
- `data/offLibShadow/` loads automatically; `LDRAW_SHADOW` overrides it; `--shadow` replaces defaults; `--no-shadow` disables them. `.cache/` can be deleted and rebuilt. Normal commands never download libraries or mutate the database.

## Build from a plan

```sh
./ldraw-agent build output/my-model.plan.json
./ldraw-agent build output/my-model.plan.json --output output/custom.mpd --report output/my-model.build.json
```

- Without `--output`, `NAME.plan.json` or `NAME.json` builds to `NAME.mpd` beside the plan. It writes atomically and only with no errors; `--force` replaces an existing output after successful checks.
- A failed build keeps the previous MPD and writes `NAME.draft.mpd` when the plan produced a model.
- Stdout is a few kilobytes: `checks_passed`, errors with placement paths (and `separation`, `gap` or schema `pointer` + `example`), warnings grouped by code, geometry counts including appearance checks, and `next`. `--report` saves the full report including the per-placement `source_map` and connector `seats`.

## Review a model

```sh
./ldraw-agent review output/my-model.plan.json
./ldraw-agent review output/my-model.plan.json --draft
./ldraw-agent review output/my-model.plan.json --no-render --outdir output/my-model-checks
./ldraw-agent review output/my-model.mpd --section my-floor.ldr --colour 19 --outdir output/floor-review
./ldraw-agent review output/ai-my-model.mpd --final
```

`review` accepts a plan (built in memory with the same builder and checks as `build`) or an existing `.mpd`/`.ldr` (copied before validation). It checks and renders the same frozen bytes and never modifies the input. Default output: `NAME-review/` beside the input (`PLAN-SECTION-review/` with `--section`; `final-review/` with `--final`).

| Artifact | Contents |
|---|---|
| `review.json` | stage outcomes, diagnostics, physical count, source/model/artifact hashes, the `inputs` fingerprint used for reuse |
| `model.mpd` | exact assembly reviewed; written only after source, geometry and declared checks pass |
| `mujoco/interference.json` or `mujoco/check.json` | exact-surface clash report, or full interference, support and hold report |
| `draft.mpd` | with `--draft` only: the failing model the previews show |
| `connectivity.json` | placements outside the main group, used for `assembly.became_floating` next time |
| `validation.json` | assembly/geometry diagnostics; declared flex and structure checks; coverage and truncation |
| `flex/`, `structure/`, `sources/` | frozen constraints, generated assets/manifests, structural contracts, declaring JSON sources |
| `bom.json`, `bom-comparison.json` | Python parts list and the exact Python/LeoCAD comparison |
| `previews/` | requested PNG views and `leocad-bom.csv` |

- **Reuse:** the same inputs (source and dependency hashes, options, toolkit, library) return the existing manifest with `reused: true`; `--force` recomputes; changed inputs replace a verified bundle. **Extra files or edited artifacts stop the review**: use another directory. Plans with inline flex routes always recompute. A rerun replaces the bundle as a unit.
- Validation, rendering or comparison failures publish the available reports and exit nonzero; failed validation publishes no model. Preflight failures leave an existing bundle unchanged.
- **MuJoCo:** ordinary reviews run `ldraw-mujoco interference`; `--mujoco` runs a fresh full check (interference, support, hold) and a diagnostic xray board if physics reports movement; `--final` needs finalized whole-model bytes, connector shadows, a fresh full check and seven views with BOM agreement, and reports `final_review_passed`. A reported defect exits 1; tool or malformed-report errors exit 2; a failed board is recorded separately from the failed hold.
- Exit 0 means the **selected automatic checks** passed, 1 that validation or the BOM comparison failed, 2 an input, dependency or execution failure; `--no-render` can return 0 with rendering skipped. Every review reports visual inspection as required and `physical_validity: not_proven`. Section `structure` contracts run automatically, even with `--contacts none`; existing MPDs and old plans still need `technic check --contract` (and `vehicle check` when relevant).
- These are internal artifacts, not deliverables: deliver `ai-NAME.mpd`, timing metrics and visual evidence ([review-and-deliver](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/review-and-deliver/SKILL.md)).

## Individual checks and exports

```sh
./ldraw-agent validate output/my-model.mpd --geometry --report output/my-model.validation.json
./ldraw-agent inspect output/my-model.mpd --report output/my-model.inspection.json
./ldraw-agent bom output/my-model.mpd --report output/my-model.bom.json
./ldraw-agent snap output/my-model.mpd --moving 1 --fixed 0 --limit 5
./ldraw-agent render output/my-model.mpd --outdir output/my-model-review
./check-model.sh output/my-model.mpd
```

- `validate` defaults to the `assembly` profile; `--profile syntax` permits general transforms and type 2–5 geometry for existing sources. `inspect` uses syntax profile so it can read legacy nonrigid transforms; **the final generated model must pass the assembly profile**. `--strict` makes warnings fail without expanding coverage.
- `render`, `cad-check`, `validate`, `inspect`, `bom`, `compare-bom`, `connectors` and `snap` accept `--section NAME` and `--colour CODE`; a selected section has its own occurrence indices (pass the same selection to `snap`). `compare-bom FILE --csv leocad-bom.csv` returns 1 on any reference/colour/quantity difference.
- `render` saves `home.png`, `top.png`, `front.png` and `leocad-bom.csv` (`--views` any of `home front back left right top bottom`), via temporary files so stale images never count. Embedded DAT geometry is handled through a temporary library. Producing a PNG is not visual review.
- `check-model.sh` runs Python syntax/reference checks and a LeoCAD snapshot/BOM import test, returning one JSON object.
- GLB only on request: `./prepare-glb.sh --file output/my-model.mpd output/my-model.glb` (derived export; the MPD stays authoritative).

## Study and extract complex references

- `study FILE` inventories hierarchy, physical counts, reuse/reachability and source diagnostics (summary rows default 30; `--detail full` adds section metadata and BOM). Exit 0 even if `source_checks_passed` is false.
- `extract FILE --section NAME --namespace UNIQUE --output OUT.mpd` copies only a dependency closure, namespaces every embedded reference, keeps raw geometry and author/licence headers, and writes an adjacent attribution/change manifest. Read the returned `root`. Exit 1 on syntax errors (it still writes the review copy). Existing output needs `--force`; overwriting the source is prohibited. `--repair-bfc-comments` and `--normalize-rotations` record every change.

## Construction manuals and mechanism studies

```sh
./ldraw-agent manual prepare FILE --section NAME --outdir output/study --views home top --notes NOTES.json
./ldraw-agent manual review output/study --images IMAGE ... --note 'What was inspected and learned'
./ldraw-agent manual export output/study --outdir output/my-example
./ldraw-agent mechanism prepare "data/models-annotated/42042-1_Tower-Crane.mpd" \
  --section '42042 - spoolwormgear.ldr' --outdir output/worm-study \
  --views home top --normalize-rotations --repair-bfc-comments
./ldraw-agent mechanism export worm-drive --outdir output/my-winch
./ldraw-agent build output/my-winch/scene.plan.json --contacts none --output output/my-winch/my-winch.mpd
```

- `prepare` creates source, provenance, source/geometry checks, per-section build pages (LeoCAD step export with highlighted additions and a stable camera), per-step parts, parent context, notes and a placement plan. `manual` uses construction notes (lesson, construction, interfaces, parent_context, reuse_notes); `mechanism` uses `--operation` notes (function, fixed, moving, input, output, parent_context, reuse_notes). `--overview` renders completed-model views; `--no-render` leaves evidence pending.
- `review DIRECTORY --images ... --note ...` records only pages actually opened, binding artifacts by hash. `export` copies a current reviewed study with passing source checks and matching BOM; it does not certify motion. Changed artifacts invalidate the review.

## Discovery and inspection

- Technic: `technic list`, `technic parts 2780`, `technic plan frame-tower --levels 2 --output output/tower.plan.json`; generated contracts bind to the model revision; `technic check` exits 1 on failed checks, 2 on invalid input.
- Vehicles: `vehicle plan` writes an editable plan plus a sibling `.brief.json` (`--force` to replace either); `vehicle check` profiles `road|motorcycle|watercraft|aircraft`; aircraft and watercraft report interfaces `not_checked` unless an exact `--recipe` (`courier-jet`, `harbour-launch`, `touring-motorcycle`) is requested.
- Spaceships: `spaceship list`/`details` return eight interleaved lessons by default; `brief` defines intent; `export SELECTED_KEY` keeps scope and evidence gates. None initializes the parts library.
- Parts: `search parts` queries `PARTS_DESCRIPTIONS` read-only without loading the library; missing DBs or indexes produce errors, never library scans. `part` accepts codes with or without `.dat`; if `complete` is false, fix the missing dependency before trusting its geometry. `doctor` checks setup; `index` refreshes the library index. Models/submodels: `search models 'wheel OR steering'` uses SQLite FTS5 syntax (`"exact phrase"`, `hing*`); `sections FILE [--section NAME]` returns original line numbers.
- Jev: check availability first (see [find-constructions-and-parts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/find-constructions-and-parts/SKILL.md)); on failure, use `--engine fts` explicitly (no silent switch). Standalone `bin/jev-rerank --db data/ldraw-info.db --table-field parts_descriptions.description --top 10 --query '...' --show --json`: describe **one** part per query; read `source.key.part` (exact reference), `text`, `score` (0–1, sorted), `exhaustive`/`stats`. A high score is not fit or availability.
- Categories and design: `catalog` reads category files as static metadata (missing/legacy entries hidden unless `--include-unavailable`; `--measure` measures; `--max-size` is a cached hint). Plans accept `@category.Symbol` and `@colours.Name`. `design details` writes an ordinary plan (`--force` to replace). `part-board` renders 1–12 candidates with `index.html` and `board.json`, each framed independently.

## Knowledge retrieval and registration

- `knowledge search` uses SQLite FTS5 BM25 over current guidance headings and registered lessons; no library, network or credentials. Default scope: guidance, construction lessons, tutorials; explicit: `inspiration`, `diagnostic`, `research`, `archive`, `hold`; `all` for audits. `--diversify source|none` (source by default for `--family spaceship`).
- A package README owns one fenced `ldraw-knowledge` JSON list. Each entry has a stable `id`, `title`, `scope`, `lesson`, qualified `aliases`, `families`; `kind`, `subjects`, `techniques` are independent dimensions; paths (`model`, `plan`, `manual`, `visual_review`, `generator`) are repository-relative; `model_sha256` binds the reviewed model; `limits` (and the `visual_review` file where there is one) record missing parent interfaces and check coverage.
- One entry per distinct construction (colour variants share it). A changed registered model is held until its review is reconciled; search never refreshes hashes or clears a hold. The index is rebuilt from README registrations and guidance on each query.

## Source docs

Additional documentation in the pinned upstream tree:

- [docs/agent/reference/cli.md](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/cli-contracts/references/docs-agent-reference-cli.md)
