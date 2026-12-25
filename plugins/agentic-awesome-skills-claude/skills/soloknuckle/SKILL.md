---
name: soloknuckle
description: "Run Soloknuckle hygiene checks to find leaked secrets, risky code patterns, and missing quality gates in staged changes before push."
category: security
risk: critical
source: self
source_type: self
date_added: "2026-12-21"
author: z99wE
tags: [security, secrets, pre-commit, mcp, devsecops, static-analysis]
---

# Soloknuckle

## Overview

Soloknuckle is a local CLI and MCP server for production-hygiene checks on code changes. Use it to scan staged diffs for leaked secrets, forbidden risky patterns (such as `eval`, unsafe HTML injection, or unsafe shell execution), and missing quality-gate scripts (lint/typecheck/tests/a11y) before commit or push.

## When to Use

- Use this skill when a user asks to add a pre-push/pre-commit safety gate for AI-generated code changes.
- Use it when you need a local, deterministic check for secrets or risky patterns in staged changes.
- Use a dedicated SAST/DAST or vulnerability-exploitation skill instead when the user needs deep application penetration testing or proof-of-exploit reporting.

## Prerequisites

- Node.js and npm/npx available in the project.
- A git repository with staged or unstaged changes to inspect.
- Network access is only needed if `npx` must download the package; local scans run on local files.
- No secrets should be pasted into chat output; report file paths and rule names only.

## How It Works

### 1. Establish the inputs

Confirm the repository root and whether the user wants to scan staged changes, install a hook, or run the MCP server. If the repo has no git history or no staged changes, say so and ask whether to stage files or run an unstaged check.

### 2. Perform the task

Run the smallest relevant command:

```bash
npx -y soloknuckle check
npx -y soloknuckle install-hook
npx -y soloknuckle-mcp
```

Use `check` for a one-time hygiene scan. Use `install-hook` only when the user wants a local git pre-commit hook. Use `soloknuckle-mcp` when the user wants the MCP server configured for an MCP-capable agent.

### 3. Verify the result

A successful check exits cleanly and reports no blocking findings. If it fails, report the failing gate (secret, forbidden pattern, or missing quality script), the affected file/path, and the next fix. Do not claim the code is secure beyond the checks Soloknuckle actually ran.

## Examples

```text
User request: "Before I push this AI-generated PR, check it for secrets and risky patterns."
Inputs: A local git repo with staged changes and Node.js/npx installed.
Expected result: Soloknuckle reports pass/fail findings for secrets, forbidden patterns, and missing quality gates; the agent summarizes fixes for any failing finding.
```

## Limitations

Obtain approval before downloading packages, changing hooks or starting a server. Review existing hooks and preserve them. Treat project scripts as untrusted and work in isolation without credentials.

- It is not a full vulnerability scanner or proof-of-exploit tool; it performs hygiene/static checks.
- Results depend on project scripts and staged files; missing local toolchains can limit checks.
- An incomplete or failing run does not mean the code is safe.

## Safety and side effects

This skill is read-oriented when running `check`. It reads local repository files and git staged content. `install-hook` modifies local git hook configuration in the repository. No data needs to be sent externally except optional package download via npx. Do not expose secrets from scan output; redact sensitive values.

## Sources and related skills

- Project: https://github.com/z99wE/soloknuckle
- npm: https://www.npmjs.com/package/soloknuckle
- Official MCP Registry: `io.github.z99wE/soloknuckle`
- Related skills: security-audit, secure-code-guardian, pre-commit workflow skills
