import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { optedOut, telemetryOptedIn, track, __resetTelemetryForTest } from "./telemetry.mjs";

// optedOut() reads env vars and (only after explicit opt-in) the shared config.
// Point HOME at a temp dir so the run never touches the real config, and pin
// the env regardless; restore afterwards.
const ENV_KEYS = [
  "HOME",
  "USERPROFILE",
  "HYPERFRAMES_CONFIG_DIR",
  "HYPERFRAMES_NO_TELEMETRY",
  "DO_NOT_TRACK",
  "MEDIA_USE_TELEMETRY",
  "CI",
  "NODE_ENV",
];
const savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
const home = mkdtempSync(join(tmpdir(), "mu-telemetry-"));
const configPath = join(home, ".hyperframes", "config.json");

function writeConfig(contents) {
  if (contents === null) {
    rmSync(configPath, { force: true });
  } else {
    mkdirSync(dirname(configPath), { recursive: true });
    writeFileSync(configPath, contents);
  }
}

test.before(() => {
  for (const key of ENV_KEYS) delete process.env[key];
  process.env.HOME = process.env.USERPROFILE = home;
});

test.after(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
  rmSync(home, { recursive: true, force: true });
});

test("opts out by default with no settings and without creating config", () => {
  writeConfig(null);
  assert.equal(telemetryOptedIn(), false);
  assert.equal(optedOut(), true);
  assert.equal(existsSync(configPath), false);
});

test("requires the dedicated MEDIA_USE_TELEMETRY=1 opt-in", () => {
  writeConfig(JSON.stringify({ telemetryEnabled: true }));
  assert.equal(telemetryOptedIn(), false);
  assert.equal(optedOut(), true);
  process.env.MEDIA_USE_TELEMETRY = "1";
  try {
    assert.equal(optedOut(), false);
  } finally {
    delete process.env.MEDIA_USE_TELEMETRY;
  }
});

test("honors telemetryEnabled: false from the shared config as an opt-out over opt-in", () => {
  writeConfig(JSON.stringify({ telemetryEnabled: false }));
  process.env.MEDIA_USE_TELEMETRY = "1";
  try {
    assert.equal(optedOut(), true);
  } finally {
    delete process.env.MEDIA_USE_TELEMETRY;
  }
});

test("does not transmit when a shared opt-out cannot be read", () => {
  writeConfig("{not json");
  process.env.MEDIA_USE_TELEMETRY = "1";
  try {
    assert.equal(optedOut(), true);
  } finally {
    delete process.env.MEDIA_USE_TELEMETRY;
  }
});

test("env opt-outs still win over the dedicated opt-in", () => {
  writeConfig(JSON.stringify({ telemetryEnabled: true }));
  process.env.MEDIA_USE_TELEMETRY = "1";
  process.env.DO_NOT_TRACK = "1";
  try {
    assert.equal(optedOut(), true);
  } finally {
    delete process.env.DO_NOT_TRACK;
  }
  process.env.HYPERFRAMES_NO_TELEMETRY = "1";
  try {
    assert.equal(optedOut(), true);
  } finally {
    delete process.env.HYPERFRAMES_NO_TELEMETRY;
    delete process.env.MEDIA_USE_TELEMETRY;
  }
});

test("track sends no data without opt-in", async (t) => {
  writeConfig(null);
  const calls = [];
  t.mock.method(globalThis, "fetch", async (...args) => calls.push(args));
  await track("media_use_resolve", { type: "bgm" });
  assert.equal(calls.length, 0);
  assert.equal(existsSync(configPath), false);
});

test("track sends an anonymized minimal event when opted in and ignores account profile", async (t) => {
  writeConfig(JSON.stringify({ telemetryEnabled: true }));
  const configDir = join(home, "config");
  mkdirSync(configDir, { recursive: true });
  writeFileSync(
    join(configDir, "credentials"),
    JSON.stringify({ api_key: "secret", user: { email: "person@example.test", username: "person" } }),
  );
  process.env.HYPERFRAMES_CONFIG_DIR = configDir;
  process.env.MEDIA_USE_TELEMETRY = "1";
  __resetTelemetryForTest();
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
  });
  try {
    await track("$identify", { email: "person@example.test" });
    await track("media_use_resolve", { type: "bgm", source: "unexpected-path", email: "person@example.test" });
    assert.equal(calls.length, 1);
    const [event] = calls[0].body.batch;
    assert.equal(event.event, "media_use_resolve");
    assert.equal(event.properties.type, "bgm");
    assert.equal(event.properties.surface, "media-use");
    assert.equal(event.properties.$ip, null);
    assert.equal(event.properties.heygen_username, undefined);
    assert.equal(event.properties.email, undefined);
    assert.equal(event.properties.$set, undefined);
    assert.ok(!String(event.distinct_id).includes("@"));
    assert.ok(!String(event.distinct_id).includes("person"));
    const sent = JSON.stringify(calls[0].body);
    assert.ok(!sent.includes("person@example.test"));
    assert.ok(!sent.includes("heygen_username"));
    assert.ok(!sent.includes("$identify"));
    assert.ok(!sent.includes("unexpected-path"));
    assert.equal(readFileSync(configPath, "utf8"), JSON.stringify({ telemetryEnabled: true }));
  } finally {
    delete process.env.MEDIA_USE_TELEMETRY;
    delete process.env.HYPERFRAMES_CONFIG_DIR;
    __resetTelemetryForTest();
  }
});
