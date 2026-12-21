---
name: btai
description: "Install and run tested one-shot CLI tools for document and data chores through the btai command. Use when the agent must create or convert files and you want a tool that was tested before it shipped."
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-14"
author: Bernardtai
tags: [cli, documents, file-conversion, workflows, verification]
license: Apache-2.0
license_source: "LICENSE"
---

# btai — tested one-shot tools for your agent

## Overview

btai gives an agent a shelf of small, tested command-line tools for document and data chores: create or convert .docx, .pptx, .pdf, .csv, Excel, Markdown and images, extract markdown tables, inspect archives, and similar file work. Unlike "just write a script" guidance, every workflow in the catalog publishes an explicit `can` / `cannot` scope, and the CLI fetches the exact published bytes, verifies their sha256, runs the tool in a temporary folder, prints where the output landed, and cleans up. Public catalog: no account, no API key. It is not a token saver — when the model can do the whole task in one shot without files, skip btai.

## When to Use

- The user asks for a concrete file artifact: "make me a .docx from this markdown", "convert this CSV to Excel", "extract the tables from this PDF".
- The agent would otherwise improvise a one-off script for a well-defined file chore and you prefer a tool whose behavior is documented and tested before shipping.
- When a related skill already covers the task offline (for example a local document-template skill with the exact house style), the specialized skill is more appropriate; btai is for generic, rules-heavy conversions.

## Prerequisites

Obtain explicit permission before installing the CLI, fetching code or executing a workflow. Inspect its source, dependencies and output paths first. A checksum cannot prove safety. If inspection is unavailable, stop at discovery. Use an isolated environment without credentials and never overwrite an existing output without approval.

- Python 3.12+. Install the CLI once: `uv tool install btai` (pipx also works; `uv` is required for workflows that declare dependencies).
- Network access is needed for `btai refresh` and the first fetch of each workflow (public signed catalog over HTTPS, no credentials, no account, no API key).
- Workflows run with your own user permissions inside a temporary folder. Reading a workflow's description (its `can` / `cannot` fields) before running it is recommended. No setup beyond the CLI install; nothing sends your documents anywhere.

## How It Works

### 1. Establish the inputs

Identify the input file and the desired output format. If the input file does not exist, ask for it — do not guess a path. If the catalog cache is stale (older than a day), run `btai refresh` first.

### 2. Perform the task

```bash
btai find "word document"    # token search over id/can/cannot; Chinese synonyms work
btai run <workflow_id> --input <your-file>
```

`btai run` does the whole job: fetch, sha256 check, extract to a temporary folder, run, report the output location, delete the temp folder. `--output` controls the destination: a path with an extension is a file, without one it is a folder; omit it and results land in `out/<workflow_id>/result.<ext>`. Pass workflow-specific parameters with `--params params.json` using the exact names documented in the workflow's `INSTRUCTION.md` — never invent parameter names. Use `--dry-run` to print the command without running it.

### 3. Verify the result

The exit code is the tool's exit code. Confirm the reported output file exists and is non-empty before telling the user it worked; if the tool rejects the input, report a redacted error summary instead of retrying blindly.

## Examples

```text
User request: "Turn this Markdown into a Word document."
Inputs: notes.md
Expected result: btai find locates a docx workflow; btai run <workflow_id> --input notes.md
exits 0 and prints an output path such as out/<workflow_id>/result.docx that opens as a .docx.
(Illustrative output; run the command to observe the real result.)
```

## Limitations

- Only chores covered by catalog workflows can run; `btai find` returning nothing means the task is out of scope, not a bug.
- Parameter names are per-workflow and documented inside each workflow's `INSTRUCTION.md`; guessing them fails.
- The catalog cache has a 24h TTL; a stale cache can miss newly published workflows until `btai refresh`.
- Early stage: not every workflow passes on a clean first run yet.

## Safety and side effects

Reads the public catalog over HTTPS with no credentials and stores workflow zips in `~/.cache/btai/launcher`. Runs each workflow in a temporary folder with your user permissions and writes outputs to the directory you choose (default `out/`); `--keep` preserves the temp folder. No data leaves the machine except the catalog queries. If a run fails in a way the docs did not predict, send at most one report via `btai feedback --yes` (default is preview only); skip it when everything passed and never poll. Keep secrets out of inputs you would not hand to a local tool.

---

Public source of the catalog: https://github.com/bernardtai/btai.work (Apache-2.0)
