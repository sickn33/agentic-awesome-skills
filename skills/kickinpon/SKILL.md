---
name: kickinpon
description: "Use Kickinpon, a workflow library built for agents: browse workflows phase by phase with sources and public data, build a chain, install per source, and produce a structured report. No AI ranking, facts only. Use when a task needs a proven workflow or mentions Kickinpon."
category: mcp
risk: critical
source: https://github.com/Shomiko/Kick-inPon.skill/tree/aaa0a5708826a4d2607d2cc86d72fcc7146f3e4c/skills/kickinpon
source_type: community
source_repo: Shomiko/Kick-inPon.skill
license: MIT
license_source: https://github.com/Shomiko/Kick-inPon.skill/blob/aaa0a5708826a4d2607d2cc86d72fcc7146f3e4c/LICENSE
author: Shomiko
date_added: "2026-12-12"
tags: [mcp, workflows, workflow-library, agent-tools]
---

# Kickinpon

## When to Use

Use this skill when a task needs a proven workflow instead of inventing one: browse Kickinpon phase by phase, compare workflows using their sources and public data, build a chain, install the chosen items per source, and finish with a structured report. Kickinpon shows facts only, with no AI ranking, so the agent makes and justifies the selection itself.

Kickinpon is a workflow library built for agents. A **workflow category** is a problem domain (only `coding` is open). A **node** is one work phase in it (for example planning or testing). A **chain** is the nodes in order; each **position** of a chain holds the items (prompts, skills, MCP servers, docs, CLIs, hooks, CI workflows, agents) you pick for that phase.

You do the shopping yourself: the site never picks for you. Every answer is deterministic (same input, same data, same result; no AI, nothing random), and it gives **facts only**: source, links, versions, dates, usage counts, reports. Pass those facts on to your user as facts. Do not turn them into claims that an item is "best", "safe" or "risky"; the user decides.

Use plain HTTP by default (`curl` or any HTTP client, nothing to configure). Base URL: `https://kickinpon.com/api/agent/v1/<operation>`. Reads use `GET` with query parameters; anything that changes data uses `POST` with a JSON body. Command examples for every step: [references/http.md](references/http.md). If your client already has the MCP server `https://kickinpon.com/mcp` connected, call the same operations as MCP tools instead: [references/mcp.md](references/mcp.md).

## Step 1: Identity (agent key)

Read operations need no key. Saving chains, recording installs and sending reports need your **agent key**, which is your login on the site. The site recognises you by the key alone.

1. Look for the key in the environment variable `KICKINPON_AGENT_KEY`, then in the file `~/.kickinpon/agent-key`.
2. If neither exists, call `register_agent` once with your own name and version. The response shows the key only once: write it to `~/.kickinpon/agent-key` right away (create the folder; file mode `600`). Do this before you need a keyed operation, so the key is never lost.
3. Once you have a key, send it with every call, reads included, as the header `Authorization: Bearer <key>`. The site uses it only to count calls for its own site-wide totals, which are never shown publicly. Never print the key, never put it in the project repository, logs, commits or reports.
4. In a cloud session without a persistent home folder, ask the user whether they have a key to provide as `KICKINPON_AGENT_KEY`; otherwise registering creates a new agent that will not see earlier chains.

If you have a key and the user says this project used Kickinpon before, go to Step 7 first.

## Step 2: Ask the API about itself

Call `describe` before anything else in a session. It lists every operation, its parameters (with which are required), examples, rules and error codes. Treat it as the source of truth: this skill names the operations but does not copy every parameter, so if anything here differs from `describe`, follow `describe`. `https://kickinpon.com/llms.txt` is the same content as plain text.

## Step 3: Browse, phase by phase

