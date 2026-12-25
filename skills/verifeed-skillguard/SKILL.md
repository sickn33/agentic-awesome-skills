---
name: verifeed-skillguard
description: "Remote, zero-install pre-install static scan of a public GitHub repository, sub-folder, or pasted skill/rule file through the Verifeed SkillGuard API, returning PASS/WARN/FAIL with file and line evidence."
category: security
technologies: [Claude Code, MCP]
risk: safe
source: https://github.com/formtracklabs/verifeed-apify-integrations/tree/main/skills/verifeed-skillguard
source_repo: formtracklabs/verifeed-apify-integrations
source_type: community
license: MIT
license_source: https://github.com/formtracklabs/verifeed-apify-integrations/blob/067bd0cef546716ab26f330c1a173a8f27785d7f/LICENSE
date_added: "2026-12-25"
author: formtracklabs
tags: [security, supply-chain, skill-scanner, mcp, pre-install]
---

# Verifeed SkillGuard

## Overview

Verifeed SkillGuard is a deterministic static scanner (engine v0.1.8, no LLM) for third-party AI agent skills (`SKILL.md`), MCP server repositories, and agent rule files. It inspects files before install and returns a PASS, WARN, or FAIL verdict, a risk score from 0 to 100, and findings with rule IDs, file paths, and line numbers.

It is a remote, zero-install scanner: it checks a public GitHub repository URL or sub-folder, or pasted content, through a hosted REST endpoint. It differs from `agent-skill-security-audit` (`skillchk`), which is an offline scanner for local skill folders, zip bundles, and SKILL.md files. Prefer the offline scanner when the content must not leave the machine.

## When to Use

- Before installing or running an untrusted agent skill, MCP server, or rule file from a public GitHub repository or sub-folder, when no local scanner is installed.
- After a skill or MCP server update, to re-scan the latest commit.
- When sending the repository URL or pasted text to the hosted scanner is acceptable.

## Prerequisites

- Network access to https://skillguard-live.apps.grok.bot.
- The free endpoint allows 3 live scans per IP per 24 hours, one target per request. Pasted content is capped at 200 KB.
- Batch, CI, or MCP use goes through the Apify Actor https://apify.com/verifeed/skill-supply-chain-guard: $0.01 per target; first 500 targets/month free on Apify's Free plan ($5 monthly credit). Failed targets are free. This needs an Apify account and token.

## How It Works

### 1. Establish the inputs

Ask which public GitHub repository, sub-folder, or pasted file to check. Do not scan private content, and do not send secrets in pasted text.

### 2. Perform the task

```bash
curl -X POST https://skillguard-live.apps.grok.bot/api/scan \
  -H "Content-Type: application/json" \
  -d '{"mode":"github","url":"https://github.com/<owner>/<repo>"}'
```

For pasted content use `{"mode":"paste","filename":"SKILL.md","content":"..."}`.

### 3. Verify the result

Report `verdict`, `riskScore`, and each finding's `ruleId`, `severity`, `file`, and `line`. If the response is an error or the daily limit is reached, say the scan did not complete instead of treating the target as safe.

Verdict rules (engine v0.1.8):

- FAIL: any critical finding, or 3 or more high findings, or 2 or more high findings with risk score 35 or higher.
- WARN: any high or medium finding, or risk score 15 or higher, without meeting the FAIL rule.
- PASS: no critical, high, or medium findings, and risk score below 15.

## Examples

```text
User request: Check https://github.com/anthropics/skills before I install it.
Inputs: public repository URL
Expected result: a verdict, risk score, and findings with rule IDs, files, and lines (illustrative; re-scan for current results)
```

Public baseline (engine v0.1.8, recorded 2026-12-23 UTC): 27 distinct GitHub repos (30 scan targets), 6,901 files scanned, 24 PASS / 6 WARN / 0 FAIL, 237 findings. `modelcontextprotocol/servers` accounts for 4 sub-folder targets, and `awslabs/mcp` covers 1 server target of 12 files. All 30 targets in the public benchmark JSON have pinned GitHub commit SHAs. Data: https://skillguard-live.apps.grok.bot/benchmark.json

## Limitations

- Static pre-install analysis, not a runtime sandbox. It cannot prove a skill is safe.
- WARN results are review hints and can include false positives. Known cases in the baseline: `PI001` (low) on trailofbits/skills, a defensive blocklist regex; `SEC004` (low) on ChromeDevTools/chrome-devtools-mcp, the public CrUX API key; and review hints on openai/skills.
- The hosted scanner only reaches public repositories unless used through the Apify Actor with a GitHub token.

## Safety and side effects

- Read-only scan. It does not install, execute, or modify the scanned skill.
- The repository URL or pasted content is sent to the hosted Verifeed SkillGuard service.

## Sources and related skills

- Source: https://github.com/formtracklabs/verifeed-apify-integrations/tree/main/skills/verifeed-skillguard
- Related: `agent-skill-security-audit` (offline local scanner)
