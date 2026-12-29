// Fixed, low-cardinality categories only. Never copy a caller's method,
// headers, URL, params, session or tool name into transport diagnostics.
const methods = [
  "initialize", "notifications/initialized", "server/discover", "ping",
  "tools/list", "tools/call", "resources/list", "resources/templates/list",
  "resources/read", "prompts/list", "prompts/get", "notifications/cancelled",
];

export function trafficMethod(body) {
  if (body === null) return "http-delete";
  return methods.find(method => method === body.method) ?? "other";
}

const decisions = [
  "admitted", "global-day", "storage-day", "ip-day", "minute", "init-minute", "session",
];

export function validTraffic(method, decision) {
  return (methods.includes(method) || method === "http-delete" || method === "other") &&
    decisions.includes(decision);
}
