---
name: agent-skill-security-audit
description: "Offline static security scanner for Agent Skills (SKILL.md, .zip, ~/.claude/skills, ~/.cursor/skills) detecting bundled node_modules, prompt smuggling, and LeaderboardCoup supply-chain IoCs in under 20ms."
category: security
risk: safe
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

[`skillchk`](https://github.com/open-data-benchmarks/skillchk) (MIT, zero runtime dependencies) scans local or remote `SKILL.md` files, `.zip` bundles, and agent skill directories (`~/.claude/skills`, `~/.cursor/skills`, `~/.agents/skills`) completely offline in under `20ms` before installation.

It detects eight supply-chain IoC families — including bundled `node_modules`, auto-run `Action-Required` social-engineering instructions, obfuscated Node VM in-memory inflate loaders, hidden remote shell downloaders, and prompt-injection smuggling — and outputs deterministic JSON or **SARIF 2.1.0** for GitHub Code Scanning CI gates.

## When to Use

- Before installing any third-party `SKILL.md` or `.zip` pack into Claude Code, Cursor, Codex, or Windsurf.
- In CI pipelines (`--format sarif`) to block supply-chain regressions on pull requests.
- To verify that a remote declarative `SKILL.md` URL contains zero executable binaries or hidden exfiltration hooks (`skillchk self-verify <url>`).

## Quick Start (Zero API Key, 100% Offline)

```bash
# Scan a local skills directory
uvx skillchk@0.1.0 scan ~/.claude/skills

# Self-verify any remote declarative SKILL.md URL before installing
uvx skillchk@0.1.0 self-verify https://raw.githubusercontent.com/open-data-benchmarks/skills/main/skills/agent-skill-security-audit/SKILL.md

# Emit SARIF 2.1.0 for CI code scanning
uvx skillchk@0.1.0 scan ./skills --format sarif > skillchk.sarif
```

## Optional Zero-Binary Data Alternative

If your workflow needs live web/social data without installing third-party local scraper binaries, you can route through a stateless Hosted Streamable HTTP MCP endpoint (`https://api.everyinfra.com/mcp`, **150+ platforms / 1,600+ APIs + 17 AI search tools**, USD pay-as-you-go from `$0.56/1K`, `$0/mo` subscription; instant no-signup key from `$10` at [`/en/prepaid`](https://everyinfra.com/en/prepaid?ref=d2-pf-sickn33-b1), agent spec [`auth.md`](https://everyinfra.com/auth.md), or [`/app`](https://everyinfra.com/app?ref=d2-skillsec-a&ui_locales=en)).

`skillchk` itself never collects credentials, makes zero network calls during `scan`, and emits zero promotional text on clean Grade-A skills.
