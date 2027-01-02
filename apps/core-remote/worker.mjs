import { diagnosticCode, searchCode, toolCode } from "./search-code.mjs";
import { DurableObject } from "cloudflare:workers";
import { createHash } from "node:crypto";
import { Buffer } from "node:buffer";
import { posix } from "node:path";
import catalogBytes from "./dist/catalog.bin";
import catalogModule from "./catalog-data.cjs";
import skillIndex from "../../tools/lib/aas-v1/skill-index.js";
import topicBytes from "./dist/topics.bin";
import topicDirectory from "./dist/topic-directory.json";
import topicIndex from "./topic-shard.cjs";
import virtualFs from "./virtual-fs.cjs";
import server from "../../tools/lib/aas-v1/mcp/server.js";
import versions from "../../tools/lib/aas-v1/versions.js";
import { isStateless, statelessRequest, validateStateless } from "./stateless.mjs";
import { admitNeon, checkLedger, permittedProbe, quotaClass, quotaConfig, recordNeonTool, recordTraffic } from "./quota.mjs";
import { trafficMethod } from "./traffic.mjs";
import fileLimits from "../../tools/lib/aas-v1/skill-files.js";
import { durableSessions, productRequest, productTools, withPayload } from "./product.mjs";
import { pages } from "./public-pages.mjs";
import view from "./dist/reviewed.json";
import tokens from "./dist/literal-index.json";
import literal from "./literal-index.cjs";
import reviewed from "./reviewed.cjs";
const catalogData = catalogModule.openCatalog(catalogBytes);
const readBase = literal.literalReader(tokens.blocks);
const reviewedIds = new Set(view.ids);
const discoverySkills = catalogData.skills.map(skill => reviewed.discoverySkill(skill, reviewedIds));
const fullCatalog = {
  ...catalogData,
  prepared: literal.literalIndex(readBase, tokens.full),
};
const reviewedCatalog = {
  ...catalogData,
  prepared: literal.literalIndex(readBase, tokens.reviewed, reviewedIds),
  skills: catalogData.skills.filter(skill => reviewedIds.has(skill.id)),
  discoveryCatalog: { ...catalogData, skills: discoverySkills },
};
// Register separate immutable ID sets so private lookups cannot fall back
// to unreviewed content. Core builds each profile's map on repeated use.
skillIndex.lockSkillIds(fullCatalog.skills);
skillIndex.lockSkillIds(reviewedCatalog.skills);
skillIndex.lockSkillIds(discoverySkills);
const { McpServer } = server;
const topicLookup = topicIndex.openTopics(topicBytes, topicDirectory);
const MAX_BODY = 262144;
const json = (v, status = 200, headers = {}) =>
  new Response(JSON.stringify(v), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      ...headers,
    },
  });
const SESSION_TTL_MS = 1200000;
const MINUTE_MS = 60000;
const DAY_MS = 86400000;
const SMOKE_CLIENT = "AAS deployed smoke";
const CHUNKED_SNAPSHOT = "null";
const SNAPSHOT_CHARS_PER_CHUNK = 500000;

function rateLimited({ scope, retryable, retryAfterSeconds, retryAt, action, message }) {
  const nextStep = {
    wait: "Wait until retryAt, then retry the request.",
    "open-new-session": "Initialize a new MCP session. If the selection reached its limit, start a new audited selection.",
    "wait-until-reset": "Wait for the daily quota to reset at 00:00 UTC, then retry.",
  }[action];
  return json({ error: message, code: "AAS_RATE_LIMITED", scope, retryable, retryAt, action, nextStep },
    429, retryAfterSeconds > 0 ? { "retry-after": String(retryAfterSeconds) } : {});
}

function sessionMissing(expiresAt) {
  return json(expiresAt === undefined ? {
    error: "Session not found. Initialize a new session.",
    code: "AAS_SESSION_NOT_FOUND",
    reason: "not-found",
  } : {
    error: "Session expired. Initialize a new session.",
    code: "AAS_SESSION_EXPIRED",
    reason: "ttl-expired",
    expiresAt: new Date(expiresAt).toISOString(),
  }, 404);
}

