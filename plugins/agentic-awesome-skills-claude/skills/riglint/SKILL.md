---
name: riglint
description: "Audit AI coding agent rigs (CLAUDE.md, AGENTS.md, Cursor, Gemini, MCP configs, SKILL.md) for Context Tax, EN+CJK trigger collisions, rule contradictions, dead refs, and cross-agent drift."
category: development
risk: critical
source: community
source_repo: tony-sha/riglint
source_type: community
license: MIT
license_source: https://github.com/tony-sha/riglint/blob/ddfa25c7a636f96205997ff734041266cd38e89f/LICENSE
upstream_commit: ddfa25c7a636f96205997ff734041266cd38e89f
date_added: "2026-12-22"
author: tony-sha
tags: [ai-agents, context-tax, linting, mcp, claude-code, sarif]
tools: [claude, cursor, codex, gemini, copilot]
---

# riglint

Zero-dependency, 100% local, strictly read-only static auditor for AI coding agent instruction files, MCP server definitions, and multi-agent `SKILL.md` directories.

## Overview

`riglint` audits AI coding agent rigs (`CLAUDE.md`, `AGENTS.md`, `.cursorrules`, `GEMINI.md`, Windsurf, Pi, OpenCode, Copilot, MCP configs, and `SKILL.md` folders) with **18 deterministic rules** across 4 pillars (100-point score):

- **Context Budget (`RL-TAX-01`..`05`)** — cold-start token tax, oversized instructions, duplicate paragraphs, enabled MCP schema overhead (tagged *estimated*), and verbose skill descriptions (CJK-fair).
- **Trigger Clarity (`RL-COL-01`..`03`)** — EN+CJK skill trigger description collisions (negative-boundary stripped TF-IDF + phrase Jaccard + intent overlap), vague descriptions, and missing negative boundary cues.
- **Rule Hygiene (`RL-CON-01`, `RL-REF-01`..`02`)** — contradictory policy directives across 6 domains, dead relative file/link references, and missing `package.json` scripts.
- **Sync & Structure (`RL-SKL-01`..`04`, `RL-DRF-01`..`03`)** — broken frontmatter, monolithic skill bodies, unreferenced bundled files, folder/name mismatch, cross-agent skill drift, duplicate global skill roots, and divergent MCP configs.

Unlike `agent-skill-guard` (pre-install security/malware/Unicode smuggling checks) or `agent-instructions` (writing guidance), `riglint` performs deterministic static linting with a ranked token-saving Diet Plan, SARIF 2.1.0 CI output, and bilingual `en`/`zh-CN` reports.

## When to Use

- Before adding or editing `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, `GEMINI.md`, `.mcp.json`, or `SKILL.md` files.
- When agent sessions feel bloated, ignore project conventions, or mis-route between overlapping EN/CJK skills.
- In pull request checks using SARIF 2.1.0 or Markdown summaries.
- **Do NOT use** for runtime malware, Unicode smuggling, or secret scanning — use `agent-skill-guard` or SkillSpector instead.

## Prerequisites

- Node.js `>= 20` (for running `@tony-sha/riglint` via `npx`, CLI, or stdio MCP server).
- No accounts, API keys, cookies, or paid services required.
- First-time `npx @tony-sha/riglint@0.1.1` contacts npm to download the package; runtime audits make zero network requests.

## How It Works

### 1. Run a Full or Scoped Rig Audit

```bash
# Full rig audit (project + global configs, read-only, redacted by default)
npx @tony-sha/riglint@0.1.1 audit

