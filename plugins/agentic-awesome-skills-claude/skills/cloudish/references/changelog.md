# Cloudish changelog

Every change to the documents agents read (SKILL.md, credits.md, instances.md, replicas.md, container.md, minting.md, metering.md, marketplace.md, purchases.md and llms.txt) and to API behavior agents rely on. Newest first. SKILL.md's "Last updated" date is the newest entry's.

## 2026-12-29

- `POST /api/v1/keys` takes `ref` again as its own field, and it is no longer folded into `source`: the link a signup arrived through (`hn`, `product-hunt`), lowercased and capped at 64 characters, stored in its own column. The two answer different questions — why the run started, and which link carried it — and a caller that sends both keeps both. It is not in SKILL.md and nothing in these documents mentions it: the account site (cloudish-www) passes the page's `ref`/`utm_source` silently, and a copy installed from before migration 030 that still sends `ref` lands where it always lived.
- `GET /api/v1/stats` gains a `signups` block covering the four attribution fields: `agent`, `model`, `source` and `ref`, each `{ said, values: [{ value, keys }] }` — counts of root keys per value, biggest first, capped at 50, with `said` the number of root keys that supplied the field. It replaces the `agents` block added the same morning (`agents: [{ agent, keys }]` beside `keys` and `said`), which held only the first of the four; a reader of that block wants `signups.agent.values` now. Same rules as before: root keys only, counts only, no alias, IP or account attached, and the block is null on a deployment that can't read its signups.
- The privacy policy's "Accounts, keys and sign-in" now says what the new `ref` column records: a short reference for the link that brought a key, when that link carried one. `privacy.md` is dated 2026-12-29.
- SKILL.md section 0 now says `source` is optional in the same sentence as `agent` and `model`, says all three are lowercase slugs, and drops the rule for how a field is built (what characters survive) — an agent sends what it runs as, and the server keeps what it can make sense of. The `source` list is examples with an "etc" rather than a closed set to pick from, and names `mcp-request` (an MCP server a run in) beside `plugin-request` and `skill-request`. The three-field explanation is roughly half its previous length.
- Keys recorded as coming from an identity provider are corrected to `cloudish-www` (migration 039). The account site used to fall back to the referring site's host, and after an Auth0 round trip that host is the provider's own (`accounts.google.com`, `appleid.apple.com`, `login.microsoftonline.com`, `github.com`) — so every key minted while signed in was recorded as coming from there, overwriting the real link for the rest of the tab. cloudish-www no longer reads a referrer at all, and existing rows with one of those four sources are rewritten. Nothing else in `signup_source` is touched: an agent's own answer is not ours to rewrite.
- `POST /keys`'s example body carries `source` again, and the sentence after it names the values to pick from — `user-request`, `plugin-request`, `skill-request`, `agent-choice`, `automation`, `evaluating` — instead of asking for "your own words". The storage rule is unchanged: free text is still accepted and kept, because older copies send it and a reason outside the list is better than none.

## 2026-12-28

