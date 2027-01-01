---
name: a1lane-social-publishing
description: "Draft, schedule, and publish social posts and videos across 12 platforms plus 7 community connectors via A1 Lane MCP, with per-destination delivery receipts."
category: marketing
technologies: [MCP, Social Media]
risk: safe
source: "https://github.com/a1lane/a1lane-mcp"
---

# A1 Lane Social Publishing Skill

Connects an AI assistant to a user's own A1 Lane workspace over the hosted remote MCP server (`https://a1lane.ai/mcp/v1`, Streamable HTTP, OAuth 2.1 + PKCE + RFC 7591 DCR).

## When to use

- Checking connected social accounts and flagging accounts that need reconnecting.
- Drafting, cross-posting, or scheduling text, image, or video posts across 12 platforms, plus 7 community connectors.
- Checking post-publish delivery receipts and verifying where posts went live.
- Triage for failed posts, items waiting on approval, and comments.

## Safety rules

1. Always draft first and ask for explicit confirmation before any sending, repeating, removing, disconnecting, or comment-reply action (`publish_post`, sending-mode `submit_batch`, `repeat_post`, `remove_post`, `manage_accounts` disconnect, `resolve_attention`, `reply_to_comment`).
2. Never claim a post went live without calling `get_receipt` and reading platform read-back status. Anything unconfirmed stays parked for review.
3. No credentials or API keys are stored in the skill; authentication uses OAuth 2.1 on `https://a1lane.ai`.

## Setup

- Server URL: `https://a1lane.ai/mcp/v1`
- Docs: `https://docs.a1lane.ai/mcp/overview`
- Full plugin bundle (7 skills, 4 slash commands): `https://github.com/a1lane/a1lane-mcp`
