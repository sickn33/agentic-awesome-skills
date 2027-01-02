# App Development Reference

Guide for building Shopify apps with OAuth, GraphQL/REST APIs, webhooks, and billing.

## OAuth Authentication

### OAuth 2.0 Flow

**1. Redirect to Authorization URL:**

```
https://{shop}.myshopify.com/admin/oauth/authorize?
  client_id={api_key}&
  scope={scopes}&
  redirect_uri={redirect_uri}&
  state={nonce}
```

**2. Validate the callback and exchange the code.**

Use Shopify’s supported server SDK. Validate the canonical store hostname,
callback signature, timestamp and single-use state bound to the initiating
session before exchange. Keep the token server-side, encrypted and bound to
that shop. Reject redirects or an unexpected host. Never construct the token
destination from unchecked request parameters.

### Access Scopes

**Common Scopes:**

- `read_products`, `write_products` - Product catalog
- `read_orders`, `write_orders` - Order management
- `read_customers`, `write_customers` - Customer data
- `read_inventory`, `write_inventory` - Stock levels
- `read_fulfillments`, `write_fulfillments` - Order fulfillment
- `read_shipping`, `write_shipping` - Shipping rates
- `read_analytics` - Store analytics
- `read_checkouts`, `write_checkouts` - Checkout data

Full list: https://shopify.dev/api/usage/access-scopes

### Session Tokens (Embedded Apps)

Use the matching App Bridge integration for requests to the approved app
backend. Verify the session token and store on the server. Never forward a
session token or Admin API token to a caller-supplied URL.

## GraphQL Admin API

### Making Requests

