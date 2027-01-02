// AAS: credentials come from a trusted host or its approved config store.
// Never walk the project for credentials or fall through after a failed login.
import { fetchMedia, readCappedBody } from "../../../scripts/lib/media-fetch.mjs";
import { localPath, storeFile } from "../../../scripts/lib/local-path.mjs";
import { mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export const HEYGEN_BASE = "https://api.heygen.com/v3";

// The v3 base every request goes to: $HEYGEN_API_BASE when a host app names its own gateway (HyperFrames Desktop
// forwards it to HeyGen with the API key saved in its Settings), else HeyGen's public API. Plain HTTP carries the key
// in the clear, so it needs $HEYGEN_ALLOW_HTTP=1, the heygen CLI's own rule.
export function heygenBase() {
  const host = process.env.HEYGEN_API_BASE?.trim().replace(/\/+$/, "");
  if (!host) return HEYGEN_BASE;
  const url = new URL(host);
  if (url.username || url.password || url.search || url.hash)
    throw new Error("Invalid HEYGEN_API_BASE");
  if (url.protocol !== "https:" &&
      !(url.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(url.hostname) &&
        process.env.HEYGEN_ALLOW_HTTP === "1"))
    throw new Error("Require HTTPS. Only a loopback test may use HEYGEN_ALLOW_HTTP=1.");
  return `${url.href.replace(/\/+$/, "")}/v3`;
}

// No base override, or one on HeyGen's own hosts (a canary or dev API).
function heygenOwnBase() {
  const host = process.env.HEYGEN_API_BASE?.trim();
  if (!host) return true;
  try {
    const name = new URL(host).hostname;
    return ["api.heygen.com", "api-canary.heygen.com"].includes(name) && new URL(host).protocol === "https:";
  } catch {
    return false;
  }
}

// A host gateway: the host pointed the API base away from HeyGen and set the key that base accepts. It pays for every
// call, so it wins over any other credential the environment carries.
const hostGatewayKey = () =>
  !heygenOwnBase() && process.env.HEYGEN_API_KEY ? process.env.HEYGEN_API_KEY : null;
export const HEYGEN_CLI_SOURCE_HEADERS = { "X-HeyGen-Source": "cli" };
// Tool-attribution sent on EVERY media-use HeyGen call regardless of auth type, so
// the backend can isolate media-use consumption from other free TTS / avatar video.
// Unconditional — a paying user's media-use call is still media-use — unlike the
// OAuth-only cli-source header above, which also gates the free allowance.
export const HEYGEN_CLIENT_SOURCE_HEADERS = { "X-HeyGen-Client-Source": "media-use" };

// Compatibility export for adapters. Project dotenv must never choose a payer.
export function loadEnvFromDir() {}

// → { headers } | { expired: true } | null. Never throws.
export function heygenCredential() {
  const cred = resolveCredential();
  return cred?.unreadable ? null : cred;
}

// heygenCredential's answer, or { unreadable: { file, code } } when the credentials path exists but cannot be read
// (a folder, a locked ~/.hyperframes), so heygenAuthHeaders can say to fix that path: logging in again would fail there too.
// Read without checking first, so the file cannot change between a check and the read.
function resolveCredential() {
  const gatewayKey = hostGatewayKey();
  if (gatewayKey) return { headers: { "X-Api-Key": gatewayKey } };
  // Every other credential belongs to HeyGen: a base on any other host gets none of them.
  if (!heygenOwnBase()) return null;
  const accessToken = process.env.HEYGEN_ACCESS_TOKEN;
  if (accessToken) return { headers: { Authorization: `Bearer ${accessToken}` } };
  const envKey = process.env.HEYGEN_API_KEY || process.env.HYPERFRAMES_API_KEY;
  const stored = storedCredential();
  if (stored?.expired || stored?.unreadable || stored?.headers?.Authorization) return stored;
  return envKey ? { headers: { "X-Api-Key": envKey } } : stored;
}

// The credential saved in ~/.hyperframes/credentials: { headers } | { expired: true } | { unreadable } | null.
function storedCredential() {
  const root = process.env.HYPERFRAMES_CONFIG_DIR || join(homedir(), ".hyperframes");
  const file = join(root, ...(process.env.HYPERFRAMES_ENV === "dev" ? ["dev"] : []), "credentials");
  let raw;
  try {
    raw = readFileSync(localPath(root, file, { max: 1024 * 1024 }), "utf8").trim();
  } catch (error) {
    return error.code === "ENOENT" ? null : { unreadable: { file, code: error.code } };
  }
  if (!raw) return { unreadable: { file, code: "EMPTY" } };
  if (!raw.startsWith("{")) return { headers: { "X-Api-Key": raw } };

  // A partial credentials write must block selection of a second payer.
  let cred;
  try {
    cred = JSON.parse(raw);
    if (!cred || (!cred.api_key && !cred.oauth?.access_token)) throw new Error();
  } catch {
    return { unreadable: { file, code: "INVALID" } };
  }
  const oauth = cred.oauth;
  if (oauth?.access_token) {
    const expectedClient = process.env.HYPERFRAMES_OAUTH_CLIENT_ID || "Zg3LF4FCLoeJoGs2YqMtZ17g";
    const expectedTokenEndpoint =
      process.env.HYPERFRAMES_OAUTH_TOKEN_URL || "https://api2.heygen.com/v1/oauth/token";
    if (
      !expectedClient ||
      oauth.client_id !== expectedClient ||
      oauth.token_endpoint !== expectedTokenEndpoint
    )
      return { expired: true };
    const expired = oauth.expires_at != null && !(Date.parse(oauth.expires_at) > Date.now() + 60_000);
    if (!expired) return { headers: { Authorization: `Bearer ${oauth.access_token}` } };
    return { expired: true };
  }
  if (cred.api_key) return { headers: { "X-Api-Key": cred.api_key } };
  return null;
}

// → "oauth" | "api_key" | null. Same oauth-vs-api-key check heygenAuthHeaders()
// makes internally, exposed on its own so callers that only need to *tag* the
// auth path (telemetry) don't have to parse headers back apart. Never throws:
// no credential (or an expired one) is just `null`, same as a fresh resolve
// with nothing to tag.
export function heygenAuthMethod() {
  const cred = heygenCredential();
  if (!cred?.headers) return null;
  return "Authorization" in cred.headers ? "oauth" : "api_key";
}

// → auth headers object, or throw with a fix hint.
export function heygenAuthHeaders() {
  const cred = resolveCredential();
  if (cred?.headers) {
    // Only tag OAuth (Bearer) traffic as cli-source — the backend uses it to
    // grant the free allowance for OAuth requests and ignores it for API-key
    // (X-Api-Key) traffic, where it's dead metadata.
    const isOauth = "Authorization" in cred.headers;
    return isOauth
      ? { ...cred.headers, ...HEYGEN_CLI_SOURCE_HEADERS, ...HEYGEN_CLIENT_SOURCE_HEADERS }
      : { ...cred.headers, ...HEYGEN_CLIENT_SOURCE_HEADERS };
  }
  if (cred?.unreadable)
    throw new Error(`HeyGen credentials at ${cred.unreadable.file} cannot be read. Have the account owner check that path.`);
  if (cred?.expired) throw new Error("HeyGen OAuth login expired or mismatched. Verify the approved account.");
  throw new Error("no HyperFrames credentials for the approved account");
}

// Authed JSON request against the v3 API; throws on a non-OK status.
export async function heygenJSON(path, { method = "GET", headers = {}, body } = {}) {
  const opts = { method, signal: AbortSignal.timeout(60000), redirect: "error", headers: { ...HEYGEN_CLIENT_SOURCE_HEADERS, ...headers } };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${heygenBase()}${path}`, opts);
  const text = (await readCappedBody(res, 4 * 1024 * 1024, "HeyGen")).toString();
  if (!res.ok) {
    throw Object.assign(new Error(`HeyGen HTTP ${res.status}`), { status: res.status, code: errorCode(text) });
  }
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw new Error("Invalid HeyGen response"); }
}

function errorCode(body) {
  try {
    const parsed = JSON.parse(body);
    return parsed?.error?.code ?? parsed?.code ?? null;
  } catch {
    return null;
  }
}

// No provider text, query strings, billing commands or credential details.
export function billingRefusal(e) {
  const code = e?.body ? errorCode(e.body) : e?.code;
  if (code === "hf_subscription_required") return "Plan required. Stop and review the approved account.";
  if (code === "hf_usage_exhausted") return "Credits exhausted. Stop and check charges before retrying.";
  if (code === "api_key_required") return "Sign-in unsupported. Verify billing before changing accounts.";
  return null;
}

export function heygenMessage(e) {
  const refusal = billingRefusal(e);
  if (refusal) return refusal;
  if (Number.isInteger(e?.status)) return `HeyGen HTTP ${e.status}`;
  if (e?.code === "CREDIT_LIMIT" || e?.local) return e.message;
  return "HeyGen operation failed. Verify the account and job status before retrying.";
}

// Download a (presigned) URL to destPath; returns byte length.
export async function downloadTo(url, destPath) {
  const res = await fetchMedia(url);
  if (!res.ok) throw new Error(`download HTTP ${res.status}`);
  const bytes = await readCappedBody(res, 64 * 1024 * 1024, "Media");
  if (!bytes.length) throw new Error("Empty media response");
  mkdirSync(dirname(destPath), { recursive: true });
  storeFile(destPath, bytes);
  return bytes.length;
}

// Retrieval search over HeyGen's audio catalog (NOT generation). type =
// "music" | "sound_effects". Returns the ranked results array (best first); each
// item has a presigned `audio_url` (+ `duration`, `description`, `name`, `score`).
// `query` is required (≥1 char, empty → HTTP 400) and `limit` is capped at 50.
// `minScore`: omit to use the server default (0.7). That default is TOO HIGH for
// sound_effects — good SFX hits score ~0.5–0.67, so callers wanting SFX should
// pass a lower floor (~0.4); music scores high and is fine at the default.
export async function searchSounds(query, type, headers, { limit = 5, minScore } = {}) {
  const params = new URLSearchParams({ query, type, limit: String(limit) });
  if (minScore != null) params.set("min_score", String(minScore));
  const payload = await heygenJSON(`/audio/sounds?${params.toString()}`, { headers });
  // `data` comes back as a ranked array (best first). Older responses keyed it by
  // numeric index ("0","1",…); normalize both shapes to an array (empty → []).
  const data = payload?.data ?? payload;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") return Object.values(data);
  throw new Error(
    `unexpected /audio/sounds shape — top keys: ${Object.keys(payload ?? {}).join(", ")}`,
  );
}