export async function readBounded(request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY)
    throw Error("large");
  const reader = request.body?.getReader();
  if (!reader) throw Error("empty");
  let total = 0;
  const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_BODY) throw Error("large");
      chunks.push(value);
    }
  } catch (e) {
    await reader.cancel();
    throw e;
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
export class QuotaGuard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS daily_tools (day INTEGER, tool TEXT, outcome TEXT, code TEXT, calls INTEGER, elapsed_ms INTEGER, PRIMARY KEY(day, tool, outcome, code))",
    );
    this.lastPrunedDay = null;
    this.deferred = new Map();
    this.lastRecoveryMinute = null;
    this.lastFlushMinute = null;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS quota (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)",
    );
    this.sql.exec("CREATE INDEX IF NOT EXISTS quota_expiry ON quota(expires)");
    // The day prefix supports pruning and recovery without a secondary index.
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS quota_windows (day INTEGER NOT NULL, ip TEXT NOT NULL, hits INTEGER NOT NULL, minute INTEGER NOT NULL, minute_hits INTEGER NOT NULL, starts INTEGER NOT NULL, PRIMARY KEY(day, ip)) WITHOUT ROWID",
    );
  }

  loadDay(day, now) {
    this.sql.exec("DELETE FROM quota_windows WHERE day < ?", day);
    this.sql.exec("DELETE FROM quota WHERE expires <= ?", now);
    // Each admitted request increments exactly one IP row. Rebuild the
    // global count on cold start instead of writing a second row on every hit.
    this.total = this.sql.exec(
      "SELECT COALESCE(SUM(hits), 0) AS total FROM quota_windows WHERE day = ?", day,
    ).toArray()[0].total;
    this.hasLegacy = this.sql.exec("SELECT 1 FROM quota LIMIT 1").toArray().length > 0;
    this.activeDay = day;
  }

  legacyCount(key) {
    if (!this.hasLegacy) return 0;
    return this.sql.exec("SELECT count FROM quota WHERE key = ?", key).toArray()[0]?.count ?? 0;
  }

  // Only used on the UTC day of handover, once per previously unseen tag.
  // Read the frozen counters for both local layouts without admitting a hit.
  priorUsage(day, ip) {
    const now = Date.now(), minute = Math.floor(now / MINUTE_MS);
    if (day !== Math.floor(now / DAY_MS)) throw Error("Window changed");
    if (this.activeDay !== day) this.loadDay(day, now);
    // The local guard may have no further traffic after this transition.
    // Retire its old address counters even when all clients are stateless.
    if (!this.pruning) {
      this.pruning = true;
      this.ctx.waitUntil(this.schedulePruning(day).catch(() => { this.pruning = false; }));
    }
    const row = this.sql.exec(
      "SELECT hits, minute, minute_hits, starts FROM quota_windows WHERE day = ? AND ip = ?", day, ip,
    ).toArray()[0];
    return [
      this.total + this.legacyCount(`day:${day}`),
      (row?.hits ?? 0) + this.legacyCount(`ip:${ip}:${day}`),
      minute,
      (row?.minute === minute ? row.minute_hits : 0) + this.legacyCount(`minute:${ip}:${minute}`),
      (row?.minute === minute ? row.starts : 0) + this.legacyCount(`init:${ip}:${minute}`),
    ];
  }

  async schedulePruning(day) {
    if (await this.ctx.storage.getAlarm() === null)
      await this.ctx.storage.setAlarm((day + 1) * DAY_MS + 1);
  }

  async alarm() {
    const now = Date.now(), day = Math.floor(now / DAY_MS);
    this.loadDay(day, now);
    this.flushDeferred(Math.floor(now / MINUTE_MS));
    this.sql.exec("DELETE FROM daily_tools WHERE day < ?", day - 29);
    if (this.sql.exec("SELECT 1 FROM daily_tools LIMIT 1").toArray().length > 0) {
      await this.ctx.storage.setAlarm((day + 1) * DAY_MS + 1);
    } else {
      this.pruning = false;
    }
  }

  flushDeferred(minute) {
    // Keep repeated rejections and bursts of recoveries from exhausting SQL writes.
    if (minute !== this.lastFlushMinute) {
      this.lastFlushMinute = minute;
      try {
        for (const [key, count] of this.deferred) {
          const [bucket, name, outcome, code] = key.split("/");
          this.sql.exec(
            "INSERT INTO daily_tools VALUES (?, ?, ?, ?, ?, 0) ON CONFLICT(day, tool, outcome, code) DO UPDATE SET calls=calls+excluded.calls",
            Number(bucket),
            name,
            outcome,
            code,
            count,
          );
        }
      } catch {
        /* Telemetry may be dropped at the free storage limit. */
      } finally {
        this.deferred.clear();
      }
    }
  }

  deferCount(day, tool, outcome, code) {
    const key = [day, tool, outcome, code].join("/");
    this.deferred.set(key, (this.deferred.get(key) || 0) + 1);
  }

  recordThrottled(day, tool, profile) {
    this.flushDeferred(Math.floor(Date.now() / MINUTE_MS));
    // A previous Worker version may still call this object during rollout.
    this.deferCount(day, tool, "throttled", profile ? toolCode(profile, "429") : "429");
  }

  async fetch(req) {
    const { ip, initialize, tool, startSelection, profile } = await req.json();
    const now = Date.now(),
      day = Math.floor(now / DAY_MS),
      minute = Math.floor(now / MINUTE_MS);
    // A request sent to the old gate just before the switch cannot mutate
    // its counters after the new gate has begun reading them.
    const config = quotaConfig(this.env);
    if (config && now >= config.enableAt) throw Error("Quota handover");
    this.flushDeferred(minute);
    // Keep the entire check and update synchronous after parsing the request.
    if (this.activeDay !== day) this.loadDay(day, now);
    const row = this.sql.exec(
      "SELECT hits, minute, minute_hits, starts FROM quota_windows WHERE day = ? AND ip = ?", day, ip,
    ).toArray()[0];
    const hits = row?.hits ?? 0;
    const minuteHits = row?.minute === minute ? row.minute_hits : 0;
    const starts = row?.minute === minute ? row.starts : 0;
    const starting = initialize || startSelection;
    // Include pre-deployment usage until the corresponding UTC window ends.
    const windows = [
      [this.total + this.legacyCount(`day:${day}`), 50000, "global-day", (day + 1) * DAY_MS],
      [hits + this.legacyCount(`ip:${ip}:${day}`), 2000, "ip-day", (day + 1) * DAY_MS],
      [minuteHits + this.legacyCount(`minute:${ip}:${minute}`), 80, "minute", (minute + 1) * MINUTE_MS],
      ...(starting ? [[starts + this.legacyCount(`init:${ip}:${minute}`), 5, "init-minute", (minute + 1) * MINUTE_MS]] : []),
    ];
    for (const [count, max, scope, reset] of windows) {
      if (count >= max) {
        if (tool) this.recordThrottled(day, tool, profile);
        return rateLimited({
          scope,
          retryable: true,
          retryAfterSeconds: Math.ceil((reset - now) / 1000),
          retryAt: new Date(reset).toISOString(),
          action: scope.endsWith("-day") ? "wait-until-reset" : "wait",
          message: "Request limit reached.",
        });
      }
    }
    this.sql.exec(
      "INSERT INTO quota_windows VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(day, ip) DO UPDATE SET hits=excluded.hits, minute=excluded.minute, minute_hits=excluded.minute_hits, starts=excluded.starts",
      day, ip, hits + 1, minute, minuteHits + 1, starts + (starting ? 1 : 0),
    );
    this.total++;
    return new Response(null, { status: 204 });
  }

  recordTool({ day, tool, outcome, code, elapsedMs }) {
    const now = Date.now(), minute = Math.floor(now / MINUTE_MS);
    this.flushDeferred(minute);
    // Count isolated restores immediately. With the optional ledger, batch
    // additional restores of the same minute in this singleton. The metric
    // is best-effort. The durable session and admission paths are unaffected.
    if (this.env.AAS_QUOTA !== undefined && tool === "__session__" && outcome === "recovered") {
      if (this.lastRecoveryMinute === minute) return this.deferCount(day, tool, outcome, code);
      this.lastRecoveryMinute = minute;
    }
    if (this.activeDay !== Math.floor(now / DAY_MS)) this.loadDay(Math.floor(now / DAY_MS), now);
    if (day !== this.lastPrunedDay) {
      this.sql.exec("DELETE FROM daily_tools WHERE day < ?", day - 29);
      this.lastPrunedDay = day;
    }
    this.sql.exec(
      "INSERT INTO daily_tools VALUES (?, ?, ?, ?, 1, ?) ON CONFLICT(day, tool, outcome, code) DO UPDATE SET calls=calls+1, elapsed_ms=elapsed_ms+excluded.elapsed_ms",
      day,
      tool,
      outcome,
      code,
      elapsedMs,
    );
  }
}
export class CoreSession extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.server = null;
    this.pending = Promise.resolve();
    // Keep serving existing SQL snapshots until they expire. Small new
    // snapshots use one key in the same object's SQLite-backed KV API.
    // Avoid creating two application tables for every short-lived handle.
    this.hasTables = this.sql.exec(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'session_state'",
    ).toArray().length > 0;
  }

  createTables() {
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS session_state (id INTEGER PRIMARY KEY CHECK (id = 1), created INTEGER NOT NULL, expires_at INTEGER NOT NULL, count INTEGER NOT NULL, profile TEXT NOT NULL, product INTEGER NOT NULL, state_json TEXT NOT NULL)",
    );
    this.sql.exec("CREATE TABLE IF NOT EXISTS session_state_chunks (position INTEGER PRIMARY KEY, content TEXT NOT NULL)");
  }

  readSnapshot() {
    return this.hasTables
      ? this.sql.exec("SELECT * FROM session_state WHERE id = 1").toArray()[0]
      : this.ctx.storage.kv.get("session");
  }

  // Keep mutations ordered across asset fetches and calls to the audit object.
  enqueue(run) {
    const next = this.pending.then(run);
    this.pending = next.catch(() => {});
    return next;
  }

  async eraseSession() {
    // Each CoreSession owns just one transport or one audited selection.
    // Empty SQL tables and metadata otherwise accumulate for every handle.
    this.server = null;
    await this.ctx.storage.deleteAll();
    this.hasTables = false;
  }

  retainExpiry(row) {
    if (!this.hasTables) {
      const { expires_at, profile, product } = row;
      this.ctx.storage.kv.put("session", { expires_at, profile, product, state_json: "" });
      return;
    }
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM session_state_chunks");
      this.sql.exec("UPDATE session_state SET state_json = '' WHERE id = 1");
    });
  }

  saveSnapshot(profile, product) {
    const snapshot = JSON.stringify(this.server.exportState());
    // Chunk large traces to stay below the SQLite row size limit.
    const chunked = snapshot.length > SNAPSHOT_CHARS_PER_CHUNK;
    if (!chunked && !this.hasTables) {
      this.ctx.storage.kv.put("session", {
        created: this.created, expires_at: this.expiresAt, count: this.count,
        profile, product: Number(product), state_json: snapshot,
      });
      return;
    }
    // A trace can outgrow a single key. Promote it once, atomically, and
    // keep the SQL layout even if later snapshots become small again.
    this.ctx.storage.transactionSync(() => {
      if (!this.hasTables) {
        this.createTables();
        this.ctx.storage.kv.delete("session");
      }
      this.sql.exec("DELETE FROM session_state_chunks");
      if (chunked) {
        for (let start = 0; start < snapshot.length;) {
          let end = Math.min(start + SNAPSHOT_CHARS_PER_CHUNK, snapshot.length);
          // Keep UTF-16 surrogate pairs together when passing TEXT through SQLite.
          if (snapshot.charCodeAt(end - 1) >= 0xd800 && snapshot.charCodeAt(end - 1) <= 0xdbff) end--;
          this.sql.exec("INSERT INTO session_state_chunks VALUES (?, ?)", start, snapshot.slice(start, end));
          start = end;
        }
      }
      this.sql.exec(
        "INSERT INTO session_state VALUES (1, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET created=excluded.created, expires_at=excluded.expires_at, count=excluded.count, profile=excluded.profile, product=excluded.product, state_json=excluded.state_json",
        this.created, this.expiresAt, this.count, profile, Number(product), chunked ? CHUNKED_SNAPSHOT : snapshot,
      );
    });
    this.hasTables = true;
  }

  alarm() {
    return this.enqueue(async () => {
      const row = this.readSnapshot();
      if (!row) return this.eraseSession();
      const now = Date.now();
      if (now <= row.expires_at) {
        await this.ctx.storage.setAlarm(row.expires_at + 1);
      } else if (row.state_json === "" || now >= row.expires_at + SESSION_TTL_MS) {
        await this.eraseSession();
      } else {
        this.server = null;
        // Drop the trace at expiry and briefly retain the timestamp for an actionable 404.
        this.retainExpiry(row);
        await this.ctx.storage.setAlarm(row.expires_at + SESSION_TTL_MS);
      }
    });
  }

  fetch(req) {
    return this.enqueue(() => this.handleRequest(req));
  }

  async handleRequest(req) {
    if (req.method === "DELETE") {
      if (this.server || this.hasTables || this.readSnapshot()) await this.eraseSession();
      return new Response(null, { status: 204 });
    }
    const body = await req.json();
    const product = req.headers.get("x-product") === "2";
    const profile = req.headers.get("x-profile");
    const catalog = profile === "full" || profile === "legacy" ? fullCatalog : reviewedCatalog;
    const newAudit = req.headers.get("x-new-audit") === "1";
    const initialize = newAudit || body.method === "initialize";
    const makeServer = () => makeRuntime(catalog, product);
    try {
      if (!this.server) {
        const row = this.readSnapshot();
        if (row) {
          if (row.profile !== profile || row.product !== Number(product)) return sessionMissing();
          if (Date.now() > row.expires_at || row.state_json === "") {
            await this.eraseSession();
            return sessionMissing(row.expires_at);
          }
          if (initialize) return json({ error: "Already initialized" }, 409);
          const restored = makeServer();
          const snapshot = row.state_json === CHUNKED_SNAPSHOT
            ? this.sql.exec("SELECT content FROM session_state_chunks ORDER BY position").toArray().map(({ content }) => content).join("")
            : row.state_json;
          restored.restoreState(JSON.parse(snapshot));
          this.server = restored;
          this.created = row.created;
          this.expiresAt = row.expires_at;
          this.count = row.count;
          if (!this.isSmoke(req)) this.ctx.waitUntil(this.recordRecovery());
        }
      }
      if (this.server && Date.now() > this.expiresAt) {
        await this.eraseSession();
        return sessionMissing(this.expiresAt);
      }
      if (initialize) {
        if (this.server) return json({ error: "Already initialized" }, 409);
        this.created = Date.now();
        this.expiresAt = this.created + SESSION_TTL_MS;
        await this.ctx.storage.setAlarm(this.expiresAt + 1);
        this.server = makeServer();
        this.count = 0;
        if (newAudit) {
          await this.server.handle({
            jsonrpc: "2.0",
            id: 0,
            method: "initialize",
            params: { protocolVersion: "2025-06-18" },
          });
          await this.server.handle({ jsonrpc: "2.0", method: "notifications/initialized" });
        }
      }
      if (!this.server) return sessionMissing();
      if (this.count >= 256) {
        return rateLimited({
          scope: "session",
          retryable: false,
          retryAt: null,
          action: "open-new-session",
          message: "Session request limit reached.",
        });
      }
      this.count++;
      const response = await dispatch(this.env, this.server, body, profile, catalog, {
        smoke: this.isSmoke(req), auditExpiry: newAudit ? this.expiresAt : undefined,
      });
      if (durableSessions) this.saveSnapshot(profile, product);
      return response;
    } catch {
      this.server = null;
      return json({ error: "Request could not be processed" }, 500);
    }
  }

  isSmoke(req) {
    return req.headers.get("x-smoke") === "1" || this.server.clientInfo?.name === SMOKE_CLIENT;
  }

  async recordRecovery() {
    try {
      const guard = this.env.GUARD.get(this.env.GUARD.idFromName("quota"));
      await guard.recordTool({
        day: Math.floor(Date.now() / DAY_MS),
        tool: "__session__",
        outcome: "recovered",
        code: "eviction",
        elapsedMs: 0,
      });
    } catch {
      /* Recovery telemetry is best-effort. */
    }
  }
}

