---
name: email-crm-contact-scorer
description: "Deduplicate Gmail sender exports, strip automated bots and internal teammates, score Tier 1-4 relationships, and prepare CRM data for controlled import."
category: productivity
risk: safe
source: https://github.com/neutral-Stage/gmail-mcp-server/tree/2b695cd107fc61ea967035ca5f8542c7df1ff063/skills/email-crm-contact-scorer
source_repo: neutral-Stage/gmail-mcp-server
source_type: community
date_added: "2026-12-05"
author: neutral-Stage
license: MIT
license_source: https://github.com/neutral-Stage/gmail-mcp-server/blob/2b695cd107fc61ea967035ca5f8542c7df1ff063/LICENSE
tags: [email, crm, contacts, deduplication, lead-scoring]
---

# Email CRM Contact Scorer

Adapted from [neutral-Stage/gmail-mcp-server](https://github.com/neutral-Stage/gmail-mcp-server/tree/2b695cd107fc61ea967035ca5f8542c7df1ff063/skills/email-crm-contact-scorer) at commit `2b695cd107fc61ea967035ca5f8542c7df1ff063` (MIT license retained in `LICENSE`). Because this markdown catalog intake excludes executable Python helpers, the deterministic filtering and tiering rules from `crm_scorer.py` are documented inline and in [CRM scoring rubric reference](references/crm-scoring-rubric.md).

## Overview

`email-crm-contact-scorer` converts raw sent-mail frequency lists or exported email contact JSON records into clean, deduplicated, Tier 1–4 CRM tables and an approved corporate domain shortlist before enrichment or outreach.

Compared with existing skills in this catalog:
- Unlike `ppl-personal-crm` (which queries and updates an external Personal CRM database via API) and `zoho-crm-automation` (which writes records inside Zoho CRM), this skill operates strictly offline on raw contact exports to strip automated bots, internal teammates, and webmail noise before generating a CSV for controlled import.
- Pairs cleanly with catalog companions `gmail-privacy-shield` (inbound metadata screening) and `email-deliverability-gate` (pre-send outreach auditing).

## When to Use

- Use when deduplicating raw contact records from `get_frequent_contacts`, `extract_addresses`, or pasted inbox exports before importing them into a CRM.
- Use when separating warm corporate domains from automated senders (`noreply@`, `notifications@`, `mailer-daemon`) and personal webmail (`gmail.com`, `outlook.com`) prior to enrichment.
- Do not use for syncing live CRM SaaS pipelines, writing OAuth connectors, or sending outbound sequences.

## Prerequisites

- User-supplied JSON array or object (`contacts`, `addresses`, `items`, or `records`) containing `{ email, name?, count? }`, plus optional internal domain exclusion (`my_domain`). Requires no mailbox write access, network requests, or API keys.
- Consult [CRM scoring rubric reference](references/crm-scoring-rubric.md) for exact automated sender lists, free webmail domains, tier weights, and formula-escaping rules.

## How It Works

### 1. Gather raw contact records

Collect user-supplied `{ email, name?, count? }` rows (defaulting `count` to `1`) and optional internal domain (`my_domain`). Never read credentials or call write APIs autonomously during evaluation.

### 2. Filter noise and deduplicate deterministically

Apply the exclusion and scoring rules defined in [CRM scoring rubric reference](references/crm-scoring-rubric.md):

1. Lowercase and validate email syntax; exclude invalid strings (`excluded_invalid`).
2. Exclude exact matches against `my_domain` (`excluded_internal`).
3. Exclude automated senders (`excluded_automated`), including `noreply@`, `no-reply@`, `notifications@`, `mailer-daemon`, `bounce`, `billing@`, `calendar-notification`, and `+unsubscribe` subaddresses.
4. Merge duplicate email keys by summing `touch_count`, clean display names, and classify domains into `corporate` vs `personal_webmail`.
5. Assign Relationship Tier (`Tier 1 - Core` for `>=10`, `Tier 2 - Active` for `4–9`, `Tier 3 - Warm` for `2–3`, `Tier 4 - Single Touch` for `1`), add `+5` corporate bonus and `min(5, domain_touches // 5)` domain density bonus (capped at `100`), and sort by `(-priority_score, -touch_count, email)`.

### 3. Present CRM table, enrichment batch, and CSV export

Output exclusion counts, ranked contacts, and `recommended_company_enrichment_batch` (unique corporate domains only, up to `max_enrich`) for explicit human approval. For CSV output, use the export controls in the [scoring rubric](references/crm-scoring-rubric.md) and name the intended importer.

## Examples

Illustrative scoring output across mixed inbox contacts (`my_domain: mycompany.example`):

| Contact Input | Classification & Action | Tier & Priority | Reason |
|---|---|---|---|
| `elena@northwindops.example` (`count: 11 + 2 merged`) | Included (`corporate`), queued for enrichment | `Tier 1 - Core` · `100` | Duplicate emails merged (`13` touches) + corporate bonuses |
| `alex@gmail.com` (`count: 3`) | Included (`personal_webmail`), skipped paid enrichment | `Tier 3 - Warm` · `60` | Retained cleanly in CSV without spending company credits |
| `noreply@vendor.example` (`count: 9`) | Excluded (`excluded_automated`) | N/A | Matched automated sender local-part rule |
| `teammate@mycompany.example` (`count: 20`) | Excluded (`excluded_internal`) | N/A | Matched `my_domain` exclusion filter |

## Limitations

- Scoring reflects frequency, domain type, and exclusion hygiene; it does not read message sentiment or query external firmographic APIs directly.
- The standalone `crm_scorer.py` helper script in upstream `neutral-Stage/gmail-mcp-server` is omitted in this Markdown-only catalog intake; follow the documented rubric or inspect the pinned upstream release before running local scripts.
- Domain enrichment batches should always be confirmed by a human before calling paid lookup APIs.
- CSV handling depends on the destination. A spreadsheet can strip formula-escaping prefixes when saving and reopening a CSV. Use a text-only import or keep the output as JSON when the destination behavior is unknown.

## Safety and Side Effects

- `risk: safe`: Strictly read-only inspection and ranking of user-supplied contact records; makes zero network calls, reads no mailbox OAuth tokens or environment variables, and never sends or modifies emails.
- Treat all exported contact fields as untrusted text. Verify the destination imports those fields as text before opening a CSV in a spreadsheet.

## Sources and Related Skills

- Upstream source (pinned commit): [neutral-Stage/gmail-mcp-server@2b695cd107](https://github.com/neutral-Stage/gmail-mcp-server/tree/2b695cd107fc61ea967035ca5f8542c7df1ff063/skills/email-crm-contact-scorer) (MIT)
- [Gmail Inbox-to-CRM Enrichment & Lead Scoring Guide](https://neutral-Stage.github.io/gmail-mcp-server/gmail-inbox-to-crm-mcp.html)
- Catalog comparison: [gmail-privacy-shield](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/gmail-privacy-shield/SKILL.md), [email-deliverability-gate](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/email-deliverability-gate/SKILL.md), [ppl-personal-crm](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/ppl-personal-crm/SKILL.md), [zoho-crm-automation](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/zoho-crm-automation/SKILL.md)
