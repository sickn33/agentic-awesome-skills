# Loopback SSE Reconnect & Replay Test Harness

This self-contained Node.js test suite tests **Server-Sent Events (SSE)** reconnect and replay invariants using a loopback `node:http` server (`127.0.0.1:0`) and the maintained WHATWG **`eventsource`** (`5.1.6`) client library.

> **Runtime disclosure:** This harness uses the maintained `eventsource` Node client (`npm install --ignore-scripts --save-exact eventsource@5.1.6`), not an in-browser `window.EventSource`. It verifies HTTP `Last-Event-ID` wire behavior, parser rules, and `204` closure deterministically offline, while browser-specific CORS, proxy buffering, and background-tab throttling require target browser checks.

## Tested runtime (pinned)

- **Node.js** tested on `v24.21.0` (Node.js 22.12.0+ required); no `globalThis.EventSource` in stock Node, so the `eventsource` package is used.
- **`eventsource@5.1.6`** is the tested runtime and must stay pinned. `npm install --ignore-scripts --save-exact eventsource@5.1.6`.
- A ChatGPT alternative-client run against a Node 22.16.0 experimental `EventSource` passed 6/7 tests but failed the **empty-`id:` reset assertion**; that result is **not** a defect in `eventsource@5.1.6`, which is the intended tested package here. Do not treat native/Node-experimental `EventSource` as a supported substitute for this harness.

## Run the test

```bash
npm install --ignore-scripts --save-exact eventsource@5.1.6
node --test verify_sse_replay.test.mjs
```

## Extracting and saving the runnable Markdown code blocks

The runnable code lives in fenced blocks inside this Markdown; `bash` blocks are setup commands and `text` blocks are illustrative (not runnable). The JavaScript block is **not** a separate repository file - extract it byte-for-byte from the committed Markdown. **No separate `extract_blocks.py` helper file is required**; the extractor below is a self-contained inline `python3` read on stdin (no unpublished local helper, no network).

**1. Save the committed Markdown byte-for-byte** (`git show` emits raw file bytes; on Windows PowerShell 5.1 use `Out-File -Encoding utf8`, not `>`, which would write UTF-16):

```bash
HEAD="<full-40-char-commit-sha>"
PATH_IN_REPO=skills/sse-reconnect-replay-testing/references/sse-replay-harness.md
git show "$HEAD:$PATH_IN_REPO" > reference.md            # bash / git-bash
# PowerShell: git show "$HEAD`:$PATH_IN_REPO" | Out-File -Encoding utf8 reference.md
```

**2. Extract + save runnable fenced blocks** (here `javascript`; for the Python harnesses use `python`). Preserves block contents byte-for-byte; writes UTF-8 with `\n`. Requires only `python3` + stdlib; runs from `bash`/`git-bash`:

```bash
mkdir -p out
python3 - reference.md out javascript <<'PY'
import pathlib, re, sys
md = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
lang = sys.argv[3]; ext = {"javascript": "mjs", "python": "py", "bash": "sh"}.get(lang, "txt")
blocks = re.findall(r"(?ms)^```" + re.escape(lang) + r"[ \t]*\n(.*?)^```[ \t]*$", md)
for i, body in enumerate(blocks, 1):
    (out / f"block{i}.{ext}").write_bytes(body.encode("utf-8"))
    print(out / f"block{i}.{ext}", len(body.encode("utf-8")))
