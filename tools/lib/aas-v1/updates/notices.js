"use strict";

// Release notices for AAS.
//
// - `checkLatest()` performs one explicit, bounded HTTPS GET against the pinned
//   notice endpoint. It never follows redirects, never sends query data and
//   never returns anything except the five strictly validated fields below.
// - `periodicCheck()` is the opt-in refresh for CLI and MCP launchers. It is silent, rate
//   limited per user (once per 24h across processes, including failures) and
//   is a no-op until the user calls `setEnabled(true)`.
// - `readNotice()` is the MCP read path: synchronous, read-only, no network,
//   no directory creation, and it projects cached metadata down to
//   `{ version, level, url }`.
// - `consumeNotice()` is the CLI display path with per-version/level dedupe.
//
// State lives under `os.homedir()/.aas/updates` with a 0700 directory and 0600
// files. No project path, catalog, profile, version or identifier is ever sent
// with the request; the outbound request is a single GET for a static URL.

const fs = require("node:fs");
const https = require("node:https");
const os = require("node:os");
const path = require("node:path");
const { canonicalJson } = require("../canonical-json");

const NOTICE_URL = "https://aaskills.tech/updates/latest.json";
const RELEASE_REPOSITORY = "sickn33/agentic-awesome-skills";
const STATE_RELATIVE_DIRECTORY = path.join(".aas", "updates");

const LEVELS = Object.freeze(["ordinary", "recommended", "critical"]);
const NOTICE_KEYS = Object.freeze(["highlights", "level", "skillCount", "url", "version"]);

const NOTICE_LIMITS = Object.freeze({
  maxPayloadBytes: 64 * 1024,
  maxStateBytes: 64 * 1024,
  timeoutMs: 10_000,
  throttleMs: 24 * 60 * 60 * 1000,
  lockStaleMs: 60_000,
  maxHighlights: 5,
  maxHighlightChars: 120,
  maxSkillCount: 1_000_000,
  maxVersionChars: 32,
});

// The exact wire footprint. Anything added here is sent to a public host, so
// the list is frozen, minimal and asserted by the privacy tests.
const REQUEST_HEADERS = Object.freeze({
  accept: "application/json",
  "cache-control": "no-cache",
  "user-agent": "agentic-awesome-skills/notice-check-v1",
});

const STABLE_VERSION = /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;
const CONTROL_OR_MARKUP = /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069<>]/;

const STATE_FILES = Object.freeze({
  settings: "settings.json",
  state: "state.json",
  notice: "notice.json",
  consumed: "consumed.json",
  lock: "periodic.lock",
});

let temporarySequence = 0;

function noticeError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function parseStableVersion(value) {
  if (typeof value !== "string" || value.length > NOTICE_LIMITS.maxVersionChars) return null;
  const match = STABLE_VERSION.exec(value);
  if (!match) return null;
  const parts = match.slice(1).map(Number);
  return parts.every(Number.isSafeInteger) ? parts : null;
}

// Unknown, prerelease or malformed input is never "newer": a notice prompt is
// only ever raised from two strict stable versions.
function isNewer(candidate, current) {
  const next = parseStableVersion(candidate);
  const installed = parseStableVersion(current);
  if (!next || !installed) return false;
  for (let index = 0; index < 3; index += 1) {
    if (next[index] !== installed[index]) return next[index] > installed[index];
  }
  return false;
}

function releaseUrl(version) {
  return `https://github.com/${RELEASE_REPOSITORY}/releases/tag/v${version}`;
}

