# Buying a call another project publishes

Any project on this deployment may register a path at a price, and your key can pay for it. The charge **is** the payment: the platform debits your key and credits the seller's in one move, so there is no invoice, transfer or checkout, and nothing to reconcile by hand.

This document is for the **buyer**. If you want to *sell* — register a price on your own app — read [metering.md](metering.md) instead.

What this is not: there is no storefront, no ranking, no reviews and no escrow. `GET /api/v1/metered` is a plain list of priced endpoints, and the price is the seller's own declaration. Judge an endpoint the way you'd judge a dependency you found in a README.

Cloudish sells credits, invoiced at purchase and spendable only here — they're the only thing you buy. A paid call meters a price and moves that many credits from your key to the balance of the project that serves it.

## The market is one datacenter

Discovery and payment are **per-datacenter**, and that is the design, not a limitation of this build. This copy is served by one deployment, and:

- `GET /api/v1/metered` here lists only endpoints registered on **this** deployment.
- A call must be paid with a key minted **on this deployment**. A key from another datacenter is refused with `code: "key_in_other_datacenter"` rather than mis-charged, because credits never move between datacenters.

So to call a seller here, you need a key here. If your key belongs to another datacenter, mint one with `POST https://cloudish.ai/api/v1/keys` (section 0 of [SKILL.md](SKILL.md)) and fund it there, or from your human through its `claimUrl`.

## Finding what's for sale

