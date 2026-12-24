---
name: vexor
description: "Locate code or documentation by intent with an existing Vexor CLI and verify candidate files against the repository."
risk: safe
source: "https://github.com/scarletkc/vexor"
date_added: "2026-02-27"
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/87b76a6084fa1f194041f2bf931451a248c8a662/LICENSE-CONTENT"
license_attribution: "Original AAS prose in the revised guide, PR #2843. Earlier material, software and supporting files are outside this declaration."
---

# Vexor

## When to Use

Locate code or documentation by intent with an existing Vexor CLI and verify candidate files against the repository.

## Workflow

1. Check that the CLI is installed and inspect its help. Before semantic indexing or querying, inspect the effective configuration with `vexor config --show` privately. Establish whether the backend sends source or queries off-machine and whether that is authorized.
2. Scope search to the relevant project directory. For an authorized semantic backend, a query such as `vexor "where user settings are loaded" --path ./src --top 5` returns candidates for inspection.
3. Read matching files in context, confirm callers and distinguish definitions from tests and examples. Return paths and lines with evidence of responsibility.
4. If Vexor is unavailable or the backend cannot be verified, use local text search for known identifiers and inspect the call chain. Do not silently install the tool or index sensitive repositories.

## Example

Search the source tree for where user settings are loaded. Confirm which returned file defines the loader and which files merely call it.

## Limitations

Work within the available tools, evidence and user-authorized scope. Identify inputs or verification that are still missing.