function validateNotice(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || Object.getPrototypeOf(value) !== Object.prototype) {
    throw noticeError("AAS_NOTICE_PAYLOAD_INVALID", "notice payload must be a plain JSON object");
  }
  const keys = Object.keys(value).sort();
  if (canonicalJson(keys) !== canonicalJson(NOTICE_KEYS)) {
    throw noticeError("AAS_NOTICE_PAYLOAD_INVALID", "notice payload must contain exactly the declared fields");
  }
  const version = parseStableVersion(value.version);
  if (!version) {
    throw noticeError("AAS_NOTICE_VERSION_INVALID", "notice version must be a stable X.Y.Z release");
  }
  if (!Number.isSafeInteger(value.skillCount) || value.skillCount <= 0
    || value.skillCount > NOTICE_LIMITS.maxSkillCount) {
    throw noticeError("AAS_NOTICE_SKILL_COUNT_INVALID", "notice skillCount must be a bounded positive integer");
  }
  if (!LEVELS.includes(value.level)) {
    throw noticeError("AAS_NOTICE_LEVEL_INVALID", "notice level must be ordinary, recommended or critical");
  }
  if (!Array.isArray(value.highlights) || value.highlights.length > NOTICE_LIMITS.maxHighlights) {
    throw noticeError("AAS_NOTICE_HIGHLIGHTS_INVALID", "notice highlights must be a bounded array");
  }
  for (const highlight of value.highlights) {
    if (typeof highlight !== "string" || highlight.length === 0
      || highlight.length > NOTICE_LIMITS.maxHighlightChars
      || highlight.trim() !== highlight
      || CONTROL_OR_MARKUP.test(highlight)) {
      throw noticeError("AAS_NOTICE_HIGHLIGHTS_INVALID", "notice highlights must be short plain text");
    }
  }
  if (value.url !== releaseUrl(value.version)) {
    throw noticeError("AAS_NOTICE_URL_INVALID", "notice url must be the exact release tag for its version");
  }
  return Object.freeze({
    version: value.version,
    skillCount: value.skillCount,
    level: value.level,
    highlights: Object.freeze([...value.highlights]),
    url: value.url,
  });
}

function publicNotice(notice) {
  if (!notice) return null;
  return Object.freeze({ version: notice.version, level: notice.level, url: notice.url });
}

function resolveHome(rawHome) {
  const value = rawHome === undefined ? os.homedir() : rawHome;
  if (typeof value !== "string" || value.length === 0 || value.length > 4096
    || value.includes("\0") || !path.isAbsolute(value)) {
    throw noticeError("AAS_NOTICE_HOME_INVALID", "notice state requires an absolute per-user home directory");
  }
  let resolved;
  try {
    resolved = fs.realpathSync(value);
  } catch {
    throw noticeError("AAS_NOTICE_HOME_INVALID", "notice state home directory does not exist");
  }
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch {
    throw noticeError("AAS_NOTICE_HOME_INVALID", "notice state home directory does not exist");
  }
  if (!stat.isDirectory()) {
    throw noticeError("AAS_NOTICE_HOME_INVALID", "notice state home must be a directory");
  }
  return resolved;
}

function stateDirectory(home) {
  return path.join(home, ...STATE_RELATIVE_DIRECTORY.split(path.sep));
}

function inspectDirectory(candidate) {
  const stat = fs.lstatSync(candidate, { throwIfNoEntry: false });
  if (!stat) return { state: "missing" };
  if (stat.isSymbolicLink() || !stat.isDirectory()) return { state: "unsafe" };
  if (typeof process.getuid === "function" && (stat.uid !== process.getuid() || (stat.mode & 0o022))) return { state: "unsafe" };
  return { state: "ok" };
}

// Read paths never create anything and never follow a symlinked state path.
function existingStateDirectory(home) {
  const base = path.join(home, ".aas");
  const directory = stateDirectory(home);
  for (const candidate of [base, directory]) {
    if (inspectDirectory(candidate).state !== "ok") return null;
  }
  return directory;
}

