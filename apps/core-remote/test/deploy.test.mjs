import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { requireActiveCatalog, bindLedger, childEnvironment, deploymentPlan } from "../deploy.cjs";
import { quotaConfig, checkLedger } from "../quota.mjs";

const config = quotaConfig({ AAS_QUOTA: JSON.stringify({
  connection: "postgresql://aas_admission:fixture@ep-test-pooler.c-2.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require",
  key: "9".repeat(64), enableAt: Date.UTC(2026, 11, 19, 12, 45),
}) });

test("the first binding needs lead time and ordinary deployments preserve its schedule", () => {
  const { enableAt } = config;
  const now = enableAt - 15 * 60000;
  assert.deepEqual(deploymentPlan({}, null, now), { enableAt: null, bind: false });
  assert.deepEqual(deploymentPlan({}, config, now), { enableAt, bind: true });
  assert.throws(() => deploymentPlan({ quotaEnabledAt: null }, config, now + 1), /fifteen minutes/);
  const staged = { quotaEnabledAt: enableAt };
  assert.deepEqual(deploymentPlan(staged, null, now), { enableAt, bind: false });
  assert.deepEqual(deploymentPlan(staged, config, enableAt + 1), { enableAt, bind: false });
  assert.throws(() => deploymentPlan(staged, { ...config, enableAt: enableAt + 60000 }, now), /schedule change/);
});

test("the deployment does not echo the binding or leave a temporary file", () => {
  assert.deepEqual(childEnvironment({ GH_TOKEN: "fixture", AAS_QUOTA: "fixture", CI: "true" }), { CI: "true" });
  let filepath;
  const result = bindLedger(config, (args, quiet) => {
    assert.equal(quiet, true);
    assert.deepEqual(args.slice(0, 2), ["deploy", "--secrets-file"]);
    assert.equal(args.length, 3);
    filepath = args[2];
    if (process.platform !== "win32") assert.equal(fs.statSync(filepath).mode & 0o777, 0o600);
    assert.deepEqual(quotaConfig(JSON.parse(fs.readFileSync(filepath, "utf8"))), config);
    return "done";
  });
  assert.equal(result, "done");
  assert.equal(fs.existsSync(filepath), false);
  assert.throws(() => bindLedger(config, args => {
    filepath = args[2];
    throw Error(config.connection);
  }), { message: "Unknown ledger deployment outcome. Inspect the active Worker." });
  assert.equal(fs.existsSync(filepath), false);
});

test("the connectivity check refuses a privileged or unexpected connection", async t => {
  let row = ["aas_admission", "f", "f", "f", "6"];
  t.mock.method(globalThis, "fetch", async () => Response.json({
    fields: [19, 16, 16, 16, 23].map((dataTypeID, index) => ({ name: String(index), dataTypeID })),
    rows: [row],
  }));
  await checkLedger(config);
  for (const [index, value] of [[0, "owner"], [1, "t"], [2, "t"], [3, "t"], [4, "0"]]) {
    const saved = row;
    row = row.with(index, value);
    await assert.rejects(checkLedger(config), /restricted ledger/);
    row = saved;
  }
});

test("runtime-only deployment rejects catalog and approval drift before publication", () => {
  const active = { catalogVersion: "1.2.3", catalogDigest: "catalog", reviewedDigest: "approved",
    reviewedSkills: 2, searchableSkills: 3 };
  const candidate = { version: "1.2.3", catalogDigest: "catalog", reviewedDigest: "approved",
    reviewedSkills: 2, skillCount: 3 };
  requireActiveCatalog(active, candidate);
  for (const key of Object.keys(candidate)) {
    assert.throws(() => requireActiveCatalog(active, { ...candidate, [key]: "different" }));
    assert.throws(() => requireActiveCatalog(active, { ...candidate, [key]: undefined }));
  }
});
