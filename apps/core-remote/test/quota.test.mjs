import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { admitNeon, quotaClass, quotaConfig, recordNeonTool } from "../quota.mjs";

const connection = "postgresql://aas_admission:fixture@ep-test-pooler.c-2.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require";
const config = { connection, key: "9".repeat(64), enableAt: Date.UTC(2026, 11, 19, 12, 10) };
const dayMs = 86400000;
const day = Math.floor(config.enableAt / dayMs);
const minute = config.enableAt / 60000;

test("the optional ledger accepts only a restricted, TLS-only pooled connection", () => {
  const parse = override => quotaConfig({ AAS_QUOTA: JSON.stringify({ ...config, ...override }) });
  assert.equal(quotaConfig({}), null);
  assert.deepEqual(parse({}), config);
  for (const change of [
    { extra: null }, { enableAt: 0 }, { enableAt: config.enableAt + 1 },
    { key: [config.key] }, { key: "invalid" }, { connection: "invalid:fixture" },
    { connection: [connection] }, { connection: connection.replace("aas_admission", "owner") },
    { connection: connection.replace("ep-test", "example.org/ep-test") },
    { connection: connection.replace("neon.tech", "neon.tech.example.org") },
    { connection: connection.replace("sslmode=require", "sslmode=disable") },
    { connection: connection.replace("channel_binding", "host") },
    { connection: connection + "&host=example.org" }, { connection: connection + "#fragment" },
  ]) assert.throws(() => parse(change), { message: "Invalid quota configuration" });
  assert.throws(() => quotaConfig({ AAS_QUOTA: "fixture" }), { message: "Invalid quota configuration" });
});