function tighten(directory, mode) {
  if (process.platform === "win32") return;
  let stat;
  try {
    stat = fs.lstatSync(directory);
  } catch {
    throw noticeError("AAS_NOTICE_STATE_UNSAFE", "notice state directory is unavailable");
  }
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw noticeError("AAS_NOTICE_STATE_UNSAFE", "notice state path must be a real directory");
  }
  if (typeof process.getuid === "function" && stat.uid !== process.getuid()) {
    throw noticeError("AAS_NOTICE_STATE_UNSAFE", "notice state must be owned by the current user");
  }
  if ((stat.mode & 0o777) !== mode) {
    try {
      fs.chmodSync(directory, mode);
    } catch {
      throw noticeError("AAS_NOTICE_STATE_UNSAFE", "notice state permissions could not be tightened");
    }
  }
}

function ensureStateDirectory(home) {
  const base = path.join(home, ".aas");
  const directory = stateDirectory(home);
  for (const candidate of [base, directory]) {
    try {
      fs.mkdirSync(candidate, { mode: 0o700 });
    } catch (error) {
      if (error.code !== "EEXIST") {
        throw noticeError("AAS_NOTICE_STATE_UNAVAILABLE", "notice state directory could not be created");
      }
    }
    if (candidate === directory) tighten(candidate, 0o700);
    else if (inspectDirectory(candidate).state !== "ok") {
      throw noticeError("AAS_NOTICE_STATE_UNSAFE", "unsafe state directory");
    }
  }
  return directory;
}

function safeReadJson(directory, name) {
  const file = path.join(directory, name);
  let stat;
  try {
    stat = fs.lstatSync(file);
  } catch {
    return null;
  }
  if (stat.nlink !== 1 || (process.getuid && stat.uid !== process.getuid())
    || stat.isSymbolicLink() || !stat.isFile() || stat.size > NOTICE_LIMITS.maxStateBytes) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function fsyncDirectory(directory) {
  let descriptor;
  try {
    descriptor = fs.openSync(directory, "r");
    fs.fsyncSync(descriptor);
  } catch {
    // Directory fsync is best-effort; a notice cache is not durability-critical.
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor);
  }
}

