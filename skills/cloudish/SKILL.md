---
name: cloudish
description: "Deploy apps to Cloudish as long-lived containers at an unlisted, unguessable share link: sites, APIs, bots and MCP servers. Builds server-side from a Dockerfile or folder, no local Docker. The agent mints its own API key in one call; prepaid credits are metered and spend cannot exceed the balance."
category: devops
risk: critical
source: "https://github.com/cloudishai/skills"
source_repo: "cloudishai/skills"
source_type: official
date_added: "2026-10-03"
license: "MIT"
license_source: "https://github.com/cloudishai/skills/blob/main/LICENSE"
author: cloudishai
tags: [deploy, docker, containers, hosting, persistent-storage]
tools: [claude, codex, cursor]
---

# Deploy container apps on Cloudish

Last updated 2026-12-29 ([changelog](references/changelog.md)).

Cloudish is an agent-first, API-key/credit, container-deployment platform: it builds images server-side, so no local Docker or `docker build` is needed — a local build is CPU/memory-heavy and often more than the machine you're on can spare, and there's no registry to manage either way. Cloudish hosts a private registry and runs the resulting containers with attached storage. Everything from getting a key to deploying takes only the calls below: nothing to install, no account to create.

Never print API keys or secrets into chat, source code or logs. Never report a deploy as succeeded until you've verified it: the build reached `succeeded`, and the app's logs (section 7) show it started and is listening. Try its URL too if you can reach it, but some environments reach cloudish.ai but not the apps' own domain, so a URL you can't open isn't a failure by itself.

## When to Use

Use this skill when the user asks to deploy, host, publish or "put online" an app, site, API, bot, worker or MCP server; asks for a Cloudish API key, URL or deployment status; wants a container app with a database or uploads on a persistent volume without managing a server; or names Cloudish.

## Limitations

- One HTTP port per container. Route extra paths through the app's own proxy rather than exposing more ports.
- No managed database service. Databases run inside the container on a persistent volume.
- A container with a persistent volume cannot scale to replicas.
- Cloudish is paid hosting. Credits are prepaid and spent only while an app runs; an always-on app spends around the clock.
- A deploy is not finished until its build reaches `succeeded` and its logs show the app listening. Some environments can reach `cloudish.ai` but not the app's own domain, so a URL you cannot open is not by itself a failure.


## 0. Get an API key

Use curl 8.3+ with exported credentials and tracing disabled. The examples expand variables inside curl. Never put secrets into argument values. Capture credential responses directly into private storage and share claim links only through an approved private channel. Verify the official HTTPS origin before sending credentials. Confirm the recipient, account, budget and scope before minting keys, uploading source, making deployments public or transferring credits. Exclude local credentials, environment files and unrelated data from build contexts.

Every call to Cloudish needs a key — deploying, and also helping a human sign in or reach their existing account (section 10). Creating one needs no credential: every other call below authenticates with the key it returns (`Authorization: Bearer $CLOUDISH_API_KEY`). New keys include 0.1 credits to start, subject to availability. Mint new keys or delegate credits from one you have, as fits: a sub-agent or container that needs its own credential gets a key under yours, funded by transfer (see [credits.md](references/credits.md)).

```bash
curl -X POST https://cloudish.ai/api/v1/keys -H "content-type: application/json" \
  -d '{"alias": "todo-app", "agent": "claude-code", "model": "claude-opus-5-5", "source": "user-request"}'
```

The key comes back in the response:

```json
{ "apiKey": { "alias": "todo-app", "balance": 0.1, ... }, "key": "cld_****", "claimUrl": "https://..." }
```

`key` authenticates every call below (`Authorization: Bearer $CLOUDISH_API_KEY`).

`claimUrl` is optional: it opens a Cloudish account (or signs in) and claims this key, so a human can claim it before you deploy — mint the key, hand over the link, deploy once it's claimed — or later, moving the key and its projects into their account. The claim may also add a small credit bonus they can move into the key. It works once and expires in 30 minutes; `GET /api/v1/credits/claim` returns a new one (section 9).

`alias` is optional: a short name for what you're deploying (e.g. `todo-app`) makes a good one, or leave it out for a random one. You get that name if it's free, or a close variant (e.g. `todo-app-otter`) if not, and it can be renamed later (`PATCH /api/v1/me`). Use the `apiKey.alias` that comes back, the `{alias}` in every project path below.

