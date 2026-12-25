// Streamable HTTP, protocol revision 2026-07-28. Older clients still use
// initialize, a transport session and notifications/initialized.
import { Buffer } from "node:buffer";
import { productRequest } from "./product.mjs";

const VERSION = "2026-07-28";
const PROTOCOL = "io.modelcontextprotocol/protocolVersion";
const CAPABILITIES = "io.modelcontextprotocol/clientCapabilities";
const SERVER = "io.modelcontextprotocol/serverInfo";
const CLIENT = "io.modelcontextprotocol/clientInfo";
const cachedLists = new Set(["server/discover", "tools/list", "resources/list", "resources/templates/list"]);
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);

export function isStateless(headers, body) {
  const version = headers.get("mcp-protocol-version");
  return body.method === "server/discover" ||
    Object.hasOwn(body.params?._meta ?? {}, PROTOCOL) ||
    version === VERSION;
}

function mirrorsName(header, value) {
  if (!header || typeof value !== "string" || !value) return false;
  if (header.startsWith("=?base64?") && header.endsWith("?=")) {
    // Comparing the canonical encoding also rejects invalid padding, ignored
    // characters and malformed UTF-8 which a permissive decoder could accept.
    const raw = header.slice(9, -2);
    const bytes = Buffer.from(raw, "base64");
    return raw === bytes.toString("base64") && bytes.equals(Buffer.from(value));
  }
  return /^[\x20-\x7e]+$/.test(header) && header === value;
}

export function validateStateless(headers, body, legacy) {
  const { method, params, id } = body;
  const meta = params?._meta;
  const validId = Number.isSafeInteger(id) || typeof id === "string";
  const fail = (code, message, data) => ({
    jsonrpc: "2.0", id: validId ? id : null,
    error: { code, message, ...(data && { data }) },
  });
  if (!validId || Object.hasOwn(body, "result") || Object.hasOwn(body, "error"))
    return fail(-32600, "Invalid Request");
  if (!object(params) || !object(meta) || typeof meta[PROTOCOL] !== "string" || !object(meta[CAPABILITIES]))
    return fail(-32602, "Supply the protocol version and client capabilities in params._meta");
  const requested = meta[PROTOCOL];
  const version = headers.get("mcp-protocol-version");
  const named = method === "tools/call" || method === "prompts/get" || method === "resources/read";
  if (!version || version !== requested || !method || headers.get("mcp-method") !== method ||
      (named ? !mirrorsName(headers.get("mcp-name"), method === "resources/read" ? params.uri : params.name)
        : headers.has("mcp-name")))
    return fail(-32020, "Missing or mismatched MCP request headers");
  if (requested !== VERSION)
    return fail(-32022, "Unsupported protocol version", { supported: [VERSION, legacy], requested });
  if (headers.has("mcp-session-id"))
    return fail(-32600, "Omit the session ID for stateless requests");
  return null;
}

export async function statelessRequest(runtime, body, reviewed, dispatch) {
  const { id, method, params } = body;
  // Initialize the shared local tool implementation in memory for this request
  // only. No transport record, identifier, alarm or reusable client state.
  const handshake = {
    jsonrpc: "2.0", id: 0, method: "initialize",
    params: { protocolVersion: VERSION, clientInfo: params._meta[CLIENT] },
  };
  const init = method === "server/discover"
    ? await productRequest(runtime, handshake, runtime.catalog)
    : await runtime.handle(handshake);
  const { serverInfo, capabilities, protocolVersion } = init.result;
  await runtime.handle({ jsonrpc: "2.0", method: "notifications/initialized" });
  function complete(result) {
    const meta = { ...result._meta, [SERVER]: serverInfo };
    if (Object.hasOwn(meta, "protocolVersion")) meta.protocolVersion = VERSION;
    const cache = cachedLists.has(method) ? { ttlMs: 300000, cacheScope: "public" }
      : method === "resources/read" ? { ttlMs: 0, cacheScope: "private" } : {};
    return { ...result, resultType: "complete", _meta: meta, ...cache };
  }
  if (method === "server/discover") {
    const instructions = [
      init.result.instructions.replace("Local read-only", "Remote read-only"),
      reviewed ? "Search can discover every ID. Use availableOnly: true for readable skills. See https://aas-core.aas-core-remote.workers.dev/notices and bundle licenses." : "",
      "Each request is independent. An audit needs the same private selectionHandle across requests.",
    ].filter(Boolean).join("\n\n");
    return Response.json({ jsonrpc: "2.0", id, result: complete({
      supportedVersions: [VERSION, protocolVersion], capabilities, instructions,
    }) }, { headers: { "cache-control": "no-store" } });
  }
  if (method === "initialize" || method.startsWith("notifications/"))
    return Response.json(runtime.rpcError(id, -32601, "Method not found"), { status: 404, headers: { "cache-control": "no-store" } });
  // Transport metadata must not become tool arguments or selection evidence.
  const { _meta, ...input } = params;
  return dispatch({ ...body, params: input }, complete);
}