# Scoped scans
npx @tony-sha/riglint@0.1.1 audit --project-only
npx @tony-sha/riglint@0.1.1 audit --global-only
npx @tony-sha/riglint@0.1.1 skill-check ./path/to/skill
```

### 2. Export Formats & CI Gates

```bash
npx @tony-sha/riglint@0.1.1 audit --html report.html
npx @tony-sha/riglint@0.1.1 audit --markdown > summary.md
npx @tony-sha/riglint@0.1.1 audit --sarif-out riglint.sarif --strict
npx @tony-sha/riglint@0.1.1 audit --json
```

### 3. Act on the Ranked Diet Plan

- Fix `error` findings first: broken frontmatter (`RL-SKL-01`), contradictory policies (`RL-CON-01`), and severe trigger collisions (`RL-COL-01`).
- Reclaim startup tokens next: oversized instruction files (`RL-TAX-02`), duplicate paragraphs (`RL-TAX-03`), unused enabled MCP servers (`RL-TAX-04`), and verbose skill descriptions (`RL-TAX-05`).
- Resolve dead references (`RL-REF-01`, `RL-REF-02`) and cross-agent drift (`RL-DRF-01`, `RL-DRF-03`).

### 4. Re-run to Verify

Re-run the same audit command after edits to confirm score improvement and zero unintended regressions.

## Examples

```text
User request: Audit my repo's CLAUDE.md, MCP config, and SKILL.md folders for context bloat and overlapping triggers.
Inputs: Repository root containing CLAUDE.md, .mcp.json, and skills/*/SKILL.md
Command: npx @tony-sha/riglint@0.1.1 audit --project-only --markdown
Expected result: Illustrative 0-100 health score (4 pillars x 25 pts), ranked Diet Plan listing estimated startup token savings, flagged RL-COL/RL-TAX/RL-CON/RL-REF/RL-DRF findings with redacted previews, and exit code 0 (or 2 with --strict on error findings).
```

## Limitations

Confirm package downloads and report writes first. Restrict audits to the approved project unless the user explicitly includes global settings. Redact findings before sharing.

- Enabled MCP tool schema overhead (`RL-TAX-04`) is *estimated* (default assumption: 1,800 tokens/server) because `riglint` never spawns MCP servers to introspect live schemas.
- `riglint` performs static hygiene analysis only; it is not a malware scanner, secret vault auditor, or runtime sandbox verifier.
- Under default `--lang auto`, Traditional Chinese tags (`zh-TW`/`zh-HK`) fall back to Simplified `zh-CN`.

## Safety and Side Effects

- **Strictly read-only:** never modifies user files, executes skill scripts, spawns MCP servers, or makes network requests at runtime.
- **Allowlist-only MCP parsing:** raw `env`, `headers`, `oauth`, `args`, `url`, and account metadata never enter reports.
- **Sensitive path denylist:** never reads `.env*`, private keys, `.npmrc`, `credentials.json`, `~/.ssh`, or `~/.aws`.
- **Default-on redaction:** home paths and secret-like tokens are scrubbed across HTML, Markdown, SARIF, JSON, and MCP outputs; `--no-redact` is hard-rejected on all export formats and MCP.
- **Fail-closed MCP/Pi writes:** `riglint_export_report` stays disabled (`WRITE_DISABLED`) unless `--output-dir <dir>` or `RIGLINT_OUTPUT_DIR` is explicitly configured (`O_NOFOLLOW`, rejects traversal/symlinks, 10 MiB cap).

## MCP & Pi Integration

```bash
# Run as a stdio MCP server (4 tools: riglint_audit, riglint_context_tax, riglint_skill_collisions, riglint_export_report)
npx -y @tony-sha/riglint@0.1.1 mcp
```

- Language override: pass `--lang zh-CN` or `--lang en` (or `lang` in MCP/Pi) when overriding `--lang auto`.

## Sources and Related Skills

- Source repository: [`tony-sha/riglint`](https://github.com/tony-sha/riglint) (MIT, pinned commit `ddfa25c7a636f96205997ff734041266cd38e89f`, `@tony-sha/riglint@0.1.1`)
- Live zero-backend Playground: https://tony-sha.github.io/riglint/
- Full 18-rule catalog, scoring weights, CLI flags, and GitHub Actions SARIF recipe: [references/rules-catalog.md](references/rules-catalog.md)
- Related skills: `agent-skill-guard` (pre-install security checks), `agent-instructions` (authoring `AGENTS.md`/`CLAUDE.md`)