PY
# block1 = first ```javascript block = runnable test module; save to the runner filename:
cp out/block1.mjs verify_sse_replay.test.mjs
node --test verify_sse_replay.test.mjs        # after: npm install --ignore-scripts --save-exact eventsource@5.1.6
```

On Windows PowerShell 7, use a `@" ... "@` heredoc piped to `python3 -`, or run the identical extractor saved once as `extract_blocks.py`. **This inline form does not depend on any unpublished local `extract_blocks.py`.**

**3. Confirm byte-for-byte reproduction + record SHA-256** (hash the extracted block, not the wrapper Markdown):

```bash
sha256sum out/block1.mjs                       # bash
# PowerShell: Get-FileHash out\block1.mjs -Algorithm SHA256
```

## Unified chronological event timeline and ordering assertions

`runEventSourceSession` records **one `timeline` array** interleaving ordinary `message` events and custom events (e.g. `resync`) in exact arrival order with a monotonic `seq`, instead of keeping `messages` and `custom` purely separate. `messages` and `custom` are still returned, derived from `timeline`. `timelineOrderKey(entry)` yields `message:<id>` for ordinary messages and `event:<type>` for custom events; `orderedTimelineKeys(timeline)` maps the whole timeline to ordered keys; `assertOrderedTimeline(timeline, expectedKeys)` asserts exact chronological order.

For expired-cursor replay the required order is:

```text
Event 1 -> Resync notification -> Event 3 -> Event 4
[ "message:1", "event:resync", "message:3", "message:4" ]
```

A swapped order (e.g. **Event 3 before the Resync notification**) must fail `assertOrderedTimeline`. The `negative ordering regression` test proves a wire order of `message:1, message:3, event:resync, message:4` is rejected; a pure synthetic swapped-timeline check is included too.

## Duplicate detection scope (read before using `analyzeSequence`)

`analyzeSequence` flags duplicates, gaps, out-of-order delivery and unexpected ids **only under the assumption that application event identifiers are unique**. **SSE itself permits repeated `id:` values on distinct events and inherited ids** (an event with no `id:` field keeps the current `lastEventId`, so consecutive events can share one id; an empty `id:` resets `lastEventId` to `""`; ids are opaque strings, not necessarily numeric). Under repeated or inherited ids, `duplicates` / `outOfOrder` / `missing` from `analyzeSequence` are not defects. Duplicate detection must key on a **unique application event identifier** (and, for exactly-once, persistent consumer offset checkpoints plus idempotent processing in application storage); it cannot rely on SSE `id` uniqueness. This is consistent with SSE not guaranteeing exactly-once delivery.

## HTTP 204 terminal state

On HTTP `204 No Content`, `eventsource@5.1.6` transitions `EventSource.readyState` to `CLOSED` (`EventSource.CLOSED`) **naturally** and schedules **zero** reconnects. The `HTTP 204` test **captures the natural terminal state before any manual `es.close()`**, records `requestsAtTerminal`, then **observes a bounded reconnect interval** (`RECONNECT_WINDOW_MS = 150`, longer than `retry: 25`) while the client is *not* manually closed, asserting `requests.length` does not increase and `readyState` stays `CLOSED`. Only afterward does it perform manual cleanup (`es.close()`, `socket.destroy()`, `server.closeAllConnections()`, `server.close()`). No sockets or timers are left running.

```javascript
import assert from "node:assert/strict";
import http from "node:http";
import { test } from "node:test";
import { EventSource } from "eventsource";

function formatSseFrame({ id, event, retry, dataLines }) {
  const lines = [];
  if (retry !== undefined) lines.push(`retry: ${retry}`);
  if (event !== undefined) lines.push(`event: ${event}`);
  if (id !== undefined) lines.push(`id: ${id}`);
  for (const line of dataLines) {
    lines.push(`data: ${line}`);
  }
  return `${lines.join("\n")}\n\n`;
}

function analyzeSequence(receivedIds, expectedIds) {
  // NOTE: assumes UNIQUE application event identifiers. SSE permits repeated
  // ids and inherited ids (no `id:` field keeps current lastEventId; empty
  // `id:` resets it to ""); under those ids, duplicates/outOfOrder/missing are
  // not defects. Deduplicate on a unique application id in app storage.
  const expectedIndex = new Map(expectedIds.map((id, idx) => [id, idx]));
  const seen = new Set();
  const duplicates = [];
  const outOfOrder = [];
  const unexpected = [];
  let maxExpectedIdx = -1;

  for (const rawId of receivedIds) {
    if (seen.has(rawId)) {
      duplicates.push(rawId);
    }
    seen.add(rawId);

    const pos = expectedIndex.get(rawId);
    if (pos === undefined) {
      unexpected.push(rawId);
      continue;
    }
    if (pos < maxExpectedIdx) {
      outOfOrder.push(rawId);
    } else if (pos > maxExpectedIdx) {
      maxExpectedIdx = pos;
    }
  }

  const missing = expectedIds.filter((id) => !seen.has(id));
  return {
    exactMatch:
      receivedIds.length === expectedIds.length &&
      receivedIds.every((v, idx) => v === expectedIds[idx]),
    duplicates,
    missing,
    outOfOrder,
    unexpected,
  };
}

function writeChunkAndDrop(res, payload, delayMs = 20) {
  res.write(payload, () => {
    setTimeout(() => {
      if (!res.destroyed) res.destroy();
    }, delayMs);
  });
}