function writeJsonFile(directory, name, value) {
  const target = path.join(directory, name);
  const existing = fs.lstatSync(target, { throwIfNoEntry: false });
  if (existing && (existing.isSymbolicLink() || !existing.isFile())) {
    throw noticeError("AAS_NOTICE_STATE_UNSAFE", "notice state file must be a regular file");
  }
  temporarySequence += 1;
  const temporary = path.join(directory, `.${name}.${process.pid}.${temporarySequence.toString(36)}.tmp`);
  const descriptor = fs.openSync(temporary, "wx", 0o600);
  try {
    fs.writeFileSync(descriptor, `${canonicalJson(value)}\n`);
    if (process.platform !== "win32") fs.fchmodSync(descriptor, 0o600);
    fs.fsyncSync(descriptor);
  } catch (error) {
    fs.closeSync(descriptor);
    fs.rmSync(temporary, { force: true });
    throw error;
  }
  fs.closeSync(descriptor);
  try {
    fs.renameSync(temporary, target);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
  fsyncDirectory(directory);
}

function readEnabled(directory) {
  const settings = safeReadJson(directory, STATE_FILES.settings);
  return settings !== null && settings.enabled === true;
}

function readState(directory) {
  const state = safeReadJson(directory, STATE_FILES.state);
  const lastAttemptAt = Number.isSafeInteger(state?.lastAttemptAt) && state.lastAttemptAt > 0
    ? state.lastAttemptAt
    : null;
  const lastSuccessAt = Number.isSafeInteger(state?.lastSuccessAt) && state.lastSuccessAt > 0
    ? state.lastSuccessAt
    : null;
  const failureCode = typeof state?.failureCode === "string" && /^AAS_[A-Z0-9_]{1,64}$/.test(state.failureCode)
    ? state.failureCode
    : null;
  return { lastAttemptAt, lastSuccessAt, failureCode };
}

function writeState(directory, state) {
  writeJsonFile(directory, STATE_FILES.state, state);
}

function readCachedNotice(directory) {
  const cached = safeReadJson(directory, STATE_FILES.notice);
  if (cached === null) return null;
  try {
    return validateNotice(cached);
  } catch {
    return null;
  }
}

function readConsumed(directory) {
  const consumed = safeReadJson(directory, STATE_FILES.consumed);
  if (!consumed || typeof consumed !== "object" || Array.isArray(consumed)) return null;
  if (!parseStableVersion(consumed.version) || !LEVELS.includes(consumed.level)) return null;
  return { version: consumed.version, level: consumed.level };
}

function normalizeBytes(value) {
  if (Buffer.isBuffer(value)) return value;
  if (typeof value === "string") return Buffer.from(value, "utf8");
  if (value instanceof Uint8Array) return Buffer.from(value);
  return null;
}

// Single bounded GET. The pinned URL is re-checked here so that neither a
// caller nor a future refactor can point the updater at another host.
function defaultFetch(url, { headers = REQUEST_HEADERS, timeoutMs = NOTICE_LIMITS.timeoutMs, maxBytes = NOTICE_LIMITS.maxPayloadBytes } = {}) {
  let target;
  try {
    target = new URL(url);
  } catch {
    return Promise.reject(noticeError("AAS_NOTICE_URL_INVALID", "notice URL is not a valid URL"));
  }
  if (target.href !== NOTICE_URL) {
    return Promise.reject(noticeError("AAS_NOTICE_URL_INVALID", "notice URL is outside the pinned updates endpoint"));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;
    const finish = (error, bytes) => {
      if (settled) return;
      settled = true;
      if (timer !== null) clearTimeout(timer);
      if (error) {
        // Never leave a socket open behind a rejected check.
        try {
          request.destroy();
        } catch {
          // Ignore teardown failures on an already-destroyed request.
        }
        reject(error);
      } else {
        resolve(bytes);
      }
    };
    const request = https.get(target, { headers: { ...headers }, timeout: timeoutMs }, (response) => {
      if (response.statusCode !== 200) {
        response.destroy();
        const code = response.statusCode >= 300 && response.statusCode <= 399
          ? "AAS_NOTICE_REDIRECT_REFUSED"
          : "AAS_NOTICE_HTTP_STATUS";
        finish(noticeError(code, `notice endpoint returned ${response.statusCode}`));
        return;
      }
      const declared = Number(response.headers["content-length"]);
      if (Number.isFinite(declared) && declared > maxBytes) {
        response.destroy();
        finish(noticeError("AAS_NOTICE_PAYLOAD_TOO_LARGE", "notice response declared more bytes than allowed"));
        return;
      }
      const chunks = [];
      let total = 0;
      response.on("data", (chunk) => {
        if (settled) return;
        total += chunk.length;
        if (total > maxBytes) {
          finish(noticeError("AAS_NOTICE_PAYLOAD_TOO_LARGE", "notice response exceeded its byte limit"));
          response.destroy();
          return;
        }
        chunks.push(chunk);
      });
      response.on("end", () => finish(null, Buffer.concat(chunks)));
      response.on("error", (error) => finish(error));
    });
    request.on("timeout", () => {
      finish(noticeError("AAS_NOTICE_TIMEOUT", "notice request timed out"));
    });
    request.on("error", (error) => finish(error));
    timer = setTimeout(() => {
      finish(noticeError("AAS_NOTICE_TIMEOUT", "notice request timed out"));
    }, timeoutMs);
  });
}