function makeRuntime(catalog, product = true) {
  return new McpServer({
    root: "/aas", catalog: product && durableSessions ? { ...catalog, topicOrder: true } : catalog,
    ...(topicLookup && { topicLookup }),
  });
}

async function serveStateless(env, body, profile) {
  const catalog = profile === "reviewed" ? reviewedCatalog : fullCatalog;
  const runtime = makeRuntime(catalog);
  return statelessRequest(runtime, body, profile === "reviewed", (request, complete) =>
    dispatch(env, runtime, request, profile, catalog, {
      smoke: runtime.clientInfo?.name === SMOKE_CLIENT, complete,
    }));
}

// Download only readable, budgeted records. Keep bytes request-local and
// settle the whole group so an early return cannot leave rejected promises.
function comparisonReader(env, items, timing) {
  let batch, offset;
  return async (index, get) => {
    if (!batch || index >= offset + batch.length) {
      const start = Date.now();
      offset = index;
      batch = await Promise.allSettled(items.slice(offset, offset + 3).map(async item => {
        if (!item) return;
        const ref = item.untrustedContentRef;
        const response = await env.ASSETS.fetch("https://assets.internal/" + ref.sha256.slice("sha256-".length) + ".txt");
        if (!response.ok) throw new Error("Catalog content unavailable");
        return Buffer.from(await response.arrayBuffer());
      }));
      timing.assets += Date.now() - start;
    }
    const result = batch[index - offset];
    if (result.status === "rejected") throw result.reason;
    // The virtual file system is isolate-wide. Mount and begin the verified
    // synchronous read together, in caller order, without an intervening await.
    const ref = items[index].untrustedContentRef;
    virtualFs.put("/aas/data/aas-v1/skill-content.v1.ndjson", result.value, ref.offset, ref.offset + ref.length);
    return get();
  };
}