async function startLoopbackSseServer(handler, maxAttempts = 5) {
  const requests = [];
  const sockets = new Set();

  const server = http.createServer((req, res) => {
    const attempt = requests.length + 1;
    requests.push({
      attempt,
      url: req.url,
      lastEventId: req.headers["last-event-id"],
      hasLastEventIdHeader: Object.prototype.hasOwnProperty.call(req.headers, "last-event-id"),
    });

    if (attempt > maxAttempts) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("max reconnect attempts exceeded");
      return;
    }

    handler(req, res, attempt);
  });

  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  async function closeServer() {
    for (const socket of sockets) {
      socket.destroy();
    }
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }

  return { baseUrl, requests, closeServer };
}

// Unified chronological ordering helpers ------------------------------------
// One timeline interleaves ordinary "message" events and custom events
// (e.g. "resync") in exact arrival order; `seq` is a monotonic counter.
function timelineOrderKey(entry) {
  return entry.kind === "message" ? `message:${entry.id}` : `event:${entry.type}`;
}

function orderedTimelineKeys(timeline) {
  return timeline.map(timelineOrderKey);
}

function assertOrderedTimeline(timeline, expectedKeys) {
  assert.deepEqual(orderedTimelineKeys(timeline), expectedKeys);
  // also verify seq is strictly increasing chronological order
  for (let i = 1; i < timeline.length; i += 1) {
    assert.ok(timeline[i].seq > timeline[i - 1].seq, "timeline seq must be strictly increasing");
  }
}

async function runEventSourceSession({
  url,
  expectedMessageCount,
  timeoutMs = 2000,
  customEvents = [],
  waitForClosed = false,
}) {
  const timeline = []; // unified chronological event log (messages + custom events)
  const errors = [];

  const es = new EventSource(url);
  let timer;
  let seq = 0;

  const record = (entry) => {
    timeline.push({ seq: seq++, ...entry });
  };

  const messagesOf = () => timeline.filter((t) => t.kind === "message").map((t) => ({ id: t.id, data: t.data }));
  const customOf = () => timeline.filter((t) => t.kind === "custom").map((t) => ({ type: t.type, id: t.id, data: t.data }));

  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        reject(
          new Error(
            `Timed out after ${timeoutMs}ms (readyState=${es.readyState}, messages=${messagesOf().length})`,
          ),
        );
      }, timeoutMs);

      const maybeDone = () => {
        if (waitForClosed) {
          if (es.readyState === EventSource.CLOSED && messagesOf().length >= expectedMessageCount) {
            clearTimeout(timer);
            resolve();
          }
          return;
        }
        if (messagesOf().length >= expectedMessageCount) {
          clearTimeout(timer);
          resolve();
        }
      };

      es.onmessage = (evt) => {
        record({ kind: "message", type: "message", id: evt.lastEventId, data: evt.data });
        maybeDone();
      };

      for (const evtName of customEvents) {
        es.addEventListener(evtName, (evt) => {
          record({ kind: "custom", type: evtName, id: evt.lastEventId, data: evt.data });
        });
      }

      es.onerror = (evt) => {
        errors.push({ status: evt?.code ?? null, readyState: es.readyState });
        maybeDone();
      };
    });
  } finally {
    clearTimeout(timer);
    es.close();
  }

  return {
    timeline,
    messages: messagesOf(),
    custom: customOf(),
    errors,
    readyStateAfterClose: es.readyState,
  };
}

test("correct SSE replay sends Last-Event-ID: 2 after disconnect and delivers 1,2,3,4", async () => {
  const srv = await startLoopbackSseServer((req, res, attempt) => {
    const lastId = req.headers["last-event-id"];
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });

    if (attempt === 1) {
      const payload =
        formatSseFrame({ retry: 25, id: "1", dataLines: ["evt-1"] }) +
        formatSseFrame({ id: "2", dataLines: ["evt-2"] });
      writeChunkAndDrop(res, payload);
      return;
    }

    if (lastId === "2") {
      res.write(formatSseFrame({ id: "3", dataLines: ["evt-3"] }));
      res.write(formatSseFrame({ id: "4", dataLines: ["evt-4"] }));
    }
    res.end();
  });

  try {
    const result = await runEventSourceSession({
      url: `${srv.baseUrl}/stream`,
      expectedMessageCount: 4,
    });

    assert.equal(srv.requests.length, 2);
    assert.equal(srv.requests[0].hasLastEventIdHeader, false);
    assert.equal(srv.requests[1].lastEventId, "2");

    const ids = result.messages.map((m) => m.id);
    assert.deepEqual(ids, ["1", "2", "3", "4"]);
    assert.deepEqual(analyzeSequence(ids, ["1", "2", "3", "4"]), {
      exactMatch: true,
      duplicates: [],
      missing: [],
      outOfOrder: [],
      unexpected: [],
    });
    assert.deepEqual(
      analyzeSequence(["cur-a", "cur-c", "cur-b"], ["cur-a", "cur-b", "cur-c", "cur-d"]),
      {
        exactMatch: false,
        duplicates: [],
        missing: ["cur-d"],
        outOfOrder: ["cur-b"],
        unexpected: [],
      },
    );
  } finally {
    await srv.closeServer();
  }
});

