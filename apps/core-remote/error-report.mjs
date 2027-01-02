// Offline only. Accept one snapshot of daily_tools aggregates, never request logs.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function failureClass(status) {
  const [code] = status.split("__");
  if (code.startsWith("RPC_") || code === "AAS_MCP_PROTOCOL_VERSION_INVALID") return "protocol";
  if (code.startsWith("AAS_INPUT_") || [
    "AAS_MCP_ARGUMENTS_INVALID", "AAS_MCP_ARGUMENT_UNKNOWN", "AAS_MCP_INCLUDE_CONTENT_INVALID",
    "AAS_MCP_META_INVALID", "AAS_SELECTION_INPUT_INVALID", "AAS_SKILL_FILE_PATH_INVALID",
  ].includes(code)) return "input";
  if (["AAS_SELECTION_EXPIRED", "AAS_SELECTION_NOT_FOUND", "AAS_EVIDENCE_MANIFEST_SESSION_MISSING",
    "AAS_EVIDENCE_TRACE_LIMIT_EXCEEDED"].includes(code)) return "session";
  if (["AAS_STACK_MANIFEST_INVALID", "AAS_STACK_CATALOG_MISMATCH", "AAS_SELECTION_EVIDENCE_INVALID"]
    .includes(code)) return "validation";
  if (["AAS_SKILL_NOT_FOUND", "AAS_SKILL_FILE_NOT_FOUND", "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT",
    "AAS_MCP_VERIFIED_CATALOG_NOT_AVAILABLE", "AAS_TOPIC_INDEX_UNAVAILABLE",
    "AAS_SKILL_FILE_INDEX_UNAVAILABLE", "AAS_SKILL_FILE_UNAVAILABLE"].includes(code)) return "availability";
  return "other";
}

function utcDate(day, dt) {
  // Early snapshots only carried dt. Reject rollover and conflicting dates.
  const millis = day == null && typeof dt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dt)
    ? Date.parse(dt) : Number.isSafeInteger(day) ? day * 86400000 : NaN;
  if (!Number.isFinite(millis) || millis < Date.parse("0000-01-01") || millis > Date.parse("9999-12-31"))
    throw new Error("Missing or invalid UTC day");
  const date = new Date(millis).toISOString().slice(0, 10);
  if (dt != null && date !== dt) throw new Error("Inconsistent UTC date");
  return date;
}

export function summarize(rows) {
  const groups = new Map();
  for (const { day, dt, outcome, code, calls, tool } of rows) {
    if (tool === "__session__") continue;
    if (!Number.isSafeInteger(calls) || calls < 0 ||
        typeof code !== "string" || !["success", "empty", "error", "http-error", "throttled"].includes(outcome))
      throw new Error("Expected daily_tools aggregates with integer calls");
    const route = /^AAS_[ST]1_([RFL])_/.exec(code)?.[1];
    const endpoint = ({ R: "/mcp", F: "/mcp/full", L: "/mcp/v1" })[route] ?? "unclassified";
    const date = utcDate(day, dt);
    const key = date + " " + endpoint;
    if (!groups.has(key)) groups.set(key, {
      date, endpoint, completed: 0, application: 0, protocol: 0, input: 0, session: 0,
      validation: 0, availability: 0, other: 0, http: 0, throttled: 0,
    });
    const row = groups.get(key);
    if (outcome === "throttled") row.throttled += calls;
    else {
      row.completed += calls;
      if (outcome === "http-error") row.http += calls;
      if (outcome === "error") {
        row.application += calls;
        row[failureClass(route ? code.slice(9) : code)] += calls;
      }
    }
  }
  return [...groups.keys()].sort().map(key => groups.get(key));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const snapshot = JSON.parse(readFileSync(0, "utf8"));
  console.log(JSON.stringify(summarize(snapshot.tools ?? snapshot), null, 2));
}