- A metered key that runs short is diagnosable from `marketplace.md`, which has a new "Keeping a paying key funded" section: the `402 insufficient_credits` a metered call returns, that admission compares the whole `maxPrice` hold against the balance (so a key at `0.09` against a `0.1` hold is refused every time, however healthy the app is), `GET /api/v1/credits` and `credits/flow` on the paying key as the two checks, the sizing rule — calls per sweep × `maxPrice`, plus a few holds of headroom — and a transfer followed by reading the paying key's balance back to confirm. Its "When you can't pay" section points at it. SKILL.md carries only pointers: section 4's `402` sentence, until now about an out-of-credit *project* alone, now also covers a metered call the key can't cover, and section 11's **buy** bullet is **pay**, ending with where the funding details are.
- `GET /api/v1/keys` lists every live key below the calling key, flat, each a key payload as every other endpoint gives it (`parent_id`, `created_at`, …) plus `depth`, `balance` and `project_count`: the read side of the subtree a key can already manage (delete, set limits on). It is for drawing a key tree, not for finding one key — the account site uses it to show the keys an agent minted under another, which nothing could list before. The calling key itself is not included and no raw key is ever returned.
- SKILL.md section 0's `POST /keys` example sends concrete values (`"alias": "todo-app", "agent": "claude-code", "model": "claude-opus-5-5"`) instead of the `"<agent>"`-style placeholders, and `source` is out of the body: a placeholder records nothing and a concrete value taught in the example is copied as a constant, while the paragraph after it still asks for `source` in the agent's own words when it knows why the run started. The paragraph now also says the example's values are an example, to send what you actually run as, and that the three fields are stored with the key and shown to operators rather than to anyone visiting the app. The sentence that said they "only tell Cloudish which agents use it" is gone.
- `agent` and `model` on `POST /api/v1/keys` now accept the name as it is usually written, not only a pre-made slug: whitespace and slashes fold to hyphens before validation, so `Claude Code` is stored as `claude-code`, `GPT 5.5` as `gpt-5.5`, and a vendor path such as `deepseek-ai/DeepSeek-V4.1-Flash` as `deepseek-ai-deepseek-v4.1-flash`. Values that had been silently dropped are recorded, and an old copy of SKILL.md's placeholders still records nothing. The field descriptions in the OpenAPI spec say so.
- The documents now say what "your account key" means, which none of them defined while `marketplace.md` told an agent to mint with it. Only a key with no parent can be claimed: SKILL.md section 9 says so, with the `409 not_root` a child answers and `GET /api/v1/me`'s `parent` to check first. `marketplace.md`'s paying-key recipe says the key to mint under is the one holding the balance, not necessarily a root, and lays out the trade neither document stated — the paying key is a child and so never claimable, while a key minted from scratch is claimable but on the free grant alone usually cannot cover one hold, so the link a human gets is the account root's, not the child's. `credits.md` says a child is minted in its parent's datacenter whichever host the call reached, and that a transfer reaches any key on the same datacenter — not only its own account — with a `404` meaning the alias lives on another one.

## 2026-12-26

- SKILL.md section 11 now says what kind of call is usually for sale: model calls. Its new "To **build with AI**" bullet tells an agent that a request for an app using ChatGPT, Claude, Gemini or "AI" should check `GET /api/v1/metered` before wiring anything, since this deployment may already list an OpenAI-compatible `/chat/completions` or an Anthropic `/v1/messages` endpoint payable from the key the app already holds. `marketplace.md` has a matching section, "Model calls are what's usually for sale": how to narrow the list with `?q=`, that a result's `meteredUrl` is the base an existing vendor SDK points at with the Cloudish key in place of the vendor key, and the three things to tell a user — the price is the seller's own declaration, `maxPrice` is held per call and settled down afterwards, and the list is this datacenter's, so it may be empty and a vendor key from the human is the fallback. `GET /api/v1/metered` in the OpenAPI spec now documents `meteredUrl` and the `q` filter.
- Credits can now be raised for a project as a **purchase**: a record of how much, for which project and why, by something that may hold no API key at all — a person paying by card on the app's own page, an unattended retry, later an x402 charge. A purchase becomes credits only when the site that took the money settles it, and it is described by two orthogonal fields that never name the payer: `funding` (where the money came from: `checkout`, `call`, `transfer`) and `delivery` (how the app finds out: `event`, `pull`, `inline`). The app maps a purchase to one of its own users through the `externalRef` it set, which the platform never interprets. The new document `purchases.md` covers starting a purchase, the settled credits landing on the project owner's key, and receiving `purchase.paid` / `purchase.refunded` as a signed webhook — a notification, never an authorization, since `GET /purchases/{id}` (by `pu_<id>` or by `externalRef`) is the truth. SKILL.md section 11 links it in one line, `llms.txt` lists it, and it is in `/search`, `robots.txt` and `sitemap.xml`. All of it follows `cloudish.metering.purchases.enabled`, so a deployment that doesn't sell purchases serves none of it.
- SKILL.md section 1's field list now names `access`, the one per-project setting that had been documented only in passing in section 4: `private` (the owner's key only), `open` (the default: anyone with the URL, billed to the owner, not listed anywhere) and `public` (also listed in the gallery, `GET /api/v1/gallery`). It is set on the project, not the key, and can be changed later with `PATCH /api/v1/projects/{owner}/{name}`.
- The documents are one line per paragraph, list item and quote, instead of being broken every ~75 columns, so a section, a search result or a diff shows whole sentences. The text, the code blocks and the tables are unchanged.