test("broken replay ignoring Last-Event-ID delivers 1,2,1,2,3,4 and requires duplicate detection", async () => {
  const srv = await startLoopbackSseServer((_req, res, attempt) => {
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    if (attempt === 1) {
      const payload =
        formatSseFrame({ retry: 25, id: "1", dataLines: ["evt-1"] }) +
        formatSseFrame({ id: "2", dataLines: ["evt-2"] });
      writeChunkAndDrop(res, payload);
      return;
    }
    // Defect: ignores Last-Event-ID header and replays from event 1 again
    for (const id of ["1", "2", "3", "4"]) {
      res.write(formatSseFrame({ id, dataLines: [`evt-${id}`] }));
    }
    res.end();
  });

  try {
    const result = await runEventSourceSession({
      url: `${srv.baseUrl}/broken-replay`,
      expectedMessageCount: 6,
    });

    assert.equal(srv.requests[1].lastEventId, "2");
    const ids = result.messages.map((m) => m.id);
    assert.deepEqual(ids, ["1", "2", "1", "2", "3", "4"]);

    const audit = analyzeSequence(ids, ["1", "2", "3", "4"]);
    assert.equal(audit.exactMatch, false);
    assert.deepEqual(audit.duplicates, ["1", "2"]);
    assert.deepEqual(audit.outOfOrder, ["1"]);
  } finally {
    await srv.closeServer();
  }
});

test("sequence auditor catches missing events (1,2,4) and out-of-order replay (1,2,4,3)", async () => {
  const makeSrv = (mode) =>
    startLoopbackSseServer((_req, res, attempt) => {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      if (attempt === 1) {
        const payload =
          formatSseFrame({ retry: 25, id: "1", dataLines: ["evt-1"] }) +
          formatSseFrame({ id: "2", dataLines: ["evt-2"] });
        writeChunkAndDrop(res, payload);
        return;
      }
      if (mode === "gap") {
        res.write(formatSseFrame({ id: "4", dataLines: ["evt-4"] }));
      } else {
        res.write(formatSseFrame({ id: "4", dataLines: ["evt-4"] }));
        res.write(formatSseFrame({ id: "3", dataLines: ["evt-3"] }));
      }
      res.end();
    });

  const gapSrv = await makeSrv("gap");
  try {
    const gapSession = await runEventSourceSession({
      url: `${gapSrv.baseUrl}/stream`,
      expectedMessageCount: 3,
    });
    const gapIds = gapSession.messages.map((m) => m.id);
    assert.deepEqual(gapIds, ["1", "2", "4"]);
    assert.deepEqual(analyzeSequence(gapIds, ["1", "2", "3", "4"]).missing, ["3"]);
  } finally {
    await gapSrv.closeServer();
  }

  const reorderSrv = await makeSrv("reorder");
  try {
    const reorderSession = await runEventSourceSession({
      url: `${reorderSrv.baseUrl}/stream`,
      expectedMessageCount: 4,
    });
    const reorderIds = reorderSession.messages.map((m) => m.id);
    assert.deepEqual(reorderIds, ["1", "2", "4", "3"]);
    assert.deepEqual(analyzeSequence(reorderIds, ["1", "2", "3", "4"]).outOfOrder, ["3"]);
  } finally {
    await reorderSrv.closeServer();
  }
});

// Required chronological order for expired-cursor replay.
const ORDERED_RESYNC_TIMELINE = ["message:1", "event:resync", "message:3", "message:4"];

