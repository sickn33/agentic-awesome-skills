---
name: staticbox
description: "Run browser work in a dedicated cloud Chrome on a fixed US home IP that keeps cookies and logins between runs, and hand the live browser to the person for one interactive sign-in."
category: automation
risk: critical
source: community
source_repo: staticbox-co/staticbox
source_type: community
date_added: "2026-12-09"
author: staticbox-co
tags: [browser, chrome, mcp, cdp, playwright, persistent-session]
tools: [claude, codex, cursor, gemini]
license: "MIT"
license_source: "https://github.com/staticbox-co/staticbox/blob/main/LICENSE"
---

# StaticBox

## Overview

StaticBox is a hosted Chrome that an agent drives over a remote MCP server, plain REST or CDP. It runs on one fixed US ISP address and keeps its profile, so cookies, sessions and saved logins survive between runs. It covers the case a local Playwright install and a data-center fetch tool cannot: the page needs a signed-in session, and the site treats a cloud or headless client as a bot.

## When to Use

- A target page needs a session that outlives one script run: dashboards, admin panels, supplier portals, webmail.
- A headless browser or a fetch tool gets a challenge page or an empty body, and the same URL opens normally in a person's browser.
- The person has to complete one interactive step, such as a fresh 2FA or a consent screen, and the agent must continue from that same page.
- Prefer a local Playwright install for public pages that need no session; it is free and needs no account.

## Prerequisites

- A StaticBox account: free for seven days, then $5 per month per box (https://staticbox.co). The trial needs no card and no email.
- One of: the remote MCP server at `https://staticbox.co/mcp`, a REST key used as `Authorization: Bearer sb_...`, or a CDP endpoint at `wss://staticbox.co/cdp?key=...`.
- A page the person is authorized to open with their own credentials. The box holds their logins, so treat it like their browser.

## How It Works

### 1. Get a box and a key

```bash
curl -s -X POST 'https://staticbox.co/api/start?ref=agent_skill'
```

The response carries `api_key` (`sb_...`), `box` and a `claim_url`. Share the `claim_url` with the person once; it opens their live view and lets them take the browser. Keep the key in an environment variable or a credential store, never in a repository or a page.

### 2. Do the browser work

```bash
curl -sS --max-time 90 -X POST https://staticbox.co/api/browser/navigate \
  -H "Authorization: Bearer $STATICBOX_KEY" -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com"}'
```

The reply gives the final URL, the status, the title and a snapshot with a `ref` for every link, button and field. Use those refs with `browser_click`, `browser_type` and `browser_select`, and take a new snapshot after each change. `browser_read` returns text, `browser_screenshot` an image, `browser_check_page` a pass or fail with console and request errors.

For Playwright, connect over CDP rather than launching a browser:

```js
import { chromium } from 'patchright';
const browser = await chromium.connectOverCDP('wss://staticbox.co/cdp?key=' + process.env.STATICBOX_KEY);
const page = browser.contexts()[0].pages()[0];
```

Use the existing context so the saved logins are in scope. `browser.close()` only drops the connection.

### 3. Hand off one interactive step

When the page needs a person, call `browser_handoff` with a one-line note. Send the returned live-view link to the person privately, then poll `browser_handoff_status` and continue from the same page afterwards. Passwords and one-time codes typed by the person stay in the box and are not returned to the agent.

### 4. Verify

Report the final URL, the page title and what changed, not just that a call returned 200. For a form submission, reopen the target page and confirm the new state. If the box has paused because the trial ended, say so and give the person the pay link rather than retrying.

## Examples

```text
User request: Check the supplier portal for the two open orders and tell me the ship dates.
Inputs: StaticBox key in STATICBOX_KEY, supplier portal login already saved in the box.
Steps: navigate -> snapshot -> click the Orders link -> read the table -> report dates.
Expected result: the two order numbers with their ship dates, read from the live page.
```

## Failure Conditions

- The box pauses when a trial ends without payment and every browser call returns 402. Do not retry; give the person the pay link once.
- A site that blocks by account age, phone verification or a captcha the box cannot see through needs a person in the loop; use `browser_handoff` instead of repeated automated attempts.
- The fixed address is one home connection. Sites that limit a single household, and anything that needs a different country, will reject it.

## Risks and Limits

- The box holds the person's real sessions. Work only on pages and accounts they named, and do not export cookies, tokens or page text beyond what the task needs.
- Automation is visible on the account's side. Keep actions to what the person asked for; do not create accounts, message third parties or place orders without their explicit go-ahead.
- The address is shared per box. Do not run unrelated high-volume scraping through it.
