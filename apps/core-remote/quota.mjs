// An optional, dedicated admission ledger. Sessions, tool arguments, audit
// evidence, raw addresses and bearer handles never enter the database.
import { createHmac } from "node:crypto";
import { Buffer } from "node:buffer";
import { neon, neonConfig } from "@neondatabase/serverless";

const DAY = 86400000;
const MINUTE = 60000;

// This Worker uses the HTTP driver only for the admission function. Make a
// fresh subrequest and suppress visitor address headers on unproxied origins.
// Cloudflare also substitutes its own address on cross-zone subrequests.
neonConfig.fetchFunction = (url, init) => {
  if (!/^https:\/\/api\.c-\d+\.eu-central-1\.aws\.neon\.tech\/sql$/.test(url))
    throw Error("Unexpected ledger destination");
  const headers = new Headers(init.headers);
  headers.set("cf-connecting-ip", "0.0.0.0");
  headers.set("x-forwarded-for", "0.0.0.0");
  return fetch(url, { ...init, headers });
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

export async function admitNeon(config, guard, ipHash, flags) {
  const started = Date.now();
  const day = Math.floor(started / DAY);
  const transition = day === Math.floor(config.enableAt / DAY);
  const tag = createHmac("sha256", Buffer.from(config.key, "hex"))
    .update("aas-quota-v1/" + day + "/" + ipHash).digest("hex");
  const sql = neon(config.connection, {
    arrayMode: true,
    // Workerd supports manual redirects. The driver rejects non-2xx
    // responses without forwarding the connection header to another URL.
    fetchOptions: { redirect: "manual", signal: AbortSignal.timeout(3500) },
  });
  const admit = async (seed = []) => {
    const args = [day, tag, flags, transition, ...seed];
    const query = seed.length
      ? "SELECT aas_quota.admit($1,$2,$3,$4,$5,$6,$7,$8,$9) AS n"
      : "SELECT aas_quota.admit($1,$2,$3,$4) AS n";
    const [[code]] = await sql.query(query, args);
    if (!Number.isInteger(code)) throw Error("Unavailable admission result");
    return code;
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
  if (code === 0) return null;
  const scope = { 1: "global-day", 2: "ip-day", 3: "minute", 4: "init-minute", 7: "storage-day" }[code];
  if (!scope) throw Error("Unavailable counter window");
  const daily = scope.endsWith("-day");
  const reset = daily ? (day + 1) * DAY : (Math.floor(started / MINUTE) + 1) * MINUTE;
  return {
    scope, retryable: true,
    retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
    retryAt: new Date(reset).toISOString(),
    action: daily ? "wait-until-reset" : "wait",
    message: "Request limit reached.",
  };
}