test("expired replay cursor follows explicit resync policy instead of silent data loss", async () => {
  // Server buffer retains only IDs >= 3
  const srv = await startLoopbackSseServer((req, res, attempt) => {
    const lastId = Number(req.headers["last-event-id"] ?? "0");
    res.writeHead(200, { "Content-Type": "text/event-stream" });

    if (attempt === 1) {
      writeChunkAndDrop(res, formatSseFrame({ retry: 25, id: "1", dataLines: ["evt-1"] }));
      return;
    }

    if (lastId > 0 && lastId < 2) {
      // Explicit resync policy: emit control event notifying consumer before continuing live buffer
      res.write(
        formatSseFrame({
          event: "resync",
          id: "2",
          dataLines: [JSON.stringify({ reason: "cursor_expired", resumedFrom: "3" })],
        }),
      );
      res.write(formatSseFrame({ id: "3", dataLines: ["evt-3"] }));
      res.write(formatSseFrame({ id: "4", dataLines: ["evt-4"] }));
    }
    res.end();
  });

  try {
    const result = await runEventSourceSession({
      url: `${srv.baseUrl}/resync`,
      expectedMessageCount: 3,
      customEvents: ["resync"],
    });

    assert.equal(srv.requests[1].lastEventId, "1");
    assert.equal(result.custom.length, 1);
    assert.equal(result.custom[0].type, "resync");
    assert.deepEqual(JSON.parse(result.custom[0].data), {
      reason: "cursor_expired",
      resumedFrom: "3",
    });
    assert.deepEqual(
      result.messages.map((m) => m.id),
      ["1", "3", "4"],
    );

    // UNIFIED CHRONOLOGICAL TIMELINE: Event 1 -> Resync notification -> Event 3 -> Event 4
    assertOrderedTimeline(result.timeline, ORDERED_RESYNC_TIMELINE);
    // ordinary messages and custom events share one chronological log
    assert.deepEqual(
      result.timeline.map((t) => t.kind),
      ["message", "custom", "message", "message"],
    );
  } finally {
    await srv.closeServer();
  }
});

test("negative ordering regression: event 3 before resync notification breaks required order", async () => {
  // Synthetic swapped timeline: Event 3 arrives before the Resync notification.
  const swapped = [
    { seq: 0, kind: "message", type: "message", id: "1", data: "evt-1" },
    { seq: 1, kind: "message", type: "message", id: "3", data: "evt-3" },
    { seq: 2, kind: "custom", type: "resync", id: "2", data: "{}" },
    { seq: 3, kind: "message", type: "message", id: "4", data: "evt-4" },
  ];
  assert.deepEqual(orderedTimelineKeys(swapped), ["message:1", "message:3", "event:resync", "message:4"]);
  assert.throws(() => assertOrderedTimeline(swapped, ORDERED_RESYNC_TIMELINE), assert.AssertionError);

  // Wire-level swapped server: reconnect sends event 3 BEFORE the resync control notification.
  const srv = await startLoopbackSseServer((req, res, attempt) => {
    const lastId = Number(req.headers["last-event-id"] ?? "0");
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    if (attempt === 1) {
      writeChunkAndDrop(res, formatSseFrame({ retry: 25, id: "1", dataLines: ["evt-1"] }));
      return;
    }
    if (lastId > 0 && lastId < 2) {
      res.write(formatSseFrame({ id: "3", dataLines: ["evt-3"] })); // defect: event 3 before resync
      res.write(
        formatSseFrame({
          event: "resync",
          id: "2",
          dataLines: [JSON.stringify({ reason: "cursor_expired", resumedFrom: "3" })],
        }),
      );
      res.write(formatSseFrame({ id: "4", dataLines: ["evt-4"] }));
    }
    res.end();
  });

  try {
    const result = await runEventSourceSession({
      url: `${srv.baseUrl}/resync-swapped`,
      expectedMessageCount: 3,
      customEvents: ["resync"],
    });

    // Ordinary-message subsequence still looks fine, proving why a separate
    // `custom` array missed the ordering defect...
    assert.deepEqual(result.messages.map((m) => m.id), ["1", "3", "4"]);
    // ...but the unified timeline exposes it.
    assert.deepEqual(orderedTimelineKeys(result.timeline), ["message:1", "message:3", "event:resync", "message:4"]);
    assert.throws(() => assertOrderedTimeline(result.timeline, ORDERED_RESYNC_TIMELINE), assert.AssertionError);
  } finally {
    await srv.closeServer();
  }
});

