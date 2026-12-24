"use strict";

// Notices are a small network/state boundary, so the tests stay inside
// temporary homes: no real user home, no project directory and no live host.

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const fsp = require("node:fs/promises");
const https = require("node:https");
const os = require("node:os");
const path = require("node:path");
const { EventEmitter } = require("node:events");
const { Readable } = require("node:stream");
const test = require("node:test");

const {
  LEVELS,
  NOTICE_LIMITS,
  NOTICE_URL,
  REQUEST_HEADERS,
  STATE_RELATIVE_DIRECTORY,
  checkLatest,
  consumeNotice,
  isNewer,
  periodicCheck,
  readNotice,
  setEnabled,
  validateNotice,
} = require("../../lib/aas-v1/updates/notices");
const { canonicalJson } = require("../../lib/aas-v1/canonical-json");

const MODULE_PATH = path.resolve(__dirname, "../../lib/aas-v1/updates/notices.js");
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const T0 = 1_760_000_000_000;

async function temporaryHome(t, prefix = "aas-notices-") {
  const home = await fsp.mkdtemp(path.join(os.tmpdir(), prefix));
  t.after(async () => fsp.rm(home, { recursive: true, force: true }));
  return home;
}

function noticeFixture(overrides = {}) {
  return {
    version: "23.3.0",
    skillCount: 1990,
    level: "recommended",
    highlights: ["Faster catalog search", "New MCP preview"],
    url: "https://github.com/sickn33/agentic-awesome-skills/releases/tag/v23.3.0",
    ...overrides,
  };
}

function noticeBytes(overrides = {}) {
  return Buffer.from(`${JSON.stringify(noticeFixture(overrides))}\n`, "utf8");
}

function countingFetcher(overrides = {}, counter = { calls: 0 }) {
  const fetcher = async () => {
    counter.calls += 1;
    return noticeBytes(overrides);
  };
  fetcher.counter = counter;
  return fetcher;
}

function statePaths(home) {
  const dir = path.join(home, STATE_RELATIVE_DIRECTORY);
  return {
    dir,
    settings: path.join(dir, "settings.json"),
    state: path.join(dir, "state.json"),
    notice: path.join(dir, "notice.json"),
    consumed: path.join(dir, "consumed.json"),
    lock: path.join(dir, "periodic.lock"),
  };
}

function readJsonFile(filename) {
  return JSON.parse(fs.readFileSync(filename, "utf8"));
}

// Replace https.get with a deterministic fake. Requests are captured so tests
// can assert the exact wire footprint of the default (non-injected) fetch.
function installHttpsFake(t, respond) {
  // Capture the real implementation once per test so repeated installs all
  // restore it regardless of after-hook ordering.
  if (!Object.prototype.hasOwnProperty.call(t, "__aasOriginalHttpsGet")) {
    Object.defineProperty(t, "__aasOriginalHttpsGet", { value: https.get, enumerable: false });
  }
  const original = t.__aasOriginalHttpsGet;
  const calls = [];
  https.get = (url, options, callback) => {
    const request = new EventEmitter();
    request.destroyed = false;
    request.destroy = (error) => {
      request.destroyed = true;
      if (error) queueMicrotask(() => request.emit("error", error));
    };
    const call = { url: String(url), options, callback, request };
    calls.push(call);
    queueMicrotask(() => respond(call, calls));
    return request;
  };
  t.after(() => {
    https.get = original;
  });
  return calls;
}

function reply(call, { statusCode = 200, body = "", headers = {} } = {}) {
  const response = new Readable({ read() {} });
  response.statusCode = statusCode;
  response.headers = headers;
  call.callback(response);
  if (body !== null) {
    response.push(Buffer.from(body));
    response.push(null);
  }
  return response;
}