test("the SQL function preserves all windows, isolates the login and expires tags", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const source = fs.readFileSync(new URL("../quota.sql", import.meta.url), "utf8");
  await db.exec("CREATE ROLE aas_admission NOLOGIN");
  // Only the clock source changes. The test login cannot write the ledger directly.
  await db.exec(source.replace("clock_timestamp()", "current_setting('test.clock')::timestamptz"));
  const setTime = offset => db.exec("SET test.clock = '" + new Date(config.enableAt + offset).toISOString() + "'");
  const rows = async (q, args = []) => (await db.query(q, args)).rows;
  const admit = async (tag, flags = 1, seed = [], d = day, attempt = randomUUID()) => {
    const args = [d, tag.repeat(64), flags, d === day, attempt, ...seed];
    const placeholders = args.map((_, i) => "$" + (i + 1)).join(",");
    return (await rows("SELECT aas_quota_v2.admit(" + placeholders + ") AS n", args))[0].n;
  };
  await setTime(0);
  await db.exec("SET ROLE aas_admission");
  await assert.rejects(rows("SELECT * FROM aas_quota_v2.windows"), /permission denied/);
  await assert.rejects(rows("SELECT * FROM aas_quota_v2.receipts"), /permission denied/);
  await assert.rejects(rows("SELECT * FROM aas_quota_v2.daily_tools"), /permission denied/);
  await assert.rejects(rows("UPDATE aas_quota_v2.daily SET prior=0"), /permission denied/);
  await assert.rejects(db.exec("CREATE TABLE aas_quota_v2.fake (n int)"), /permission denied/);
  assert.equal(await admit("a"), 5);
  await db.exec("RESET ROLE");
  assert.deepEqual(await rows("SELECT * FROM aas_quota_v2.daily"), []);
  await db.exec("SET ROLE aas_admission");
  const nonce = randomUUID();
  // A full start window carried from the previous guard still permits discovery.
  assert.equal(await admit("a", 5, [2000, 1998, minute, 17, 5], day, nonce), 0);
  assert.equal(await admit("a", 5, [], day, nonce), 0);
  assert.equal(await admit("a", 2, [], day, nonce), 4);
  assert.equal(await admit("b", 5, [], day, nonce), 5);
  // A concurrent challenge response must never reset a previously admitted tag.
  assert.equal(await admit("a", 2, [2000, 0, minute, 0, 0]), 4);
  await setTime(60000);
  assert.equal(await admit("a", 2), 0);
  assert.equal(await admit("a", 5, [], day, nonce), 0);
  assert.equal(await admit("a"), 2);
  assert.equal(await admit("b", 9, [2000, 80, minute + 1, 79, 0]), 0);
  assert.equal(await admit("b"), 3);
  assert.equal(await admit("c", 1, [], day + 1), 6);
  for (const flags of [-1, 3, 4, 10, 13, 16, 32, 63, 64])
    await assert.rejects(admit("a", flags), /Invalid admission class/);
  await assert.rejects(admit("g"), /Invalid admission class/);
  await assert.rejects(admit("d", 2, [0, 100, minute + 1, 0, 1]), /Invalid prior window/);
  await db.exec("RESET ROLE");
  assert.deepEqual(await rows("SELECT * FROM aas_quota_v2.daily"), [{
    day, prior: 2000, admitted: 3, modern: 2, handshakes: 1, discoveries: 1,
    tools: 1, audit_calls: 0, audit_starts: 0, units: 16005,
  }]);
  await db.exec("UPDATE aas_quota_v2.daily SET units=89995");
  assert.equal(await admit("c", 56, [2000, 0, minute, 0, 0]), 7);
  assert.equal(await admit("c", 1, [2000, 0, minute, 0, 0]), 0);
  await db.exec("UPDATE aas_quota_v2.daily SET admitted=87999");
  assert.equal(await admit("c"), 0);
  assert.equal(await admit("c"), 1);
  assert.equal(await admit("a", 5, [], day, nonce), 0);
  assert.deepEqual(await rows("SELECT count(*)::int AS n FROM aas_quota_v2.receipts"), [{ n: 5 }]);
  await setTime(dayMs);
  assert.equal(await admit("d", 57, [], day + 1), 0);
  assert.equal(await admit("a", 5, [], day, nonce), 6);
  assert.deepEqual(await rows("SELECT day FROM aas_quota_v2.receipts"), [{ day: day + 1 }]);
  assert.deepEqual(await rows("SELECT day, hits FROM aas_quota_v2.windows"), [{ day: day + 1, hits: 1 }]);
  assert.deepEqual(await rows("SELECT units, audit_calls, audit_starts FROM aas_quota_v2.daily WHERE day=$1", [day + 1]),
    [{ units: 5, audit_calls: 1, audit_starts: 1 }]);
  // Use the real driver serialization against PostgreSQL. Lose one reply
  // after committing and verify that a second delivery has no effect.
  t.mock.method(Date, "now", () => config.enableAt + dayMs);
  let lost = false;
  const wire = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const request = JSON.parse(init.body);
    wire.push(request);
    const [{ n }] = await rows(request.query, request.params);
    if (request.query.includes("record_tool") && !lost) {
      lost = true;
      throw new TypeError("response lost after commit");
    }
    return Response.json({ fields: [{ name: "n", dataTypeID: 23 }], rows: [[String(n)]] });
  });
  await db.exec("SET ROLE aas_admission");
  const { ticket } = await admitNeon(config, null, "f".repeat(64), 9);
  const entry = { tool: "search_skills", outcome: "success", code: "ok", elapsedMs: 7 };
  assert.equal(await recordNeonTool(config, ticket, entry), 0);
  assert.equal(lost, true);
  assert.deepEqual(wire[1], wire[2]);
  assert.deepEqual(wire[1].params, [String(day + 1), ticket.digest, "search_skills", "success", "ok", "7"]);
  for (const value of [wire[0].params[1], wire[0].params[4]]) assert.ok(!JSON.stringify(wire[1]).includes(value));
  assert.equal(await recordNeonTool(config, { ...ticket, digest: "0".repeat(64) }, entry), 0);
  await assert.rejects(rows("SELECT aas_quota_v2.record_tool($1,$2,'unexpected','success','ok',0)",
    [day + 1, ticket.digest]), /Invalid aggregate/);
  await db.exec("RESET ROLE");
  assert.deepEqual(await rows("SELECT calls, elapsed_ms::int AS ms FROM aas_quota_v2.daily_tools"), [{ calls: 1, ms: 7 }]);
  await setTime(30 * dayMs);
  assert.equal(await admit("e", 1, [], day + 30), 0);
  assert.deepEqual((await rows("SELECT day FROM aas_quota_v2.daily ORDER BY 1")).map(r => r.day), [day + 1, day + 30]);
  await setTime(31 * dayMs);
  assert.equal(await admit("e", 1, [], day + 31), 0);
  assert.deepEqual(await rows("SELECT * FROM aas_quota_v2.daily_tools"), []);
});

test("discovery uses ordinary admission slots while stored sessions and audits share five starts", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const source = fs.readFileSync(new URL("../quota.sql", import.meta.url), "utf8");
  await db.exec("CREATE ROLE aas_admission NOLOGIN");
  await db.exec(source.replace("clock_timestamp()", "current_setting('test.clock')::timestamptz"));
  await db.exec("SET test.clock = '" + new Date(config.enableAt).toISOString() + "'");
  await db.exec("SET ROLE aas_admission");
  const admit = async flags => (await db.query(
    "SELECT aas_quota_v2.admit($1,$2,$3,false,$4) AS n",
    [day, "b".repeat(64), flags, randomUUID()],
  )).rows[0].n;
  for (let i = 0; i < 10; i++) assert.equal(await admit(5), 0);
  for (const flags of [2, 57, 2, 57, 56]) assert.equal(await admit(flags), 0);
  for (const flags of [2, 57, 56]) assert.equal(await admit(flags), 4);
  for (let i = 0; i < 65; i++) assert.equal(await admit(5), 0);
  for (const flags of [1, 2, 5, 57]) assert.equal(await admit(flags), 3);
  await db.exec("RESET ROLE");
  assert.deepEqual((await db.query("SELECT hits, minute_hits, starts FROM aas_quota_v2.windows")).rows,
    [{ hits: 80, minute_hits: 80, starts: 5 }]);
  assert.deepEqual((await db.query(
    "SELECT admitted, discoveries, handshakes, audit_starts, units FROM aas_quota_v2.daily",
  )).rows, [{ admitted: 80, discoveries: 75, handshakes: 2, audit_starts: 3, units: 26 }]);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM aas_quota_v2.receipts")).rows[0].n, 80);
  await db.exec("SET test.clock = '" + new Date(config.enableAt + 60000).toISOString() + "'");
  assert.equal(await admit(2), 0);
  await db.exec("UPDATE aas_quota_v2.windows SET hits=2000");
  assert.equal(await admit(5), 2);
  await db.exec("UPDATE aas_quota_v2.daily SET admitted=90000");
  assert.equal(await admit(5), 1);
});

