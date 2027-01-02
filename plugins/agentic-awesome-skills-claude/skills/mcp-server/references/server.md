# The server: who may call it, the route, its limits and its log

On this stack the server is a route under `src/app/`, with its own auth, call-log and protected-resource modules beside the app's other server code and the discovery documents under `src/app/.well-known/`; what it accepts and returns is written in the product's API contract. Clerk's settings are `clerk-production` § MCP OAuth.

## Who may call it

**The default is one server on which every call is authenticated, `initialize` included**: a Clerk OAuth access token, or a workspace API token (`prefix_<kid>.<secret>`, stored as a peppered hash: `saas-authorization § Leaked tokens and credentials`), told apart by the token's prefix and checked before the body is read. Directories list and score such a server without trouble: Smithery's scanner signs in over OAuth, Glama's connector check uses a token from a test organization, and an awesome list's probe reads the `401` as "OAuth" (October 2026). Of the directories listed in `references/directories.md`, only OpenAI's plugin directory, for a plugin without sign-in, needed an unauthenticated `tools/list`.

**An anonymous surface is a product decision, recorded in the product's decision log with its costs.** The example here is a ChatGPT plugin that lets a ChatGPT user make a live Q&A room with no account. What it cost:

- **Separate anonymous access.** Expose only explicitly public, bounded operations. Never identify an account or grant access to existing private rooms, records or privileged links from an IP range or `_meta["openai/subject"]`. Use hints only to limit abuse. Require verifiable authorization for private or account-bound actions.
- **Discovery differs from execution.** A public listing may allow `initialize`, `ping` and `tools/list` with public metadata only. Apply authorization on every `tools/call`, even if a tool was never listed. Test that missing or fabricated metadata grants no access. Keep the public method list consistent with the privacy notice.
- **Declare it as having no sign-in before the first upload, and never complete an OAuth sign-in for it.** OpenAI's portal reads a plugin's authentication from the uploaded package's `mcp.json`, and an existing connection can lock it. A package that declared nothing, on a domain whose root protected-resource document named the authenticated server (§ The route), was taken for OAuth, and once its owner signed in only a new plugin undid it (October 2026). The declaration is `extensions["com.openai"].auth.type: "none"`; the full account is the `chatgpt-plugin` skill's. An address gate on tool calls is not a sign-in, and a server that does require sign-in is never declared `none`.
- **Use only trusted network metadata for rate limits.** Verify the proxy chain and reject direct traffic to an origin that trusts forwarding headers. Preserve DNS and proxy protections. Verify the app, auth and discovery hosts after an authorized change.
- **It is a second front door**, with its own workspace kind, its own daily limits, a lifetime (rooms that close 48 hours after they open, in the example) and an abuse surface, none of which the authenticated server needed.
- **Test with synthetic identities and a local fake verifier.** Keep it out of release builds. Verify that missing or invalid credentials never grant access to a private tool in production.
- **A disclosure burden the listing enforces.** OpenAI rejected a plugin's first version for returning identifiers the request did not need, and fields the privacy page did not name, "including nested and debug data" (the `chatgpt-plugin` skill).
- **Confirm sensitive actions at the point of use.** Bind consent to the authorized actor and exact action. An annotation alone grants no permission.

A product that declines the surface serves the no-account case through the client's own sign-in prompt (`§ The first call`). Its reopen trigger is the one to copy: **a directory or client that matters can only list servers that answer without sign-in.**

**Who may connect.** Verify issuer, signature, audience for the exact resource, lifetime and granted scopes. Intersect the grant with current membership and operation-specific permissions in the selected workspace on every call. If connecting also requires permission to issue tokens, check it separately. Never infer write permission from that rule. A disallowed operation returns `403`. For insufficient OAuth scope return the appropriate bearer challenge with the minimum required scope. Recheck access on retry and test a read-only grant against a write. Offline signature verification alone cannot establish that the grant is still active.