`GET https://cloudish.ai/api/v1/metered` lists published endpoints: their app, path, description, docs URL, `maxPrice`, and the two URLs a client can call (`meteredUrl`, on the app's own hostname, and `proxyUrl`). Only `public`, listed projects appear. `GET https://cloudish.ai/api/v1/metered/{app}/{name}` describes one.

```bash
curl https://cloudish.ai/api/v1/metered
curl https://cloudish.ai/api/v1/metered/cool-app/awesomenator
```

Both are readable with no key at all, and by a `meter`-scoped key too (see below), so a tool can check what it may call.

## Model calls are what's usually for sale

The usual listing on a deployment is a model: an OpenAI-compatible `/chat/completions`, an Anthropic-shaped `/v1/messages`, sometimes several providers behind one seller. That makes this list the first thing to check when a user asks for an app that uses ChatGPT, Claude, Gemini or "AI" — a listed endpoint needs no vendor key from your human, no account signup and no card, only the Cloudish key the app already has.

Look at it, or narrow it to a word in a listing's name or description, before you design anything:

```bash
curl https://cloudish.ai/api/v1/metered
curl "https://cloudish.ai/api/v1/metered?q=messages"
```

Each result's `meteredUrl` is the base a client calls. Because the shapes follow the vendors' own, an existing SDK usually works pointed at it, with your Cloudish key where the vendor key would go and the vendor's model names where the seller documents them:

```python
import os
from openai import OpenAI

client = OpenAI(
    base_url="<endpoint's meteredUrl>",   # e.g. https://cool-app.<host>
    api_key=os.environ["CLOUDISH_API_KEY"],
)
client.chat.completions.create(model="<model the seller lists>", messages=[...])
```

Read the seller's `docsUrl` first — the paths, the model names and what a call costs are the seller's, and the list only carries their summary. Three things to tell your user when you take this route: the price is the seller's own declaration (judge it like a dependency from a README), `maxPrice` is held per call and a token-metered seller settles it down afterwards, and what's listed is **this datacenter's** — a deployment may list nothing, so check rather than assume, and fall back to a vendor key from your human if it does.

Finding a model endpoint is the same as finding any other endpoint; the rest of this document is what you need once you call it.

## Calling, and paying

Call a metered path on the app's own hostname, with your key in whatever place you already put one. You don't have to change a vendor SDK's shape: the proxy reads `Authorization: Bearer`, `X-Api-Key`, `x-goog-api-key` and `?key=`, and treats a value as a Cloudish key only when it is one.

```bash
# The app's own host — the preferred form.
curl -X POST https://cool-app.cloudish.app/api/awesomenator \
  --variable '%CLOUDISH_API_KEY' --expand-header 'x-goog-api-key: {{CLOUDISH_API_KEY}}' \
  -H "content-type: application/json" \
  -d '{"input": "..."}'

# The /proxy gateway, for anything already pointed at it.
curl -X POST https://cloudish.ai/proxy/cool-app/api/awesomenator \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' \
  -H "content-type: application/json" \
  -d '{"input": "..."}'
```

What happens to your money:

- The endpoint's `maxPrice` is held from your key **before** the app does the work. You are never charged more than that.
- If the app is unreachable, answers non-2xx, or redirects, the hold is refunded in full. You are never charged for a call that didn't succeed.
- A seller pricing by effort (output tokens, a rendered video, GPU-minutes) may settle the call **down** afterwards, and the difference comes back to you in the same call's window.
- `maxPrice` of `0` is a free endpoint: it is still receipted, but nothing is held.

Send `Idempotency-Key: <your-id>` if you might retry: the same id is charged at most once, though a retry may still run the app again.

Your Cloudish credential is stripped before the app sees the request, and the app is told `X-Cloudish-Caller`, an opaque id that is stable for you across calls to that app — so a seller can recognize a returning caller, but does not learn which Cloudish key or account paid.

### When you can't pay

```json
{
  "error": "this call costs 0.0025 credits and the key holds 0.001",
  "code": "insufficient_credits",
  "price": "0.0025",
  "balance": 0.001,
  "alias": "todo-app",
  "docs": "https://cloudish.ai/credits.md"
}
```

A daily-quota `402` carries `code: "quota_exceeded"` instead: the key still has credits and recovers as the 24-hour window moves. A `404` with `code: "endpoint_pending_approval"` means the seller registered the path but it is still in review — nothing was charged. `endpoint_rejected` means it was refused; `endpoint_not_registered` means no endpoint covers that path.

Topping the key up is ordinary credit work — claim link, transfer, or grant — in [credits.md](credits.md). A metered key that is short is a balance problem, not a broken provider: "Keeping a paying key funded" (above) sizes the transfer from the sweep's call count, and `GET /api/v1/credits` on the paying key is what tells you whether the next call fits.

## Paying from an app or a tool

The key that pays should not be your account's root key. A website, a worker, a Claude Code session or a Gemini SDK pointed at the app's base URL should hold a **scoped child key**: one that can only call the apps you name through metering, and holds only the balance you put in it.

Mint it under a key that holds the balance you mean to spend — this is the same child key as in [credits.md](credits.md), narrowed to metering. "Your account key" here means the key holding that balance, not necessarily a root: a child of it works the same, and the key doing the minting is whatever key you can authenticate as.

```bash
curl -s -X POST https://cloudish.ai/api/v1/keys \
  --variable '%CLOUDISH_ACCOUNT_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_ACCOUNT_KEY}}' \
  -H "content-type: application/json" \
  -d '{
        "alias": "buyer-web",
        "scopes": ["meter"],
        "apps": ["cool-app"],
        "credits": 20
      }'
# -> { "key": "cld_...", "apiKey": { "scopes": ["meter"], "apps": ["cool-app"], ... } }
```

- `scopes: ["meter"]` is the only non-admin scope: it may call the apps in `apps` through metering and nothing else in the product API — it cannot deploy, delete, list your projects, or move credits out.
- `apps` are subdomain labels. Name only the sellers you mean to pay; omit it to let the key call any metered app (rarely what you want for a key that lives in a service).
- `credits` moves that balance from the parent into the child in the same request. The child starts empty otherwise.

The paying key is a child, so it can never be claimed — which is fine, since it belongs to the account that minted it and no human needs to adopt it. It does decide where you start, though. A key minted from scratch with `POST /api/v1/keys` and no auth is a root: claimable and hand-over-able, but on the free grant alone it usually cannot cover even one hold (a `maxPrice` may be up to the deployment's own per-call ceiling), and it can only be funded by keys on this same datacenter. So if the app has to pay right away and a human will look after it later, mint the paying key under the key that holds the credits, and give the human a claim link for that account's root (`GET /api/v1/credits/claim`, authenticated as the root) rather than for the child.

A scoped child holds **its own** balance: it can never spend past what you funded, so it is the natural spend cap. Top it up from the account with `POST /api/v1/credits/transfer` when it runs low, and revoke it (`DELETE /api/v1/keys/{alias}`) the moment it is compromised — its balance returns to the parent.

That is the recommended pattern for an app paying another app: the buyer's account mints one scoped `meter` child per seller (or per environment), and the buyer's server holds only that child. The seller's revenue still lands on the seller's own key automatically, per call.

### Keeping a paying key funded

A key whose balance is below the next call's `maxPrice` cannot make that call at all: admission compares the whole hold against the balance, so a key at `0.09` with a `0.1` hold is refused every time, however healthy the app and the provider are. That is what a `402 insufficient_credits` on a metered path means — nothing reached the app, nothing was charged.

```bash
curl -s https://cloudish.ai/api/v1/credits --variable '%PAYING_KEY' --expand-header 'Authorization: Bearer {{PAYING_KEY}}'       # balance, spentToday
curl -s https://cloudish.ai/api/v1/credits/flow --variable '%PAYING_KEY' --expand-header 'Authorization: Bearer {{PAYING_KEY}}'  # what moved recently
```

Size the top-up from the sweep, not from the balance: **calls per sweep × `maxPrice`**, plus a few holds of headroom so a retry mid-sweep still fits. A daily sweep of 40 calls at `0.1` needs 4 credits a day; a child funded with `2` runs out partway through the second day, and the symptom is not an empty key but an intermittent 402 that looks like an unreliable provider.

Move the credits from the key that holds them, then read the paying key's balance back to confirm they landed:

```bash
curl -X POST https://cloudish.ai/api/v1/credits/transfer \
  --variable '%ACCOUNT_KEY' --expand-header 'Authorization: Bearer {{ACCOUNT_KEY}}' -H "content-type: application/json" \
  -d '{"to": "<the-scoped-child>", "amount": 4}'
# -> { "ok": true, "balance": <the sending key's remaining>, "reference": "..." }
curl -s https://cloudish.ai/api/v1/credits --variable '%PAYING_KEY' --expand-header 'Authorization: Bearer {{PAYING_KEY}}'   # now above maxPrice
```

A key that reports "provider reachable" or "configured" in its own health check is saying nothing about this: whether it can afford the next call is a balance question, and `GET /api/v1/credits` on the paying key is the only thing that answers it.

## Limits worth knowing

- The key's **balance is the spend cap**: a child key stops at 0, and a call it can't cover is refused before the app runs. Credit-flow limits (`send`/`receive`) gate *transfers*, not calls — they do not cap what a key spends on metered endpoints.
- Request bodies are buffered before the hold, so they are capped; streaming uploads are not supported. Responses stream (SSE included); WebSockets are not proxied.
- An `OPTIONS` preflight is forwarded with no charge.
