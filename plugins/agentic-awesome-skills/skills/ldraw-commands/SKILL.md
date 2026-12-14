---
name: "ldraw-commands"
description: "Choose an LDraw Nova command to find parts, inspect colors, build, validate or finalize a model."
risk: "critical"
source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/commands/SKILL.md"
source_repo: "anteloc/ldraw-nova"
source_type: "community"
date_added: "2026-12-13"
license: "AGPL-3.0"
license_source: "https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/LICENSE"
---

# Command reference

## When to Use

Every ./ldraw-agent command with its options, generated from the argument parser: core commands (flex, review, examples, knowledge, technic, vehicle, doctor, search, dimensions, part, colours, finalize, build, validate, render) and specialist commands (discover, spaceship, manual, mechanism, catalog, design, part-board, index, spec, sections, study, extract, matrix, profiles, inspect, bom, compare-bom, snap, connectors, cad-check, glb). Use when looking up a command's exact flags or global options such as --library and --shadow.

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/commands/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/anteloc/ldraw-nova/tree/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/commands). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. The CLI and parts library are separate. Check model and part licenses before distribution.

Every `./ldraw-agent` command and its options, generated from the argument parser. `./ldraw-agent COMMAND --help` prints the same text; output contracts, artifacts and exit codes are in [cli-contracts](https://github.com/anteloc/ldraw-nova/blob/4070dfeab438a75719a9777b49be52a38c654f2b/.agents/skills/ldraw-nova/reference/cli-contracts/SKILL.md). This summary lists the options that matter most; the verbatim copy below has every flag.

**Global options go before the command:** `--library` (parts library root; default `LDRAW_DIR`, then `LDRAWDIR`, then `data/ldraw`), `--shadow` (LDCad directory/zip/csl; repeatable; replaces `LDRAW_SHADOW` or `./data/offLibShadow`), `--no-shadow`.

## Shared options

Many commands that read a model accept the same selection and geometry options:

| Option | Default | Meaning |
|---|---|---|
| `--section NAME` | — | only this FILE block and its dependency closure; indices become section-local |
| `--colour CODE` | — | explicit inherited colour for a selected subassembly (needs `--section` on `review`) |
| `--detail {summary,full}` | summary (`inspect`: full) | report detail |
| `--contacts {auto,all,none}` | auto | auto computes contacts for at most 500 physical placements |
| `--limit N` | 200 | instance/contact/pair/component rows shown (does not limit checks) |
| `--offset N` | — | first physical occurrence to display |
| `--max-instances N` | 100000 | physical expansion budget |
| `--full` | — | print the complete report instead of the summary |
| `--quiet` | — | one line: verdict, counts, first error |
| `--report FILE` | — | save the complete JSON report |
| `--timeout S` | 90 | per external command |

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Core commands · Specialist commands · Source docs