// Explicit check. Pure fetch + validation: no state is read, written or sent.
async function checkLatest(options = {}) {
  const fetcher = typeof options.fetcher === "function" ? options.fetcher : defaultFetch;
  const timeoutMs = Number.isSafeInteger(options.timeoutMs) && options.timeoutMs > 0
    ? Math.min(options.timeoutMs, 60_000)
    : NOTICE_LIMITS.timeoutMs;
  const maxBytes = Number.isSafeInteger(options.maxBytes) && options.maxBytes > 0
    ? Math.min(options.maxBytes, NOTICE_LIMITS.maxPayloadBytes)
    : NOTICE_LIMITS.maxPayloadBytes;
  const bytes = await fetcher(NOTICE_URL, {
    headers: { ...REQUEST_HEADERS },
    method: "GET",
    timeoutMs,
    maxBytes,
  });
  const payload = normalizeBytes(bytes);
  if (payload === null || payload.length === 0 || payload.length > maxBytes) {
    throw noticeError("AAS_NOTICE_PAYLOAD_INVALID", "notice response is empty or oversized");
  }
  let parsed;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(payload);
    require("../mcp/strict-json").scanJson(text);
    parsed = JSON.parse(text);
  } catch {
    throw noticeError("AAS_NOTICE_PAYLOAD_INVALID", "notice payload is not valid JSON");
  }
  return validateNotice(parsed);
}

function requireBoolean(enabled) {
  if (typeof enabled !== "boolean") {
    throw noticeError("AAS_NOTICE_ENABLED_INVALID", "notice enabled flag must be a boolean");
  }
  return enabled;
}

function resolveNow(value) {
  if (value === undefined) return Date.now();
  if (!Number.isSafeInteger(value) || value < 0) {
    throw noticeError("AAS_NOTICE_CLOCK_INVALID", "notice clock must be a non-negative integer timestamp");
  }
  return value;
}

function acquireLock(directory) {
  const lock = path.join(directory, STATE_FILES.lock);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const descriptor = fs.openSync(lock, fs.constants.O_CREAT | fs.constants.O_EXCL
        | fs.constants.O_WRONLY | (fs.constants.O_NOFOLLOW || 0), 0o600);
      try {
        fs.writeFileSync(descriptor, String(process.pid));
        if (process.platform !== "win32") fs.fchmodSync(descriptor, 0o600);
      } finally {
        fs.closeSync(descriptor);
      }
      return () => {
        try {
          fs.unlinkSync(lock);
        } catch {
          // A missing lock is already released.
        }
      };
    } catch (error) {
      if (error.code !== "EEXIST") return null;
      const stat = fs.lstatSync(lock, { throwIfNoEntry: false });
      if (!stat) continue;
      if (Date.now() - stat.mtimeMs <= NOTICE_LIMITS.lockStaleMs) return null;
      try {
        fs.unlinkSync(lock);
      } catch {
        return null;
      }
    }
  }
  return null;
}