test("the HTTP ledger sees daily tags and operation classes only, with one read-only seed challenge", async t => {
  let now = config.enableAt + 12000;
  t.mock.method(Date, "now", () => now);
  const requests = [];
  let code = 5;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(String(url), "https://api.c-2.eu-central-1.aws.neon.tech/sql");
    assert.equal(init.redirect, "manual");
    assert.equal(init.headers.get("cf-connecting-ip"), "0.0.0.0");
    assert.equal(init.headers.get("x-forwarded-for"), "0.0.0.0");
    assert.ok(init.signal instanceof AbortSignal);
    requests.push(JSON.parse(init.body));
    return Response.json({ fields: [{ name: "n", dataTypeID: 23 }], rows: [[String(code)]] });
  });
  const hash = "c".repeat(64);
  const seed = [123, 80, minute, 12, 1];
  const guard = { priorUsage(d, ip) {
    assert.equal(d, day);
    assert.equal(ip, hash);
    code = 0;
    return seed;
  } };
  const flags = quotaClass({ modern: true, initialize: false, discovery: false, tool: "search_skills", audit: true, startSelection: true });
  assert.equal(flags, 57);
  const hit = () => admitNeon(config, guard, hash, flags);
  assert.equal((await hit()).denial, undefined);
  assert.equal(requests.length, 2);
  const tag = requests[0].params[1];
  assert.match(tag, /^[0-9a-f]{64}$/);
  assert.notEqual(tag, hash);
  const attempt = requests[0].params[4];
  assert.match(attempt, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/);
  assert.deepEqual(requests[0].params, [String(day), tag, "57", "true", attempt]);
  assert.deepEqual(requests[1].params, [...requests[0].params, ...seed.map(String)]);
  assert.doesNotMatch(JSON.stringify(requests), new RegExp(hash + "|search_skills|" + config.key));
  for (const [result, scope, retry] of [[1, "global-day", 42588], [2, "ip-day", 42588], [3, "minute", 48],
    [4, "init-minute", 48], [7, "storage-day", 42588]]) {
    code = result;
    const { denial } = await hit();
    assert.equal(denial.scope, scope);
    assert.equal(denial.retryAfterSeconds, retry);
  }
  now += dayMs;
  code = 0;
  assert.equal((await hit()).denial, undefined);
  assert.notEqual(requests.at(-1).params[1], tag);
  assert.equal(requests.at(-1).params[3], "false");
  for (code of [5, 6, 8]) await assert.rejects(hit(), /Unavailable counter window/);
});

test("lost bodies reuse the same admission while rejections and the deadline stop retries", async t => {
  let now = config.enableAt + dayMs;
  t.mock.method(Date, "now", () => now);
  const sent = [], timeouts = [];
  t.mock.method(AbortSignal, "timeout", ms => {
    timeouts.push(ms);
    return new AbortController().signal;
  });
  const remaining = 9600;
  const responses = [
    () => new Response(new ReadableStream({ start(c) { c.error(new TypeError("disconnected")); } })),
    () => new Response("{"),
    () => new Response(null, { status: 503 }),
    () => Response.json({ fields: [{ name: "n", dataTypeID: 23 }], rows: [["0"]] }),
    ...[307, 400, 403, 429].map(status => () => new Response("private database error", { status })),
    () => { now += remaining; throw Error("offline"); },
  ];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    sent.push(JSON.parse(init.body));
    return responses.shift()();
  });
  const hit = () => admitNeon(config, null, "d".repeat(64), 1);
  assert.deepEqual(await hit(), { ticket: null });
  assert.equal(sent.length, 4);
  for (const body of sent) assert.deepEqual(body, sent[0]);
  assert.deepEqual(timeouts, [1600, 2000, 2600, 3400]);
  for (let count = 5; count <= 9; count++) {
    await assert.rejects(hit(), error => !error.message.includes("private database error"));
    assert.equal(sent.length, count);
  }
  assert.equal(responses.length, 0);
});