See [MCP authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

## The first call

In the organization shape the token's `org_id` names a Clerk organization, and the product's own workspace row may not exist yet.

- **Refuse a missing workspace by default and point to the dashboard.** Return `403 organization_not_found` with "Open your organization's dashboard before connecting."
- **Provision on the first authorized call only when the owner chooses agent-started sign-up.** Turn on *Membership required* and *Create first organization automatically* (`organization_creation_defaults.automatic_organization_creation` in Clerk's organization settings). The OAuth consent screen can then ask for the new organization. Verify the token, spend the admission budget and confirm live membership and the admission permission before creating the workspace row. Use the same function a first dashboard visit runs. Prove the path with a fresh sign-up that completes a tool call against the product's real instance.

## The route

- **Stateless Streamable HTTP, JSON replies.** `POST` runs messages; no session id, no SSE stream, no batches (a JSON-RPC array is refused as an invalid request and logged as `batch_unsupported`), no resources or prompts. Protocol versions `2025-11-25` and `2025-06-18`; `initialize` answers the client's version when supported and the newest otherwise, and an `MCP-Protocol-Version` header outside the list is `400 unsupported_protocol`. That `400` is what ChatGPT falls back on: it opens with `MCP-Protocol-Version: 2026-07-28` and an `Mcp-Method` header, and on the refusal sends a classic `initialize` without the header, asking for `2025-11-25` (2026-10-27). Record only normalized allowlisted versions and method names. Map unexpected values to an unknown bucket. Accepted notifications and JSON-RPC responses receive HTTP 202 with an empty body.
- **Every request's `params` may carry `_meta`, and the route accepts it.** The specification reserves it on every request, and ChatGPT sends hints there on every tool call (an anonymized user and conversation, a coarse location, trace and call ids: twelve keys on one OAuth connector's call, 2026-10-27), and OpenAI documents a locale on `initialize`. A `params` schema that refuses unknown keys would answer each of those calls `-32602`: one product's would have, found in its code and fixed just before ChatGPT's first call, because no other client had sent `_meta` (October 2026). Validate each method’s params, including a bounded metadata object. Ignore unknown hints and never elevate permissions from them. Test `_meta` on `initialize` and `tools/call`.
- **Headers are checked before the body**: `Content-Type: application/json` (else `415`), `Accept` naming both `application/json` and `text/event-stream` (else `406`), and a body read through the app's one bounded body reader (`saas-authorization § Untrusted text`; 16 to 64 KB is plenty, `413` past it).
- **`GET` and `OPTIONS` without credentials get the same `401` and challenge as `POST`**, so a native client that probes first still discovers sign-in; with credentials they get `405` and `Allow: POST`. `DELETE`, `PUT` and `PATCH` are `405` without reading a credential.
- **Every `401` carries** `WWW-Authenticate: Bearer resource_metadata="<APP_URL>/.well-known/oauth-protected-resource/<path>"`, plus `error="invalid_token"` when a credential was presented.
- **Discovery is public, CORS `*`, cached an hour**: the protected-resource document at the path-specific URL and at the root alias, both naming the exact endpoint; `/.well-known/oauth-authorization-server` relays Clerk's own document after checking its issuer, and answers an uncached `502` when Clerk cannot be read. `@clerk/mcp-tools` (0.6.0) supplies good handlers for these documents; its `verifyClerkToken` drops `org_id`, so it is not the verification seam. **The root alias speaks for the whole domain**: a client that finds no document for another path on the same host falls back to it, which is how a plugin on the same domain whose package declared no authentication was offered the product's own sign-in (`§ Who may call it`).
- **Native and server-side clients only in this example.** Validate every supplied `Origin` against a configured exact allowlist on all connections. Return HTTP 403 on invalid origins even with a valid token. Missing browser headers prove no identity. See [Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- **`/.well-known/**` and the MCP path bypass the session middleware**; the route authenticates the bearer itself and never reads a Clerk cookie.

## Errors: three layers

| Layer | When | Shape |
|---|---|---|
| HTTP | authentication, organization, membership, rate, negotiation, size | the product's error object, `{"error":{"code":"invalid_token","message":"Sign in again"}}`, with `WWW-Authenticate` on `401` and `Retry-After` on `429` |
| JSON-RPC | malformed JSON, invalid request, unknown method, unknown tool, malformed method parameters | a standard JSON-RPC error (`-32700`, `-32600`, `-32601`, `-32602`) |
| Tool | tool-specific input validation, missing record, quota or lifecycle refusal | HTTP 200, `isError: true`, the error object as text, **no `structuredContent`** |

The difference between `401` and `503` matters most. A verifier or membership outage is `503 authorization_unavailable`, never `401`: a `401` sends the client back through the whole OAuth flow, which cannot repair an outage (`clerk-production § MCP OAuth`). A budget refused inside `tools/call` follows the tool layer; carry `retry_after` in the error object there as well as the `Retry-After` header.

## Limits

- **An admission budget per verified user, spent before the membership lookup**, keyed on the user alone, not the client: registration is open (DCR and CIMD), so a client id costs nothing to mint, and a refused member could otherwise multiply live Clerk lookups. Where it sits depends on whether the workspace row can be missing: a product that refuses a missing workspace can count the user inside the workspace; one that creates the row on the first call counts the user alone, before the organization checks, the membership lookup and the insert. Something like 60 to 120 a minute. Then the product's ordinary per-actor budget for admitted calls. Refreshing a token resets neither.
- **One workspace budget shared by MCP, REST, every token and every OAuth client** (for example 30 a minute on a free plan, 120 on a paid one) is simpler to explain on a pricing page than one per surface.
- **Limit unauthenticated traffic at the edge.** Allow for shared client networks without treating an address as identity. Verify the configured limits in deployment evidence. Bound rejection logging to avoid unbounded writes.

## The per-call log

Prefer aggregate counters, including refusals. Bound storage and rate-limit diagnostic samples independently from required audit records. Keep any necessary per-call records access-controlled.

- **One function writes every row**, so no surface can drift; the auth functions report the caller as they establish it, only where identity is required for an authorized audit.
- **Columns**: time, source, auth kind, JSON-RPC method (or HTTP method and route pattern), tool, workspace, a purpose-limited pseudonymous actor only when required, an allowlisted client label, status, outcome (`ok`, or the error code, including a tool error inside a 200 and each JSON-RPC refusal), duration.
- **The client label comes from the verified OAuth `client_id` first**, otherwise a known client category or unknown. Untrusted labels never attribute writes.
- **No arguments, content, addresses or tokens.** Retention is a number the privacy page states and a test holds equal to the job that enforces it with the shortest period justified for this purpose.
- **Best-effort metrics** can run after a response. Monitor dropped measurements. Keep mandatory audit evidence durable and commit it with the protected action.
- **Temporary diagnostics use an allowlist of known fields.** Store presence flags only, without raw values, unknown keys, headers or IDs. Enforce an end date.
- **A diagnostic never costs the row.** If the database refuses the extra field, write the row without it, but retry only on an error that proves nothing was written (an unknown column, a check violation): after any other, the first write may have committed, and a retry doubles it.
- The queries the owner runs (calls per tool per day, distinct callers per week, by client, by outcome) live in the product's operations doc.

## Proving it

- **Prove a real Clerk OAuth grant outside the gate.** A script drives a real DCR registration, S256 PKCE, Clerk's sign-in and consent with an explicit choice between two organizations, the code exchange, and `tools/list` through Playwright against localhost. It refuses anything but test keys and a development database, prints only allowlisted claims, statuses and tool names, and deletes the client and the extra organization afterwards. It is how one product learned that Clerk's access token carries `client_id` and `scope`, which Clerk's discovery omits, beside the selected `org_id`.
- **Have the owner prove the endpoint with one real client against production.** Record the client, date and what was called in the product's distribution record (`references/clients.md`).
- **After every deploy**: discovery returns `200` from all three documents, an unauthenticated `POST` to the member endpoint is `401` with the path-specific metadata URL and no `invalid_token`, and the aggregate metrics or authorized audit record reflect the smoke. An anonymous surface instead answers `tools/list` from outside; its refused tool call is held by the development tests in § Who may call it.
