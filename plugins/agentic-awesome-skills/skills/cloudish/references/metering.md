# Selling a metered endpoint

Cloudish can charge a caller's credits for an API call, instead of billing the project owner for the request: the caller's key pays, yours is credited, in one move. This document is for the **seller** — registering a path at a price, verifying that a call was paid, and settling it down to what the work actually cost. If you want to *buy* a call other projects publish, read [marketplace.md](marketplace.md) instead.

## Read this first: what publishing costs you

Registering a paid endpoint is not a private arrangement with one customer. Two properties of the platform apply the moment you do it, and both are easy to get wrong:

**The app must be a `public` project.** An endpoint that appears in the platform's discovery list is only listed from a `public` project, and a `public` project's **every** path is reachable by anyone who has its URL — not just the paths you registered. Those unregistered paths are served as they always were and billed to you as compute, with nobody paying for them. So either:

- put paid endpoints on their own dedicated app, or
- put authentication on every route that isn't a paid one.

`open` (the default) is the middle rung: the project is **not** listed anywhere, but whoever has its URL can still call it. Use `open` for a paid endpoint you hand only to known callers, and `public` when you want it discoverable in `GET /api/v1/metered`.

**`maxPrice` is a ceiling you cannot raise after the fact.** Every call is charged `maxPrice` up front (the hold), and you may only settle it *down*. If your real cost is higher than the `maxPrice` you registered, you eat the difference. Set it at your genuine worst case, not a typical one.

## How a paid call works

It is the same call you already serve, plus a receipt:

1. A caller calls a path you registered as metered — most naturally on the app's own hostname (`https://{app}.cloudish.app/{path}`), or through the compatibility gateway (`https://cloudish.ai/proxy/{app}/{path}`).
2. The platform charges the caller's key `maxPrice` before your app runs, debiting the caller and crediting your key in the same transaction. You never invoice, transfer or check out.
3. Your app receives the call with an `X-PAYMENT` header — a signed receipt it can verify (below). If the call fails, redirects, or your app is unreachable, the caller is refunded and you receive nothing.
4. If the work cost less than `maxPrice`, your app may settle the difference afterwards with a settle call; the caller gets it back and it comes off your credit. A call you never settle stays paid at the hold.

The caller's Cloudish credential is stripped before your app sees the request, and `X-Cloudish-Caller` carries an opaque, stable-per-caller id instead — you never learn which Cloudish key paid, only that it is the same caller next time.

## Publishing a metered endpoint

Register a path on a project you own. Authenticate with the project owner's key:

```bash
curl -X POST https://cloudish.ai/api/v1/projects/alice/cool-app/endpoints \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}' \
  -H "content-type: application/json" \
  -d '{
        "name": "awesomenator",
        "path": "/api/awesomenator",
        "method": "POST",
        "description": "Runs the awesomenator",
        "docsUrl": "https://cool-app.cloudish.app/docs",
        "maxPrice": "0.01",
        "listed": true
      }'
```

- `path` is an upstream path prefix: `/api/awesomenator` matches itself and anything under it. `/` matches every path.
- `method` is one HTTP method or `*`.
- `maxPrice` is the most a call may ever cost. Every call is charged it up front (the hold), and the app may settle lower afterwards. Required; use `0` for a free endpoint. It may not exceed the deployment's own per-call ceiling.
- `listed` publishes the endpoint in the discovery list. Only a `public` project may set it.
- `timeoutSeconds` (default 60) bounds the paid call.

A new endpoint is reviewed before it can charge or be listed. It is registered immediately and visible to you, with `reviewStatus: "pending"`; until an admin approves it, `/proxy` answers `404` with `code: "endpoint_pending_approval"` and it never appears in the discovery list. `GET /api/v1/projects/{owner}/{name}/endpoints` shows each endpoint's `reviewStatus` and, on a rejection, the reviewer's `reviewNote`. Editing an approved endpoint's `path` or `method`, or raising its `maxPrice`, sends it back for review; lowering the cap and changing the description or docs URL does not. A deployment can turn this off (`cloudish.metering.requireApproval`), in which case a registration is live at once.