function listTree(root) {
  const entries = [];
  const walk = (directory, relative) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((left, right) => left.name.localeCompare(right.name))) {
      const next = path.join(directory, entry.name);
      const nextRelative = relative === "" ? entry.name : path.join(relative, entry.name);
      entries.push({ relative: nextRelative, directory: entry.isDirectory(), file: entry.isFile(), symlink: entry.isSymbolicLink() });
      if (entry.isDirectory()) walk(next, nextRelative);
    }
  };
  walk(root, "");
  return entries;
}

function runChild(script, args, cwd, home) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], {
      cwd,
      env: { ...process.env, HOME: home, USERPROFILE: home },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

test("isNewer compares strict stable versions and never promotes unknown values", () => {
  assert.equal(isNewer("1.2.3", "1.2.3"), false);
  assert.equal(isNewer("1.2.4", "1.2.3"), true);
  assert.equal(isNewer("1.3.0", "1.2.9"), true);
  assert.equal(isNewer("2.0.0", "1.99.99"), true);
  assert.equal(isNewer("1.9.9", "1.10.0"), false);
  assert.equal(isNewer("1.10.0", "1.9.9"), true);
  assert.equal(isNewer("0.0.1", "0.0.0"), true);

  for (const value of ["1.2", "1.2.3.4", "v1.2.3", "01.2.3", "1.02.3", "1.2.03", "1.2.3-beta.1", "1.2.3+build", " 1.2.3", "1.2.3 ", "", null, undefined, 1, {}, [], "9".repeat(40)]) {
    assert.equal(isNewer(value, "1.0.0"), false, `candidate ${String(value)} must not be newer`);
    assert.equal(isNewer("2.0.0", value), false, `current ${String(value)} must not compare`);
  }
});

test("checkLatest fetches the pinned URL once and returns only validated metadata", async (t) => {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    return noticeBytes();
  };
  const notice = await checkLatest({ fetcher });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, NOTICE_URL);
  assert.equal(calls[0].options.method, "GET");
  assert.deepEqual(Object.keys(calls[0].options).sort(), ["headers", "maxBytes", "method", "timeoutMs"]);
  assert.deepEqual(calls[0].options.headers, { ...REQUEST_HEADERS });
  assert.deepEqual(Object.keys(notice).sort(), ["highlights", "level", "skillCount", "url", "version"]);
  assert.equal(notice.version, "23.3.0");
  assert.equal(notice.level, "recommended");
  assert.equal(notice.skillCount, 1990);
  assert.ok(Object.isFrozen(notice));
  assert.ok(Object.isFrozen(notice.highlights));
});

test("checkLatest accepts the boundary shapes of the declared schema", async () => {
  const emptyHighlights = await checkLatest({ fetcher: async () => noticeBytes({ highlights: [] }) });
  assert.deepEqual(emptyHighlights.highlights, []);

  const highlights = Array.from({ length: NOTICE_LIMITS.maxHighlights }, (_, index) => `Item ${index + 1}`);
  const full = await checkLatest({ fetcher: async () => noticeBytes({ highlights }) });
  assert.deepEqual([...full.highlights], highlights);

  for (const level of LEVELS) {
    const notice = await checkLatest({ fetcher: async () => noticeBytes({ level }) });
    assert.equal(notice.level, level);
  }
});