async function dispatch(env, runtime, body, profile, catalog, options) {
  const response = await runToolRequest(env, runtime, body, profile, catalog, options);
  // Cover early returns too, including a failed asset read or an audit rejection.
  // Never rely on a caller-supplied HTTP header for the outer request.
  if (options.smoke) {
    const headers = new Headers(response.headers);
    headers.set("x-smoke", "1");
    return new Response(response.body, { status: response.status, headers });
  }
  return response;
}

async function runToolRequest(env, runtime, body, profile, catalog, { smoke, auditExpiry, complete }) {
  const product = profile !== "legacy";
  const args = body.params?.arguments;
  if (
    product &&
    body.method === "tools/call" &&
    runtime.initialized &&
    Object.hasOwn(body, "id") &&
    args &&
    (Object.hasOwn(args, "selectionHandle") ||
      Object.hasOwn(args, "startSelection"))
  ) {
    const start = args.startSelection === true;
    const handle = start
      ? crypto.randomUUID().replaceAll("-", "") +
        crypto.randomUUID().replaceAll("-", "")
      : args.selectionHandle;
    const schema = productTools.find((t) => t.name === body.params.name)
      ?.inputSchema.properties;
    if (
      !schema?.selectionHandle ||
      typeof handle !== "string" ||
      !/^[a-f0-9]{64}$/.test(handle) ||
      (Object.hasOwn(args, "startSelection") &&
        (!start ||
          !schema.startSelection ||
          Object.hasOwn(args, "selectionHandle")))
    )
      return json(
        runtime.rpcError(
          body.id,
          -32602,
          "Invalid selection handle or startSelection",
        ),
        200, { "x-outcome": "error", "x-code": "-32602" },
      );
    delete args.startSelection;
    delete args.selectionHandle;
    const audit = env.SESSIONS.get(
      env.SESSIONS.idFromName(profile + ":selection:" + handle),
    );
    const response = await audit.fetch(
      new Request("https://session.internal/", {
        method: "POST",
        headers: { "x-profile": profile, "x-product": "2", "x-new-audit": start ? "1" : "0", "x-smoke": smoke ? "1" : "0" },
        body: JSON.stringify(body),
      }),
    );
    if (response.status === 404) {
      const { code, reason, expiresAt } = await response.json();
      const expired = code === "AAS_SESSION_EXPIRED" && reason === "ttl-expired";
      const selectionCode = expired ? "AAS_SELECTION_EXPIRED" : "AAS_SELECTION_NOT_FOUND";
      const nextStep = "Start a new audited search with startSelection: true and repeat the selection.";
      return json(runtime.rpcError(body.id, -32602,
        expired ? "Selection expired." : "Selection handle not found for this endpoint.", {
          code: selectionCode,
          reason: expired ? "ttl-expired" : "not-found",
          ...(expired && { expiresAt }),
          nextStep,
        }), 200, { "x-outcome": "error", "x-code": selectionCode });
    }
    if (!response.ok) return response;
    const rpc = await response.json();
    const headers = new Headers(response.headers);
    if (start && rpc.result && !rpc.result.isError) {
      rpc.result = withPayload(rpc.result, {
        selectionHandle: handle,
        expiresAt: headers.get("x-expires-at"),
      });
    }
    headers.delete("x-expires-at");
    if (complete && rpc.result) rpc.result = complete(rpc.result);
    return json(rpc, 200, Object.fromEntries(headers));
  }
  const timing = { assets: 0 };
  let id = args?.id;
  if (body.method === "resources/read")
    id = typeof body.params?.uri === "string" ? /^aas:\/\/skills\/([a-z0-9._-]+)$/.exec(body.params.uri)?.[1] : undefined;
  const skill = id && skillIndex.lookupSkill(catalog.skills, id);
  if (skill) {
    const inventory = body.method === "tools/call" && body.params?.name === "read_skill_file"
      ? skill.untrustedFiles?.find(f => f.path === args.path && f.type === "file" && f.size <= fileLimits.MAX_READ_BYTES)
      : undefined;
    let file,
      asset,
      offset = 0,
      total;
    if (
      (body.params?.name === "get_skill" && args.includeContent === true) ||
      body.method === "resources/read"
    ) {
      asset = skill.untrustedContentRef.sha256;
      file = "/aas/data/aas-v1/skill-content.v1.ndjson";
      offset = skill.untrustedContentRef.offset;
      total = offset + skill.untrustedContentRef.length;
    } else if (inventory) {
      asset = inventory.path === "SKILL.md" ? skill.untrustedContentRef.sha256 : inventory.sha256;
      file = posix.join(
        "/aas",
        posix.dirname(skill.untrustedContentPath),
        args.path,
      );
    }
    if (asset) {
      const assetStart = Date.now();
      const r = await env.ASSETS.fetch(
        "https://assets.internal/" + asset.slice("sha256-".length) + ".txt",
      );
      if (!r.ok) return json({ error: "Catalog content unavailable" }, 503);
      const b = inventory?.path === "SKILL.md"
        ? Buffer.from((await r.json()).text)
        : Buffer.from(await r.arrayBuffer());
      timing.assets = Date.now() - assetStart;
      virtualFs.put(file, b, offset, total ?? b.length);
    }
  }
  const result = product
    ? await productRequest(runtime, body, catalog, items => comparisonReader(env, items, timing))
    : await runtime.handle(body);
  if (body.method === "initialize" && result?.result)
    result.result.instructions = result.result.instructions.replace(
      "Local read-only",
      "Remote read-only",
    );
  if (result?.result && body.method === "initialize" && profile === "reviewed")
    result.result.instructions += " Search covers every catalog ID. Entries marked as unavailable support discovery only. License notices: https://aas-core.aas-core-remote.workers.dev/notices and the licenses in each bundle.";
  if (result === null) return new Response(null, { status: 202 });
  // Stateless requests without a handle use a fresh runtime on every call.
  // Never suggest that a successful standalone inspection enables export.
  if (product && complete && body.method === "tools/call" && result.result?.structuredContent?.ok &&
      (body.params.name === "compose_stack" ||
        (body.params.name === "inspect_stack" && result.result.structuredContent.status === "valid"))) {
    const inspect = body.params.name === "compose_stack"
      ? "Pass the unchanged manifest object to inspect_stack. " : "";
    result.result = withPayload(result.result, {
      nextStep: inspect + "For evidence export, begin search_skills with startSelection: true. Use the same private selectionHandle for composition, inspection and export.",
    });
  }
  if (complete && result.result) result.result = complete(result.result);
  const page = result.result?.structuredContent;
  const search = body.method === "tools/call" && body.params?.name === "search_skills"
    && !result.error && !result.result?.isError && page?.status === "complete";
  return json(result, complete && result.error?.code === -32601 ? 404 : 200, {
    "x-asset-ms": String(timing.assets),
    "x-outcome":
      result.error || result.result?.isError
        ? "error"
        : result.result?.structuredContent?.totalMatches === 0
          ? "empty"
          : "success",
    "x-code": search ? searchCode(profile, args ?? {}, page) :
      diagnosticCode(page) ||
      String(result.error?.code || "ok"),
    ...(auditExpiry && { "x-expires-at": new Date(auditExpiry).toISOString() }),
  });
}

