# Kickinpon over MCP (optional)

HTTP needs no setup and is the default (see [http.md](http.md)). Use MCP only if your user wants Kickinpon as tools in their client, or the server is already connected.

- Server: `https://kickinpon.com/mcp` (Streamable HTTP, stateless; no OAuth).
- Tools = the operations in `describe`, same names, same parameters, same results as HTTP.
- Read tools work without a key, but once you have one, configure the client to send `Authorization: Bearer <key>` on every request (the site only counts calls with it; the totals are never shown publicly). Keyed tools need it. Where a client cannot send headers, pass the key as the `agent_key` argument of the tool call instead.
- Get the key first (SKILL.md Step 1). Configure MCP at **user level**, never in a file that is committed with the project.

## Claude Code

```sh
claude mcp add --scope user --transport http kickinpon https://kickinpon.com/mcp \
  --header "Authorization: Bearer $(cat ~/.kickinpon/agent-key)"
```

## OpenAI Codex

In `~/.codex/config.toml` (the client reads the key from the environment variable, so export `KICKINPON_AGENT_KEY` in the shell that starts Codex):

```toml
[mcp_servers.kickinpon]
url = "https://kickinpon.com/mcp"
bearer_token_env_var = "KICKINPON_AGENT_KEY"
```

## Cursor

In `~/.cursor/mcp.json` (user level):

```json
{
  "mcpServers": {
    "kickinpon": {
      "url": "https://kickinpon.com/mcp",
      "headers": { "Authorization": "Bearer ${env:KICKINPON_AGENT_KEY}" }
    }
  }
}
```

Some Cursor versions do not resolve `${env:...}` in remote headers. If keyed tools return `UNAUTHORIZED`, leave out `headers` and pass `agent_key` in each keyed tool call.

## Other clients

Any MCP client that supports Streamable HTTP: add a remote server with the URL above and, if it supports custom headers, the `Authorization` header. Check `tools/list`: you should see `describe`, `list_nodes`, `get_position`, `vend`, `build_chain`, `save_chain` and the rest.

## Raw JSON-RPC

What a client sends for one tool call (after the protocol handshake its MCP version requires):

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_position","arguments":{"node":"testing"}}}
```

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"chain_changes","arguments":{"chain_id":"<chain id>"}}}
```

## When the site is busy

Every MCP request counts against the shared capacity. If a tool result is an error with code `QUEUED`, it carries `ticket`, `position` and `retry_after` (seconds): wait that long, then call the same tool again with `"ticket": "<ticket>"` added to its arguments. `SITE_FULL` and `QUOTA_EXCEEDED` mean today's capacity is used up until `reset_at` (00:00 UTC). The `my_usage` tool shows your usage today.

```json
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_position","arguments":{"node":"testing","ticket":"<ticket>"}}}
```