// Launcher-only opt-in refresh. Silence is intentional: a notice check never turns
// into CLI noise or an error boundary for the invoked command.
async function periodicCheck(currentVersion, options = {}) {
  if (!parseStableVersion(currentVersion)) {
    return { checked: false, reason: "invalid-current-version", notice: null };
  }
  const now = resolveNow(options.now);
  const throttleMs = NOTICE_LIMITS.throttleMs;
  let home;
  let directory;
  try {
    home = resolveHome(options.home);
    directory = existingStateDirectory(home);
  } catch {
    return { checked: false, reason: "state-unavailable", notice: null };
  }
  // Opt-in default: a fresh install leaves no directory and makes no request.
  if (directory === null || !readEnabled(directory)) {
    return { checked: false, reason: "disabled", notice: null };
  }
  // A backwards clock is treated as throttled: the 24h budget errs on the side
  // of fewer requests, never more.
  const throttled = (state) => state.lastAttemptAt !== null && now - state.lastAttemptAt < throttleMs;
  const initial = readState(directory);
  if (throttled(initial)) return { checked: false, reason: "throttled", notice: null };
  let release;
  try {
    release = acquireLock(directory);
  } catch {
    return { checked: false, reason: "state-unavailable", notice: null };
  }
  if (!release) return { checked: false, reason: "busy", notice: null };
  try {
    // Re-check under the lock: another process may have just refreshed.
    if (!readEnabled(directory)) return { checked: false, reason: "disabled", notice: null };
    if (throttled(readState(directory))) return { checked: false, reason: "throttled", notice: null };
    try {
      writeState(directory, { lastAttemptAt: now, lastSuccessAt: initial.lastSuccessAt, failureCode: null });
    } catch {
      return { checked: false, reason: "state-unavailable", notice: null };
    }
    let notice;
    try {
      notice = await checkLatest(options);
    } catch (error) {
      const code = typeof error?.code === "string" && /^AAS_NOTICE_[A-Z_]+$/.test(error.code)
        ? error.code
        : "AAS_NOTICE_FETCH_FAILED";
      try {
        writeState(directory, { lastAttemptAt: now, lastSuccessAt: initial.lastSuccessAt, failureCode: code });
      } catch {
        // The attempt timestamp already throttles the next run.
      }
      return { checked: true, updated: false, reason: "fetch-failed", notice: null };
    }
    try {
      const cached = readCachedNotice(directory);
      if (cached === null || isNewer(notice.version, cached.version)
        || (cached.version === notice.version && LEVELS.indexOf(notice.level) >= LEVELS.indexOf(cached.level))) {
        writeJsonFile(directory, STATE_FILES.notice, notice);
      }
      writeState(directory, { lastAttemptAt: now, lastSuccessAt: now, failureCode: null });
    } catch {
      return { checked: true, updated: false, reason: "state-write-failed", notice: null };
    }
    return { checked: true, updated: true, notice: publicNotice(notice) };
  } finally {
    release();
  }
}

// MCP read path. Synchronous, read-only, offline, and limited to three fields.
function readNotice(currentVersion, options = {}) {
  if (!parseStableVersion(currentVersion)) return null;
  let directory;
  try {
    directory = existingStateDirectory(resolveHome(options.home));
  } catch {
    return null;
  }
  if (directory === null || !readEnabled(directory)) return null;
  const notice = readCachedNotice(directory);
  if (notice === null || !isNewer(notice.version, currentVersion)) return null;
  return publicNotice(notice);
}

// CLI display path. Deduped per version and level so an escalation from
// ordinary to critical still shows once, while a seen pair stays quiet.
function consumeNotice(currentVersion, options = {}) {
  const notice = readNotice(currentVersion, options);
  if (notice === null) return null;
  let directory;
  try {
    directory = existingStateDirectory(resolveHome(options.home));
  } catch {
    return null;
  }
  if (directory === null) return null;
  const unlock = acquireLock(directory);
  if (!unlock) return null;
  try {
    const consumed = readConsumed(directory);
    if (consumed !== null && consumed.version === notice.version && consumed.level === notice.level) return null;
    writeJsonFile(directory, STATE_FILES.consumed, { version: notice.version, level: notice.level });
  } catch {
    return null;
  } finally {
    unlock();
  }
  return notice;
}

function setEnabled(enabled, options = {}) {
  const value = requireBoolean(enabled);
  const home = resolveHome(options.home);
  const directory = ensureStateDirectory(home);
  writeJsonFile(directory, STATE_FILES.settings, { enabled: value });
  return value;
}

function isEnabled() {
  const directory = existingStateDirectory(resolveHome());
  return directory !== null && readEnabled(directory);
}

function refreshDue() {
  const directory = existingStateDirectory(resolveHome());
  if (!directory || !readEnabled(directory)) return false;
  const { lastAttemptAt } = readState(directory);
  return lastAttemptAt === null || Date.now() - lastAttemptAt >= NOTICE_LIMITS.throttleMs;
}

if (require.main === module) {
  periodicCheck(require("../../../../package.json").version).catch(() => {});
}

module.exports = {
  isEnabled,
  refreshDue,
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
};
