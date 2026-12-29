// An optional, dedicated admission ledger. Sessions, tool arguments, audit
// evidence, raw addresses and bearer handles never enter the database.
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { validTraffic } from "./traffic.mjs";
import { neon, neonConfig } from "@neondatabase/serverless";

const DAY = 86400000;
const MINUTE = 60000;
const ADMISSION_TIMEOUTS = [1600, 2000, 2600, 3400];
const METRIC_TIMEOUTS = [3200, 3200];
class LedgerRejection extends Error {}

// This Worker uses the HTTP driver only for the counter functions. Make a
// fresh subrequest and suppress visitor address headers on unproxied origins.
// Cloudflare also substitutes its own address on cross-zone subrequests.
neonConfig.fetchFunction = async (url, init) => {
  if (!/^https:\/\/api\.c-\d+\.eu-central-1\.aws\.neon\.tech\/sql$/.test(url))
    throw Error("Unexpected ledger destination");
  const headers = new Headers(init.headers);
  headers.set("cf-connecting-ip", "0.0.0.0");
  headers.set("x-forwarded-for", "0.0.0.0");
  const response = await fetch(url, { ...init, headers });
  if (!response.ok) {
    // Discard database errors without parsing or logging any diagnostics.
    // The driver wraps fetch failures in sourceError. Keep permanent
    // rejections distinct even if their response body was truncated.
    await response.body?.cancel().catch(() => {});
    if ([408, 500, 502, 503, 504].includes(response.status))
      throw Error("Temporary ledger transport failure");
    throw new LedgerRejection("Ledger rejected the request");
  }
  // All responses contain a single fixed-size row. Read the body inside
  // the fetch boundary so a lost stream is treated like a lost connection.
  return new Response(await response.arrayBuffer());
};

export function quotaConfig(env) {
  if (env.AAS_QUOTA === undefined) return null;
  let connection, key, enableAt, url;
  try {
    const config = JSON.parse(env.AAS_QUOTA);
    if (Object.keys(config).length !== 3) throw Error();
    ({ connection, key, enableAt } = config);
    url = new URL(connection);
  } catch {
    // Neither a JSON parser message nor an invalid URL may echo the secret.
    throw Error("Invalid quota configuration");
  }
  if (typeof connection !== "string" || connection !== url.href ||
      url.protocol !== "postgresql:" || url.username !== "aas_admission" ||
      !url.password || url.port || url.hash || url.pathname !== "/neondb" ||
      !/^ep-[a-z0-9-]+-pooler\.c-\d+\.eu-central-1\.aws\.neon\.tech$/.test(url.hostname) ||
      url.searchParams.size !== 2 || url.searchParams.get("sslmode") !== "require" ||
      url.searchParams.get("channel_binding") !== "require" ||
      typeof key !== "string" || !/^[0-9a-f]{64}$/.test(key) || !Number.isSafeInteger(enableAt) ||
      enableAt <= 0 || enableAt % MINUTE !== 0) {
    throw Error("Invalid quota configuration");
  }
  return { connection, key, enableAt };
}

export function quotaClass({ modern, initialize, discovery, tool, audit, startSelection }) {
  // Same bit positions as quota.sql. Only admitted operation classes travel
  // with the daily tag. Invalid handles still count against the budget.
  return Number(modern) + 2 * Number(initialize) + 4 * Number(discovery) +
    8 * Number(Boolean(tool)) + 16 * Number(audit) + 32 * Number(startSelection);
}

// Only the first deployment needs a read-only check from inside the Worker.
// Ordinary public health requests must never wake the database.
export function probeSignature(config, minute = Math.floor(Date.now() / MINUTE)) {
  return createHmac("sha256", Buffer.from(config.key, "hex"))
    .update("aas-quota-probe-v1/" + config.enableAt + "/" + minute).digest("hex");
}