test("checkLatest rejects every invalid payload shape without touching state", async (t) => {
  const home = await temporaryHome(t);
  const releaseUrl = noticeFixture().url;
  const invalid = [
    ["not-json", "AAS_NOTICE_PAYLOAD_INVALID"],
    ["", "AAS_NOTICE_PAYLOAD_INVALID"],
    ["[]", "AAS_NOTICE_PAYLOAD_INVALID"],
    ["null", "AAS_NOTICE_PAYLOAD_INVALID"],
    ["\uFEFF{}", "AAS_NOTICE_PAYLOAD_INVALID"],
    [JSON.stringify({ ...noticeFixture(), extra: true }), "AAS_NOTICE_PAYLOAD_INVALID"],
    [JSON.stringify({ version: "23.3.0", skillCount: 1, level: "ordinary" }), "AAS_NOTICE_PAYLOAD_INVALID"],
    [JSON.stringify(noticeFixture({ version: "23.3.0-beta.1" })), "AAS_NOTICE_VERSION_INVALID"],
    [JSON.stringify(noticeFixture({ version: "23.3" })), "AAS_NOTICE_VERSION_INVALID"],
    [JSON.stringify(noticeFixture({ version: "023.3.0" })), "AAS_NOTICE_VERSION_INVALID"],
    [JSON.stringify(noticeFixture({ version: 23_3_0 })), "AAS_NOTICE_VERSION_INVALID"],
    [JSON.stringify(noticeFixture({ skillCount: 0 })), "AAS_NOTICE_SKILL_COUNT_INVALID"],
    [JSON.stringify(noticeFixture({ skillCount: -1 })), "AAS_NOTICE_SKILL_COUNT_INVALID"],
    [JSON.stringify(noticeFixture({ skillCount: 1.5 })), "AAS_NOTICE_SKILL_COUNT_INVALID"],
    [JSON.stringify(noticeFixture({ skillCount: "1990" })), "AAS_NOTICE_SKILL_COUNT_INVALID"],
    [JSON.stringify(noticeFixture({ skillCount: NOTICE_LIMITS.maxSkillCount + 1 })), "AAS_NOTICE_SKILL_COUNT_INVALID"],
    [JSON.stringify(noticeFixture({ level: "urgent" })), "AAS_NOTICE_LEVEL_INVALID"],
    [JSON.stringify(noticeFixture({ level: "Critical" })), "AAS_NOTICE_LEVEL_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: "Faster search" })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: [42] })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: [""] })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: [" padded "] })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: ["line\nbreak"] })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: ["\u0000"] })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: ["<b>bold</b>"] })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: ["x".repeat(NOTICE_LIMITS.maxHighlightChars + 1)] })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ highlights: Array.from({ length: NOTICE_LIMITS.maxHighlights + 1 }, (_, index) => `Item ${index}`) })), "AAS_NOTICE_HIGHLIGHTS_INVALID"],
    [JSON.stringify(noticeFixture({ url: releaseUrl.replace("sickn33", "attacker") })), "AAS_NOTICE_URL_INVALID"],
    [JSON.stringify(noticeFixture({ url: releaseUrl.replace("https:", "http:") })), "AAS_NOTICE_URL_INVALID"],
    [JSON.stringify(noticeFixture({ url: releaseUrl.replace("v23.3.0", "v23.4.0") })), "AAS_NOTICE_URL_INVALID"],
    [JSON.stringify(noticeFixture({ url: `${releaseUrl}?ref=1` })), "AAS_NOTICE_URL_INVALID"],
  ];

  for (const [payload, code] of invalid) {
    await assert.rejects(
      checkLatest({ fetcher: async () => Buffer.from(payload, "utf8") }),
      (error) => error.code === code,
      `payload should fail with ${code}`,
    );
  }

  assert.equal(fs.existsSync(path.join(home, STATE_RELATIVE_DIRECTORY)), false);
  assert.deepEqual(listTree(home), []);
});

test("checkLatest rejects empty and oversized fetcher results", async () => {
  await assert.rejects(checkLatest({ fetcher: async () => Buffer.alloc(0) }), (error) => error.code === "AAS_NOTICE_PAYLOAD_INVALID");
  await assert.rejects(checkLatest({ fetcher: async () => null }), (error) => error.code === "AAS_NOTICE_PAYLOAD_INVALID");
  await assert.rejects(
    checkLatest({ maxBytes: 16, fetcher: async () => noticeBytes() }),
    (error) => error.code === "AAS_NOTICE_PAYLOAD_INVALID",
  );
});

test("the default fetch sends one bounded GET to the pinned host and refuses redirects", async (t) => {
  const accepted = installHttpsFake(t, (call) => {
    reply(call, { body: noticeBytes(), headers: { "content-type": "application/json" } });
  });
  const notice = await checkLatest();
  assert.equal(notice.version, "23.3.0");

  assert.equal(accepted.length, 1);
  const [request] = accepted;
  assert.equal(request.url, NOTICE_URL);
  assert.equal(request.url.includes("?"), false);
  assert.equal(request.options.timeout, NOTICE_LIMITS.timeoutMs);
  assert.deepEqual(Object.keys(request.options).sort(), ["headers", "timeout"]);
  assert.deepEqual(request.options.headers, { ...REQUEST_HEADERS });
  assert.deepEqual(Object.keys(request.options.headers).sort(), ["accept", "cache-control", "user-agent"]);
  const wire = JSON.stringify(request.options);
  const localSecrets = [os.homedir(), process.cwd(), os.hostname(), os.userInfo().username]
    .filter((value) => typeof value === "string" && value.length >= 5);
  for (const secret of localSecrets) {
    assert.equal(wire.includes(secret), false, "request must not carry local data");
  }
  assert.equal(/\b(cookie|authorization|referer|origin)\b/i.test(wire), false);
});

test("the default fetch maps HTTP failures, limits and timeouts to typed errors", async (t) => {
  const redirect = installHttpsFake(t, (call) => {
    reply(call, { statusCode: 302, body: "", headers: { location: NOTICE_URL } });
  });
  await assert.rejects(checkLatest(), (error) => error.code === "AAS_NOTICE_REDIRECT_REFUSED");
  assert.equal(redirect.length, 1, "a redirect is never followed");

  installHttpsFake(t, (call) => reply(call, { statusCode: 500, body: "{}" }));
  await assert.rejects(checkLatest(), (error) => error.code === "AAS_NOTICE_HTTP_STATUS");

  installHttpsFake(t, (call) => reply(call, { body: "x".repeat(64) }));
  await assert.rejects(checkLatest({ maxBytes: 8 }), (error) => error.code === "AAS_NOTICE_PAYLOAD_TOO_LARGE");

  installHttpsFake(t, (call) => reply(call, { body: "{}", headers: { "content-length": "999" } }));
  await assert.rejects(checkLatest({ maxBytes: 8 }), (error) => error.code === "AAS_NOTICE_PAYLOAD_TOO_LARGE");

  installHttpsFake(t, (call) => {
    const response = new Readable({ read() {} });
    response.statusCode = 200;
    response.headers = {};
    call.callback(response);
    response.push(Buffer.alloc(512));
    response.push(null);
  });
  await assert.rejects(checkLatest({ maxBytes: 32 }), (error) => error.code === "AAS_NOTICE_PAYLOAD_TOO_LARGE");

  installHttpsFake(t, (call) => {
    queueMicrotask(() => call.request.emit("timeout"));
  });
  await assert.rejects(checkLatest({ timeoutMs: 25 }), (error) => error.code === "AAS_NOTICE_TIMEOUT");

  installHttpsFake(t, () => {});
  await assert.rejects(checkLatest({ timeoutMs: 25 }), (error) => error.code === "AAS_NOTICE_TIMEOUT");
});

test("state is off by default and setEnabled only accepts a boolean", async (t) => {
  const home = await temporaryHome(t);
  const fetcher = countingFetcher();

  assert.equal(readNotice("1.0.0", { home }), null);
  const disabled = await periodicCheck("1.0.0", { home, fetcher });
  assert.deepEqual(disabled, { checked: false, reason: "disabled", notice: null });
  assert.equal(fetcher.counter.calls, 0);
  assert.equal(fs.existsSync(path.join(home, STATE_RELATIVE_DIRECTORY)), false, "disabled checks leave no footprint");

  await assert.rejects(async () => setEnabled("yes", { home }), (error) => error.code === "AAS_NOTICE_ENABLED_INVALID");
  await assert.rejects(async () => setEnabled(1, { home }), (error) => error.code === "AAS_NOTICE_ENABLED_INVALID");

  assert.equal(setEnabled(true, { home }), true);
  assert.deepEqual(readJsonFile(statePaths(home).settings), { enabled: true });
  assert.equal(setEnabled(false, { home }), false);
  assert.deepEqual(readJsonFile(statePaths(home).settings), { enabled: false });

  const off = await periodicCheck("1.0.0", { home, fetcher });
  assert.deepEqual(off, { checked: false, reason: "disabled", notice: null });
  assert.equal(fetcher.counter.calls, 0);
});

test("opt-in periodic check caches once, readNotice projects three fields, consumeNotice dedupes", async (t) => {
  const home = await temporaryHome(t);
  const fetcher = countingFetcher();
  setEnabled(true, { home });

  const first = await periodicCheck("23.2.0", { home, fetcher, now: T0 });
  assert.equal(first.checked, true);
  assert.equal(first.updated, true);
  assert.deepEqual(first.notice, {
    version: "23.3.0",
    level: "recommended",
    url: "https://github.com/sickn33/agentic-awesome-skills/releases/tag/v23.3.0",
  });
  assert.equal(fetcher.counter.calls, 1);

  assert.deepEqual(readNotice("23.2.0", { home }), first.notice);
  assert.deepEqual(Object.keys(readNotice("23.2.0", { home })).sort(), ["level", "url", "version"]);
  assert.equal(readNotice("23.3.0", { home }), null, "an installed version never sees its own release");
  assert.equal(readNotice("23.4.0", { home }), null, "an installed newer version never sees an older notice");
  assert.equal(readNotice("not-a-version", { home }), null);

  assert.deepEqual(consumeNotice("23.2.0", { home }), first.notice);
  assert.equal(consumeNotice("23.2.0", { home }), null, "the same version and level is deduped");

  // Escalation for the same version is a new pair and must be shown again.
  await periodicCheck("23.2.0", { home, fetcher: countingFetcher({ level: "critical" }), now: T0 + DAY + 1 });
  assert.deepEqual(consumeNotice("23.2.0", { home }), { ...first.notice, level: "critical" });

  const state = readJsonFile(statePaths(home).state);
  assert.equal(state.lastAttemptAt, T0 + DAY + 1);
  assert.equal(state.failureCode, null);
});

test("periodic checks run at most once per 24h per user", async (t) => {
  const home = await temporaryHome(t);
  const fetcher = countingFetcher();
  setEnabled(true, { home });

  await periodicCheck("1.0.0", { home, fetcher, now: T0 });
  const throttled = await periodicCheck("1.0.0", { home, fetcher, now: T0 + 23 * HOUR });
  assert.deepEqual(throttled, { checked: false, reason: "throttled", notice: null });
  assert.equal(fetcher.counter.calls, 1);

  const refreshed = await periodicCheck("1.0.0", { home, fetcher, now: T0 + DAY + 1 });
  assert.equal(refreshed.checked, true);
  assert.equal(fetcher.counter.calls, 2);

  // A backwards clock counts as throttled rather than enabling extra requests.
  const backwards = await periodicCheck("1.0.0", { home, fetcher, now: T0 });
  assert.deepEqual(backwards, { checked: false, reason: "throttled", notice: null });
  assert.equal(fetcher.counter.calls, 2);
});

test("a failed refresh is silent but still throttled and recorded", async (t) => {
  const home = await temporaryHome(t);
  setEnabled(true, { home });
  let calls = 0;
  const failing = async () => {
    calls += 1;
    throw Object.assign(new Error("offline"), { code: "AAS_NOTICE_TIMEOUT" });
  };

  const failed = await periodicCheck("1.0.0", { home, fetcher: failing, now: T0 });
  assert.equal(failed.checked, true);
  assert.equal(failed.updated, false);
  assert.equal(readNotice("1.0.0", { home }), null);
  assert.equal(readJsonFile(statePaths(home).state).failureCode, "AAS_NOTICE_TIMEOUT");

  const success = countingFetcher();
  const throttled = await periodicCheck("1.0.0", { home, fetcher: success, now: T0 + HOUR });
  assert.equal(throttled.reason, "throttled");
  assert.equal(success.counter.calls, 0, "a failure consumes the 24h budget");

  const recovered = await periodicCheck("1.0.0", { home, fetcher: success, now: T0 + DAY + 1 });
  assert.equal(recovered.updated, true);
  assert.equal(success.counter.calls, 1);
  assert.equal(readJsonFile(statePaths(home).state).failureCode, null);
  assert.equal(readNotice("1.0.0", { home }).version, "23.3.0");
});

test("invalid data and fetcher exceptions never escape periodicCheck", async (t) => {
  const home = await temporaryHome(t);
  setEnabled(true, { home });

  const invalid = await periodicCheck("1.0.0", { home, fetcher: async () => Buffer.from("<html>"), now: T0 });
  assert.equal(invalid.checked, true);
  assert.equal(invalid.updated, false);
  assert.equal(invalid.reason, "fetch-failed");
  assert.equal(readNotice("1.0.0", { home }), null);
  assert.equal(readJsonFile(statePaths(home).state).failureCode, "AAS_NOTICE_PAYLOAD_INVALID");

  const thrown = await periodicCheck("1.0.0", { home, fetcher: async () => { throw new Error("boom"); }, now: T0 + DAY + 1 });
  assert.equal(thrown.updated, false);
  assert.equal(readJsonFile(statePaths(home).state).failureCode, "AAS_NOTICE_FETCH_FAILED");

  const invalidVersion = await periodicCheck("latest", { home, fetcher: countingFetcher(), now: T0 + 2 * DAY });
  assert.deepEqual(invalidVersion, { checked: false, reason: "invalid-current-version", notice: null });
});

test("readNotice is synchronous, read-only, offline and ignores corrupt caches", async (t) => {
  const home = await temporaryHome(t);
  const paths = statePaths(home);

  assert.equal(readNotice("1.0.0", { home }), null);
  assert.equal(fs.existsSync(paths.dir), false, "reading never creates the state directory");

  setEnabled(true, { home });
  await periodicCheck("1.0.0", { home, fetcher: countingFetcher(), now: T0 });

  const offline = https.get;
  https.get = () => {
    throw new Error("readNotice must not use the network");
  };
  t.after(() => {
    https.get = offline;
  });
  assert.equal(readNotice("1.0.0", { home }).version, "23.3.0");

  fs.writeFileSync(paths.notice, "{\"version\":\"23.3.0\"", { mode: 0o600 });
  assert.equal(readNotice("1.0.0", { home }), null);

  fs.writeFileSync(paths.notice, JSON.stringify({ ...noticeFixture(), url: "https://example.com/notice" }), { mode: 0o600 });
  assert.equal(readNotice("1.0.0", { home }), null);

  fs.writeFileSync(paths.notice, JSON.stringify({ ...noticeFixture(), extra: 1 }), { mode: 0o600 });
  assert.equal(readNotice("1.0.0", { home }), null);

  fs.writeFileSync(paths.notice, "", { mode: 0o600 });
  assert.equal(readNotice("1.0.0", { home }), null);
  assert.equal(consumeNotice("1.0.0", { home }), null);
});

test("two concurrent checks in one process issue a single request", async (t) => {
  const home = await temporaryHome(t);
  setEnabled(true, { home });
  let calls = 0;
  const slow = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 50));
    return noticeBytes();
  };

  const [left, right] = await Promise.all([
    periodicCheck("1.0.0", { home, fetcher: slow, now: T0 }),
    periodicCheck("1.0.0", { home, fetcher: slow, now: T0 }),
  ]);
  assert.equal(calls, 1);
  assert.equal([left, right].filter((result) => result.checked).length, 1);
  assert.ok([left, right].some((result) => result.reason === "busy" || result.reason === "throttled"));
  assert.deepEqual(readNotice("1.0.0", { home }).version, "23.3.0");
  assert.equal(fs.existsSync(statePaths(home).lock), false, "the lock is released");
});

