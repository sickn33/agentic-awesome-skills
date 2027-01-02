# Message Batches API — TypeScript

> AAS-reviewed adaptation of the upstream Anthropic skill; see the root SKILL.md for authorization and resource boundaries. SDK/model feature claims below are version-sensitive examples; verify the selected model and pinned SDK before running. No live API or agent execution was performed during this catalog review.

The Batches API (`POST /v1/messages/batches`) processes Messages API requests asynchronously at 50% of standard prices.

Store opaque request and batch IDs privately. Reconcile results by ID, including missing, duplicate, expired and failed requests. Verify costs, limits and retention for the selected platform. Use SDK deadlines and disable implicit retries on uncertain submissions.

## Key Facts

- Up to 100,000 requests or 256 MB per batch
- Most batches complete within 1 hour; maximum 24 hours
- Results available for 29 days after creation
- Check the batch discount on eligible tokens separately from tool charges
- Verify the batch-compatible subset for the selected model and current API; do not assume every Messages feature is available.

---

## Create a Batch

```typescript
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const messageBatch = await client.messages.batches.create({
  requests: [
    {
      custom_id: "request-1",
      params: {
        model: "claude-opus-5-5",
        max_tokens: 1024,
        messages: [
          { role: "user", content: "Summarize climate change impacts" },
        ],
      },
    },
    {
      custom_id: "request-2",
      params: {
        model: "claude-opus-5-5",
        max_tokens: 1024,
        messages: [
          { role: "user", content: "Explain quantum computing basics" },
        ],
      },
    },
  ],
});

await recordPrivateBatch(messageBatch.id);
console.log(`Status: ${messageBatch.processing_status}`);
```

---

## Poll for Completion

```typescript
let batch;
const deadline = Date.now() + 300_000; // bounded slice; persist batch ID to resume
while (Date.now() < deadline) {
  batch = await client.messages.batches.retrieve(messageBatch.id);
  if (batch.processing_status === "ended") break;
  console.log(
    `Status: ${batch.processing_status}, processing: ${batch.request_counts.processing}`,
  );
  await new Promise((resolve) => setTimeout(resolve, 60_000));
}

if (!batch || batch.processing_status !== "ended") throw new Error("Batch remains pending; preserve its ID");
console.log("Batch processing ended; individual requests may have failed");
console.log(`Succeeded: ${batch.request_counts.succeeded}`);
console.log(`Errored: ${batch.request_counts.errored}`);
```

---

## Retrieve Results

```typescript
for await (const result of await client.messages.batches.results(
  messageBatch.id,
)) {
  switch (result.result.type) {
    case "succeeded":
      if (result.result.message.stop_reason !== "end_turn") throw new Error("Incomplete response");
      displayPrivatePreview(result.result.message.content.filter(b => b.type === "text").map(b => b.text).join("").slice(0, 100));
      break;
    case "errored":
      if (result.result.error.error.type === "invalid_request_error") {
        console.log(`[${result.custom_id}] Validation error - fix and retry`);
      } else {
        console.log(`[${result.custom_id}] Check the error, budget and replay safety before retrying`);
      }
      break;
    case "canceled":
      console.log(`[${result.custom_id}] Canceled`);
      break;
    case "expired":
      console.log(`[${result.custom_id}] Expired - reconcile before any resubmission`);
      break;
  }
}
```

---

## Cancel a Batch

```typescript
const cancelled = await client.messages.batches.cancel(messageBatch.id);
console.log(`Status: ${cancelled.processing_status}`); // "canceling"
```