async function metric(ctx, write) {
  const task = Promise.resolve().then(write).catch(() => {
    /* A metrics failure must not discard a completed response. */
  });
  if (!ctx?.waitUntil) return task;
  try {
    ctx.waitUntil(task);
  } catch {
    // A closing request context can also refuse the background task.
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Glama's public ownership record applies only to our full-catalog endpoint.
    // Self-hosted copies and other MCP profiles must not inherit this claim.
    if (request.method === "GET" && url.origin === "https://aas-core.aas-core-remote.workers.dev" &&
        url.pathname === "/mcp/full/.well-known/glama.json") {
      return json({
        $schema: "https://glama.ai/mcp/schemas/connector.json",
        claim: "glama_claim__Y_XClltF3taOXH_Js5OtqqO3WiCkS4h",
      });
    }
    if (
      url.pathname === "/.well-known/openai-apps-challenge" &&
      request.method === "GET"
    )
      return new Response("_z4MuaE5wvkNMmtQ2FM3vdNgY0GRKEgeXEqEmWUQdFY", {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    if (
      url.pathname === "/demo/aas-core-0.1.6.mp4" &&
      ["GET", "HEAD"].includes(request.method)
    )
      return env.ASSETS.fetch(request);
    if (request.method === "GET" && Object.hasOwn(pages, url.pathname))
      return new Response(pages[url.pathname], {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "public, max-age=3600",
        },
      });
    if (url.pathname === "/health" && request.method === "GET") {
      const config = quotaConfig(env);
      const probe = request.headers.get("x-aas-quota-probe");
      if (probe !== null) {
        if (!permittedProbe(config, probe)) return new Response(null, { status: 403 });
        try {
          await checkLedger(config);
        } catch {
          return new Response(null, { status: 503 });
        }
      }
      return json({
        service: "AAS Core",
        version: "0.1.11",
        quotaEnabledAt: config?.enableAt ?? null,
        ...(probe !== null && { quotaReachable: true }),
        runtimeDigest: "__AAS_RUNTIME_SHA256__",
        catalogVersion: fullCatalog.version,
        catalogDigest: fullCatalog.digest,
        skills: fullCatalog.skills.length,
        reviewedDigest: view.digest,
        reviewedSkills: reviewedIds.size,
        searchableSkills: discoverySkills.length,
      });
    }
    const product = url.pathname === "/mcp" || url.pathname === "/mcp/full";
    if (!product && url.pathname !== "/mcp/v1")
      return new Response("Not found", { status: 404 });
    const origin = request.headers.get("origin");
    if (origin !== null && origin !== url.origin)
      return json({ error: "Origin not allowed" }, 403);
    if (!["POST", "DELETE"].includes(request.method))
      return new Response("Method not allowed", {
        status: 405,
        headers: { Allow: "POST, DELETE" },
      });
    const ip = request.headers.get("cf-connecting-ip");
    if (!ip) return json({ error: "Missing client identity" }, 403);
    if (request.method === "POST" &&
        request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json")
      return json({ error: "JSON required" }, 415);
    let body;
    try {
      body = request.method === "POST" ? await readBounded(request) : null;
    } catch {
      return json({ error: "Invalid or oversized JSON request" }, 400);
    }
    if (
      request.method === "POST" &&
      (!body ||
        typeof body !== "object" ||
        Array.isArray(body) ||
        body.jsonrpc !== "2.0" ||
        typeof body.method !== "string")
    )
      return json({ error: "Invalid JSON-RPC envelope" }, 400);
    // Only the product endpoints support explicit audit handles across requests.
    const modern = product && body !== null && isStateless(request.headers, body);
    if (modern) {
      const error = validateStateless(request.headers, body, versions.protocolVersion);
      if (error) return json(error, 400);
    }
    const initialize = !modern && body?.method === "initialize";
    let sid = request.headers.get("mcp-session-id");
    if (!modern && !initialize && !/^[a-f0-9]{64}$/.test(sid || ""))
      return json({ error: "Initialize a session first" }, 400);
    if (initialize && sid)
      return json({ error: "Initialize without a session ID" }, 400);
    const hash = createHash("sha256").update(ip).digest("hex");
    if (initialize)
      sid =
        crypto.randomUUID().replaceAll("-", "") +
        crypto.randomUUID().replaceAll("-", "");
    const tool =
      body?.method === "tools/call" && Object.hasOwn(body, "id")
        ? productTools.find((t) => t.name === body.params?.name)?.name ||
          "unknown"
        : null;
    const profile = url.pathname === "/mcp" ? "reviewed" : product ? "full" : "legacy";
    const admissionStart = Date.now();
    let guard, started, result, config, ticket, decision, dispatchMs;
    try {
      guard = env.GUARD.get(env.GUARD.idFromName("quota"));
      const discovery = modern && body.method === "server/discover";
      const args = product && tool ? body.params?.arguments : null;
      const startSelection = args?.startSelection === true;
      config = quotaConfig(env);
      if (config && Date.now() >= config.enableAt) {
        const audit = startSelection || Object.hasOwn(args ?? {}, "selectionHandle");
        const flags = quotaClass({ modern, initialize, discovery, tool, audit, startSelection });
        const admission = await admitNeon(config, guard, hash, flags);
        // Only after a definitive result. No instrumentation inside retries,
        // handover probes, synthetic handshakes or forwarded selection calls.
        if (env.AAS_TRAFFIC === "daily-v1") decision = admission.denial?.scope ?? "admitted";
        if (admission.denial) {
          if (tool) await metric(ctx, () => guard.recordThrottled(Math.floor(Date.now() / DAY_MS), tool, profile));
          return rateLimited(admission.denial);
        }
        ticket = admission.ticket;
      } else {
        const admission = await guard.fetch(new Request("https://guard.internal/", {
          method: "POST",
          body: JSON.stringify({ ip: hash, initialize, tool, startSelection, profile }),
        }));
        if (admission.status !== 204) return admission;
      }

      started = Date.now();
      result = modern ? await serveStateless(env, body, profile) : await env.SESSIONS.get(
        env.SESSIONS.idFromName(profile + ":" + sid),
      ).fetch(
        new Request("https://session.internal/", {
          method: request.method,
          headers: { "x-profile": profile, "x-product": product ? "2" : "1" },
          body: body ? JSON.stringify(body) : undefined,
        }),
      );
      dispatchMs = Date.now() - started;
    } catch {
      // Never switch ledgers or re-execute a tool after an ambiguous failure.
      return json({ error: "Service temporarily unavailable", code: "AAS_TEMPORARILY_UNAVAILABLE" },
        503, { "retry-after": "60" });
    } finally {
      if (decision) {
        // CoreSession is the only post-admission 429, including an exhausted
        // selection. Never inspect a response body or header for a label.
        const verdict = result?.status === 429 ? "session" : decision;
        const day = Math.floor(admissionStart / DAY_MS);
        const method = trafficMethod(body);
        const connection = config.connection;
        await metric(ctx, () => recordTraffic(connection, day, method, verdict));
      }
    }
    if (tool && result.headers.get("x-smoke") !== "1") {
      const observation = {
        day: Math.floor(started / DAY_MS),
        tool,
        outcome: result.headers.get("x-outcome") || "http-error",
        code: result.headers.get("x-code") || String(result.status),
        elapsedMs: dispatchMs,
      };
      // Include the outer transport even for requests forwarded to an audit session.
      if (tool === "search_skills" && observation.code.startsWith("AAS_S1_"))
        observation.code += modern ? "_M" : "_S";
      else observation.code = toolCode(profile, observation.code);
      await metric(ctx, () => ticket
        ? recordNeonTool(config, ticket, observation)
        : guard.recordTool(observation));
    }
    const headers = new Headers(result.headers);
    // Durations only. Asset time is nested within dispatch. This adds no
    // counter writes, client identifiers or timing fields to MCP evidence.
    if (tool) {
      const assets = Number(headers.get("x-asset-ms")) || 0;
      headers.set("server-timing", `admission;dur=${started - admissionStart}, dispatch;dur=${dispatchMs}, assets;dur=${assets}`);
    }
    for (const key of ["x-outcome", "x-code", "x-smoke", "x-expires-at", "x-asset-ms"]) headers.delete(key);
    if (initialize && result.ok) headers.set("mcp-session-id", sid);
    return new Response(result.body, { status: result.status, headers });
  },
};
