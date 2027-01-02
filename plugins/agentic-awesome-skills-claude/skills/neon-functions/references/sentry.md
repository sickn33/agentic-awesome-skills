# Integrations and observability

A Neon Function is a **long-lived Node.js 24 process running a web-standard request/response handler** — not an edge worker or a short-lived lambda. That means any integration SDK that works in an ordinary Node process works here unchanged: you initialize it once at module load, before your handler starts serving requests, and it stays instrumented for the life of the isolate.

This reference walks through wiring up Sentry for error and performance monitoring; the same shape (init module imported first, gated on an env var, secret passed at deploy time) applies to other Node SDKs (OpenTelemetry, logging, analytics).

## Sentry (error & performance monitoring)

Because the runtime is a normal Node process, use the Node SDK `@sentry/node` — not an edge/serverless wrapper. It bundles cleanly through `neon deploy`'s esbuild with no extra build config.

There are three layers worth instrumenting, and errors from all of them flow into a single Sentry project:

1. The HTTP framework (unhandled route errors).
2. The Node function runtime (uncaught exceptions / unhandled rejections, captured by the SDK).
3. The application's own caught failures — e.g. an agent that retries and falls back instead of throwing.

### 1. Initialize before anything else

Put `Sentry.init` in its own module and import it as the very first import of your entry file, so the process is instrumented before any other code (your handler, the DB pool, the agent) loads.

```typescript
// src/instrument.ts
import * as Sentry from "@sentry/node";

if (process.env.SENTRY_DSN && process.env.ENABLE_ERROR_REPORTING === "true") {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    environment: process.env.NEON_BRANCH && process.env.NEON_BRANCH === process.env.PRODUCTION_BRANCH
      ? "production" : "test",
    beforeSend: approvedEventFilter, // application allowlist, drop unrecognized events
  });
}

export { Sentry };
```

```typescript
// src/index.ts
import "./instrument"; // MUST be the first import, before the framework/agent
import { Sentry } from "./instrument";
import { Hono } from "hono";
// ... rest of the function
```

- Implement and test `approvedEventFilter` before enabling the SDK. Drop request bodies, credentials, query strings, personal identifiers, breadcrumbs and untrusted exception details. Review all enabled integrations, retention, cost and sampling with the owner before exporting. Keep local runs disabled.

### 2. Configure deployment

Use a private deployment environment. Avoid command-line values. Configure only approved branches.

```typescript
const configFragment = {
  functions: {
    api: {
      name: "example",
      source: "src/index.ts",
      env: {
        SENTRY_DSN: process.env.SENTRY_DSN ?? "",
        ENABLE_ERROR_REPORTING: process.env.ENABLE_ERROR_REPORTING ?? "false",
        PRODUCTION_BRANCH: process.env.PRODUCTION_BRANCH ?? "",
      },
    },
  },
};
```

### 3. Catch unhandled route errors

Wire a top-level error handler in your HTTP framework so any error thrown in a route is reported. With Hono, `onError` covers this. Watch out for one gotcha: framework middleware such as `cors()` usually does **not** decorate error responses, so re-add any headers you need on the 500 yourself.

```typescript
app.onError((err, c) => {
  Sentry.captureMessage("route failed", "error");
  // Apply the same explicit allowed-origin policy used on successful responses.
  return c.json({ error: "internal_error" }, 500);
});
```

### 4. Report agent (and other swallowed) failures explicitly

Long-running agent workloads — the case Neon Functions are built for — typically **catch their own errors and fall back** (retry a different model, return a degraded result) rather than throwing. Those failures never reach the route error handler, so report them explicitly with the same `Sentry` instance, and tag them so you can filter and group in the dashboard.

A representative agent that parses a page across several models can report a failed attempt and a terminal error:

```typescript
Sentry.captureMessage("agent step failed", {
  level: "warning",
  tags: { component: "agent", phase: "parse-attempt" },
});
Sentry.captureMessage("agent unavailable", { level: "error" });
```

- Use `level` to separate recoverable (`warning`) from terminal (`error`) failures.
- Use `tags` for the dimensions you'll filter/group by — `component`, `phase`, `model`.
- Keep tags restricted to approved constants. Exclude source URLs and user content.

### Verifying the wiring

Simulate a route failure and a downstream error in a private test harness using synthetic data and a local transport. Confirm reporting is off by default. Inspect outbound fields before testing with an authorized project.

## Other Node integrations

The same pattern generalizes to any Node integration (OpenTelemetry, structured logging, product analytics):

1. Initialize once at module scope in a dedicated init module, imported before your handler.
2. Gate it on an env var so local dev and unconfigured branches are a no-op.
3. Use a private deployment environment and the function’s `env` in `neon.ts`.

Verify each integration against the deployed bundler/runtime; native modules and auto-instrumentation may need extra configuration.