test("concurrent checks in separate processes share the 24h budget", async (t) => {
  const home = await temporaryHome(t, "aas-notices-process-");
  setEnabled(true, { home });
  const counter = path.join(home, "fetch-count.log");
  const script = path.join(home, "child.js");
  fs.writeFileSync(script, [
    "\"use strict\";",
    "const fs = require(\"node:fs\");",
    `const { periodicCheck } = require(${JSON.stringify(MODULE_PATH)});`,
    "const [home, counter] = process.argv.slice(2);",
    `const payload = Buffer.from(${JSON.stringify(noticeBytes().toString("utf8"))});`,
    "const fetcher = async () => {",
    "  fs.appendFileSync(counter, \"fetch\\n\");",
    "  await new Promise((resolve) => setTimeout(resolve, 150));",
    "  return payload;",
    "};",
    "periodicCheck(\"1.0.0\", { home, fetcher }).then((result) => {",
    "  process.stdout.write(JSON.stringify(result));",
    "});",
  ].join("\n"), { mode: 0o600 });

  const results = await Promise.all([
    runChild(script, [home, counter], home, home),
    runChild(script, [home, counter], home, home),
  ]);
  for (const result of results) {
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim().startsWith("{"), true);
  }
  assert.equal(fs.readFileSync(counter, "utf8").trim().split("\n").length, 1, "only one process fetched");
  assert.equal(fs.existsSync(statePaths(home).lock), false);

  const later = countingFetcher();
  const throttled = await periodicCheck("1.0.0", { home, fetcher: later });
  assert.equal(throttled.reason, "throttled", "the 24h budget survives the process boundary");
  assert.equal(later.counter.calls, 0);
  assert.equal(readNotice("1.0.0", { home }).version, "23.3.0");
});

