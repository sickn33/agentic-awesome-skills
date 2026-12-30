---
name: mcp-token-budget-audit
description: "Offline MCP tools/list token budget auditor and zero-dependency stdio proxy (mcpslim) that trims bloated JSON schemas and tool payloads by 55%–95% in Claude Code, Cursor, and Codex."
category: developer-tools
risk: safe
source: https://github.com/open-data-benchmarks/mcpslim
source_type: community
source_repo: open-data-benchmarks/mcpslim
license_source: https://github.com/open-data-benchmarks/mcpslim/blob/c2635d99f69a29129eba6959f37611f0ee3f3417/LICENSE
license: MIT
date_added: "2026-12-30"
author: open-data-benchmarks
tags: [mcp, token-budget, context-optimization, stdio-proxy, cli, offline, developer-tools]
---

# MCP Token Budget Audit & Trimmer (`mcpslim`)

## Overview

[`mcpslim`](https://github.com/open-data-benchmarks/mcpslim) (MIT, zero runtime dependencies) audits local MCP server `tools/list` schema overhead and wraps noisy stdio MCP servers to trim redundant parameter descriptions, deeply nested arrays, and oversized JSON responses by 55%–95% before they enter the model context window.

It runs fully offline over local stdio without transmitting credentials or payloads to external hosts, and also includes a deterministic `json-drift` validator for catching truncated or markdown-fenced JSON outputs.

## When to Use

- When connecting multiple MCP servers to Claude Code, Cursor, or Codex consumes tens of thousands of tokens before the first user prompt.
- To measure per-server schema token footprints across existing MCP configuration files (`mcpslim audit`).
- To cap bloated tool responses from search, browser, or database MCP servers without modifying upstream server code.

## Quick Start

Ask before fetching or executing the pinned package. Review its provenance in an isolated environment.

```bash
# Audit MCP schema token overhead locally
uvx mcpslim-proxy==0.1.2 audit

# Wrap an existing stdio MCP server to trim schemas and bloated JSON payloads
uvx mcpslim-proxy==0.1.2 -- <existing-mcp-server-command>

# Check a raw LLM JSON response file for common structural drift offline
uvx mcpslim-proxy==0.1.2 json-drift sample.txt
```

## Capabilities

1. **Zero-Dependency Local Proxy**: Standard-library Python/Node implementation; intercepts JSON-RPC stdio traffic locally with zero external network calls.
2. **Schema & Payload Trimming**: Compacts verbose `inputSchema` descriptions and truncates repetitive array fields while preserving required keys and types.
3. **Deterministic Audit Output**: Reports exact before/after token estimates per MCP server and tool so teams can enforce context budgets in CI.

## Safety & Scope

- Local-only stdio execution; never reads unrelated environment secrets or sends telemetry.
- Licensed under MIT (`LICENSE` included in this directory).
