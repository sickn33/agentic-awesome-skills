---
name: "ldraw-commands"
description: "Choose an LDraw Nova command to find parts, inspect colors, build, validate or finalize a model."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/commands/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/LICENSE"
---

# Command reference

## When to Use

Every ./ldraw-agent command with its options, generated from the argument parser: core commands (flex, review, examples, knowledge, technic, vehicle, doctor, search, dimensions, part, colours, finalize, build, validate, render) and specialist commands (discover, spaceship, manual, mechanism, catalog, design, part-board, index, spec, sections, study, extract, matrix, profiles, inspect, bom, compare-bom, snap, connectors, cad-check, glb). Use when looking up a command's exact flags or global options such as --library and --shadow.

## Limitations

Adapted 2026-12-31 and edited 2027-01-01 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/commands/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/commands). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Use local knowledge search or explicitly choose `--engine fts` for discovery. The default Jev engine may send queries off-device and incur charges. Use it only with approval for the data and budget. Never print the API key.

Use a new output path or a working copy. Confirm the exact target before replacing a file, recomputing a bundle or finalizing in place.

A compact table of every command, generated from the argument parser (`scripts/cli_reference.py`). `./ldraw-agent COMMAND --help` prints the same text; the verbatim copy below lists every flag. Output files, exit codes and side effects are in [cli-contracts](https://github.com/anteloc/ldraw-nova/blob/379be7a4c7b0954a4bc87ac8690ba92dd770630e/.agents/skills/ldraw-nova/reference/cli-contracts/SKILL.md).

**Global options go before the command:** `--library` (LDraw library root; default `LDRAW_DIR`, then `LDRAWDIR`, then `data/ldraw`), `--shadow` (LDCad directory/zip/csl, repeatable; replaces `LDRAW_SHADOW` or `./data/offLibShadow`), `--no-shadow`.

## Examples

```bash
./ldraw-agent --library data/ldraw discover search parts "curved slope" --engine fts --limit 20
./ldraw-agent validate model.mpd --report out/validate.json
```

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Shared options · Core commands · Specialist commands