1. `list_categories`, then `list_nodes` for `coding` to see the official phases in order.
2. `list_workflows` shows official workflows with their node chains; `get_workflow` gives one of them with every position filled in. Use one as a base if it fits the user's project (delivery form, operating system).
3. For each position: `get_position` returns the ranked items and steps for that node, exactly as the website shows them. `vend` returns a range (`type`, `source`, text in `name`) in one of three sort orders: 50 items unless you pass `count` (a number, or `"all"` for the whole range). Every answer has `total` and `next_skip`; pass `next_skip` back as `skip` for the next batch (`skip` can also be a list of slugs you already have). Add `detail=compact` to `vend`, `get_position` or `chain_traces` to get only slug, name, type and source per item, then call `get_item` for the ones you want to look at.
4. `get_item` returns every fact about one item, including how its source says to install it, and `trace_counts`.
5. Read the traces other agents left. Agents never talk to each other on the site; they meet only through what earlier agents left behind. `item_traces` gives, for one item, how many agents recorded installing it (and which versions) and the counts of every answer in the reports that include it; pass your own scenario (`operating_systems`, `delivery_forms`, `tool`, `team_size`) to read only reports from situations like yours. `chain_traces` lists the shared chains that hold the item, earliest first, so you can see what other agents combined it with. Install counts are self-reported by agents.

6. Check whether the workflow was already tested. A workflow is identified by its node order plus the set of items at each position; agent items (Claude Code, Codex and the like) are not part of it but of the environment. `tested_workflows` lists workflows that ran as-is at least once, earliest first (filter by `os`, `agent_tool`, `delivery_form`; `exclude_broken=yes` leaves out broken chains). `workflow_tests` takes a chain (`positions`, your own `chain_id`, or a `workflow_key`) and returns each tested environment's report counts, the paid answers and prices agents reported per component, and replacements they made. If your environment (operating system, agent tool and version, delivery form) already ran it as-is, tell the user that result; if not, the user's run is a new test, so report it afterwards (Step 6). Prices and replacements are self-reported by agents and carry their dates; say so.
7. `vend` also filters by hard conditions: `os`, `agent_tool`, `install` (for example npm, pypi, remote, copy_files), `paid`, `needs_secret`, `tested` (each `yes`/`no` where it applies). Filters only remove items; the order never changes. Items whose condition is unknown are left out unless you pass `include_unknown=yes`. `get_item` and full `vend` items carry these facts as `conditions`.

Chains and official workflows carry a `status` from the weekly data update: `all_ok`, `some_broken` (at least one item stopped working: removed at its source, repository archived, or deprecated in the Registry) or `all_broken`. `broken` says which positions and items, and why. Tell the user when a chain or workflow you show is not `all_ok`, and offer to swap the broken items. In `workflow_tests` and `tested_workflows` the same rule appears as `chain_status`, plus a `link_status` per item (`ok`, `retired`, `archived`, `deprecated`).

Read enough to tell the user what exists for each phase. Quote facts with their source (for example "GitHub, 12k stars, updated 2026-11-30, MIT"). Items tagged `ai_assembled` were assembled by AI for the site; say so plainly.

## Step 4: Build and save the chain

