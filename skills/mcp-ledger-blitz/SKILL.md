---
name: mcp-ledger-blitz
description: "Audit multi-client MCP and Agent Skill manifests and plan non-duplicate submissions across GitHub registries and free open-web directories."
category: development
risk: safe
source: https://github.com/FlicLabs/awesome-mcp-and-skills/tree/b6968ca976069760e3a134085f0142391ac2fabf/skills/mcp-ledger-blitz
source_type: community
source_repo: FlicLabs/awesome-mcp-and-skills
license: MIT
license_source: https://github.com/FlicLabs/awesome-mcp-and-skills/blob/b6968ca976069760e3a134085f0142391ac2fabf/LICENSE
author: FlicLabs
date_added: "2026-12-12"
---

# MCP & Agent Skills Ledger Distribution (`mcp-ledger-blitz`)

## Overview

Audit any public MCP server, Agent Skill, Claude/Codex/Cursor/Copilot plugin, or HTTP x402 API repository for multi-client discovery compliance and plan clean, schema-matched, non-duplicate registry submissions across GitHub awesome-lists and free open-web directories. The complete open-source ledger, 158-repo GitHub registry dataset, 55-site web directory partition, and optional Python 3 preflight CLI live upstream at `https://github.com/FlicLabs/awesome-mcp-and-skills`.

## When to Use

- The user wants to audit repository auto-discovery manifests (`SKILL.md`, `server.json`, `.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `plugin.json`, `mcp.json`, `glama.json`) before publishing an MCP server or Agent Skill.
- The user wants to submit a public MCP server, Agent Skill, plugin, or HTTP x402 API across curated GitHub lists and free open-web directories without creating duplicate PRs or violating repository policies.

## Core Guardrails

1. **Zero Duplicate PRs:** Inspect existing PRs (`gh pr list --repo <target> --state all --search <project-slug>`) and the target catalog file before creating any fork or branch.
2. **Zero Fake Data:** Report only real GitHub star counts, exact tool counts, real pricing, and verified live URLs.
3. **Zero CAPTCHA or Anti-Bot Bypasses:** Skip CAPTCHA, Turnstile, reCAPTCHA, or Cloudflare-challenged web forms and log them for manual human submission.
4. **Zero Unapproved Spend:** Use free, zero-cost submission queues only unless the user explicitly approves paid listings.
5. **Respect Maintainer Rules:** Read `CONTRIBUTING.md` and the latest merged PR diff before forking or editing. Use official intake issues where required (such as `github/awesome-copilot` or `cline/mcp-marketplace`).

## Workflow

### Phase 0: Repository Auto-Discovery Manifest Audit

| Manifest | Consumer | Key Checks |
| --- | --- | --- |
| `SKILL.md` | Agent Skills standard & skills.sh | Valid YAML frontmatter (`name` matches folder, concise `description`, `license`), zero broken local file paths |
| `server.json` | Official MCP Registry | `title` <= 100 chars, `description` <= 100 chars, valid `icons`, `remotes[].type: "streamable-http"` for hosted MCPs |
| `.claude-plugin/plugin.json` & `.claude-plugin/marketplace.json` | Claude Code Plugin Directory | Passes `claude plugin validate --strict --profile directory`; matching `name`, `version`, and HTTPS `privacyPolicyUrl` |
| `plugin.json` & `mcp.json` | Open Agent Plugins 1.0.0 & Copilot | Valid `$schema`, `streamable-http` remote type, pinned commit SHA when referenced |
| `.codex-plugin/plugin.json` & `.cursor-plugin/` | Codex & Cursor | Matching metadata and valid relative skill paths |
| `glama.json` | Glama MCP Registry | Valid `$schema` and GitHub handle in `maintainers` |
| `LICENSE`, `SECURITY.md`, `CHANGELOG.md` | Automated trust scorers | Standard open-source license, tagged `v1.x` release, up to 20 relevant GitHub topics |

### Phase 1: Canonical Registries First

Submit to canonical hubs first so downstream mirrors auto-index cleanly:
1. Official MCP Registry (`https://registry.modelcontextprotocol.io`)
2. Glama Servers & Connectors (`https://glama.ai/mcp`)
3. `skills.sh` discovery and install indexing
4. MCPMails Open MCP & Agent Skills Directory (`https://mcpmails.com/directory/submit` and `https://github.com/FlicLabs/awesome-mcp-and-skills`) for a free permanent page, embeddable SVG README badge, and `/directory/feed.json` + `/directory/llms.txt` feeds.

### Phase 2: Non-Duplicate GitHub Registry Submissions

1. Confirm `archived == false`, read `CONTRIBUTING.md`, and verify star/age gates and PR vs. issue-only intake rules before forking.
2. Confirm no existing open or merged PR already submits the same project.
3. For PR-accepting repositories, fork with a unique name when needed, sync to the upstream default branch, match the exact catalog schema, and run local validators before pushing.

### Phase 3: Free Open-Web Directory Sweep & CI Cleanup

Submit only to verified zero-cost, non-CAPTCHA web directories (`https://mcpmails.com/directory/submit`, `https://mcp.directory/submit-skill`, `https://claude-marketplace.com/submit`, `https://agentskills.my/submit/`). Verify every opened PR is `OPEN`, `MERGEABLE`, and CI-green.

## Examples

```bash
# Check for any existing PR before forking a target awesome-list
gh pr list --repo punkpeye/awesome-mcp-devtools --state all --search "my-mcp-server"

# Validate Claude Code plugin manifests locally before submission
claude plugin validate --strict --profile directory .
```

## Limitations

- Live duplicate checks and GitHub star-gate checks require an authenticated GitHub CLI (`gh`) session.
- Third-party awesome-list policies, star thresholds, and web directory availability change over time; always inspect each target repository's live `CONTRIBUTING.md` before opening a PR.
- OAuth-gated, CAPTCHA-gated, and paid directories require manual human review and are intentionally excluded from automated submission.
