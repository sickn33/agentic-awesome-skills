import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { trafficMethod, validTraffic } from "../traffic.mjs";
import { recordTraffic } from "../quota.mjs";

const methods = [
  "initialize", "notifications/initialized", "server/discover", "ping",
  "tools/list", "tools/call", "resources/list", "resources/templates/list",
  "resources/read", "prompts/list", "prompts/get", "notifications/cancelled",
];
const decisions = ["admitted", "global-day", "storage-day", "ip-day", "minute", "init-minute", "session"];
const connection = "postgresql://aas_admission:fixture@ep-test-pooler.c-2.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require";

test("the method classifier and writer cannot export free text or impersonate a DELETE", async t => {
  for (const method of methods) assert.equal(trafficMethod({ method }), method);
  assert.equal(trafficMethod(null), "http-delete");
  let sent = 0;
  t.mock.method(globalThis, "fetch", () => { sent++; throw Error("unexpected request"); });
  for (const method of ["__proto__", "constructor", "http-delete", "tools/list\n", "ping/private",
    "notifications/private", " private ", "x".repeat(262000), ["tools/list"], null, 1]) {
    assert.equal(trafficMethod({ method }), "other");
    if (method !== "http-delete") await recordTraffic(connection, 100, method, "admitted");
    await recordTraffic(connection, 100, "tools/list", method);
  }
  await recordTraffic(connection, "private", "other", "minute");
  assert.equal(sent, 0);
});

test("restricted daily transport aggregates have bounded labels, no event or join columns and 30 UTC days", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const source = file => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const rows = async (q, args) => (await db.query(q, args)).rows;
  await db.exec("CREATE ROLE aas_admission NOLOGIN; CREATE ROLE unrelated NOLOGIN");
  await db.exec(source("quota.sql"));
  await db.exec("INSERT INTO aas_quota_v2.daily(day,admitted,units) VALUES(20000,321,456)");
  const before = await rows("SELECT * FROM aas_quota_v2.daily");
  await db.exec(source("traffic.sql").replace("clock_timestamp()", "current_setting('test.clock')::timestamptz"));
  const setDay = d => db.exec("SET test.clock = '" + new Date(d * 86400000).toISOString() + "'");
  const count = async (d, method, decision) => (await rows(
    "SELECT aas_quota_v2.record_traffic($1,$2,$3) AS n", [d, method, decision]))[0].n;
  await setDay(20000);
  await db.exec("GRANT USAGE ON SCHEMA aas_quota_v2 TO unrelated; SET ROLE unrelated");
  await assert.rejects(count(20000, "ping", "minute"), /permission denied/);
  await db.exec("RESET ROLE; SET ROLE aas_admission");
  await assert.rejects(rows("SELECT * FROM aas_quota_v2.daily_traffic"), /permission denied/);
  await assert.rejects(rows("DELETE FROM aas_quota_v2.daily_traffic"), /permission denied/);
  await assert.rejects(rows("UPDATE aas_quota_v2.daily SET admitted=0"), /permission denied/);
  for (const method of [...methods, "http-delete", "other"]) {
    for (const decision of decisions) {
      assert.equal(validTraffic(method, decision), true);
      assert.equal(await count(20000, method, decision), 1);
    }
  }
  await assert.rejects(count(20000, "private", "minute"), /check constraint/);
  await assert.rejects(count(20000, "ping", "private"), /check constraint/);
  assert.equal(await count(19998, "ping", "minute"), 0);
  assert.equal(await count(20001, "ping", "minute"), 0);
  assert.equal(await count(19999, "ping", "minute"), 1);
  // Exercise the HTTP driver against a real local database and lose the reply.
  // Never send a second increment or forward the client's address headers.
  const wire = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(String(url), "https://api.c-2.eu-central-1.aws.neon.tech/sql");
    assert.equal(init.redirect, "manual");
    assert.equal(init.headers.get("cf-connecting-ip"), "0.0.0.0");
    assert.equal(init.headers.get("x-forwarded-for"), "0.0.0.0");
    const { query, params } = JSON.parse(init.body);
    wire.push(params);
    await rows(query, params);
    throw new TypeError("response lost after commit");
  });
  await assert.rejects(recordTraffic(connection, 20000, "ping", "minute"));
  assert.deepEqual(wire, [["20000", "ping", "minute"]]);
  await db.exec("RESET ROLE");
  const daily = await rows("SELECT * FROM aas_quota_v2.daily_traffic");
  assert.equal(daily.length, 99);
  assert.deepEqual(Object.keys(daily[0]), ["day", "method", "decision", "calls"]);
  assert.deepEqual(daily.filter(r => Number(r.calls) > 1).map(r => ({ ...r, calls: Number(r.calls) })),
    [{ day: 20000, method: "ping", decision: "minute", calls: 2 }]);
  await setDay(20029);
  await count(20029, "tools/list", "admitted");
  const days = () => rows("SELECT DISTINCT day FROM aas_quota_v2.daily_traffic ORDER BY day");
  assert.deepEqual(await days(), [{ day: 20000 }, { day: 20029 }]);
  await setDay(20030);
  await count(20030, "initialize", "init-minute");
  assert.deepEqual(await days(), [{ day: 20029 }, { day: 20030 }]);
  assert.deepEqual(await rows("SELECT * FROM aas_quota_v2.daily"), before);
});
