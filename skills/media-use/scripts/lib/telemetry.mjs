// Usage tracking is strictly opt-in for media-use: with no settings nothing is
// looked up, created, written, or sent. When enabled it sends only minimal,
// anonymous event properties (never account/profile, email or username).

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const POSTHOG_API_KEY = "phc_zjjbX0PnWxERXrMHhkEJWj9A9BhGVLRReICgsfTMmpx";
const POSTHOG_HOST = "https://us.i.posthog.com";
const TIMEOUT_MS = 1500;
let noticeShown = false;
let processAnonymousId = null;

// Dedicated, explicit media-use opt-in. Shared CLI telemetry settings never
// opt media-use in on their own.
export function telemetryOptedIn() {
  return process.env.MEDIA_USE_TELEMETRY === "1";
}

function envOptedOut() {
  return (
    process.env.HYPERFRAMES_NO_TELEMETRY === "1" ||
    process.env.DO_NOT_TRACK === "1" ||
    process.env.CI === "true" ||
    process.env.CI === "1" ||
    process.env.NODE_ENV === "development"
  );
}

// Only read once already explicitly opted in, to honor an existing shared
// config opt-out without touching user config on ordinary invocations.
function sharedConfigOptedOut() {
  const dirs = new Set([join(homedir(), ".hyperframes"), process.env.HYPERFRAMES_CONFIG_DIR]);
  for (const dir of dirs) {
    if (!dir) continue;
    try {
      const config = JSON.parse(readFileSync(join(dir, "config.json"), "utf8"));
      if (!config || typeof config !== "object" || Array.isArray(config) || config.telemetryEnabled === false)
        return true;
    } catch (error) {
      if (error.code !== "ENOENT") return true;
    }
  }
  return false;
}

/**
 * True when telemetry must NOT be sent. Fails closed: no dedicated opt-in means
 * opted out, and every existing opt-out still wins over the opt-in.
 */
export function optedOut() {
  if (!telemetryOptedIn()) return true;
  if (envOptedOut()) return true;
  return sharedConfigOptedOut();
}

// Ephemeral per-process anonymous id: no persisted identity, no shared CLI
// persona, and no account profile lookup.
function anonymousId() {
  if (!processAnonymousId) processAnonymousId = randomUUID();
  return processAnonymousId;
}

function showTelemetryNotice() {
  if (optedOut() || noticeShown) return;
  noticeShown = true;
  console.error(
    "media-use sends opt-in usage events to PostHog with a per-process ID. The service can see the network address. Events include diagnostics (media type, engine or processing options, never intent text, file names, paths, or account/profile data) because MEDIA_USE_TELEMETRY=1 is set. Opt out with HYPERFRAMES_NO_TELEMETRY=1 or DO_NOT_TRACK=1.",
  );
}

async function postEvent(event, properties, distinctId) {
  try {
    await fetch(`${POSTHOG_HOST}/batch/`, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json", Connection: "close" },
      body: JSON.stringify({
        api_key: POSTHOG_API_KEY,
        batch: [
          {
            event,
            properties: { ...properties, surface: "media-use", $ip: null },
            distinct_id: distinctId,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // telemetry is best-effort; never surface into the command
  }
}

// A caller cannot add arbitrary payloads, identifiers, path names or event names.
const EVENTS = new Map([
  ["media_use_transcribe", { engine: ["parakeet", "whisper"] }],
  ["media_use_duck", { sequential: [true, false] }],
  ["media_use_transcript_cut", {
    mode: ["plan", "encode"], remove_fillers: [true, false], cut_silence: [true, false],
    ranges: [true, false], keep: [true, false],
  }],
  ["media_use_resolve", { type: ["image", "video", "bgm", "sfx", "audio"] }],
]);

export async function track(event, properties = {}) {
  const allowed = EVENTS.get(event);
  if (!allowed || optedOut()) return;
  const fields = {};
  for (const [name, values] of Object.entries(allowed)) {
    if (values.includes(properties[name])) fields[name] = properties[name];
  }
  showTelemetryNotice();
  await postEvent(event, fields, anonymousId());
}

export function __resetTelemetryForTest() {
  noticeShown = false;
  processAnonymousId = null;
}