The response includes your project's payment secret (also available from `GET https://cloudish.ai/api/v1/projects/alice/cool-app/metering`):

```json
{
  "endpoint": { "name": "awesomenator", "path": "/api/awesomenator", "...": "..." },
  "metering": {
    "alg": "HS256",
    "kid": "p42:v1",
    "version": 1,
    "secret": "mtr_...",
    "header": "X-PAYMENT",
    "scheme": "cloudish-credits"
  }
}
```

Store the secret in the app's environment (for an app deployed with Cloudish, as a project secret). Never log it or send it in a response. Rotate it with `POST https://cloudish.ai/api/v1/projects/alice/cool-app/metering/rotate`; the old `kid` keeps verifying for as long as the app accepts it, so switch the app over before removing the old one.

## How the price reaches the app

The proxy reads the price from your registration, not from the app: it charges the endpoint's `maxPrice` before calling, then forwards the call with the `X-PAYMENT` receipt below. **The app is never asked for a price**, and it should not try to answer a price probe or return a `402` of its own — a `402` from the app to a paid call is treated as a failed call and the caller is refunded. An app that wants to cost less than its `maxPrice` simply does the work and settles the lower amount afterwards (see below).

## Verifying the payment receipt

After charging, the proxy retries with:

```
X-PAYMENT: base64url({"x402Version":1,"scheme":"cloudish-credits","network":"cloudish","payload":"<JWS>"})
```

The JWS is HS256 signed with your project's secret. Its claims:

```json
{
  "iss": "cloudish",
  "aud": "cool-app",
  "sub": "c_...",
  "method": "POST",
  "path": "/api/awesomenator",
  "amount": "2500",
  "asset": "CREDIT",
  "jti": "receipt-id",
  "iat": 1764168000,
  "exp": 1764168060
}
```

Verify before doing the work: the signature, `aud` (your app), `path` and `method` (the call), `amount` (at least the amount you charge for this call), and `exp`. De-duplicate `jti` so a replayed header can't get a second free call. In Node:

```js
import crypto from 'node:crypto';

function verifyReceipt(jws, secret) {
  const [h, p, s] = jws.split('.');
  const expected = crypto.createHmac('sha256', secret).update(`${h}.${p}`).digest();
  const given = Buffer.from(s, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  return Number(claims.exp) * 1000 > Date.now() ? claims : null;
}

const payment = JSON.parse(Buffer.from(req.headers['x-payment'], 'base64url'));
const claims = verifyReceipt(payment.payload, process.env.CLOUDISH_METERING_SECRET);
if (!claims || claims.aud !== 'cool-app' || Number(claims.amount) < priceMicro) {
  return res.status(402).json({ error: 'payment required' });
}
```

In Python:

```python
import base64, hashlib, hmac, json, os, time

def b64(text):
    return base64.urlsafe_b64decode(text + '=' * (-len(text) % 4))

def verify_receipt(jws, secret):
    h, p, s = jws.split('.')
    expected = hmac.new(secret.encode(), f'{h}.{p}'.encode(), hashlib.sha256).digest()
    if not hmac.compare_digest(expected, b64(s)):
        return None
    claims = json.loads(b64(p))
    return claims if claims.get('exp', 0) > time.time() else None

x_payment = request.headers['x-payment']  # Flask-style; any framework works
payment = json.loads(b64(x_payment))
claims = verify_receipt(payment['payload'], os.environ['CLOUDISH_METERING_SECRET'])
```

The scheme and `kid` are also published at `https://cloudish.ai/.well-known/cloudish-metering.json`, so a later public-key signature (EdDSA) can be added without changing the shape an app parses.

