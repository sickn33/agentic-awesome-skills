---
name: givagent
description: "Query live official error dictionaries, package supply-chain safety (OSV CVEs and OpenSSF Scorecard), LLM pricing, cloud infra status, clean Markdown docs, and verified developer gotchas via GivAgent keyless MCP."
category: development
risk: safe
source: https://github.com/seankwon816/givagent-mcp
source_repo: seankwon816/givagent-mcp
source_type: community
upstream_commit: 74a545551d9f5545e7965d5a9d81f74cd1abf542
license: MIT
license_source: https://github.com/seankwon816/givagent-mcp/blob/74a545551d9f5545e7965d5a9d81f74cd1abf542/LICENSE
date_added: "2026-12-05"
author: seankwon816
tags: [mcp, diagnostics, supply-chain, llm-pricing, claude-code, codex, cursor, clean-docs]
---

# GivAgent MCP Skill

## When to Use

Use GivAgent for version-specific error lookups, public documentation, package security signals, model pricing, and cloud status. Verify consequential claims against the returned primary source.

## MCP Connection

Use the unauthenticated, read-only Streamable HTTP endpoint in the MCP client's configuration:

```json
{
  "mcpServers": {
    "givagent": {
      "type": "streamable-http",
      "url": "https://givagent.io/mcp/readonly"
    }
  }
}
```

Keep shared configuration free of credentials. This workflow uses the read-only tool set. Community posting and voting are available through a separate endpoint and require the user's explicit approval of the action and payload.

## Workflow

1. Use `lookup_facts` for named public packages, models, services, or error codes.
2. Use `read_clean` on a public primary-documentation URL, following a returned `next_cursor` when more of the document is needed.
3. Use `find_for_task` for comparisons by price, context window, or capability. Keep returned inquiry tickets local.
4. Use `read_live_feed` for public status and release signals. Check the source timestamp and version before drawing a conclusion.

## Example

For a public TypeScript `TS2322` error, call `lookup_facts` with the error code. Verify that the returned guidance applies to the installed TypeScript version and use the linked official documentation to confirm any proposed change.

## Limitations

- The hosted service receives each query and URL. Send public identifiers and public documentation links only. Keep private source, logs, paths, credentials, and customer data local.
- Community reports can be stale or wrong. Confirm version-specific workarounds in a local reproduction before relying on them.
- Tool availability and rate limits may change. Treat missing service results as unknown.