export function permittedProbe(config, signature) {
  if (!config || Date.now() >= config.enableAt || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const minute = Math.floor(Date.now() / MINUTE);
  return [minute, minute - 1].some(tick =>
    timingSafeEqual(Buffer.from(probeSignature(config, tick)), Buffer.from(signature)));
}

export async function checkLedger(config) {
  try {
    const sql = neon(config.connection, {
      arrayMode: true, fetchOptions: { redirect: "manual", signal: AbortSignal.timeout(8000) },
    });
    // A deliberately wrong day returns 6 without changing any counters.
    const [[login, elevated, tableAccess, invalidGrants, status]] = await sql`
      SELECT current_user, pg_has_role(current_user, 'neon_superuser', 'member')
          OR EXISTS (SELECT FROM pg_auth_members m JOIN pg_roles r ON r.oid = m.member
                     WHERE r.rolname = current_user),
        EXISTS (SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = 'aas_quota_v2' AND c.relkind = 'r'
                  AND has_table_privilege(c.oid, 'select, insert, update, delete, truncate, references, trigger')),
        has_schema_privilege('aas_quota_v2', 'create') OR has_schema_privilege('public', 'create')
          OR has_database_privilege(current_database(), 'create')
          OR NOT has_function_privilege('aas_quota_v2.record_tool(integer,text,text,text,text,integer)', 'execute'),
        aas_quota_v2.admit(-1,repeat('0',64),1,false,gen_random_uuid())`;
    if (login !== "aas_admission" || elevated !== false || tableAccess !== false || invalidGrants !== false || status !== 6)
      throw Error();
  } catch {
    throw Error("Failed the restricted ledger connectivity and permission check");
  }
}

// Only idempotent queries use this helper. A database rejection, rate limit
// or redirect is final. A missing transport response can be retried within
// the same wall-time budget, always with the same parameters.
async function ledgerCall(config, budget, query, args) {
  for (;;) {
    const remaining = budget.deadline - Date.now();
    if (remaining <= 0) throw Error("Ledger deadline reached");
    const signal = AbortSignal.timeout(Math.min(budget.timeouts[budget.index], remaining));
    const sql = neon(config.connection, { arrayMode: true, fetchOptions: { redirect: "manual", signal } });
    try {
      const [[code]] = await sql.query(query, args);
      if (!Number.isInteger(code)) throw Error("Unavailable ledger result");
      return code;
    } catch (error) {
      if (error.sourceError instanceof LedgerRejection ||
          !(signal.aborted || error.sourceError || error instanceof SyntaxError) ||
          ++budget.index >= budget.timeouts.length) throw error;
      // Stagger recoveries from a shared interruption. Keep the deadline
      // common to the initial call and any handover challenge.
      const delay = Math.min(20 * budget.index + Math.floor(Math.random() * 40), budget.deadline - Date.now());
      if (delay <= 0) throw error;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

// Match PostgreSQL's int4send and uuid_send encodings. The metric query
// never includes a day tag or the raw random attempt ID.
function metricTicket(day, tag, flags, attempt) {
  const bits = Buffer.alloc(4);
  bits.writeInt32BE(flags);
  const digest = createHash("sha256").update(Buffer.from(tag, "hex")).update(bits)
    .update(Buffer.from(attempt.replaceAll("-", ""), "hex")).digest("hex");
  return { day, digest };
}

export async function recordNeonTool(config, ticket, { tool, outcome, code, elapsedMs }) {
  const status = /^(ok|[1-5][0-9]{2}|-[0-9]{5}|AAS_[A-Z0-9_]{1,76})$/.test(code) ? code : "unknown";
  return ledgerCall(config, { deadline: Date.now() + 6500, timeouts: METRIC_TIMEOUTS, index: 0 },
    "SELECT aas_quota_v2.record_tool($1,$2,$3,$4,$5,$6) AS n",
    [ticket.day, ticket.digest, tool, outcome, status, Math.max(0, Math.min(DAY, elapsedMs))]);
}

export async function admitNeon(config, guard, ipHash, flags) {
  const started = Date.now();
  const day = Math.floor(started / DAY);
  const transition = day === Math.floor(config.enableAt / DAY);
  const tag = createHmac("sha256", Buffer.from(config.key, "hex"))
    .update("aas-quota-v1/" + day + "/" + ipHash).digest("hex");
  // An admission can commit even when the response never reaches us. Retry
  // only the ledger call, with the same server-issued ID, never the MCP tool.
  const attempt = randomUUID();
  const budget = { deadline: started + 9600, timeouts: ADMISSION_TIMEOUTS, index: 0 };
  const admit = async (seed = []) => {
    const args = [day, tag, flags, transition, attempt, ...seed];
    const query = seed.length
      ? "SELECT aas_quota_v2.admit($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) AS n"
      : "SELECT aas_quota_v2.admit($1,$2,$3,$4,$5) AS n";
    return ledgerCall(config, budget, query, args);
  };
  let code = await admit();
  if (code === 5 && transition) {
    // A seed challenge is explicitly non-mutating. An ambiguous timeout,
    // error, or UTC disagreement must never be retried in a second ledger.
    const prior = await guard.priorUsage(day, ipHash);
    if (!Array.isArray(prior) || prior.length !== 5 || !prior.every(Number.isSafeInteger))
      throw Error("Unavailable prior counters");
    code = await admit(prior);
  }
  if (code === 0) return { ticket: flags & 8 ? metricTicket(day, tag, flags, attempt) : null };
  const scope = { 1: "global-day", 2: "ip-day", 3: "minute", 4: "init-minute", 7: "storage-day" }[code];
  if (!scope) throw Error("Unavailable counter window");
  const daily = scope.endsWith("-day");
  const reset = daily ? (day + 1) * DAY : (Math.floor(started / MINUTE) + 1) * MINUTE;
  return { denial: {
    scope, retryable: true,
    retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
    retryAt: new Date(reset).toISOString(),
    action: daily ? "wait-until-reset" : "wait",
    message: "Request limit reached.",
  } };
}

// Separate from admission and tool receipts. Only three fixed-format fields,
// no correlation key. Never retry an ambiguous increment or read its error.
export async function recordTraffic(connection, day, method, decision) {
  if (!Number.isSafeInteger(day) || !validTraffic(method, decision)) return;
  const sql = neon(connection, {
    arrayMode: true, fetchOptions: { redirect: "manual", signal: AbortSignal.timeout(1600) },
  });
  await sql`SELECT aas_quota_v2.record_traffic(${day},${method},${decision})`;
}