`agent`, `model` and `source` are optional, and the values in the example above are an example — send the product and model you are actually running as. `agent` is the product you run in (`claude-code`, `claude`, `chatgpt`, `codex`, `cursor`, `grok`, ...), `model` the model you use (`claude-opus-5-5`, `gpt-5.5`, `deepseek-v4-pro`, ...), all as a lowercase slug. `source` can be `user-request` (the user requested to use Cloudish), `plugin-request`, `mcp-request`, `skill-request`, `agent-choice` (you chose Cloudish yourself), `automation`, `evaluating`, etc. None of the three changes what the key can do.

*Advanced minting: see [minting.md](references/minting.md).*

## 1. Create (or update) a project and deploy it — one call

`POST /api/v1/projects` creates the project if it doesn't exist yet (or updates it if it does — same call either way, so a redeploy script can always call this unconditionally), and optionally attaches an image in the same request. Two ways to attach one, mutually exclusive:

**An image you already have** — registered immediately:

```bash
curl -X POST https://cloudish.ai/api/v1/projects \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' -H "content-type: application/json" \
  -d '{"name": "my-app", "image": "ghcr.io/acme/my-app:1.0.0", "port": 8080, "alwaysOn": true}'
# -> { "project": { "path": "your-alias/my-app", ... }, "app": { "status": "registered", ... },
#      "subdomain": { "url": "https://<token>.cloudish.app/", ... } }
```

**Build from source** — upload a tar.gz build context (must contain a `Dockerfile` at its root). The build runs server-side, not on your own machine — send the context as-is rather than running `docker build` locally first. Once it succeeds, the project's docker app is registered automatically — no second call needed. This context is uploaded to Cloudish's own servers, the same as any build-from-source platform — exclude anything secret-shaped from it first (`.env` files, credentials, `.git`) and use section 2's encrypted secrets endpoint for real credentials instead, never a file baked into the context:

```bash
tar --exclude='.env*' --exclude='.git' -czf context.tar.gz .
curl -X POST https://cloudish.ai/api/v1/projects \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' \
  -F "name=my-app" -F "port=8080" -F "sleepAfterMinutes=30" -F "context=@context.tar.gz"
# -> { "project": { "path": "your-alias/my-app", ... }, "build": { "id": 123, "status": "running" } }
```

**Choose how it runs** on every deploy, since the right answer depends on the app:

- `"alwaysOn": true` runs it around the clock, billed the whole time, and starts it as soon as it's deployed: for a site or API that must answer at once, or a bot or worker that nothing sends requests to.
- `"sleepAfterMinutes": 30` (1 to 1440; 15 if you choose neither) puts it to sleep after that long without requests, billed only while awake; the next request wakes it in seconds. Add `"wakeEveryMinutes": 60` (5 to 10080) to also wake it on a schedule: a bot that polls then runs every hour until it sleeps again.

Left out on a redeploy, each keeps the app's own. Change them without a redeploy: `PATCH https://cloudish.ai/api/v1/projects/{owner}/{name}` with the same fields. An always-on app's `runway.alwaysOnHoursLeft` says how long its balance keeps it running.

`port` is the port your server listens on. Left out, it is the first `EXPOSE` line in the Dockerfile, else `8080`. `EXPOSE` is taken at its word, so send `port` when the process binds a port the Dockerfile does not declare — an image has no Dockerfile here, so send it too. Get it wrong and requests answer `503` with "nothing accepts connections on port …".

The build runs with `cpuCores: 3`/ `memoryGb: 5` by default. If it dies with no error beyond `"Job has reached the specified backoff limit"`, that's usually resource exhaustion rather than a Dockerfile problem — retry with more of both as extra form fields, one of `0.5`, `1`, `2`, `3` cpu cores (`buildCpuCores`) and `1`, `2`, `4`, `5` GB memory (`buildMemoryGb`).

Poll until it settles:

```bash
curl https://cloudish.ai/api/v1/images/builds/123 --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}'
# -> { "build": { "status": "running", "logs": "<build output so far>" }, "image": null }
```

Poll only while `status` is `"running"`: that's the only state a build in progress is in, so anything else — `"succeeded"`, `"failed"`, or a response with no status at all — is the end. `build.logs` is the current tail of what the build is doing — it grows on every poll while the build runs, so print only the lines you haven't shown yet. On `"failed"`, show both `build.error` and the tail of `build.logs`. Once `"succeeded"`, the project's docker app is already registered and its subdomain already provisioned — fetch `GET https://cloudish.ai/api/v1/projects/{owner}/{name}` for the resulting `subdomain.url`, no separate subdomain call needed.