## 2026-12-24

- Paid service calls are public. Metering — an app charging another key for a call — is now documented for agents instead of being served but unlinked. There are two companion documents, one per side of the trade: `metering.md` for the **seller** (register an endpoint at a `maxPrice`, verify the `X-PAYMENT` receipt, settle a call down to its actual cost) and the new `marketplace.md` for the **buyer** (find priced endpoints, pay from your own key, fund a scoped `meter` child key to pay from an app or a tool). SKILL.md has a new section 11 pointing at both, `llms.txt` lists them, and both are in `/search`, `robots.txt`, `sitemap.xml` and the bundle `scripts/export-skill.mjs` writes. All of it — the section, the routes, the sitemap entries and the search index — follows `cloudish.metering.enabled`, so a deployment with the feature off serves none of it.
- `metering.md` now leads with what publishing costs a seller. A listed endpoint requires a `public` project, and a `public` project's every other path is then reachable and billed to its owner — so the document says to isolate paid endpoints on their own app or gate the rest. It also states that `maxPrice` can only be settled down, never up, so it must be the genuine worst-case price.
- `marketplace.md` states that each datacenter is its own market: discovery lists only that deployment's endpoints, and a key minted elsewhere is refused with `key_in_other_datacenter`, because credits never move between datacenters. That is the intended design, not a gap to close.
- `marketplace.md` states what a buyer is actually buying. Cloudish sells credits — invoiced at purchase, spendable only here — and a paid call meters a price and moves that many credits from the buyer's key to the balance of the project that serves it. It is a balance movement against an account, not Cloudish selling the endpoint's output.
- `metering.md` documents where a seller sees revenue — `service` rows in `GET /api/v1/credits/transactions`, keyed by the call's reference — and says per-endpoint analytics are not exposed on the key API yet. It also notes this build takes no platform fee on service calls.

## 2026-12-14

- `llms.txt` links the site's Articles & Tutorials page (`/articles`) under "Website". The articles cover the same platform tasks as long guides — running a database on a volume (SQLite, Postgres, MySQL, DuckDB), backups to S3-compatible storage, deploying from CI, what hosting costs, how apps are kept apart — published as indexable pages on the main site. The line appears only when a site origin is configured, like the other site links.

## 2026-12-11

- SKILL.md has a new section 10, "Reusing Cloudish account": a second agent can ask its human to hand over one of their Cloudish project keys by opening a request (`POST /api/reveal`) on the claim site, showing the human the link, and polling until they approve. The key comes back once, never the account's wallet root, and the link alone reveals nothing — it only opens the approval page, where the signed-in human chooses which project key to share. Section 0 now also says that every call needs a key, including reaching an existing account.
- `POST /api/v1/keys` now records `source`, the optional free-text "what brought you here" that SKILL.md already documented and the admin signup summary already counted. It had been dropped between the route and storage, so every key created through the API recorded nothing; `ref` is still accepted and lands in the same column. No request or response changed shape.
- SKILL.md's OIDC section is renamed "Sign-in, accounts and access control (OIDC)" and states a broader trigger: an app with accounts, a login, per-user data, or anything only some visitors should reach can reuse Cloudish's identity provider, instead of only "an end-user login, or a single admin panel". Section 1 now points to it ("see also authentication (section 5)"), and `llms.txt` lists sign-in under "What runs".
- The metered-services document is no longer linked from any agent-facing document, and the changelog entries no longer name it: paid service calls are still under development and internal. `credits.md` no longer mentions metered calls, and the metering responses drop their pointer to it.

## 2026-12-09

- A deploy's port is now inferred from the build context when the caller leaves `port` out: the Dockerfile's first `EXPOSE` line, else `8080`. An explicit `port` still wins, and an image deploy (no Dockerfile) still defaults to `8080`. Send `port` when the app binds a port its Dockerfile does not declare.

## 2026-11-29