test("empty id resets lastEventId, multiline data joins with LF, and incomplete frame is ignored", async () => {
  const srv = await startLoopbackSseServer((_req, res, attempt) => {
    res.writeHead(200, { "Content-Type": "text/event-stream" });

    if (attempt === 1) {
      const payload =
        formatSseFrame({ retry: 25, id: "10", dataLines: ["line-a", "line-b"] }) +
        // Empty `id:` field resets EventSource lastEventId to empty string before dispatching next message
        "id:\ndata: after-reset\n\n" +
        // Incomplete trailing frame without blank line separator must NOT dispatch or change Last-Event-ID
        "id: 99\ndata: truncated-partial";
      writeChunkAndDrop(res, payload);
      return;
    }

    res.write(formatSseFrame({ id: "11", dataLines: ["post-reset-ok"] }));
    res.end();
  });

  try {
    const result = await runEventSourceSession({
      url: `${srv.baseUrl}/edge`,
      expectedMessageCount: 3,
    });

    assert.equal(result.messages[0].id, "10");
    assert.equal(result.messages[0].data, "line-a\nline-b");

    assert.equal(result.messages[1].id, "");
    assert.equal(result.messages[1].data, "after-reset");

    // Incomplete frame `id: 99` must never be delivered, and empty id omits Last-Event-ID on reconnect
    assert.equal(srv.requests.length, 2);
    assert.equal(srv.requests[1].hasLastEventIdHeader, false);
    assert.equal(result.messages[2].id, "11");
    assert.equal(result.messages[2].data, "post-reset-ok");
  } finally {
    await srv.closeServer();
  }
});

test("HTTP 204 No Content terminates stream cleanly with zero reconnect attempts", async () => {
  const srv = await startLoopbackSseServer((_req, res, attempt) => {
    if (attempt === 1) {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      writeChunkAndDrop(res, formatSseFrame({ retry: 25, id: "1", dataLines: ["only-one"] }));
      return;
    }
    res.writeHead(204);
    res.end();
  });

  // Retry hint is 25ms; observe a bounded reconnect interval well beyond it.
  const RECONNECT_WINDOW_MS = 150;
  const es = new EventSource(`${srv.baseUrl}/stop-204`);
  const messages = [];
  let timer;

  try {
    // Wait for event 1 then the NATURAL terminal state (HTTP 204 -> CLOSED).
    // The client is NOT manually closed before observing reconnect behavior.
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("Timed out waiting for natural CLOSED state")), 2000);
      es.onmessage = (evt) => messages.push({ id: evt.lastEventId, data: evt.data });
      es.onerror = () => {
        if (es.readyState === EventSource.CLOSED) {
          clearTimeout(timer);
          resolve();
        }
      };
    });

    // Capture natural terminal state BEFORE any manual es.close().
    const naturalReadyState = es.readyState;
    const requestsAtTerminal = srv.requests.length;

    // Observe a bounded reconnect interval while NOT manually closing the client.
    await new Promise((r) => setTimeout(r, RECONNECT_WINDOW_MS));
    const reconnectsObserved = srv.requests.length - requestsAtTerminal;

    assert.equal(naturalReadyState, EventSource.CLOSED, "HTTP 204 must naturally set readyState=CLOSED");
    assert.equal(es.readyState, EventSource.CLOSED, "client must stay CLOSED without manual close");
    assert.equal(reconnectsObserved, 0, "no reconnect attempts may occur in the bounded interval");
    assert.equal(srv.requests.length, requestsAtTerminal);
    assert.equal(srv.requests.length, 2, "exactly one 200 attempt + one 204 attempt; no third reconnect");
    assert.deepEqual(messages.map((m) => m.data), ["only-one"]);
  } finally {
    // Manual cleanup only AFTER observing natural terminal state + bounded interval.
    clearTimeout(timer);
    es.close();
    await srv.closeServer();
  }
});

test("bounded reconnect cap and deterministic timeout clean up sockets cleanly", async () => {
  const srv = await startLoopbackSseServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    writeChunkAndDrop(res, formatSseFrame({ retry: 20, id: "1", dataLines: ["keep-dropping"] }), 10);
  }, 3);

  try {
    await assert.rejects(
      runEventSourceSession({
        url: `${srv.baseUrl}/bounded`,
        expectedMessageCount: 99,
        timeoutMs: 250,
      }),
      /Timed out after 250ms/,
    );
    assert.ok(srv.requests.length <= 4);
  } finally {
    await srv.closeServer();
  }
});
```
