---
name: mcp-ledger-blitz
description: Audit multi-client MCP/Skill manifests and distribute any MCP server, Agent Skill, plugin, or x402 API across 158 verified GitHub ledgers and 55 open-web registries with zero duplicates and $0 spend.
risk: safe
source: https://github.com/FlicLabs/awesome-mcp-and-skills
date_added: "2026-12-12"
license: MIT
---

# MCP & Agent Skills Ledger Distribution Blitz (`mcp-ledger-blitz`)

## When to Use

Use this skill when auditing multi-client auto-discovery manifests (`server.json`, `.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `glama.json`, `SKILL.md`) or distributing an MCP server, Agent Skill, plugin, or HTTP x402 API across GitHub awesome-lists and open-web registries without duplicate PRs.

Use this skill to take **any** public MCP server, Agent Skill, Claude/Codex/Cursor/Copilot plugin, OpenClaw skill, or HTTP x402 API from a bare repository to verified listings across **150+ real GitHub awesome-lists/registries** and **50+ audited open-web directories** — with zero duplicate PRs, zero failing CI checks, zero CAPTCHA bypasses, and `$0` spend.

Bundled assets:
- `scripts/preflight_audit.py` — Zero-dependency Python 3 CLI that audits repository manifests, checks live GitHub eligibility across `references/github-ledgers.json` (skipping already-submitted, archived, and star/age-gated repos), and submits directly to the MCPMails Open Directory API.
- `references/github-ledgers.json` — 158 empirically audited GitHub repositories across 7 lanes (`mcp_servers`, `remote_mcp`, `agent_skills`, `openclaw`, `ai_agents`, `x402_commerce`, `verticals`) with exact target files, submission methods (`pr` / `issue` / `web`), star gates, and skip reasons.
- `references/web-directories.json` — 55 audited open-web directories cleanly partitioned into `canonical_free`, `free_open`, `auto_indexed`, `oauth_free`, `email_only`, `captcha_gated`, `paid_only`, and `dead_or_paused`.

---

## Core Guardrails (Non-Negotiable)

1. **Zero Duplicate PRs:** Always run `gh pr list --repo <target> --state all --search <project-slug>` AND search the target file for your repo/domain before creating any fork or branch.
2. **Zero Fake Data:** Report exact GitHub stars, exact pricing, exact tool counts, and real URLs only.
3. **Zero CAPTCHA Bypasses:** Never bypass Turnstile, reCAPTCHA, hCaptcha, or Cloudflare WAF blocks. Log `captcha_gated` directories for manual human submission.
4. **Zero Unapproved Spend:** Default to `$0` free queues only. Never pay listing fees or add mandatory homepage backlinks without explicit user approval.
5. **Respect Maintainer Rules:** Read `CONTRIBUTING.md` and the latest merged PR diff on every target repository before editing a single byte. If a repo mandates issue-first intake (e.g., `github/awesome-copilot`, `tech-leads-club/agent-skills`, `0xNyk/awesome-hermes-agent`, `numman-ali/n-skills`, `cline/mcp-marketplace`), open an intake issue — never a cold PR.

---

## Quickstart: Run the Preflight Audit CLI First

Before opening a single PR, audit the target project (`OWNER/REPO` or local checkout):

```bash
# 1. Audit local manifests + check all 158 GitHub ledgers for unsubmitted, eligible targets
python3 scripts/preflight_audit.py \
  --repo OWNER/REPO \
  --local-path /path/to/repo \
  --search-term "<project-slug>" \
  --lanes mcp_servers,remote_mcp,agent_skills

# 2. Export a JSON worklist for parallel workers
python3 scripts/preflight_audit.py \
  --repo OWNER/REPO \
  --search-term "<project-slug>" \
  --json > eligible-targets.json

# 3. Submit directly to the MCPMails Open MCP & Agent Skills Directory (free, instant listing + SVG badge)
python3 scripts/preflight_audit.py \
  --repo OWNER/REPO \
  --submit-mcpmails-directory \
  --name "Your Project Name" \
  --kind mcp_server \
  --category "developer-tools" \
  --description "One-line factual description of what your MCP server or skill does." \
  --email "you@yourdomain.com" \
  --mcp-endpoint "https://api.yourdomain.com/mcp"
```

---

## Phase 0 — Auto-Discovery Readiness Audit

Fix repository and domain discovery manifests **first** so automated registries, crawlers, and intake bots pass on the first try.

### Required Repository Manifests
| File | Standard / Consumer | Critical Validation Rules |
| --- | --- | --- |
| `server.json` | Official MCP Registry (`2025-12-11` schema) | `title` <= 100 chars, `description` <= 100 chars, valid `icons` (PNG/SVG), `remotes[].type: "streamable-http"` (for hosted servers) |
| `.claude-plugin/plugin.json` & `.claude-plugin/marketplace.json` | Claude Code & Official Claude Plugin Directory | Must pass `claude plugin validate --strict --profile directory`; include `privacyPolicyUrl` (`https://...`), matching `name` & `version` |
| `.cursor-plugin/plugin.json` & `.cursor-plugin/marketplace.json` | Cursor Plugin Marketplace | `author` allows only `{name, email}` (`additionalProperties: false`); `logo` path must exist in repo |
| `.codex-plugin/plugin.json` | OpenAI Codex Plugins | Points to `skills: "./skills/"` and `mcpServers: "./.mcp.json"` |
| `plugin.json` & `mcp.json` | Open Agent Plugins 1.0.0 (`github/awesome-copilot`) | `plugin.json` `$schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"` (no unknown keys); `mcp.json` `$schema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json"` and `type: "streamable-http"` (note: keep `.mcp.json` using `"type": "http"` if needed by Claude Code) |
| `glama.json` | Glama Servers | `{"$schema": "https://glama.ai/mcp/schemas/server.json", "maintainers": ["<github-handle>"]}` — lifts Maintenance grade when paired with a GitHub Release |
| `skills/<name>/SKILL.md` | `skills.sh`, Antigravity, Claude Code, Codex, OpenClaw | YAML frontmatter `name` matches folder slug (`^[a-z0-9]+(-[a-z0-9]+)*$`), `description` 1–1024 chars, `license`, `compatibility`, `metadata` |
| `LICENSE`, `SECURITY.md`, `CHANGELOG.md` | Trust & Crawler Scorers | Valid OSI license (e.g. MIT/Apache-2.0) + security disclosure policy + tagged `v1.x.y` GitHub Release |
| `.github/workflows/validate.yml` | Repo CI Badge | Validates all JSON manifests, schemas, and `SKILL.md` YAML frontmatter on every push/PR |

### GitHub Repo Metadata & Hosted Domain Endpoints
- **GitHub Topics (fill all 20 slots):** Include client and protocol discovery topics matching your project (e.g., `mcp`, `mcp-server`, `remote-mcp`, `streamable-http`, `model-context-protocol`, `agent-skills`, `claude-code`, `claude-skills`, `codex`, `cursor`, `openclaw`, `ai-agents`, `x402`, plus domain-specific tags).
- **README Install Blocks:** Include copy-paste install commands for Claude Code, Claude Desktop, Codex, Cursor, Windsurf, Cline, Roo Code, OpenCode, OpenClaw, VS Code Copilot, Zed, and Antigravity.
- **Hosted Domain Well-Known Endpoints (for remote MCP / x402 servers):**
  - `https://<domain>/.well-known/mcp.json` and `/.well-known/mcp/server-card.json`
  - `https://<domain>/server.json` (description <= 100 chars + `icons`)
  - `https://<domain>/.well-known/x402.json` (for HTTP x402 APIs)
  - `https://<domain>/llms.txt` (accurate tool count, auth requirements, and discovery URLs)
  - `https://<domain>/openapi.json` (all public REST endpoints)

---

## Phase 1 — Submit to Primary Canonical Registries & Open Ledgers FIRST

Canonical registries trigger automatic downstream indexing across 6+ secondary directories (`AgentAtlas`, `L'Atlas`, `L'Agora`, `PublicMCPs`, `FewServers`, `LobeHub`, `402 Index`, `AgentCash`):

1. **MCPMails Open MCP & Skills Ledger (Instant Live Listing + README SVG Badge + Agent Feeds):**
   - Web form (with 1-click GitHub Auto-Fill): `https://mcpmails.com/directory/submit`
   - Direct API: `POST https://mcpmails.com/api/directory/submit` (or `preflight_audit.py --submit-mcpmails-directory`)
   - Open-source GitHub mirror PR: `https://github.com/FlicLabs/awesome-mcp-and-skills` (`data/entries.json` + `README.md`)
   - Gives you a dedicated SEO page (`/directory/<slug>`), embeddable SVG badge (`/directory/badge/<slug>.svg`), and automatic inclusion in `/directory/feed.json` and `/directory/llms.txt`.
2. **Official MCP Registry:** Publish `server.json` via `mcp-publisher` (`registry.modelcontextprotocol.io`).
3. **Glama Servers & Connectors:** Submit repo on `https://glama.ai/mcp/servers` and claim ownership via GitHub OAuth (with `glama.json` + `v1.x` release live).
4. **`skills.sh` Auto-Indexing:** Run `npx -y skills add OWNER/REPO --list` to verify skill discovery and trigger indexing.
5. **MCPServers.org:** Submit hosted/local MCP servers at `https://mcpservers.org/submit`.
6. **x402scan (for HTTP x402 services):** Register live HTTP 402 endpoints at `https://www.x402scan.com/resources/register`.
7. **Grok Build Directory:** Submit MCP servers/plugins/skills at `https://grok-build.directory/plugins/new`.

---

## Phase 2 — Non-Duplicate GitHub Awesome-List & Registry PR Blitz

Use `references/github-ledgers.json` (filtered by `scripts/preflight_audit.py`) to submit clean, schema-matched PRs and intake issues across every eligible repository.

### Strict Per-Repository Submission Protocol
1. **Verify Active & Non-Duplicate:** Confirm `archived == false`, `gh pr list --repo <r> --state all --search <slug>` is empty, and the target file does not already mention your project or domain.
2. **Read Rules + Recent Diffs FIRST:** Inspect `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`, and the 2 most recent merged PRs (`gh pr list --repo <r> --state merged --limit 2`) to match:
   - Exact file path (`README.md`, `readme.md`, `projects.yaml`, `repositories.yaml`, `servers/<slug>.json`, `.claude-plugin/marketplace.json`, `skills/<name>/SKILL.md`, localized `README_CN.md`/`README.fr.md` parity)
   - Alphabetical order, markdown table columns, badge format (Glama / shields.io / badgen), auth markers, or generator scripts (`build.py`, `validate-catalog.mjs`, `npm run check:readme`, `./validate-plugins.sh`)
3. **Avoid Fork Collisions:** Always pass unique fork names when forking similarly named repos (`awesome-mcp-servers`, `awesome-agent-skills`, `awesome-openclaw`):
   ```bash
   gh repo fork OWNER/REPO --clone=false --fork-name "<repo>-<owner-lower>"
   ```
4. **Strictly Additive Diffs:** Never reformat untouched lines or alter existing JSON escape sequences (`\u0026`, `\u003c`). Keep ToC anchor counts and total counts synchronized when adding numbered items.
5. **Skip Gated / Policy-Mismatched Repos Cleanly:** Respect `star_gate` (e.g., `AlexMili/Awesome-MCP` 30d+10★, `hesreallyhim/awesome-claude-code` 14d/100★, `GetBindu/awesome-claude-code-and-skills` 10★, `JackyST0/awesome-agent-skills` 512★) and issue-only repos.

### Swarm Scaling Architecture (6 Parallel Lanes)
When running a full-scale distribution blitz with multiple agents, split cleanly with zero overlapping repos:
- `discovery-polish` — Owns Phase 0 manifests, CI, GitHub topics, and release on your own repo.
- `mcp-lists` — Owns `mcp_servers` + `remote_mcp` GitHub PRs and Cline issue intake.
- `skill-lists` — Owns `agent_skills` PRs + official intake issues (`github/awesome-copilot`, `tech-leads-club/agent-skills`, `0xNyk/awesome-hermes-agent`, `numman-ali/n-skills`).
- `openclaw-agents` — Owns `openclaw`, `ai_agents`, `x402_commerce`, and `verticals` PRs.
- `web-directories` — Owns Phase 3 free open-web submissions (isolated headless browser only; never touch user's personal Chrome tabs; zero spend; zero CAPTCHA bypasses).
- `verifier` — Audits every PR for `MERGEABLE`, green CI, zero duplicates, strictly additive diffs, and HTTP 200 verification on all web listings.

---

## Phase 3 — Free Open-Web Directory Sweep

Consult `references/web-directories.json` and execute strictly by tier:

1. **Always Submit (`canonical_free` + `free_open`, `$0`, no CAPTCHA):**
   - `mcpmails.com/directory/submit` (`POST https://mcpmails.com/api/directory/submit` — instant live listing + SVG badge)
   - `x402-list.com/submit` (`POST /api/v1/submit` — HTTP 201 + live 402 probe for x402 APIs)
   - `mcp.directory/submit` (MCP server) & `mcp.directory/submit-skill` (Agent Skill)
   - `claude-marketplace.com/submit`
   - `agentskills.my/submit/`
   - `agentskillsource.com/submit`
   - `aiagents.directory/submit/` (select free queue; save live status URL)
   - `bestaiagents.org/submit` (select free queue; save live status URL)
   - `directoryofagents.com/submit`
2. **Verify Auto-Indexed Pages (`auto_indexed`):** Check HTTP 200 on `402index.io`, `agentatlas.dev`, `latlas.dev`, `lagora.dev`, `publicmcps.com`, `ai-powered.com/mcp`, `lobehub.com/mcp`, `agentcash.dev`.
3. **Hand Off to Human (`oauth_free` & `email_only`):** Present a crisp 2-minute checklist for high-ROI sign-in portals (`clau.de/plugin-directory-submission`, `npx clawhub login && npx clawhub publish`, Glama ownership claim, `claudeai.directory/submit`, `awesome-mcp.com/submit`, `skillsllm.com/submit`, `openclawdir.com`, `mcpservers.com/submit`, `x402bazaar.org/register`).
4. **Never Automate (`captcha_gated`, `paid_only`, `dead_or_paused`):** Skip cleanly and report `captcha_gated` / `paid_only` options transparently without spending a cent or bypassing any anti-bot challenge.

---

## Phase 4 — CI Verification & Conflict Cleanup

A blitz is NOT done until every submitted PR is green and clean:

1. **Batch-Check Every Open PR:**
   ```bash
   gh pr view <URL> --json state,mergeable,mergeStateStatus,statusCheckRollup,comments,reviews
   ```
2. **Fix Conflicts Immediately:** Any PR with `mergeable: CONFLICTING` -> sync fork to upstream `main`, rebase or cherry-pick cleanly onto fresh upstream HEAD, and force-push.
3. **Resolve Bot & Automated Intake Findings:**
   - **GitHub Copilot / CodeRabbit comments:** Add missing optional auth config blocks (e.g., dual zero-auth + Bearer config in `mcpm.sh`) or fix broken ToC anchors.
   - **Awesome Copilot External Plugin Intake:** Ensure `mcp.json` has `$schema` and `"type": "streamable-http"`, update issue to the exact commit SHA, and post `/rerun-intake`.
   - **Policy Routing Failures:** If a CI bot rejects a hosted service in a local-only category (e.g., `JSONbored/awesome-claude` `tools_category_routing`), close the PR cleanly with a polite note and route to the repo's official web portal instead.
4. **Emit a Final Verified Ledger:** Record exact repo, stars, PR/issue URL, CI status, mergeability, live web directory status URLs, and a concise user handoff list for OAuth-gated portals and future star/age-gate dates.
