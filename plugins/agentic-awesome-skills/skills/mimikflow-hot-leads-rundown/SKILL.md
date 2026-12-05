---
name: mimikflow-hot-leads-rundown
description: "Morning sales brief from a MimikFlow account over its MCP server: hot leads and their dated signals, who to call, drafts to approve, replies waiting, meetings. Read-only."
category: business
risk: safe
source: https://github.com/mohamedalani/mimikflow-mcp/tree/584bbbd7ca2ddf79cd0917f0af5f2f83f9ce5a10/skills/hot-leads-daily-rundown
source_repo: mohamedalani/mimikflow-mcp
source_type: official
date_added: "2026-12-04"
author: mohamedalani
tags: [sales, lead-generation, hot-leads, buying-signals, mcp, crm]
tools: [claude, codex, cursor]
license: MIT
license_source: https://github.com/mohamedalani/mimikflow-mcp/blob/584bbbd7ca2ddf79cd0917f0af5f2f83f9ce5a10/LICENSE
---

# MimikFlow hot leads rundown

> Imported from the official MimikFlow `hot-leads-daily-rundown` skill ([source](https://github.com/mohamedalani/mimikflow-mcp/blob/584bbbd7ca2ddf79cd0917f0af5f2f83f9ce5a10/skills/hot-leads-daily-rundown/SKILL.md), MIT, pinned at commit `584bbbd`). The Steps, Output format and Rules are the upstream text; Overview, When to Use This Skill, Prerequisites, Examples and Limitations were written for this catalog. Contributed by the MimikFlow founder.

## Overview

MimikFlow is a paid AI SDR service: it finds hot leads (dated buying signals such as fundraising, hiring or a new role; people who reacted to the user's posts or a competitor's; profile visitors), works them across LinkedIn, email and WhatsApp, finds their phone numbers for a call list, and books the meetings. This skill turns the user's MimikFlow account into a short morning brief through the MimikFlow MCP server. It only calls read tools: nothing is sent and no credit is spent.

## When to Use This Skill

- Use when the user asks for their daily rundown, their hot leads, who to call today or what is waiting for them in MimikFlow, and the MimikFlow MCP server is connected.
- Use when the user wants to know which AI drafts wait for approval and which conversations need a human answer, without acting on them yet.
- Do not use it to send, approve or reject anything: that needs an explicit, separate request from the user.
- Do not use it for prospect data outside MimikFlow; for generic lead research see `lead-signals`.

## Prerequisites

- A MimikFlow account (paid plans, 14-day free trial). Pricing: https://mimikflow.com
- The MimikFlow remote MCP server connected in the host: `https://mimikflow.com/api/mcp` (Streamable HTTP, OAuth 2.1 sign-in on mimikflow.com, no API key). Installing this skill alone does not connect the server.
- Network access to mimikflow.com. The read tools return the user's own prospect data (names, roles, companies, conversation excerpts) into the conversation.

## Steps

1. **Account health**: call `get_account_overview`. If a LinkedIn session error, a paused pipeline or a locked source shows up, put it first in the brief in one line.
2. **Hot leads**: call `list_hot_prospects` (no `campaign_id`, so the whole account). Keep the order it returns (hot first, then warm). For each of the top 5 to 10 prospects, note:
   - who (name, role, company);
   - why now: each signal with its date (profile view, reaction or comment on a post, with whose post; funding, hiring, launch, new leadership);
   - where things stand: already contacted or not, waiting for the user's answer, phone known or not;
   - the suggested actions the tool returns, with their price in credits.
3. **Who to call**: from the same answer, list the hot prospects with a known phone number first. For those without one, mention that a number lookup exists (`find_prospect_phone`, 3 credits per number found, France and USA only) but do not start it.
4. **Drafts to approve**: call `list_pending_messages`. Give the total, then for the oldest few: prospect, `channel` (LinkedIn, email or WhatsApp), one line of the draft and its `attention_reason`.
5. **Conversations waiting for a human**: call `list_escalations`. Give `leads_waiting_total` and, for each card, the prospect, the channel and the `reason`.
6. **Meetings**: call `list_meetings` for upcoming meetings, and `list_calls_to_review` for past calls with no outcome recorded yet.
7. **Credits** (only if a suggested action costs credits): call `get_credits` and give the balance.

If a MimikFlow tool is missing, tell the user to connect `https://mimikflow.com/api/mcp` and stop. Answer in the user's language and quote names, signals and dates exactly as the tools return them.

## Output format

Keep it scannable, under about 25 lines:

```text
Account: <one line, or "all good">
Call today: <name, company> - <signal, date> - <phone known / lookup possible>
Answer: <n> conversations waiting for you (<names>)
Approve: <n> drafts (<oldest: name, channel>)
Meetings: <today and upcoming> | <n> past calls to log
Suggested next steps: <2-3 concrete actions, with credit cost if any>
```

## Examples

Illustrative, not a measured run:

```text
User request: "What's on my plate in MimikFlow this morning?"
Inputs: MimikFlow MCP server connected, account with active campaigns
Expected result: a brief in the format above, built only from get_account_overview,
list_hot_prospects, list_pending_messages, list_escalations, list_meetings,
list_calls_to_review (and get_credits when a suggestion costs credits); no send, no spend.
```

## Rules

- This skill sends nothing and spends nothing. Do not call `approve_pending_message`, `reply_to_lead`, `contact_by_email` or `find_prospect_phone` with `confirm=true`, `buy_credits`, or any other write tool here.
- When the user wants to act on the brief, confirm each send or paid action with them first, one by one.
- If a tool returns an error or a plan restriction, report it plainly and continue with the other sections.

## Limitations

- Requires a MimikFlow account and the connected MCP server; it does nothing without them.
- `list_meetings` only shows meetings booked through a connected calendar, so it can undercount.
- Phone lookups only cover prospects in France and the USA.
- The brief reflects the account at the time of the calls; signals are those MimikFlow recorded, not an exhaustive market view.

## Safety and side effects

Read-only (`risk: safe`): the skill calls MimikFlow read tools over OAuth with the user's own account. Prospect data returned by the tools enters the conversation. No message leaves, no credit is debited, no setting changes.

## Sources and related skills

- Upstream skill and plugin: https://github.com/mohamedalani/mimikflow-mcp
- MimikFlow MCP documentation: https://mimikflow.com/features/mcp
- Related: `lead-signals`, `hubspot-integration`
