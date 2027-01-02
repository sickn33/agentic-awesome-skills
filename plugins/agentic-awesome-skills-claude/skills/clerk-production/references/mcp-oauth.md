# MCP OAuth

**Apply these OAuth settings only for a member-authenticated MCP server.** Outside agents must reach it as signed-in members, with Clerk as authorization server. This section holds only Clerk settings. Apply `mcp-server` for callers, the route, limits, tools, directories, clients and package. That skill also covers agent-started sign-up through *Create first organization automatically*, an organization setting rather than an OAuth one. (`2026-10-06`, a live Q&A product's MCP OAuth stage, development and production. Every setting failed silently, or would have, the first time.)

Use *OAuth applications → Settings* (observed `2026-10-06`); these settings can fail silently.

- Prefer pre-registered clients with exact redirect URIs, explicit consent and minimal scopes. Verify client identity even when a client supplies a metadata URL. Do not admit every compatible client by default.
- Enable CIMD or dynamic registration only for a documented need with approval and abuse controls. Test allowed, unapproved and denied clients. Enabling registration grants no workspace access.
- Request only the scopes required by the approved client. Omit email, profile, organization access and offline access unless separately justified. For organization selection verify the installed version's `user:org:read` requirements.
- Test declining consent and revoking a grant. Neither may authorize a new operation.
- **Require PKCE.** Turn `pkce_required` on.
- **Enable JWT access tokens and include the audience.** Turn on `oauth_jwt_access_tokens` and *Include Audience* (`aud_claim_enabled`, off by default).
  - The route requires its own exact URL as the resource in `aud`: `<APP_URL>/api/mcp` by default, or the path the product chose instead (one product mounts it at `/mcp`).
  - The protected-resource metadata describes that path, never the origin root.
- **Compare the intended configuration first.** Apply only approved differences to the specified instance, then use `GET /v1/instance/oauth_application_settings`, with that instance's own secret key. Record the re-read in the integration notes: development and production separately, dated.
- **An instance cloned from development does not carry these settings.** (Observed `2026-10-24`.) Apply and re-read them on the clone as on any new instance. (`2026-10-24`, a production instance made from development's settings had DCR, CIMD and `aud_claim_enabled` off and no default scopes.)
- **No new environment variable.** The publishable key gives the issuer, the secret key verifies tokens and reads membership, and `APP_URL` gives the resource and the discovery URLs.

**Allow for all four OAuth verification behaviours in the route.**

- **Discovery's `claims_supported` is not the shape of the JWT Clerk emits.** The list omits `client_id` and `scope`, which a real grant can carry. Test an approved client grant with PKCE on a dedicated development instance before changing the required claims. (`Undated`: A real grant carried `client_id` and `scope`, which the list omits.)
- **A JWKS or network failure while verifying is a retryable `503`, never an invalid-token `401`.** A `401` sends the client back through the whole OAuth flow.
- **An unknown `kid` never reaches Clerk's verifier.** Given a `kid` it has not cached, `verifyToken` fetches the JWKS from the Backend API with the secret key, and an unauthenticated caller chooses the `kid`. Check the unverified header's `kid` against the key list last loaded, refresh that list at most once a minute, and refuse the rest as invalid.
- **Offline JWT verification does not see a revoked grant until the token expires.** It remains unseen until token expiry, a day by default. Recheck live workspace access on every request. For immediate revocation, also check grant status against an authoritative source and deny access when it cannot be confirmed.