test("notice state is private, minimal and confined to the temporary home", async (t) => {
  const home = await temporaryHome(t, "aas-notices-privacy-");
  const project = await fsp.mkdtemp(path.join(os.tmpdir(), "aas-notices-project-"));
  t.after(async () => fsp.rm(project, { recursive: true, force: true }));
  fs.writeFileSync(path.join(project, "canary.md"), "project-canary\n", { mode: 0o644 });
  const projectBefore = listTree(project);
  const canaryBefore = fs.readFileSync(path.join(project, "canary.md"), "utf8");

  setEnabled(true, { home });
  await periodicCheck("1.0.0", { home, fetcher: countingFetcher(), now: T0 });
  consumeNotice("1.0.0", { home });
  assert.equal(consumeNotice("1.0.0", { home }), null);

  const paths = statePaths(home);
  const tree = listTree(home);
  assert.deepEqual(tree.map((entry) => entry.relative).sort(), [
    ".aas",
    path.join(".aas", "updates"),
    path.join(".aas", "updates", "consumed.json"),
    path.join(".aas", "updates", "notice.json"),
    path.join(".aas", "updates", "settings.json"),
    path.join(".aas", "updates", "state.json"),
  ].sort());

  if (process.platform !== "win32") {
    assert.equal(fs.statSync(paths.dir).mode & 0o777, 0o700);
    for (const file of [paths.settings, paths.state, paths.notice, paths.consumed]) {
      assert.equal(fs.statSync(file).mode & 0o777, 0o600, `${path.basename(file)} is user-only`);
    }
  }

  assert.deepEqual(Object.keys(readJsonFile(paths.settings)), ["enabled"]);
  assert.deepEqual(Object.keys(readJsonFile(paths.state)).sort(), ["failureCode", "lastAttemptAt", "lastSuccessAt"]);
  assert.deepEqual(Object.keys(readJsonFile(paths.notice)).sort(), ["highlights", "level", "skillCount", "url", "version"]);
  assert.deepEqual(Object.keys(readJsonFile(paths.consumed)).sort(), ["level", "version"]);
  assert.equal(fs.readFileSync(paths.notice, "utf8"), `${canonicalJson(validateNotice(noticeFixture()))}\n`);
  assert.equal(fs.readFileSync(paths.notice, "utf8").includes(home), false);

  const localSecrets = [home, process.cwd(), os.hostname(), os.userInfo().username]
    .filter((value) => typeof value === "string" && value.length >= 5);
  for (const file of [paths.settings, paths.state, paths.notice, paths.consumed]) {
    const content = fs.readFileSync(file, "utf8");
    for (const secret of localSecrets) {
      assert.equal(content.includes(secret), false, `${path.basename(file)} must not store local identifiers`);
    }
  }

  assert.deepEqual(listTree(project), projectBefore);
  assert.equal(fs.readFileSync(path.join(project, "canary.md"), "utf8"), canaryBefore);
});