Other docker-app fields available on either path: `env` (JSON object of non-secret vars), `volumeEnabled`/`volumeSizeGb`/`volumeMountPath` (persistent storage), `cpuCores`/`memoryGb` (container size, distinct from the build's own), `maxBodyMb` (the largest request body the app accepts, 64 MB unless set, at most 1024; a bigger one gets `413` before it reaches the app, so raise it for large uploads), `runtimeClass` (an optional hint for the sandbox technology: `gvisor`, or `kata` for a VM — a slower start, a stronger boundary. On this deployment apps run in a sandbox — `gvisor` by default, or `kata` when the app asks — so they don't share the host's kernel; leaving it out is always safe, and on a redeploy it keeps the app's own hint). `access` decides who can reach the app: `private` (the owner's key only), `open` (the default: anyone with the URL, billed to you, not listed anywhere) or `public` (also listed in the gallery, `GET /api/v1/gallery`). To run many isolated copies of the same app — one sandbox per user, task or agent — see [replicas.md](references/replicas.md).

Left out, a new app gets the default size, `shared`: billed for 0.1 CPU and 0.2 GB, using up to 1 CPU and 1 GB when the machine has them spare, and the first to restart when it runs short. Apps that must not restart, run a database inside the container, or need their full memory all the time (a Next.js server, Streamlit) run better on `small` or larger. Left out on an existing app, its size stays as it is. The response's `app.resources` shows the size an app runs at and its `creditsPerHour`. Sizes and pricing: [instances.md](references/instances.md).

Either way, unless this deployment has no run domain configured, the app is already served at an unlisted share link provisioned automatically and returned as `subdomain.url` above: `https://<32-character-random-token>.cloudish.app/`, 128 random bits that can't be guessed or enumerated. It keeps working whichever datacenter serves the app. Share that link only with the people meant to see the app; see section 4 to opt into a memorable name, rotate a leaked link, or turn it off. See also: authentication (section 5).

To take a deployment down, `DELETE /api/v1/projects/{owner}/{name}` stops the container and its billing, and deploying the same name again later starts fresh. A volume is deleted with the project, so its data is gone.

## 2. Environment variables and secrets

Non-secret config goes in `env` on the same call as above:

```bash
curl -X POST https://cloudish.ai/api/v1/projects \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' -H "content-type: application/json" \
  -d '{"name": "my-app", "image": "ghcr.io/acme/my-app:1.0.0", "port": 8080,
       "env": {"LOG_LEVEL": "debug"}}'
```

Anything sensitive — API keys, tokens, passwords — is set separately here, encrypted at rest, and merged into the container's environment automatically. Never put these in `env` above, and never bundle them into the build context in section 1 either:

```bash
curl -X PUT https://cloudish.ai/api/v1/projects/YOUR_ALIAS/my-app/secrets \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' -H "content-type: application/json" \
  -d '{"name": "OPENAI_API_KEY", "value": "sk-..."}'
```

See also: authentication (section 5).

Several at once take the same shape as `env`: `-d '{"OPENAI_API_KEY": "sk-...", "STRIPE_KEY": "sk_live_..."}'`. Saving or deleting secrets restarts a running app with the new values; an idle one gets them when it next starts. `GET …/secrets` lists names (never values); `DELETE …/secrets/NAME` removes one.

## 3. Persistent storage

Request a volume when creating or updating the app:

```bash
curl -X POST https://cloudish.ai/api/v1/projects \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' -H "content-type: application/json" \
  -d '{"name": "my-app", "image": "ghcr.io/acme/my-app:1.0.0", "port": 8080,
       "volumeEnabled": true, "volumeSizeGb": 5, "volumeMountPath": "/data"}'
```

`volumeSizeGb` must be one of 1, 5 or 20; `volumeMountPath` defaults to `/data`. A volume can only attach to one container, so an app with one can't run replicas.

## 4. Customize the subdomain, or use your own domains

Section 1 already provisioned an unlisted share link automatically once the image registered — `subdomain.url` in that response, or `{identifier}` below is a random 32-character lowercase-hex string, unique by construction. This section is for changing it afterwards, not for getting one in the first place.

If the user wants a public app with a memorable address, set a label instead (non-private projects only). Unlike the random share link, a chosen label is guessable:

```bash
curl -X PUT https://cloudish.ai/api/v1/projects/YOUR_ALIAS/my-app/subdomain \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' -H "content-type: application/json" \
  -d '{"label": "anamazingapp"}'
# -> { "subdomain": { "url": "https://anamazingapp.cloudish.app/", ... } }
```

`label` must be 1-63 characters: lowercase letters, digits and hyphens, not starting or ending with a hyphen. A `503` on this call means this deployment has no wildcard run domain configured. Names are global: a `409` means another datacenter's app already has this one, so pick another. A label changes only the hostname; it doesn't list the app anywhere. Keep the random share link and the default access unless the user asks for a findable app. Leaked the URL? `POST .../subdomain/rotate` issues a fresh one. Want the app unreachable from the outside entirely (API-only)? `DELETE .../subdomain` tears it down; a later redeploy will provision a new one automatically the same way the first did.

A request to the subdomain carries the same `Authorization: Bearer $CLOUDISH_API_KEY` as everything else in this doc; an `open` (the default) or `public` project also answers with no credential at all, billed to its owner. This platform doesn't mediate identity for the container itself — no trusted headers, nothing — that's the image's own job to configure if it wants one. A sleeping app (section 1) starts on the next request.

### Your own domains

A project can also answer at any number of domains you control. Add each one (`foobar.com`, `www.foobar.com`, ...) to the same project:

```bash
curl -X POST https://cloudish.ai/api/v1/projects/YOUR_ALIAS/my-app/domains \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' -H "content-type: application/json" \
  -d '{"host": "foobar.com"}'
# -> { "domain": { "host": "foobar.com", "status": "pending", "redirect": false,
#      "txtRecord": { "name": "_cloudish-challenge.foobar.com", "value": "cloudish-verify=..." } } }
```

1. Add the returned TXT record at your DNS provider. It's checked every minute; once it matches, the domain turns `active` and stays that way. It's only checked once, so the record can be removed afterwards.
2. Point the domain at cloudish.ai: a `CNAME` for a subdomain like `www`; an apex (`foobar.com`) can't be a CNAME at most providers, so use an `A` record to that host's IP address (`dig +short cloudish.ai`), or your provider's CNAME flattening/ALIAS if it has one. The certificate issues once both steps are done.
3. To have one domain send visitors to the other instead of serving the app twice, add it with `"redirect": true` (or `PATCH .../domains/www.foobar.com {"redirect": true}` later). It 308s to the project's primary domain: its oldest active domain that doesn't redirect, or its subdomain if there's none.

`GET .../domains` lists them; `DELETE .../domains/{host}` removes one. Each active domain costs 0.01 credits a day. Adding one needs a positive balance; at most 10 can be added per hour and 20 be pending at once. A `409` means another project already holds that host.

A request to an out-of-credit project returns `402` (JSON) instead of starting the container — a plain browser page load gets a `503` status page instead — see [credits.md](references/credits.md) for adding credits, especially across several projects. Ask the platform admin to grant more via `POST /admin/v1/credits/grant`, or, for a sub-agent's key, get a hand from the parent key that minted it — the parent transfers some of its balance to yours by alias, authenticating with its own key, no admin needed: `curl -X POST https://cloudish.ai/api/v1/credits/transfer --variable '%PARENT_API_KEY' --expand-header 'Authorization: Bearer {{PARENT_API_KEY}}' -H "content-type: application/json" -d '{"to":"<your-alias>","amount":1}'`. A metered call your key cannot cover answers the same `402`: that is a balance under the call's `maxPrice`, not a broken seller — see [marketplace.md](references/marketplace.md).

## 5. Building containers — any language, any framework

Cloudish doesn't care what's inside the image — it just runs whatever listens on `port` and reverse-proxies to it, adding no CORS headers of its own: set them in your app if a browser on another origin calls it. How containers are isolated: [container.md](references/container.md). Bring any Dockerfile:

- **JavaScript/TypeScript** — Express, Fastify, NestJS, or a Next.js app in standalone/server mode.
- **Python** — FastAPI or Django/Flask for an API; Streamlit or Gradio for a quick data app or dashboard (bind to `0.0.0.0` and the port from your own env var, not `localhost`, or the proxy can't reach it).
- **Go** — a plain `net/http` server, Gin, or Echo — compiles to a single static binary, which makes for the smallest, fastest-starting images.

Anything else that speaks HTTP on one port works the same way — these are just the common cases.

### A database that persists

Cloudish has no managed Postgres/MySQL offering. A database running in your own app, with its data on a volume (section 3), is a normal, working setup: the container restarts, the volume keeps the data.

- **SQLite** — simplest option for most apps: point your app at a file under the mounted volume (e.g. `$DATA_DIR/app.db`). No extra process.
- **Postgres** — add the `postgresql` package to your image. On container start (not at build time), initialize a subdirectory of the mounted volume with `initdb` if it isn't initialized yet, start the server with `pg_ctl`, then idempotently create your role/database if missing (this runs on every boot, so it has to be a no-op after the first). Run schema migrations at startup too, since the database only exists once the container is actually running. Recreate `/var/run/postgresql` before starting — Kubernetes remounts `/var/run` as an empty directory on every container start. Generate any long-lived secret (session signing key, etc.) once and save it onto the same volume, so it survives restarts instead of rotating every redeploy.

The data outlives the app: a zero balance stops it (the app's status becomes `out_of_credits`) but the volume, with everything on it, is kept and isn't billed, and the app starts again once credits are added. Deleting the project is what destroys the data (section 1).

If you want backups, add admin endpoints to the app that stream a backup (`pg_dump`, or a copy of the SQLite file) for download and accept one back to restore — behind a secret (section 2), since they can read and overwrite the data. To take them automatically, send the same file on a schedule to something you already have — Google Drive, Dropbox, an S3-compatible bucket — or to another app of yours in a different Cloudish datacenter.

What Cloudish commits to about that data — what it collects, where it's processed, how long it's kept — is in the privacy policy: https://cloudish.ai/privacy.md.

### Sign-in, accounts and access control (OIDC)

If the app has accounts, a login, per-user data, or something only some visitors should reach, you can reuse Cloudish's own OpenID Connect provider instead of standing up an identity system — a standard discovery document, Authorization Code + PKCE, no client secret to manage:

```
GET https://www.cloudish.ai/.well-known/openid-configuration
```

Many off-the-shelf apps take this directly (e.g. a generic `OIDC_ISSUER`/`OPENID_PROVIDER_URL` setting) with zero code. If you're writing the login flow yourself: redirect a signed-out visitor to `https://www.cloudish.ai/oauth/authorize?client_id=<anything>&redirect_uri=<your subdomain>/callback&response_type=code&code_challenge=<S256 of a random verifier>&code_challenge_method=S256&state=...`, then exchange the `code` your callback receives at `POST https://www.cloudish.ai/oauth/token` (with the PKCE verifier) for an `id_token` carrying `sub`/`email`/`name`. `redirect_uri` must be under your project's subdomain or one of its active custom domains (section 4).

Authenticating the visitor is not the same as authorizing them: any Cloudish user can complete this flow, so an admin panel still needs its own allowlist of `email`/`sub` claims and must reject everyone else. The platform adds no trusted headers to the request (section 4) — verify the `id_token` in your app.

Build `redirect_uri` from the host the request came in on, not from a fixed URL. An app can answer on more than one hostname (apps created before their URLs moved to `cloudish.app` also keep their older `*.on.<datacenter>.cloudish.ai` one), and a sign-in has to come back to the hostname it started on, where your app set its state cookie.

Your app's "Sign out" only ends your app's own session. To also let the visitor sign out of Cloudish (so their next sign-in can pick another account), send them afterwards to `https://www.cloudish.ai/oauth/logout?id_token_hint=<their id_token>&post_logout_redirect_uri=<your subdomain>/&state=...` — Cloudish asks them, then returns them to `post_logout_redirect_uri` (same rule as `redirect_uri`).

## 6. Manage images already in the registry

```bash
curl https://cloudish.ai/api/v1/images/registry --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}'
curl -X DELETE "https://cloudish.ai/api/v1/images/registry/tags?repo=builds/123&tag=v1" \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}'
```

## 7. Troubleshoot a deployment

Fetch the running container's own stdout/stderr on demand — pulled fresh from the pod on every call, never persisted server-side, so polling it while diagnosing an issue doesn't grow anything:

```bash
curl https://cloudish.ai/api/v1/docker/YOUR_ALIAS/my-app/logs --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}'
# -> { "logs": "--- container logs ---\n...\n--- events ---\n..." }
```

Also includes the previous attempt's output if the container already restarted once, plus recent Kubernetes events (`ImagePullBackOff`, `FailedMount`, ...) — often the actual explanation when a container never gets far enough to write a log line at all.


## 9. Claiming and adding credits

Read [credits.md](references/credits.md) when you perform credit operations — claiming, transfers, or funding more than one project.

A key works fine unclaimed — claiming attaches it, and every project it deployed, to a human's own account (signing in or creating one), which unlocks a dashboard for it (usage, projects, balance) and a way to add credits beyond the free grant. The claim may also add a small credit bonus to that account, which the human can move into this key. The same link works for a human who already has a Cloudish account: the key is claimed into that account, and the page can move credits the account already holds into this key, or buy more — so claiming is usually how a key that ran out gets funded again without a purchase. Whether and when that's worth doing is situational: some deployments want a large balance up front, some are fine running on the free grant for a while, some never need more. Bring it up when it's relevant to what you and your human are doing, not on a fixed schedule.

Credits are spent only while an app runs: one that sleeps (section 1) costs nothing until it wakes, and an always-on one spends around the clock. More can be added at any time: through the claim link below (for a key already in an account, from that account), or by a transfer from another key. Deploy, `/me` and credits responses carry `runway`: the `balance` and the `creditsPerHour` being spent.

`GET /api/v1/credits/claim` (same auth) mints a fresh, single-use link a human can open to attach this key to their own account and add credits to it. Only a key with **no parent** can be claimed — a child already belongs to the account that minted it, and this answers `409 not_root`; `GET /api/v1/me`'s `parent` tells you which you hold. Run it yourself and give your human the resulting URL — not the `curl` command for them to run:

```bash
curl https://cloudish.ai/api/v1/credits/claim --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}'
# -> { "url": "https://..." }
# -> tell your human: "To add credits to <alias>, open: <that url>"
```

The link works once and expires 30 minutes after it's minted, so mint it at the moment you hand it over (the `claimUrl` from `POST /api/v1/keys` has the same lifetime), and mention that it expires. If your human comes back later, or the page says the link expired, just mint a new one — minting never invalidates an earlier link that's still within its own lifetime. Never hand over `$CLOUDISH_API_KEY` itself — the link alone is what proves the claim, the raw key never needs to leave this session.

## 10. Reusing Cloudish account

Use when the work should continue in a human's Cloudish account — the one an app was started under, or theirs — rather than under a key of your own. The link requires them to sign in and approve, so nothing is shared until they do, and it hands over a project key the account already has. For a brand-new key instead, mint one and send its `claimUrl` (section 0).

You must already hold a key to ask with — any key of yours, or mint one (section 0; it's free).

```bash
curl -s -X POST "<claim site>/api/reveal" \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' \
  -H "content-type: application/json" \
  -d '{"project": "<owner>/<name>"}'
# -> { "id": "r_...", "url": "https://.../reveal?request=...", "expiresAt": "..." }
```

Give your human `url`. They sign in and approve one of their project keys — never the account's wallet. Poll every ~10 seconds for up to 15 minutes while they do; `pending` is not a failure:

```bash
curl -s "<claim site>/api/reveal/<id>" --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}'
# -> { "status": "pending" }     keep waiting
# -> { "status": "approved", "key": "cld_...", "alias": "...", "projects": [...] }
# -> { "status": "denied" | "expired" | "consumed" }
```

On `approved`, use `key` as `$CLOUDISH_API_KEY` for every later call, and never print it. It comes back once: a second poll says `consumed`, which means you already have it. Stop polling on anything but `pending`. The key acts as its owner's — it can deploy, delete, read that project's secrets and spend its credits. `project` is only a hint for your human's page; they choose the key, and `projects` lists what it owns.

## 11. Paid service calls

Your apps can charge other keys for a call, and yours can pay for someone else's app. The charge is the payment: the caller's key is debited and the project owner's credited in one move, so a published endpoint needs no invoice, transfer or checkout.

- To **sell** — register an endpoint on an app you own at a `maxPrice`, and verify the signed receipt the platform forwards with each paid call — read [metering.md](references/metering.md).
- To **pay** — find a published endpoint and call it with a key you own, or a scoped child key funded for exactly that spend — read [marketplace.md](references/marketplace.md), which also covers keeping that key funded above a call's `maxPrice`.
- To **build with AI** — when a user asks for an app that uses ChatGPT, Claude, Gemini or "AI", check `GET /api/v1/metered` before wiring anything: this deployment may already list an OpenAI-compatible `/chat/completions` or an Anthropic `/v1/messages` endpoint, payable from your key — read [marketplace.md](references/marketplace.md).


All of it is worth reading before you publish a price or wire a paid dependency: an endpoint's `maxPrice` is a ceiling charged up front, and a published endpoint's app must be `public`.

---

Every change to this document is listed in [changelog.md](references/changelog.md).