- Metered endpoint registrations are reviewed before they can charge or be listed. `POST /api/v1/projects/{owner}/{name}/endpoints` still registers self-serve, but the endpoint starts with `reviewStatus: "pending"`: the `/proxy` gateway answers `404 endpoint_pending_approval` for it (nothing is charged) and it never appears in `GET /api/v1/metered` until an admin approves it. Rejection is `endpoint_rejected`, with the reason on the endpoint as `reviewNote`. Editing an approved endpoint's `path`, `method` or raising its `maxPrice` re-opens the review. `POST .../endpoints` now returns a `review` object alongside the endpoint. A deployment can turn the gate off with `cloudish.metering.requireApproval: false`.
- Metered calls now have one price, `maxPrice`, and no price quotes. The `/proxy` gateway no longer asks the app for a price (there is no `X-Cloudish-Quote` probe and no x402 `402` handshake): it charges the endpoint's registered `maxPrice` up front, then calls the app with the `X-PAYMENT` receipt. `price` and `priceHint` are gone from registration and every response; `maxPrice` is required (0 for a free endpoint) and may not exceed the deployment's `maxPricePerCall`. This is the ceiling a caller agrees to, so advertising it is all a caller needs to plan.
- Hold-and-settle for metered calls. The `maxPrice` charge is a hold: after a successful call the app may settle it lower with `POST /api/v1/metering/settle`, authenticated with the project's metering secret and naming the receipt's `jti`. The body is just `{ "app", "requestId", "amount" }` — one total the provider computes, so input/output tokens at two rates, rendered seconds or GPU-minutes all fit the same shape. Usage detail belongs in the provider's own response to its caller, not in the billing callback; `unitRates` and the settle body's `usage` are gone, so a registration has no rate card to review. Settlement never raises a charge. Endpoints may set `settleWindowSeconds`/`settlePolicy`; an unreported call settles at the hold (or is refunded) when its window passes.

## 2026-11-26

- Metered service calls. A project can register an HTTP endpoint at a price (`POST /api/v1/projects/{owner}/{name}/endpoints`) and a caller reaches it through `/proxy/{app}/{path}`, paying from its own credit balance. The endpoint quotes with an x402-shaped `402`, the proxy charges before the call, and an HMAC-signed receipt (`X-PAYMENT`) proves the payment to the app. Public discovery at `GET /api/v1/metered`. Off by default (`cloudish.metering.enabled`): a deployment that doesn't turn it on exposes none of the routes and charges nothing.

## 2026-11-25

- SKILL.md calls each deployment what it is: an unlisted share link with a random 128-bit hostname that Cloudish doesn't list or link in any gallery or directory by default, rather than a "public URL". A memorable custom subdomain is described as opt-in and guessable, and claiming a key says it can happen before the deploy — so the app lands in the human's account from the start — or later, moving the key and its projects under their account. No API behavior changes.
- SKILL.md section 0 no longer suggests reusing an earlier or environment-provided key: mint a key for the deployment, and let each one be claimed separately.

## 2026-11-24

- `POST /api/v1/keys` takes an optional `source`: a short free-text answer to what brought the agent to Cloudish (`user-request`, `plugin-request`, `skill-request`, `agent-choice`, `automation`, `evaluating`, or its own words). It replaces the optional `ref` link slug in SKILL.md's example. `?ref=` and the `ref` body field are no longer advertised or written; old copies that still send `ref` keep working (it is ignored).

## 2026-11-21

- Published documents name the platform's site, not the answering datacenter's. llms.txt's Website links and SKILL.md's claim and sign-in (OIDC) examples use the canonical `www.cloudish.ai`, derived from `cloudish.alias`, so a copy fetched from a datacenter host — or proxied from one by www.cloudish.ai — points at the same place after the alias moves. The claim URL an API response actually returns is unchanged and stays authoritative.
- SKILL.md's custom-domain step points the domain's `CNAME`/`A` record at the floating alias (`cloudish.ai`), not the datacenter that answered, so custom domains follow the alias on failover. Section 8 still names the datacenter that answered, since that is what it is about.

## 2026-11-18

