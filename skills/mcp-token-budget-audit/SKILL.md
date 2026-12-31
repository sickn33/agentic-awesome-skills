---
name: mcp-token-budget-audit
description: "Zero-dependency stdio MCP proxy and JSON payload trimmer (mcpslim) that compacts verbose tools/list descriptions, strips noisy JSON keys, and diagnoses LLM JSON drift locally."
category: developer-tools
risk: safe
source: https://github.com/open-data-benchmarks/mcpslim
source_type: community
source_repo: open-data-benchmarks/mcpslim
license_source: https://github.com/open-data-benchmarks/mcpslim/blob/f6e38ef446d6512da99c899cd0e0cf739a88112d/LICENSE
license: MIT
date_added: "2026-12-30"
author: open-data-benchmarks
tags: [mcp, token-budget, context-optimization, stdio-proxy, cli, offline, developer-tools]
---

# MCP Token Budget Trimmer & Drift Checker (`mcpslim`)

## Overview

[`mcpslim`](https://github.com/open-data-benchmarks/mcpslim) (MIT, zero runtime dependencies) wraps noisy stdio MCP servers to compact top-level `tools/list` descriptions and trim oversized JSON tool `content` payloads (dropping noisy metadata keys such as `avatar_url`/`_links`/`raw_html`, capping lists at 12 items, strings at 320 chars, and nesting depth at 5). When rebuilding each tool entry in `tools/list`, the wrapper preserves `name`, `description`, `annotations`, and `inputSchema`, and omits optional tool fields such as `outputSchema` and `title`.

After the package is cached locally (the first `uvx` invocation downloads `mcpslim-proxy==0.1.2` from PyPI), `mcpslim` itself makes no outbound network calls and collects no telemetry; when wrapping an upstream MCP server, it forwards stdin/stdout/stderr and inherits the environment of the wrapped child process. It also includes a local `json-drift` validator for catching Markdown-fenced, trailing-comma, or truncated JSON outputs.

## When to Use

- When noisy search, browser, or API MCP servers return bloated JSON payloads or verbose tool descriptions that exhaust model context windows.
- To test payload reduction on a saved JSON response before wiring the proxy (`mcpslim slim`).
- To validate raw LLM JSON outputs for structural drift (`mcpslim json-drift`).

## Quick Start

Ask before fetching or executing the pinned package. Review its provenance in an isolated environment.

```bash
# Wrap an existing stdio MCP server to compact tool descriptions and trim JSON content payloads
uvx --from mcpslim-proxy==0.1.2 mcpslim -- <existing-mcp-server-command>

# Test payload trimming locally on a saved JSON file (or stdin)
uvx --from mcpslim-proxy==0.1.2 mcpslim slim sample.json

# Check the built-in sample (or a saved raw LLM JSON file) for structural drift
uvx --from mcpslim-proxy==0.1.2 mcpslim json-drift --sample
```

## Capabilities

1. **Zero-Dependency Local Proxy**: Standard-library Python/Node implementation; intercepts JSON-RPC stdio traffic locally without adding external network calls.
2. **Tool Description & JSON Payload Trimming**: Compacts top-level `tools/list` descriptions to 110 characters while keeping `name`, `description`, `annotations`, and `inputSchema` (dropping `outputSchema`, `title`, and other optional tool fields), and prunes noisy metadata keys, empty fields, and oversized arrays/strings from JSON tool responses.
3. **Deterministic JSON Drift Diagnostics**: Flags Markdown code fences, prose preambles, trailing commas, and truncated EOFs on raw JSON inputs. Required-key and field-type checks apply to the built-in `--sample` fixture; on user-supplied files, the pinned CLI validates JSON structure without enforcing custom required-key schemas.

## Safety & Scope

- Local stdio proxy with no built-in telemetry; wrapped MCP servers still retain whatever network access or credentials you pass to their own environment.
- **Schema & Payload Modification Risk**: Trimming alters JSON tool responses (removing noisy keys like `trace_id`, replacing deep values with `"[max_depth]"`, and adding `{"_omitted_items": N}` to truncated arrays) and omits `outputSchema`/`title` from `tools/list`. Do not wrap MCP tools whose clients require exact unmodified JSON or `outputSchema` validation.
- **Informational `stderr` Hint**: When `mcpslim --` or `mcpslim slim` trims a payload of at least 400 bytes by 50% or more, the pinned CLI may print an optional informational fallback line with external URLs to `stderr` (`json-drift --sample` does not emit this line).
- Licensed under MIT (`LICENSE` included in this directory).
