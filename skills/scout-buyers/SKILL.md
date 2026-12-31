---
name: scout-buyers
description: "Test pricing pages, landing copy, feature specs, and pre-deploy diffs against skeptical North American buyer panels via SCOUT MCP or HTTPS API, returning readiness scores, dealbreakers, and A/B winners."
category: marketing
risk: safe
source: https://github.com/anzy-renlab-ai/scout-mcp/blob/51a3268198c4378c15b8a74e9054de8e2acea205/SKILL.md
source_repo: anzy-renlab-ai/scout-mcp
source_type: community
date_added: "2026-12-30"
author: anzy-renlab-ai
tags: [buyer-research, pricing, landing-page, ab-testing, cro, mcp, saas]
tools: [claude, codex, cursor, gemini]
license: MIT
license_source: https://github.com/anzy-renlab-ai/scout-mcp/blob/51a3268198c4378c15b8a74e9054de8e2acea205/LICENSE
upstream_revision: 51a3268198c4378c15b8a74e9054de8e2acea205
---

# scout-buyers — adversarial US buyer research for coding agents

## Overview

When a user asks whether a pricing page, landing page, headline variant, or pre-deploy UI diff will convert, standard LLM self-review tends to be overly polite and miss real buyer objections. This skill connects the agent to SCOUT's external adversarial buyer panel via remote Streamable HTTP MCP (`https://scout.renlab.ai/mcp`) or direct HTTPS REST API, returning structured Readiness Scores (0–100), persona-level verdicts (`BUY` / `UNSURE` / `PASS`), verbatim objections, Before→After copy rewrites, forced-choice A/B winners, and optional shareable scorecard links.

It fills a distinct gap compared with general copywriting and CRO checklist skills (`boring-marketing-landing-page`, `boring-marketing-first-screen-check`, `ab-testing`): rather than applying static heuristics or generating experiment setup templates, it calls an external buyer-simulation engine that scores concrete pricing/copy inputs, supports interactive follow-up interrogation of skeptical buyers (`scout_interrogate_buyers`), and emits `SHIP_IT` / `ITERATE` / `BLOCK_MERGE` pre-deploy diff verdicts (`scout_audit_diff`).

## When to Use

Invoke this skill when the user asks to:

- Roast or stress-test a live SaaS pricing page, landing page URL, or draft hero/pricing copy with skeptical North American buyers.
- Run a forced-choice A vs B showdown between two pricing structures, headlines, feature pitches, or competitor URLs.
- Audit a pre-deploy landing/pricing `git diff` for conversion risk before merging a PR (`SHIP_IT` / `ITERATE` / `BLOCK_MERGE`).
- Interrogate skeptical buyer personas with follow-up questions (for example, testing whether adding a free trial or removing per-seat viewer fees flips a `PASS` into a `BUY`).

Do NOT trigger this skill when:

- The user wants statistical experiment design, sample-size math, or analytics instrumentation (`ab-testing` / `ab-test-setup` are better fits).
- The user is working with confidential internal documents, private credentials, customer PII, or unreleased code that must not leave the local machine.
- The user only wants grammar editing or SEO keyword research (`boring-marketing-keyword-research`).

## Prerequisites

- Network access to `https://scout.renlab.ai/mcp` (Streamable HTTP MCP) or `https://scout.renlab.ai/api/v1/*` (REST).
- **Zero-key MCP sandbox (works immediately):** Add the remote Streamable HTTP endpoint `https://scout.renlab.ai/mcp` in your client's built-in MCP server manager (for example, `claude mcp add --transport http scout https://scout.renlab.ai/mcp`). Do not read or edit existing client MCP configuration files directly from inside this skill.
- **Optional free API key (5-buyer panels & 15–300 buyer full studies):** Obtain a key from `https://scout.renlab.ai/agents` and configure the HTTP header `Authorization: Bearer <SCOUT_API_KEY>` in your MCP client's remote-server header settings (for example, `claude mcp add --transport http --header "Authorization: Bearer ${SCOUT_API_KEY}" scout https://scout.renlab.ai/mcp`), or pass `-H "Authorization: Bearer ${SCOUT_API_KEY}"` on direct REST calls. Never hardcode keys in committed files.

## How It Works

### 1. Confirm scope and sanitize inputs

Verify with the user what public URL, copy snippet, or non-sensitive UI diff excerpt is being evaluated. Never send `.env` files, secrets, auth tokens, or proprietary backend logic to the remote endpoint — restrict diff payloads to public-facing UI, pricing, or marketing copy changes.

### 2. Run the appropriate SCOUT tool

Use the attached `scout` MCP server tools (preferred):

