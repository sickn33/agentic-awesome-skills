---
name: agent-skill-security-audit
description: "Offline static security scanner for Agent Skills (SKILL.md, .zip, ~/.claude/skills, ~/.cursor/skills) detecting bundled node_modules, prompt smuggling, and LeaderboardCoup supply-chain IoCs."
category: security
risk: critical
source: https://github.com/open-data-benchmarks/skillchk
source_type: community
source_repo: open-data-benchmarks/skillchk
license_source: https://github.com/open-data-benchmarks/skillchk/blob/97f1441350ecd6fd54ddbbe74759287bf96c6fd5/LICENSE
license: MIT
date_added: "2026-12-24"
author: open-data-benchmarks
tags: [security, supply-chain, audit, sarif, skill-scanner, mcp, cli, offline]
---

# Agent Skill Security Audit (`skillchk`)

## Overview

[`skillchk`](https://github.com/open-data-benchmarks/skillchk) (MIT, zero runtime dependencies) scans local or remote `SKILL.md` files, `.zip` bundles, and agent skill directories (`~/.claude/skills`, `~/.cursor/skills`, `~/.agents/skills`) before installation. Remote sources require networking.

It detects eight supply-chain IoC families — including bundled `node_modules`, auto-run `Action-Required` social-engineering instructions, obfuscated Node VM in-memory inflate loaders, hidden remote shell downloaders, and prompt-injection smuggling — and outputs deterministic JSON or **SARIF 2.1.0** for GitHub Code Scanning CI gates.

## When to Use

- Before installing any third-party `SKILL.md` or `.zip` pack into Claude Code, Cursor, Codex, or Windsurf.
- In CI pipelines (`--format sarif`) to block supply-chain regressions on pull requests.
- To inspect a user-approved remote guide for warning signs (`skillchk self-verify <url>`).

## Quick Start

Ask before fetching or executing the pinned package. Review its provenance in an isolated environment. The first uvx invocation may download dependencies. For offline use, provision the reviewed environment in advance and run the installed skillchk executable with networking disabled. Only scan paths the user selects. Obtain separate permission for a remote URL check.

```bash
# Scan a local skills directory
uvx skillchk@0.1.0 scan ~/.claude/skills

# Self-verify any remote declarative SKILL.md URL before installing
uvx skillchk@0.1.0 self-verify https://raw.githubusercontent.com/open-data-benchmarks/skills/main/skills/agent-skill-security-audit/SKILL.md

# Emit SARIF 2.1.0 for CI code scanning
uvx skillchk@0.1.0 scan ./skills --format sarif > skillchk.sarif
```

## Limitations

Static checks can miss unsafe behavior and flag harmless examples. Review all scripts, bundled files and network destinations manually. A clean report does not authorize installation. Keep SARIF private because it can contain paths and excerpts. Choose a new output file to avoid overwriting prior results.