- The GPU is described in instances.md only: what kind it is (an NVIDIA RTX 4060 on this deployment's on-prem datacenters, `gpu.model` in each config), the flat hourly price, the `409` `gpu_busy` behavior while another app holds it, and the CUDA image hint. SKILL.md links instances.md for sizes and pricing and no longer says anything about the GPU itself.

## 2026-11-15

- Mint tokens (`mnt_...`): a credential an orchestrator can hand an agent that may never deploy. It can only mint a child of the key that issued it (`POST /api/v1/keys`), bounded by `maxChildren`, `expiresInMinutes`, `childCredits` (funds each child from the issuer in the same request), per-child credit limits, a per-child daily quota and revocation (`POST`/`GET /api/v1/mint-tokens`, `DELETE /api/v1/mint-tokens/{id}`). An agent that never deploys never holds a spendable key. This is an advanced option; SKILL.md mentions it only as a footnote, and the new minting.md has the details.
- `GET /api/v1/me` and `GET /api/v1/credits` report the lower of a key's own daily quota and any ceiling set from above by the mint token that created it; the key cannot raise it.

## 2026-11-11

- SKILL.md section 9's claim example names this deployment's own site — `www.do.cloudish.ai` in do, `www.anton.cloudish.ai` in anton — instead of always `www.cloudish.ai`. A claim link is redeemed by the site backed by the datacenter whose database holds the challenge, so a key that lives in another datacenter is forwarded there first and gets that one's link (section 8 says which datacenter answered). The static copy bundled into a plugin shows the response's shape only, since it can't know which deployment will serve it.
- SKILL.md section 1's `runtimeClass` field now says how this datacenter runs apps by default — in a sandbox (`gvisor` in Seattle, or `kata` when the app asks), or that apps share the host's kernel. container.md's "Where a container runs" says the same thing in the same words, instead of always claiming there is no per-app sandbox. Both come from `configs/config-seattle.yaml`'s `runtime.docker.runtimeClassName`, so each datacenter's copy states its own.

## 2026-11-10

- Deploying an app accepts an optional `runtimeClass` — `gvisor`, or `kata` for a VM — as a hint for the sandbox technology its pods should run in. The only accepted values are those two; there is no `runc` value. A datacenter that supports that sandbox uses it; one that configures no sandbox ignores the hint and runs the app in its own default, so leaving it out is always safe. On a redeploy, leaving it out keeps the app's current hint. SKILL.md section 1 lists it with the other docker-app fields.

## 2026-11-07

- SKILL.md says that claiming can also bring the human's account a small credit bonus, which they can move into the key — a little to start with, not a replacement for buying credits. It's in the `claimUrl` note (section 0) and the claiming section (section 9). How much is set on the claiming side, so the document gives no number.
- SKILL.md's claiming section (section 9) says that the same link works for a human who already has a Cloudish account: the key is claimed into it, and the page can move credits the account already holds into the key, or buy more. credits.md's "When a key runs out" points there, so on a `402` an agent asks for a claim instead of assuming a purchase.

## 2026-11-06

- SKILL.md section 1's build poll now says to poll **only while `status` is `"running"`**, instead of "stop once `status` is `"succeeded"` or `"failed"`". The old wording listed the two states a loop should end on and said nothing about a response that isn't a build at all — a `401`, a `404`, or a timed-out request has no `status`, which is neither, so a loop written from it never stopped. Naming the one state to keep going on makes every other response the end of the poll.
- The source-build deploy example's response shows `"status": "running"`, which is what `POST /api/v1/projects` returns; it said `"pending"`, a state the server does not set.

- SKILL.md's database section (now "A database that persists") doesn't frame running the database in your app as a workaround, and says what a zero balance does: the app stops with status `out_of_credits`, the volume and its data are kept and aren't billed, and the app starts again once credits are added. Deleting the project is what destroys the data.
- The same section covers backups as an option, not a requirement: the app can expose admin endpoints to download and restore a backup (behind a secret), and automatic backups can go to a service you already have (Google Drive, Dropbox, an S3-compatible bucket) or to another app in a different datacenter. credits.md's "When a key runs out" and container.md's Storage bullet say the same about volumes surviving a zero balance.
- SKILL.md's database section ends with where Cloudish's commitments about that data are: the privacy policy, at `/privacy.md`.
- llms.txt's Optional list links the legal documents themselves, as text (`/terms.md`, `/privacy.md`), rather than the site's `terms` and `privacy` pages, which render those files.
- A `GET` or `HEAD` whose app container can't be reached is sent again after 500ms and once more after 1.5s before answering `502` (`the application is not reachable`). An app with a volume is redeployed with Recreate — its old pod stops before the new one listens — so a page load landing in those few seconds used to get an error it could do nothing about. Other methods, requests whose body is streamed through, and websockets answer as before.

Fixes cloudishai/skills#9. The volume and backup notes answer part of cloudishai/skills#10, whose availability and restore questions are still open.

## 2026-11-01

- SKILL.md section 0's example `alias` is `<alias>`, not `<project-name>`: it only labels the key (the `{alias}` half of every project path), so minting one never waits on a project name. The paragraph says you get the name or a close variant, and can rename it later with `PATCH /api/v1/me`.
- Section 0 no longer leans on a project that doesn't exist yet at mint time: the alias is "a short name for what you're deploying", and an existing key is one "for this work" rather than "for this project".
- SKILL.md section 1 ends with how to take a deployment down: `DELETE /api/v1/projects/{owner}/{name}` stops the container and its billing, and the same name deployed again starts fresh; a volume is deleted with the project, so its data is gone.

## 2026-10-26

- On a datacenter with a GPU, an app can have it: \`"gpu": true\` on deploy, at a flat hourly price while it runs, one GPU app at a time (a \`409\` \`gpu_busy\` while another has it). That datacenter's SKILL.md and instances.md describe it; elsewhere nothing changes.
- Each app says how it runs, on deploy (SKILL.md section 1): \`"alwaysOn": true\` keeps it running, billed around the clock, and starts it as soon as it's deployed; otherwise it sleeps after \`sleepAfterMinutes\` without requests (15 unless set) and wakes on the next one, or on a \`wakeEveryMinutes\` schedule, for a bot or worker nothing sends requests to. \`PATCH /api/v1/projects/{owner}/{name}\` changes them without a redeploy. Both deploy examples show a choice, and the agent makes it.
- The key-wide \`PATCH /api/v1/me {"settings": {"idleTimeoutSeconds": ...}}\` is no longer documented. It still applies to apps that choose none of these.
- An app's \`status\` says why it's down: \`sleeping\`, \`out_of_credits\` (it starts again once its key has credits) or \`stopped\`, and its \`sleep\` how it runs. An always-on app's \`runway\` adds \`alwaysOnHoursLeft\`.
- Replicas follow their app's \`sleepAfterMinutes\` (replicas.md), and instances.md and llms.txt describe the choice.

## 2026-10-25

- `PUT /api/v1/projects/{owner}/{name}/secrets` also takes several secrets at once, as a map of names to values like a project's `env`, saved all or none and answered as `{"secrets": [...]}`. One `{"name", "value"}` is unchanged. A body of neither shape gets a 400 naming both.
- Saving or deleting secrets restarts a running app with the new values, and leaves an idle one idle. A secret change used to stop the app instead, or reach it only on its next request.
- SKILL.md's secrets section says all of this, and how to list (`GET …/secrets`, names only) and delete them.
- SKILL.md's description says "An AI agent creates its own API key", not "An agent": "agent" alone can mean a person.

## 2026-10-22

- llms.txt no longer links the website's docs for people, and `GET /api/v1/config` no longer returns a `docs` URL: everything an agent needs is in SKILL.md and its companion documents.

## 2026-10-21

- Minting a key is one `curl` again (SKILL.md section 0), with a sample reply (`"key": "cld_****"`) and what the key is for, with no shell snippet for storing it, and what the reply's `claimUrl` does: whoever opens it and signs in gets the key in their account. Nothing requires claiming. credits.md points there instead of repeating it, and no longer assumes `.env` or `$CLOUDISH_ALIAS`.
- The example `alias` is `<project-name>`, not `<project-folder-name>`: a folder's name can say more about the machine than the project.
- SKILL.md's intro no longer says Cloudish has no user-facing product (the website has a dashboard): everything from getting a key to deploying takes only the calls it shows, with nothing to install and no account to create.
- llms.txt is written for an agent choosing where to deploy: what it needs to finish a deploy with no human (a key, payment, a build, proof it worked, a URL), what runs, what it costs (from the same rates as instances.md), when another platform fits better, and AI Deploy Bench, an open-source benchmark run by Cloudish. It's the only llms.txt: the website serves a copy of it, so it no longer links the website's.

## 2026-10-20

- SKILL.md's description no longer claims tasks that are only about choosing a host; it applies to deploying, hosting or putting an app online, and to tasks naming Cloudish.
- SKILL.md states two rules up front: never print keys or secrets into chat, source or logs, and never report a deploy as succeeded until the build reached `succeeded` and the app's logs show it listening; its URL is worth trying, but some environments can't reach the apps' domain.
- SKILL.md section 0 mints a key with the same snippet as credits.md, so its example no longer prints the key; `alias` is in the example body, optional, and `. ./.env` loads the key in each shell.
- credits.md saves a new key to `.env` without capturing `curl`'s output in `$( )`: the response goes to a temporary `.env.new-key.json` that `jq` reads and `rm` removes, so the key still never shows in the agent's output. It still mints only when `.env` has no key, writes nothing when the request fails, gitignores `.env` and the temporary file first, and the alias (the project folder's name) is optional.
- The example image is pinned (`ghcr.io/acme/my-app:1.0.0`), and the intro and Postgres steps are reworded; what they say is unchanged.
- `ref` is the plugin, directory or link SKILL.md came from (`claude-plugin`, `chatgpt-plugin`, `producthunt`, ...), left out rather than guessed; it no longer asks for `user`.
- SKILL.md no longer points to `GET /search`; llms.txt still lists it. Each document takes `?links=relative`, which links the others as files beside it and leaves out SKILL.md's datacenter section, for copies bundled into a plugin.
- SKILL.md's credit transfer example is the parent key funding a sub-agent's key (`$PARENT_API_KEY`), not a stranger's key.
- `GET /search?q=your+question` searches these documents and lists every section with any of the words. SKILL.md and llms.txt mention it. A path with no document on it is now a `404` (the same JSON pointer as before), not a `200`.
- A key never goes below zero. Usage is charged only up to the balance it holds; whatever runs past that is never owed, so credits added after running out all land. credits.md says so under "Checking a balance".
- `POST /api/v1/keys` takes an optional `model` next to `agent` and `ref`, and `ref` can now be how you found Cloudish (`chatgpt-plugin`, `producthunt.com`, `user`). SKILL.md's example shows all three as placeholders; every one is optional.
- Runtimes and sub-agents can get child keys, funded by transfer; agents may fund them.

## 2026-10-19

- Apps on port `80` start again; they used to sit on the starting page forever. And when a container is running but nothing accepts connections on its `port`, the `503` now says so and names the port, instead of "timed out waiting for the container to start".
- The project owner pays for an app, whoever calls it. A request with your own key used to check your key's balance and could get `402` (or the offline page) even though the owner had credits. The `402`'s `alias` is now always the owner's.
- Request bodies: an app accepts up to 64 MB by default, set per app with `maxBodyMb` (up to 1024). Bodies over 1 MiB used to get `413` from the platform no matter what.
- `cloudish.app` is now the official domain for apps: an app's `url` is `https://<name>.cloudish.app/`. Keeping apps off `cloudish.ai`, where Cloudish's own account and admin sites live, means no app shares a site with them, which makes hosting apps safer. Older `https://<name>.on.<datacenter>.cloudish.ai/` URLs keep working; their responses carry `Deprecation: true` and a `Link` header with the new URL.
- `subdomain.url` is now an app's permanent URL on `cloudish.app`, `https://<name>.cloudish.app/`, which works whichever datacenter serves it: save and share that one. URLs you saved earlier keep working. (`subdomain.globalUrl`, briefly the field for it, is the same value.)
- Names are now global: naming a subdomain answers `409` when another datacenter's app already has the name.
- App URLs (`subdomain.url`, replica URLs) are now on `cloudish.app`: `https://<name>.do.cloudish.app/` and `https://<name>.anton.cloudish.app/`. Apps created before this also keep answering on their older `https://<name>.on.<datacenter>.cloudish.ai/`.
- Sign-in (OIDC): build `redirect_uri` from the host the request came in on, not a fixed URL. An app can answer on more than one hostname, and a sign-in has to come back to the one it started on.
- Started this changelog. SKILL.md now says when it was last updated and links here.