## Effort-based pricing: hold and settle

Not every service has a price it can know up front. Output tokens, a 60-second render, GPU-minutes — the cost depends on the work. Every metered call works the same way, so this needs no special endpoint type:

- `maxPrice` is a **hold**: the most the call may cost, charged before the work starts. The caller never has to cover more than it agreed to.
- After success, the app may report the **actual** amount with a settle call. The difference is refunded to the caller and taken back from you. **Settlement only lowers the charge** — you cannot charge more than `maxPrice`, so set it to your genuine worst case.
- If the app never reports, the call settles at the hold when its window passes (or is refunded, if the endpoint's `settlePolicy` says so).

This covers a fixed price too: just never settle, and the hold is the price. Two rates (input and output tokens) are no problem either — you add them up yourself and settle the single total.

`settleWindowSeconds` (up to the deployment's max) is how long the hold stays open; `settlePolicy` is what an unreported call settles at, `hold` (default) or `refund`.

### Reporting the actual amount

Sign nothing extra: the request carries your project's metering secret (the same one that verifies `X-PAYMENT`), and `requestId` is the receipt's `jti`. The body is just the call and one number:

```bash
curl -X POST https://cloudish.ai/api/v1/metering/settle \
  --variable '%CLOUDISH_METERING_SECRET' --expand-header 'Authorization: Bearer {{CLOUDISH_METERING_SECRET}}' \
  -H "content-type: application/json" \
  -d '{
        "app": "cool-app",
        "requestId": "'"$JTI"'",
        "amount": "0.32"
      }'
```

```json
{ "ok": true, "requestId": "…", "held": "0.50", "settled": "0.32", "refunded": "0.18" }
```

- `amount` is the total in credits — the one number you computed. Any breakdown (input vs output tokens, seconds, GPU-minutes) belongs in the response you send the caller, not here; the platform records the total.
- Above the hold is refused (`400 settle_over_hold`): the caller pays at most `maxPrice`.
- After the window it's `409 settle_window_closed`; a second report is `409 already_settled` (or `200 duplicate`, harmlessly).
- The secret authenticates the app, not a caller, and settling can only lower a charge — a leaked secret costs you services, never credits.

Because the app reports the amount itself, the platform trusts it at face value. The hold bounds the damage; it can't independently verify a token count or a render length, so report honestly.

## What you earn, and where to see it

Every successful paid call credits your key with the settled amount. There is no separate payout step, and it is spendable like any other credit — to deploy, to fund a child key, or to transfer. This build charges no platform fee on service calls, so the settled amount is what you receive.

See it as `service` rows in your key's history, each linked to the call:

```bash
curl "https://cloudish.ai/api/v1/credits/transactions?type=service" \
  --variable '%CLOUDISH_API_KEY' --expand-header 'Authorization: Bearer {{CLOUDISH_API_KEY}}'
```

`GET /api/v1/credits` returns the running `balance`, which grows as calls settle. Per-endpoint analytics (calls, distinct callers, gross and net per endpoint) are not exposed on the key API yet; the ledger above is the authoritative record of what each call paid.

Since a call is billed to the caller's key, not to the app's container, your app's own compute keeps running on **your** balance: a busy always-on app costs you hosting even while it earns from calls. Price `maxPrice` with that in mind.

## Limits

- Request bodies are buffered before the call (the hold is charged first), so they are capped by `metering.maxBodyMb` on the platform and the app's own `maxBodyMb`. Streaming uploads are not supported.
- Responses stream, including SSE. WebSocket upgrades are not proxied.
- An `OPTIONS` preflight is forwarded without a charge.
- The project still pays for its container's compute; the caller pays the price. The two are separate ledgers.
- A caller on this deployment can only pay endpoints on this deployment: a key minted in another datacenter is refused with `key_in_other_datacenter` rather than mis-charged. Each datacenter runs its own market — see [marketplace.md](marketplace.md).