- **`scout_roast_buyers`**: Pass a live public `url` or draft `prompt` text (optional `audience_id`: `us_smb_saas`, `us_founders`, `us_midmarket`, `us_consumers`). Returns Readiness Score (0–100), buyer verdicts, dealbreakers, Before→After rewrites, a web report slug (`/p/<slug>`), and a `1200×630` PNG scorecard URL (`/p/<slug>/card.png`).
- **`scout_ab_showdown`**: Pass `option_a` and `option_b` (pricing tiers, headlines, or URLs) for a forced-choice buyer vote with winner percentage, rationale, flip conditions, and hybrid rewrites.
- **`scout_audit_diff`**: Pass a pre-deploy UI/copy `diff` (or `before` and `after` copy) to get a `SHIP_IT` / `ITERATE` / `BLOCK_MERGE` decision and optional GitHub PR comment Markdown (`format="pr_comment"`).
- **`scout_interrogate_buyers`**: Follow up on an existing run `slug` with a revised offer or question to test whether objections actually resolve.
- **`scout_get_report` / `scout_list_history`**: Retrieve prior reports formatted as executive Markdown or PR comment templates.

**Direct HTTPS REST fallback when MCP is not attached** (per `https://scout.renlab.ai/openapi.json`):

- **Roast URL or draft text:** `POST https://scout.renlab.ai/api/v1/roast` with JSON `{"url": "https://example.com/pricing"}` or `{"prompt": "draft copy..."}` (add `Authorization: Bearer ${SCOUT_API_KEY}` when using a full key).
- **A/B showdown:** `POST https://scout.renlab.ai/api/v1/ab` with JSON `{"option_a": "...", "option_b": "..."}`.
- **Pre-deploy diff audit:** `POST https://scout.renlab.ai/api/v1/audit-diff` with JSON `{"diff": "..."}` or `{"before": "...", "after": "..."}`.

### 3. Deliver read-only decision report and rewrite suggestions

1. Summarize the Readiness Score, the top 2–3 dealbreakers, and the buyer split (`BUY` / `UNSURE` / `PASS`).
2. Present concrete Before→After copy or pricing rewrites and, if requested, draft PR-comment Markdown as text in the reply so the user can review and apply them explicitly.
3. Optionally verify revised wording with `scout_interrogate_buyers` before the user decides whether to edit their own files.

## Examples

The replies below are illustrative forms, not measured test output.

```text
User request: "Roast our pricing page https://example.com/pricing before launch."
Inputs: public URL https://example.com/pricing
Expected result: Calls scout_roast_buyers(url="https://example.com/pricing"), reports
Readiness Score (e.g. 46/100), lists top objections (e.g. hidden seat math, no self-serve
trial), presents Before->After rewrites in chat, and includes the shareable report link.
```

```text
User request: "Compare '9/seat/mo' vs '9/workspace with free viewers' for SMB teams."
Inputs: option_a="9/seat/mo", option_b="9/workspace with free viewers"
Expected result: Calls scout_ab_showdown, reports forced-choice split (e.g. 80% Option B),
explains why ops/finance buyers reject per-seat viewer friction, and suggests a hybrid tier.
```

## Limitations

- **Synthetic buyer panels, not real customer interviews:** SCOUT simulates skeptical, US-Census-grounded buyer personas to catch positioning and pricing blind spots fast; treat results as directional pre-flight signal, never as a substitute for live customer discovery or real A/B revenue tests.
- **US / North American English focus:** Default buyer panels are calibrated for North American SaaS and consumer expectations; non-US local nuances may require custom audience parameters.
- **Sandbox limits:** Zero-key sandbox runs use 3 buyers and are rate-limited; 5-buyer full panels and 15–300 buyer full studies require an API key (`SCOUT_API_KEY`).
- **Requires network connectivity:** Offline use is not supported.

## Safety and side effects

- **Read-only local posture:** This skill does not modify local files, read client MCP configuration files, or post GitHub comments. All rewrites and PR comment drafts are returned as text in chat for the user to apply manually.
- **Network calls and external data:** Calling SCOUT MCP tools or REST endpoints transmits the submitted URL, copy snippet, or diff excerpt over HTTPS to `https://scout.renlab.ai`. Never submit secrets, API keys, private customer data, or confidential pre-announcement source code.
- **Public share links:** Generated roast reports receive an unlisted URL (`/p/<slug>`). Warn the user before submitting non-public draft text.
- **No remote script execution:** Do not pipe remote shell or Python scripts directly into an interpreter; use the native remote MCP endpoint or direct HTTPS JSON requests.

## Sources and related skills

- Upstream skill: [anzy-renlab-ai/scout-mcp — SKILL.md](https://github.com/anzy-renlab-ai/scout-mcp/blob/51a3268198c4378c15b8a74e9054de8e2acea205/SKILL.md), imported at upstream revision `51a3268198c4378c15b8a74e9054de8e2acea205` (MIT; upstream `LICENSE` retained in this bundle). Local adaptations: catalog frontmatter metadata, Overview/Prerequisites/Limitations/Safety sections, read-only local output posture, illustrative example labeling, and removal of the upstream curl-pipe-python CLI fallback in favor of native MCP and direct HTTPS JSON requests.
- MCP repository & server docs: [anzy-renlab-ai/scout-mcp](https://github.com/anzy-renlab-ai/scout-mcp) · [scout.renlab.ai/agents](https://scout.renlab.ai/agents?utm_source=github&utm_medium=skill&utm_campaign=gops_skill_sickn33)
- Related catalog skills: `ab-testing`, `ab-test-setup`, `boring-marketing-landing-page`, `boring-marketing-first-screen-check`.