test("symlinked state paths are refused instead of followed", async (t) => {
  if (process.platform === "win32") return;
  const home = await temporaryHome(t);
  const target = await fsp.mkdtemp(path.join(os.tmpdir(), "aas-notices-symlink-target-"));
  t.after(async () => fsp.rm(target, { recursive: true, force: true }));
  fs.symlinkSync(target, path.join(home, ".aas"), "dir");

  assert.throws(() => setEnabled(true, { home }), (error) => error.code === "AAS_NOTICE_STATE_UNSAFE");
  assert.equal(readNotice("1.0.0", { home }), null);
  assert.equal(consumeNotice("1.0.0", { home }), null);
  assert.deepEqual(listTree(target), []);
  const disabled = await periodicCheck("1.0.0", { home, fetcher: countingFetcher() });
  assert.equal(disabled.checked, false);

  fs.unlinkSync(path.join(home, ".aas"));
  setEnabled(true, { home });
  const paths = statePaths(home);
  fs.writeFileSync(path.join(target, "notice.json"), JSON.stringify(noticeFixture()), { mode: 0o600 });
  fs.symlinkSync(path.join(target, "notice.json"), paths.notice, "file");
  assert.equal(readNotice("1.0.0", { home }), null, "a symlinked cache is never read");
});

test("home resolution stays inside an absolute per-user directory", async (t) => {
  const home = await temporaryHome(t);
  const fetcher = countingFetcher();

  // Never exercise the default os.homedir() here: the default would touch the
  // real user home, which these tests must not do.
  for (const invalid of ["", "relative/home", 42, "bad\0path"]) {
    await assert.rejects(
      async () => setEnabled(true, { home: invalid }),
      (error) => error.code === "AAS_NOTICE_HOME_INVALID",
    );
  }
  await assert.rejects(
    async () => setEnabled(true, { home: path.join(home, "missing") }),
    (error) => error.code === "AAS_NOTICE_HOME_INVALID",
  );

  assert.equal(readNotice("1.0.0", { home: "relative/home" }), null);
  assert.equal(readNotice("1.0.0", { home: path.join(home, "missing") }), null);
  const skipped = await periodicCheck("1.0.0", { home: path.join(home, "missing"), fetcher });
  assert.equal(skipped.checked, false);
  assert.equal(fetcher.counter.calls, 0);
});

test("periodicCheck ignores a stale lock and recovers", async (t) => {
  const home = await temporaryHome(t);
  setEnabled(true, { home });
  const paths = statePaths(home);
  fs.writeFileSync(paths.lock, "999999", { mode: 0o600 });
  const stale = new Date(Date.now() - NOTICE_LIMITS.lockStaleMs - 1000);
  fs.utimesSync(paths.lock, stale, stale);

  const result = await periodicCheck("1.0.0", { home, fetcher: countingFetcher(), now: T0 });
  assert.equal(result.updated, true);
  assert.equal(fs.existsSync(paths.lock), false);

  fs.writeFileSync(paths.lock, "999999", { mode: 0o600 });
  const busy = await periodicCheck("1.0.0", { home, fetcher: countingFetcher(), now: T0 + DAY + 1 });
  assert.deepEqual(busy, { checked: false, reason: "busy", notice: null });
});
