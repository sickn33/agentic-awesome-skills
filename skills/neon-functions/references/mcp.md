# MCP servers on Neon Functions

A [Model Context Protocol](https://modelcontextprotocol.io) server is a textbook Neon Functions workload: it's a long-running HTTP handler that an AI client (Cursor, Claude, ChatGPT, an agent) calls to discover and invoke tools, and those tools usually read and write a database. Running it as a Neon Function puts the MCP server's compute next to its Postgres data, gives it a public HTTPS URL, and lets it branch with the rest of your backend — each branch gets its own MCP server against its own isolated data.

MCP's **streamable HTTP transport** is a plain `POST`/`GET` on a single endpoint (conventionally `/mcp`), so it maps directly onto a function's web-standard `fetch` handler — no `upgrade` method or extra protocol like [WebSockets](../SKILL.md#websocket-servers) needed. A Hono app is the simplest host.

## The server

This example sketches a read-only count. Implement the imported guards and lifecycle helpers before use. Validate the resource, issuer, signature, expiry, user, tenant and scopes for every request. Require an exact allowlist for any Origin header, enforce body limits before parsing and use a least-privilege database role.

Two packages do the work: the official [`@modelcontextprotocol/sdk`](https://github.com/modelcontextprotocol/typescript-sdk) (defines the server and its tools) and [`@hono/mcp`](https://github.com/honojs/middleware/tree/main/packages/mcp) (bridges MCP's streamable HTTP transport to a Hono route). Tools query Postgres through Drizzle on a module-scope `pg` pool, exactly like any other function (see [Connecting to Postgres](../SKILL.md#connecting-to-postgres)).

```typescript
// src/index.ts
import { Hono } from "hono";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { and, eq } from "drizzle-orm";
import { authenticateRequest, serveStateless } from "./guards";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPTransport } from "@hono/mcp";
import { contacts } from "./db/schema";

// One pool per isolate, reused across requests.
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
const db = drizzle(pool);

const app = new Hono();
app.post("/mcp", async (c) => {
  const caller = await authenticateRequest(c.req.raw);
  if (!caller) return c.text("Unauthorized", 401);
  if (!caller.scopes.has("contacts:read")) return c.text("Forbidden", 403);
  const server = new McpServer({ name: "contacts", version: "1.0.0" });
  server.registerTool(
    "count_contacts",
    { title: "Count my contacts", inputSchema: {} },
    async () => {
      const count = await db.$count(contacts, and(
        eq(contacts.tenantId, caller.tenantId),
        eq(contacts.ownerId, caller.userId),
      ));
      return { content: [{ type: "text", text: String(count) }] };
    },
  );
  return serveStateless(c, server, StreamableHTTPTransport);
});
app.get("/mcp", (c) => c.body(null, 405, { Allow: "POST" }));
export default app;
```

Key points:

- Share the connection pool. In `serveStateless` create one stateless transport per request using the pinned adapter’s API. Connect it to the request’s server, dispatch the request and close both when the response completes or the client disconnects. Verify initialization across requests. If the adapter requires session state, choose a stateless adapter or explicitly isolate sessions by authenticated principal and session ID.
- **State in Postgres.** Module memory doesn't survive isolate eviction, and several isolates run in parallel — so the source of truth for anything a tool reads or writes belongs in Postgres, not an in-memory structure.
- **The URL.** After `neon deploy`, the server lives at `https://<branch_id>-<slug>.compute.…neon.tech/mcp`. Point any streamable-HTTP MCP client at that `/mcp` path.

## Authenticating the server

> [!WARNING]
> A Neon Function has a **public HTTPS URL — anyone can reach it.** An unauthenticated MCP server hands every caller your tools (and the database behind them). Authenticate at the top of the handler before touching the transport, exactly as for [any client-facing function](../SKILL.md#functions-as-an-agent-backend-nextjs-and-similar-frameworks).

### OAuth

Use the [MCP authorization specification](https://modelcontextprotocol.io/specification/latest/basic/authorization) and your pinned authorization library. Expose protected-resource metadata for the MCP resource and reference that metadata in the 401 Bearer challenge. Discovery identifies the trusted authorization server. Reject tokens intended for other services. Require the exact scope for each tool and derive row filters from the verified principal.

### Private clients

For a private server with explicitly configured clients, keep service credentials on the server. Resolve each credential to a principal with narrow permissions, expiry and rotation. Never forward a client token to a downstream service. Keep tokens out of URLs, shell arguments and logs.

## Testing

Use a reviewed, pinned client against an isolated branch with synthetic contacts. Test a valid count, a second tenant, missing scopes, a wrong audience, invalid origins, body limits and disconnect cleanup. Confirm no shared request state. Get approval before changing any client configuration.