```javascript
// Read the destination and token together from the verified installation.
async function graphqlRequest(installation, query, variables = {}) {
  const { shop, accessToken } = installation;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.myshopify\.com$/.test(shop)) {
    throw new Error("Invalid installation");
  }
  const response = await fetch(
    `https://${shop}/admin/api/2027-01/graphql.json`,
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: {
        "X-Shopify-Access-Token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
    },
  );

  if (!response.ok || response.headers.get("X-Shopify-API-Version") !== "2027-01") {
    throw new Error("Unexpected API response. Reconcile any write.");
  }
  const envelope = await response.json();
  if (!envelope?.data || envelope.errors?.length || Object.values(envelope.data)
      .some(payload => payload == null || payload.userErrors?.length)) {
    throw new Error("GraphQL operation failed");
  }
  return envelope;
}
```

### Product Operations

**Create Product:**

```graphql
mutation CreateProduct($product: ProductCreateInput!) {
  productCreate(product: $product) {
    product {
      id
      title
      handle
    }
    userErrors {
      field
      message
    }
  }
}
```

Variables:

```json
{
  "product": {
    "title": "New Product",
    "productType": "Apparel",
    "vendor": "Brand",
    "status": "DRAFT"
  }
}
```

**Update Product:**

```graphql
mutation UpdateProduct($product: ProductUpdateInput!) {
  productUpdate(product: $product) {
    product {
      id
      title
    }
    userErrors {
      field
      message
    }
  }
}
```

**Query Products:**

```graphql
query GetProducts($first: Int!, $query: String) {
  products(first: $first, query: $query) {
    edges {
      node {
        id
        title
        status
        variants(first: 5) {
          edges {
            node {
              id
              price
              inventoryQuantity
            }
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### Order Operations

**Query Orders:**

```graphql
query GetOrders($first: Int!) {
  orders(first: $first) {
    edges {
      node {
        id
        name
        createdAt
        displayFinancialStatus
        totalPriceSet {
          shopMoney {
            amount
            currencyCode
          }
        }
      }
    }
  }
}
```

**Fulfill Order:**

```graphql
mutation FulfillOrder($fulfillment: FulfillmentInput!) {
  fulfillmentCreate(fulfillment: $fulfillment) {
    fulfillment {
      id
      status
      trackingInfo {
        number
        url
      }
    }
    userErrors {
      field
      message
    }
  }
}
```

## Webhooks

### Configuration

In `shopify.app.toml`:

```toml
[webhooks]
api_version = "2027-01"

[[webhooks.subscriptions]]
topics = ["orders/create"]
uri = "/webhooks/orders/create"

[[webhooks.subscriptions]]
topics = ["products/update"]
uri = "/webhooks/products/update"

[[webhooks.subscriptions]]
topics = ["app/uninstalled"]
uri = "/webhooks/app/uninstalled"

# GDPR mandatory webhooks
[[webhooks.subscriptions]]
compliance_topics = ["customers/data_request", "customers/redact", "shop/redact"]
uri = "/webhooks/privacy"
```

This matches the example app configuration. Before deployment, select a [supported webhook version](https://shopify.dev/docs/api/usage/versioning) and test its payloads. Check `X-Shopify-Api-Version` on deliveries to detect a fallback after the requested version expires.

### Webhook Handler

```javascript
import crypto from "crypto";

function verifyWebhook(req) {
  const hmac = req.headers["x-shopify-hmac-sha256"];
  const body = req.rawBody; // Bounded raw bytes, before JSON parsing
  if (typeof hmac !== "string" || !Buffer.isBuffer(body) || !process.env.SHOPIFY_API_SECRET) return false;

  const hash = crypto
    .createHmac("sha256", process.env.SHOPIFY_API_SECRET)
    .update(body, "utf8")
    .digest("base64");

  if (hmac.length !== hash.length) return false;
  const supplied = Buffer.from(hmac, 'base64');
  const expected = Buffer.from(hash, 'base64');
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

app.post("/webhooks/orders/create", async (req, res) => {
  if (!verifyWebhook(req)) {
    return res.status(401).send("Unauthorized");
  }

  const delivery = req.headers["x-shopify-webhook-id"];
  if (typeof delivery !== "string" || !delivery.trim()) return res.sendStatus(400);
  // App-defined helpers validate the authenticated payload and bind the shop.
  // Insert the delivery ID and job atomically. A known duplicate is a no-op.
  const order = validateOrder(JSON.parse(req.rawBody.toString("utf8")));
  await enqueueOnce(delivery, order);
  return res.sendStatus(200);
});
```

### Common Webhook Topics

**Orders:**

- `orders/create`, `orders/updated`, `orders/delete`
- `orders/paid`, `orders/cancelled`, `orders/fulfilled`

**Products:**

- `products/create`, `products/update`, `products/delete`

**Customers:**

- `customers/create`, `customers/update`, `customers/delete`

**Inventory:**

- `inventory_levels/update`

**App:**

- `app/uninstalled` (critical for cleanup)

## Billing Integration

### App Charges

**One-time charges:**

Use the versioned `appPurchaseOneTimeCreate` schema's name, price, returnUrl and
test arguments directly; it does not accept a generic AppPurchaseOneTimeInput.
Read confirmationUrl from the mutation payload, inspect userErrors, obtain merchant
approval and verify charge status server-side. A redirect alone is not payment.

**Recurring Charge (Subscription):**

Use a development store, test transactions and the approved callback. Verify merchant approval and status before fulfilling. Never run these examples on a live account.

```graphql
mutation CreateSubscription(
  $name: String!
  $returnUrl: URL!
  $lineItems: [AppSubscriptionLineItemInput!]!
  $trialDays: Int
) {
  appSubscriptionCreate(
    name: $name
    returnUrl: $returnUrl
    lineItems: $lineItems
    trialDays: $trialDays
    test: true
  ) {
    appSubscription {
      id
      name
      status
    }
    confirmationUrl
    userErrors {
      field
      message
    }
  }
}
```

Variables:

```json
{
  "name": "Monthly Subscription",
  "returnUrl": "https://example.invalid/billing/callback",
  "trialDays": 7,
  "lineItems": [
    {
      "plan": {
        "appRecurringPricingDetails": {
          "price": { "amount": 29.99, "currencyCode": "USD" },
          "interval": "EVERY_30_DAYS"
        }
      }
    }
  ]
}
```

**Usage-based Billing:**

For a test usage line item, persist one unique idempotency key per usage event. Reuse it only for that same event.

```graphql
mutation CreateUsageCharge(
  $subscriptionLineItemId: ID!
  $price: MoneyInput!
  $description: String!
  $idempotencyKey: String!
) {
  appUsageRecordCreate(
    subscriptionLineItemId: $subscriptionLineItemId
    price: $price
    description: $description
    idempotencyKey: $idempotencyKey
  ) {
    appUsageRecord {
      id
      price {
        amount
        currencyCode
      }
      description
    }
    userErrors {
      field
      message
    }
  }
}
```

Variables:

```json
{
  "subscriptionLineItemId": "gid://shopify/AppSubscriptionLineItem/123",
  "price": { "amount": "5.00", "currencyCode": "USD" },
  "description": "100 API calls used",
  "idempotencyKey": "synthetic-usage-event-123"
}
```

## Metafields

### Create/Update Metafields

```graphql
mutation SetMetafields($metafields: [MetafieldsSetInput!]!) {
  metafieldsSet(metafields: $metafields) {
    metafields {
      id
      namespace
      key
      value
    }
    userErrors {
      field
      message
    }
  }
}
```

Variables:

```json
{
  "metafields": [
    {
      "ownerId": "gid://shopify/Product/123",
      "namespace": "custom",
      "key": "instructions",
      "value": "Handle with care",
      "type": "single_line_text_field"
    }
  ]
}
```

**Metafield Types:**

- `single_line_text_field`, `multi_line_text_field`
- `number_integer`, `number_decimal`
- `date`, `date_time`
- `url`, `json`
- `file_reference`, `product_reference`

## Rate Limiting

### GraphQL Cost-Based Limits

**Limits:** Plan-dependent; use extensions.cost.throttleStatus returned by the API. Do not assume a fixed bucket or restore rate.

**Check Cost:**

```javascript
const envelope = await graphqlRequest(installation, query, variables);
const cost = envelope.extensions?.cost;
if (cost?.throttleStatus) {
  showCost(cost.actualQueryCost, cost.throttleStatus.maximumAvailable);
}
```

**Handle throttling**

Use bounded backoff only on verified read operations with explicit throttling
errors. Honor retry hints. Reconcile an uncertain mutation against the server
before deciding whether a retry is safe.

## Best Practices

**Security:**

- Store credentials in environment variables
- Verify webhook HMAC signatures
- Validate OAuth state parameter
- Use HTTPS for all endpoints
- Implement rate limiting on your endpoints

**Performance:**

- Cache access tokens securely
- Use bulk operations for large datasets
- Implement pagination for queries
- Monitor GraphQL query costs

**Reliability:**

- Implement exponential backoff for retries
- Handle webhook delivery failures
- Log redacted status codes without payloads or credentials
- Monitor app health metrics

**Compliance:**

- Implement GDPR webhooks (mandatory)
- Handle customer data deletion requests
- Provide data export functionality
- Follow data retention policies
