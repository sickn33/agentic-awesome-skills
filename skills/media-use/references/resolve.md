> AAS modification (2026-11-01): offline audio is replaced by original CC0 procedural cues.

# Resolving assets with the HyperFrames CLI

The standalone `scripts/resolve.mjs` wrapper delegates to a reviewed version
of an external CLI. Run only inside an isolated, approved working copy. Give
the process a private home containing only the approved project's cache.
Before even listing candidates, confirm access to that cache. Prompt text,
private client files, brand marks and recordings may be exposed by a listing.
Do not paste listings into reports or send them to a provider.

```bash
node "<SKILL_DIR>/scripts/resolve.mjs" --type grade --intent "warm daylight" --project . --local-only --json
```

Check the installed version's options and every result's path, actual bytes,
provenance, license and creative fit. Review low-confidence matches before
using them. A matching filename, entity or hash alone does not establish
the right to use an asset. Treat SVG and catalog metadata as untrusted.

## Types

- `bgm`, `sfx` and `voice` cover audio. The standalone
  [audio engine](audio.md) has its own 19 procedural effects and opt-in
  Openverse retrieval. Its licenses and defaults differ from the external CLI.
- `image`, `icon`, `logo` and `video` can involve search or generation.
  A HeyGen avatar needs an approved look ID. Check rights, consent, budget,
  destination and audience disclosure first.
- `grade` and `lut` cover grading parameters and color lookup tables.
  Choose reviewed local inputs before considering a network lookup.

## Flags

| Flag            | Description                                                                          |
| --------------- | ------------------------------------------------------------------------------------ |
| `--type, -t`    | Media type: bgm, sfx, image, icon, logo, voice, video, grade, lut                           |
| `--intent, -i`  | What you need (natural language)                                                     |
| `--entity, -e`  | Entity name for cache matching (optional)                                            |
| `--project, -p` | Current approved project (.)                                                       |
| `--candidates`  | List reusable assets (project + global cache) for `--type`; no download, no mutation |
| `--reuse <sha>` | Import a specific global-cache asset (by content sha/prefix, from `--candidates`)    |
| `--from`        | Freeze a reviewed local file within this project                                    |
| `--for`         | Analyze a local image/video and add measured adjust suggestions (`grade` only)       |
| `--local-only`  | Restrict the provider search to local routes. Isolate network separately                            |
| `--provider`    | Force one generator (e.g. `codex`, `mflux`, `kokoro`, `heygen`)                      |
| `--adopt`       | Bulk-import existing assets/ into manifest                                           |
| `--doctor`      | Check local CLI dependencies; no manifest changes                                    |
| `--stats`       | Print local usage stats from `.media/` and `~/.media`; no manifest changes           |
| `--days N`      | Limit `--stats` to timestamped records/misses from the last N days                   |
| `--json`        | Output JSON instead of one-line result                                               |

## Reuse before you resolve

Check existing project files first. The CLI can search the manifest by
normalized prompt or entity, adopt a filename match and inspect the global
cache. It may return a weak match. `--provider` and some explicit variants
skip normal reuse and can start a fresh operation. Without an explicit
provider the wrapper adds `--local-only`. A direct CLI call may use several
providers. Never rely on credential availability to choose a recipient.

With explicit cache permission, `--candidates` can help identify an asset.
Check its entire content hash and origin before `--reuse`. For a new asset
confirm the exact provider, cost, data and retention before sending a query.
If the request cannot be restricted, stop. A global cache may be populated
on any resolve. Verify any writes to `.media/` and `~/.media/`.

## Adopt existing projects

`--adopt` is a bulk write. Inspect every candidate, including links, before
explicit approval. The CLI may probe media, create or change a manifest,
copy assets and regenerate its index. The wrapper accepts local paths with
`--from` and `--for`. Use the dedicated bundled `recipe.mjs` for recipes.

## Reading the inventory

After resolve or adopt, read `.media/index.md` for the full inventory:

```
# .media · 4 assets

id         type   dur   dims       path                          description
bgm_001    bgm    25s   -          .media/audio/bgm/bgm_001.mp3  upbeat tech launch
sfx_001    sfx    0.6s  -          .media/audio/sfx/sfx_001.mp3  whoosh
image_001  image  -     1920×1080  .media/images/image_001.jpg   gradient tech background
icon_001   icon   -     200×200    .media/images/icon_001.png    rocket
```