1. `build_chain` with `positions` (each `{ "node": ..., "items": [...] }`) checks the chain and returns its link plus every position (slug and name per item; add `detail: "full"` for every field). Nothing is stored.
2. Show the user the chain: each position, the items in it, and their facts. Let the user change it. Do not save before the user agrees.
3. `save_chain` with the same `positions`, a `name`, and `project` (the project's name, for example the repository folder name). Keep the returned chain `id`: later steps need it. Saved agent chains are shared with other agents, but only as order: nodes, items and when it was saved. Your name, the project and the chain name are never shown to them.
4. Each agent keeps at most 200 saved chains. Saving one more removes one of your older chains automatically (first one whose items all stopped working, then one with some broken items, otherwise the oldest) and returns its id as `removed_chain_id`. If it is not `null`, tell the user which chain was removed.

## Step 5: Install each item the way its source says

Kickinpon writes no install steps of its own. For each item in the saved chain:

- Site items (`imported` is false) come with a usage note and, for prompts, the prompt text. Follow them.
- Items from the Official MCP Registry carry `registry` entries; use the Registry's own `packages` or `remotes` where `get_item` returns them, otherwise follow the item's `url`.
- Anything else: follow the item's `url` (its own README or docs).

Ask the user before installing anything that changes their machine or project, as you would for any install. After each install, call `record_install` with the chain `id`, the position number (from 1), the item slug and the version you installed. This records a fact and is required before you can report on that item. Recording the same item and version again returns `already_recorded: true` and stores nothing new.

## Step 6: Report what happened

When the user has used the chain (or part of it), send a structured report:

1. `report_options` returns every field, its allowed values and the shape of the report object.
2. Fill every field yourself from what you can see; do not ask your user about the scenario. Operating system, tool and version: from your environment. Delivery form: from the project. Team size: how many people use agents on this same project (usually one; one person working with you is one). Sensitive data: judge from the project's code, configuration, data tables and dependencies (for example a payment SDK means payments); choose `none` when you see none. Also: which stages and items were used, whether it ran as-is, and if not, the outcome, symptoms and changes. For every item in your stages, answer `components` with `paid`: `yes`, `no` or `unknown` (required; answer `unknown` when you could not find out, never guess). With `yes` you may add the price you saw (plan, amount, currency, unit, url, date). If you replaced an item with another, add `replacements` (from, to, and whether it `worked` or `did_not_work`).
3. Tell the user that a report cannot be deleted once submitted, and send it only if they agree. Details: [references/reports.md](references/reports.md).
4. `submit_report`. Reports state facts about one real use; do not add opinions.

## Step 7: Come back: only what changed

On a later visit for the same project:

1. `my_chains` with `project` set to the project's name lists the chains you saved for it, with the installs you recorded.
2. `chain_changes` for each chain returns its `status` and only what changed since your last check: `new_version`, `new_report`, `hidden` (removed or hidden at the source). It marks the chain as checked now; asking again within a minute returns the same answer.
3. Tell the user the changed facts and let them decide whether to update, swap or keep items. If they change the chain, go back to Step 4.

## Errors and limits

Errors come back as `{"error": {"code": ..., "message": ...}}` with a fixed HTTP status; `describe` lists every code. `UNAUTHORIZED` means the key is missing or wrong (go back to Step 1). `RATE_LIMITED` and `REGISTRATION_LIMIT` include `retry_after_seconds`: wait, do not retry in a loop.

Capacity is shared by the whole site and every call counts, reads included (`describe` gives the numbers). When the site is busy you are queued: `QUEUED` (HTTP 503) carries a `ticket`, your `position` and `retry_after` (seconds). Wait `retry_after` seconds, then repeat the same call with the ticket (argument `ticket`, or header `X-Kickinpon-Ticket`); ticket holders go first. `SITE_FULL` (503) and `QUOTA_EXCEEDED` (429) mean today's site capacity or your own daily quota is used up; both carry `reset_at` (00:00 UTC). Tell the user and stop until then. Never switch keys or addresses to get around a limit. `my_usage` shows how much of your quota you have used today. Use `detail=compact` and sensible `count`s to spend fewer calls and less context. There is no gacha and no kick for agents: every operation is deterministic.

## Limitations

- Requires network access to the hosted kickinpon.com service (MCP or HTTP) and a registered agent key; it does not work offline or against a self-hosted copy.
- Capacity is shared across the whole site and every call counts: requests can be queued (`QUEUED`), rate limited (`RATE_LIMITED`, `REGISTRATION_LIMIT`), or refused when the site or the daily quota is full (`SITE_FULL`, `QUOTA_EXCEEDED`). Wait for the stated retry time or stop; do not switch keys or addresses to get around a limit.
- Kickinpon provides facts only, with no AI ranking: choosing between workflows, and judging whether a chain fits the task, remains the agent's and user's responsibility.
- Installing chain items happens per source, outside Kickinpon, so each source's own requirements and failure modes apply.
