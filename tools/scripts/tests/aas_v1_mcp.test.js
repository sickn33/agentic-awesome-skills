"use strict";

const assert = require("node:assert/strict");
const { spawn, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { PassThrough } = require("node:stream");
const test = require("node:test");
const {
  AGENT_SELECTION_CONTRACT,
  MAX_BASE_REQUEST_BYTES,
  MAX_JSON_DEPTH,
  MAX_LINE_BYTES,
  MAX_SESSION_MANIFESTS,
  McpServer,
  TOOL_NAMES,
  parseStrictJsonLine,
  parseMcpRequestLine,
  runStdio,
} = require("../../lib/aas-v1/mcp");
const core = require("../../lib/aas-v1");

const ROOT = path.resolve(__dirname, "../../..");

function deepFreeze(value) {
  if (value && (typeof value === "object" || typeof value === "function") && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Reflect.ownKeys(value)) deepFreeze(value[key]);
  }
  return value;
}

const bundledCatalog = deepFreeze(core.loadBundledCatalog({ root: ROOT }));

function createServer(options = {}) {
  return new McpServer({ root: ROOT, catalog: bundledCatalog, ...options });
}

function nestedObject(depth) {
  let result = "0";
  for (let index = 0; index < depth; index += 1) result = `{"v":${result}}`;
  return result;
}

async function initializedServer(options = {}) {
  const server = createServer(options);
  const initialize = await server.handle({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: core.protocolVersion, capabilities: {}, clientInfo: { name: "test", version: "1" } },
  });
  assert.equal(initialize.result.protocolVersion, "2025-06-18");
  await server.handle({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
  return server;
}

test("MCP reads one bounded record and refuses unsafe, changed or malformed content", async t => {
  const root = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "aas-record-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const directory = path.join(root, "data");
  fs.mkdirSync(directory);
  const file = path.join(directory, "content.ndjson");
  const offset = 1024 * 1024 + 8;
  const text = "Synthetic record";
  const record = { id: "sample", text, sha256: core.sha256(text) };
  const read = async (value, patch = {}) => {
    const bytes = Buffer.from(value);
    fs.writeFileSync(file, Buffer.concat([Buffer.alloc(offset), bytes]));
    const skill = {
      id: record.id, name: "Sample", category: "testing", description: "", tags: [], triggers: [],
      untrustedContentRef: { assetPath: "data/content.ndjson", offset, length: bytes.length, sha256: core.sha256(bytes), ...patch },
    };
    const server = await initializedServer({ root, catalog: core.syntheticCatalog([skill]) });
    const reply = await server.handle({
      jsonrpc: "2.0", id: 2, method: "tools/call",
      params: { name: "get_skill", arguments: { id: skill.id, includeContent: true } },
    });
    return reply.result.structuredContent;
  };
  const valid = JSON.stringify(record);
  assert.equal((await read(valid)).untrustedContent.text, text);
  for (const [bytes, patch, code] of [
    [valid, { offset: offset + 1 }, "AAS_MCP_CONTENT_FILE_INVALID"],
    [valid, { assetPath: "../content.ndjson" }, "AAS_MCP_CONTENT_PATH_INVALID"],
    [valid, { sha256: core.sha256("changed") }, "AAS_MCP_CONTENT_DIGEST_MISMATCH"],
    [JSON.stringify({ ...record, id: "other" }), {}, "AAS_MCP_CONTENT_RECORD_INVALID"],
    [JSON.stringify({ ...record, text: "changed" }), {}, "AAS_MCP_CONTENT_RECORD_INVALID"],
    ["invalid JSON", {}, "AAS_MCP_CONTENT_RECORD_INVALID"],
    [Buffer.alloc(1024 * 1024 + 1), {}, "AAS_MCP_CONTENT_FILE_INVALID"],
  ]) {
    const response = await read(bytes, patch);
    assert.equal(response.code, code);
    assert.equal(response.category, "integrity");
    assert.equal(JSON.stringify(response).includes(root), false);
    assert.equal(response.untrustedContent, undefined);
  }
  const moved = path.join(root, "other");
  fs.renameSync(directory, moved);
  fs.symlinkSync(moved, directory, process.platform === "win32" ? "junction" : "dir");
  assert.equal((await read(valid)).code, "AAS_MCP_CONTENT_FILE_INVALID");
});

test("MCP bounds composed manifest session state and evicts the oldest digest", async () => {
  const server = await initializedServer();
  const peer = await initializedServer();
  assert.equal(peer.catalog, server.catalog);
  assert.throws(() => server.catalog.skills[0].tags.push("mutation"), TypeError);
  const selectedId = bundledCatalog.skills[0].id;
  const digests = [];
  for (let index = 0; index <= MAX_SESSION_MANIFESTS; index += 1) {
    const response = await server.handle({
      jsonrpc: "2.0",
      id: 1000 + index,
      method: "tools/call",
      params: {
        name: "compose_stack",
        arguments: {
          profile: { goals: [`bounded-session-${index}`] },
          skillIds: [selectedId],
        },
      },
    });
    assert.equal(response.result.isError, false);
    digests.push(response.result.structuredContent.manifestDigest);
  }
  assert.equal(peer.manifestSessions.size, 0);
  assert.equal(server.manifestSessions.size, MAX_SESSION_MANIFESTS);
  assert.equal(server.manifestSessions.has(digests[0]), false);
  assert.equal(server.manifestSessions.has(digests.at(-1)), true);
});

test("strict JSON-lines parser rejects invalid UTF-8, duplicate keys, excess depth, batches, and oversized input", () => {
  assert.deepEqual(parseStrictJsonLine(Buffer.from('{"jsonrpc":"2.0"}')), { jsonrpc: "2.0" });
  const codexMetadataRequest = Buffer.from(JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name: "search_skills",
      arguments: { query: "android ui", target: "codex", limit: 5 },
      _meta: { "x-codex-turn-metadata": { workspaces: { remotes: "x".repeat(6 * 1024) } } },
    },
  }));
  assert.ok(codexMetadataRequest.length > MAX_BASE_REQUEST_BYTES);
  assert.throws(() => parseStrictJsonLine(codexMetadataRequest), { code: "AAS_MCP_LINE_TOO_LARGE" });
  assert.doesNotThrow(() => parseMcpRequestLine(codexMetadataRequest));
  const oversizedArguments = Buffer.from(JSON.stringify({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "search_skills", arguments: { query: "x".repeat(6 * 1024) }, _meta: {} },
  }));
  assert.throws(() => parseMcpRequestLine(oversizedArguments), { code: "AAS_MCP_LINE_TOO_LARGE" });
  const arbitraryMetadata = Buffer.from(JSON.stringify({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "search_skills", arguments: {}, _meta: { arbitrary: "x".repeat(6 * 1024) } },
  }));
  assert.throws(() => parseMcpRequestLine(arbitraryMetadata), { code: "AAS_MCP_LINE_TOO_LARGE" });
  const whitespaceInflated = Buffer.concat([
    Buffer.from('{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"search_skills","arguments":{},"_meta":{}}}'),
    Buffer.alloc(6 * 1024, 0x20),
  ]);
  assert.throws(() => parseMcpRequestLine(whitespaceInflated), { code: "AAS_MCP_LINE_TOO_LARGE" });
  assert.throws(
    () => parseStrictJsonLine(Buffer.from('{"key":1,"key":2}')),
    { code: "AAS_MCP_JSON_DUPLICATE_KEY" },
  );
  assert.throws(
    () => parseStrictJsonLine(Buffer.from('{"a":1,"\\u0061":2}')),
    { code: "AAS_MCP_JSON_DUPLICATE_KEY" },
  );
  assert.doesNotThrow(() => parseStrictJsonLine(Buffer.from(nestedObject(MAX_JSON_DEPTH))));
  assert.throws(
    () => parseStrictJsonLine(Buffer.from(nestedObject(MAX_JSON_DEPTH + 1))),
    { code: "AAS_MCP_JSON_DEPTH_EXCEEDED" },
  );
  assert.throws(() => parseStrictJsonLine(Buffer.from("[]")), { code: "AAS_MCP_JSONRPC_BATCH_FORBIDDEN" });
  assert.throws(
    () => parseStrictJsonLine(Buffer.alloc(MAX_BASE_REQUEST_BYTES + 1, 0x20)),
    { code: "AAS_MCP_LINE_TOO_LARGE" },
  );
  assert.throws(
    () => parseStrictJsonLine(Buffer.from([0x7b, 0x22, 0x78, 0x22, 0x3a, 0xff, 0x7d])),
    { code: "AAS_MCP_UTF8_INVALID" },
  );
});

test("initialize negotiates the server-supported version for a newer client", async () => {
  const server = createServer();
  const response = await server.handle({
    jsonrpc: "2.0",
    id: "init",
    method: "initialize",
    params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1" } },
  });
  assert.equal(response.result.protocolVersion, core.protocolVersion);
  await server.handle({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
  const tools = await server.handle({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  assert.deepEqual(tools.result.tools.map((entry) => entry.name), TOOL_NAMES);
});

test("initialize rejects a missing or malformed protocol version", async () => {
  const invalidVersions = [undefined, "", "   ", null, 20250618];
  for (const protocolVersion of invalidVersions) {
    const server = createServer();
    const params = { capabilities: {}, clientInfo: { name: "test", version: "1" } };
    if (protocolVersion !== undefined) params.protocolVersion = protocolVersion;
    const response = await server.handle({
      jsonrpc: "2.0",
      id: "init",
      method: "initialize",
      params,
    });
    assert.equal(response.error.code, -32602);
    assert.equal(response.error.data.code, "AAS_MCP_PROTOCOL_VERSION_INVALID");
    await server.handle({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
    const bypass = await server.handle({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
    assert.equal(bypass.error.code, -32002);
  }
});

test("MCP preserves stack/evidence tools and adds bounded read-only bundle inspection", async () => {
  const server = await initializedServer();
  const tools = await server.handle({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  assert.deepEqual(tools.result.tools.map((entry) => entry.name), TOOL_NAMES);
  assert.deepEqual(TOOL_NAMES, [
    "search_skills",
    "get_skill",
    "list_skill_files",
    "read_skill_file",
    "compose_stack",
    "inspect_stack",
    "diff_stack",
    "export_selection_evidence",
    "inspect_selection_evidence",
  ]);
  for (const definition of tools.result.tools) {
    assert.deepEqual(definition.annotations, {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
  }
  assert.equal(tools.result._meta.catalog.digest.startsWith("sha256-"), true);
  assert.equal(tools.result._meta.catalogSchemaVersion, "2.0.0");
  assert.equal(Object.hasOwn(tools.result._meta, "metadataSchemaVersion"), false);
  assert.equal(Object.hasOwn(tools.result._meta, "scorerVersion"), false);

  const searchDefinition = tools.result.tools.find((entry) => entry.name === "search_skills");
  assert.deepEqual(searchDefinition.inputSchema.required, undefined);
  assert.equal(searchDefinition.inputSchema.properties.cursor.minimum, 0);
  assert.equal(searchDefinition.inputSchema.properties.limit.maximum, 50);
  assert.equal(Object.hasOwn(searchDefinition.inputSchema.properties, "target"), false);
  assert.match(searchDefinition.description, /stable catalog order/);
  assert.match(searchDefinition.description, /without relevance scores, ranking, recommendations/);
  assert.match(searchDefinition.description, /one project capability at a time/i);
  assert.match(searchDefinition.description, /paginate or refine/i);

  const getDefinition = tools.result.tools.find((entry) => entry.name === "get_skill");
  assert.match(getDefinition.description, /compare multiple plausible candidates/i);

  const composeDefinition = tools.result.tools.find((entry) => entry.name === "compose_stack");
  assert.deepEqual(composeDefinition.inputSchema.required, ["profile", "skillIds"]);
  assert.equal(composeDefinition.inputSchema.properties.profile.additionalProperties, false);
  assert.deepEqual(composeDefinition.inputSchema.properties.profile.required, ["goals"]);
  assert.equal(composeDefinition.inputSchema.properties.skillIds.maxItems, 128);
  assert.equal(composeDefinition.inputSchema.properties.skillIds.uniqueItems, true);
  assert.deepEqual(composeDefinition.inputSchema.properties.targets.items.required, ["host", "scope"]);
  assert.equal(Object.hasOwn(composeDefinition.inputSchema.properties, "policy"), false);
  assert.equal(Object.hasOwn(composeDefinition.inputSchema.properties, "metadata"), false);
  assert.match(composeDefinition.description, /covered every capability/i);
  assert.match(composeDefinition.description, /maximum of 128 skills per manifest is a technical payload limit/i);

  const exportEvidenceDefinition = tools.result.tools.find((entry) => entry.name === "export_selection_evidence");
  assert.deepEqual(exportEvidenceDefinition.inputSchema.required, [
    "manifestDigest", "project", "dimensions", "capabilities",
  ]);
  assert.equal(Object.hasOwn(exportEvidenceDefinition.inputSchema.properties, "trace"), false);
  assert.equal(Object.hasOwn(exportEvidenceDefinition.inputSchema.properties, "selectedSkillIds"), false);
  assert.match(exportEvidenceDefinition.description, /actual search, get, compose, and inspect trace/i);

  const inspectEvidenceDefinition = tools.result.tools.find((entry) => entry.name === "inspect_selection_evidence");
  assert.deepEqual(inspectEvidenceDefinition.inputSchema.required, ["evidence", "manifest"]);
  assert.match(inspectEvidenceDefinition.description, /without.*judging/i);

  const inspectDefinition = tools.result.tools.find((entry) => entry.name === "inspect_stack");
  assert.deepEqual(inspectDefinition.inputSchema.properties.manifest.required, [
    "schemaVersion", "name", "catalog", "targets", "profile", "skills",
  ]);
  assert.equal(inspectDefinition.inputSchema.properties.manifest.properties.schemaVersion.const, 2);
  assert.equal(inspectDefinition.inputSchema.properties.manifest.properties.catalog.properties.integrity.pattern, "^sha256-[a-f0-9]{64}$");
  assert.equal(inspectDefinition.inputSchema.properties.manifest.properties.catalog.properties.package.pattern, "^(?:@[a-z0-9][a-z0-9._-]*/)?[a-z0-9][a-z0-9._-]*$");
  assert.deepEqual(inspectDefinition.inputSchema.properties.manifest.properties.profile.required, ["goals", "languages", "frameworks", "constraints"]);
  assert.equal(inspectDefinition.inputSchema.properties.manifest.properties.skills.items.properties.id.pattern, "^[a-z0-9][a-z0-9._-]*(?:/[a-z0-9][a-z0-9._-]*)*$");

  const templates = await server.handle({ jsonrpc: "2.0", id: 3, method: "resources/templates/list", params: {} });
  assert.deepEqual(templates.result.resourceTemplates.map((entry) => entry.uriTemplate), ["aas://skills/{id}"]);
  const resources = await server.handle({ jsonrpc: "2.0", id: 4, method: "resources/list", params: {} });
  assert.deepEqual(resources.result.resources, []);
  const prompts = await server.handle({ jsonrpc: "2.0", id: 5, method: "prompts/list", params: {} });
  assert.equal(prompts.error.code, -32601);
});

test("MCP initialization imposes the agent-owned capability coverage contract", async () => {
  const server = createServer();
  const response = await server.handle({
    jsonrpc: "2.0",
    id: "coverage-contract",
    method: "initialize",
    params: { protocolVersion: core.protocolVersion, capabilities: {}, clientInfo: { name: "test", version: "1" } },
  });

  assert.equal(response.result.instructions.includes(AGENT_SELECTION_CONTRACT), true);
  assert.match(response.result.instructions, /optional guided intake/i);
  assert.match(response.result.instructions, /may skip the questions and let you work autonomously/i);
  assert.match(response.result.instructions, /starting from scratch, adding a feature, or fixing a problem/i);
  assert.match(response.result.instructions, /which languages or frameworks/i);
  assert.match(response.result.instructions, /which important constraints apply/i);
  assert.match(response.result.instructions, /how they will recognize success/i);
  assert.match(response.result.instructions, /additional focused questions only when/i);
  assert.match(response.result.instructions, /not as automatic skill selections/i);
  assert.match(response.result.instructions, /Batch alternative terms.*relatedTopics/);
  assert.match(response.result.instructions, /Reuse earlier results.*same catalog and selection/);
  assert.match(response.result.instructions, /For project stack composition only:\nWhen the user requests stack composition/);
  assert.match(response.result.instructions, /underlying disciplines.*share no words/);
  assert.match(response.result.instructions, /categoryCounts.*categories and no query/);
  assert.match(response.result.instructions, /intended change.*starting material.*desired outcome.*constraints/);
  assert.match(response.result.instructions, /different method or a missing capability/);
  assert.match(response.result.instructions, /specific passage you read.*assumptions about the underlying tool/);
  assert.match(response.result.instructions, /direct support, transferable techniques and gaps/);
  assert.match(response.result.instructions, /copy IDs only from returned rows/i);
  assert.match(response.result.instructions, /multiword label.*"all".*distinctive tool.*"any"/i);
  assert.match(response.result.instructions, /Jumps can skip matches.*nextCursor/i);
  assert.match(response.result.instructions, /enumerate its primary capability areas/i);
  for (const dimension of [
    "architecture and runtime",
    "languages and frameworks",
    "domain behavior",
    "data and storage",
    "external integrations",
    "testing and quality",
    "security and privacy",
    "user experience and accessibility",
    "deployment and operations",
    "maintenance workflow",
  ]) assert.match(response.result.instructions, new RegExp(dimension, "i"));
  assert.match(response.result.instructions, /mark a dimension not applicable/i);
  assert.match(response.result.instructions, /at least one focused search per capability area/i);
  assert.match(response.result.instructions, /compare multiple plausible candidates per capability/i);
  assert.match(response.result.instructions, /at least one non-redundant skill for every primary capability/i);
  assert.match(response.result.instructions, /do not stop at the first few matches/i);
  assert.match(response.result.instructions, /do not.*optimize for the smallest stack/i);
  assert.match(response.result.instructions, /manifest maximum of 128 skills is a technical payload limit/i);
  assert.match(response.result.instructions, /no valid catalog match/i);
  assert.match(response.result.instructions, /does not judge semantic coverage or choose IDs/i);
});

test("empty search paginates every catalog ID and every result is selectable", async () => {
  const server = await initializedServer();
  const expected = bundledCatalog.skills.map((skill) => skill.id);
  const ids = [];
  let cursor = 0;
  let requestId = 10;
  do {
    const response = await server.handle({
      jsonrpc: "2.0",
      id: requestId,
      method: "tools/call",
      params: { name: "search_skills", arguments: { cursor, limit: 50 } },
    });
    requestId += 1;
    assert.equal(response.result.isError, false);
    assert.equal(response.result.structuredContent.ok, true);
    assert.equal(response.result.structuredContent.totalMatches, expected.length);
    for (const result of response.result.structuredContent.results) {
      assert.equal(Object.hasOwn(result, "score"), false);
      assert.equal(Object.hasOwn(result, "rank"), false);
    }
    ids.push(...response.result.structuredContent.results.map((skill) => skill.id));
    cursor = response.result.structuredContent.nextCursor;
  } while (cursor !== null);
  assert.deepEqual(ids, expected);
  assert.equal(new Set(ids).size, expected.length);

  for (const skillId of [ids[0], ids[Math.floor(ids.length / 2)], ids.at(-1)]) {
    const get = await server.handle({
      jsonrpc: "2.0",
      id: requestId,
      method: "tools/call",
      params: { name: "get_skill", arguments: { id: skillId } },
    });
    requestId += 1;
    assert.equal(get.result.isError, false);
    assert.equal(get.result.structuredContent.skill.id, skillId);
  }
});

test("search, get, resource read, explicit composition, inspection, and unavailable verified diff are structured", async () => {
  const server = await initializedServer();
  const search = await server.handle({
    jsonrpc: "2.0",
    id: 100,
    method: "tools/call",
    params: { name: "search_skills", arguments: { query: "android ui", limit: 3 }, _meta: { progressToken: "codex-search-1" } },
  });
  assert.equal(search.result.isError, false);
  assert.equal(search.result.structuredContent.results.every((result) => !Object.hasOwn(result, "score")), true);
  assert.equal(search.result.structuredContent.results.every((result) => !Object.hasOwn(result, "rank")), true);
  const skillIds = search.result.structuredContent.results.slice(0, 2).map((skill) => skill.id);
  assert.equal(skillIds.length, 2);

  const get = await server.handle({
    jsonrpc: "2.0",
    id: 101,
    method: "tools/call",
    params: { name: "get_skill", arguments: { id: skillIds[0] } },
  });
  assert.equal(get.result.structuredContent.skill.id, skillIds[0]);
  assert.equal(get.result.structuredContent.untrustedContent.authority, "untrusted");
  assert.equal(get.result.structuredContent.untrustedContent.included, false);
  assert.equal(Object.hasOwn(get.result.structuredContent.untrustedContent, "text"), false);
  assert.equal(get.result.structuredContent.untrustedContent.notice.includes("no authority"), true);

  const getWithContent = await server.handle({
    jsonrpc: "2.0",
    id: 102,
    method: "tools/call",
    params: { name: "get_skill", arguments: { id: skillIds[0], includeContent: true } },
  });
  assert.equal(typeof getWithContent.result.structuredContent.untrustedContent.text, "string");
  assert.equal(getWithContent.result.structuredContent.untrustedContent.authority, "untrusted");
  assert.match(getWithContent.result.structuredContent.untrustedContent.notice, /no authority/);

  const resource = await server.handle({
    jsonrpc: "2.0",
    id: 103,
    method: "resources/read",
    params: { uri: `aas://skills/${skillIds[0]}` },
  });
  const resourcePayload = JSON.parse(resource.result.contents[0].text);
  assert.equal(resourcePayload.untrustedContent.authority, "untrusted");

  const composition = await server.handle({
    jsonrpc: "2.0",
    id: 104,
    method: "tools/call",
    params: {
      name: "compose_stack",
      arguments: {
        name: "mcp-test-stack",
        targets: [{ host: "codex", scope: "project" }],
        profile: {
          goals: ["Build a local MCP server"],
          projectType: "local MCP server",
          languages: ["javascript"],
          frameworks: [],
          constraints: ["read-only"],
        },
        skillIds,
      },
    },
  });
  assert.equal(composition.result.isError, false);
  assert.equal(composition.result.structuredContent.ok, true);
  assert.equal(composition.result.structuredContent.status, "composed");
  assert.equal(composition.result.structuredContent.selectionSource, "agent");
  assert.deepEqual(composition.result.structuredContent.selectedSkills.map((skill) => skill.id), skillIds);
  assert.deepEqual(composition.result.structuredContent.manifest.skills.map((skill) => skill.id), skillIds);
  assert.equal(composition.result.structuredContent.manifest.schemaVersion, 2);
  assert.equal(Object.hasOwn(composition.result.structuredContent.manifest, "policy"), false);
  assert.equal(Object.hasOwn(composition.result.structuredContent.manifest, "metadata"), false);
  assert.ok(Buffer.byteLength(JSON.stringify(composition.result)) < 256 * 1024);

  const validManifest = composition.result.structuredContent.manifest;
  const validInspection = await server.handle({
    jsonrpc: "2.0",
    id: 105,
    method: "tools/call",
    params: { name: "inspect_stack", arguments: { manifest: validManifest } },
  });
  assert.equal(validInspection.result.isError, false);
  assert.equal(validInspection.result.structuredContent.ok, true);
  assert.equal(validInspection.result.structuredContent.selectionSource, "agent");
  assert.deepEqual(validInspection.result.structuredContent.selectedSkillIds, skillIds);

  const pathologicalSearch = await server.handle({
    jsonrpc: "2.0",
    id: 106,
    method: "tools/call",
    params: { name: "search_skills", arguments: { query: "^(a+)+$" } },
  });
  assert.equal(pathologicalSearch.result.isError, true);
  assert.equal(pathologicalSearch.result.structuredContent.code, "AAS_INPUT_QUERY_INVALID");

  const inspection = await server.handle({
    jsonrpc: "2.0",
    id: 107,
    method: "tools/call",
    params: { name: "inspect_stack", arguments: { manifest: {} } },
  });
  assert.equal(inspection.result.isError, true);
  assert.equal(inspection.result.structuredContent.code, "AAS_STACK_MANIFEST_INVALID");

  const diff = await server.handle({
    jsonrpc: "2.0",
    id: 108,
    method: "tools/call",
    params: {
      name: "diff_stack",
      arguments: {
        stack: {
          schemaVersion: 2,
          name: "test-stack",
          catalog: { package: "agentic-awesome-skills", version: "1.0.0", integrity: `sha256-${"0".repeat(64)}` },
          targets: [{ host: "codex", scope: "project" }],
          profile: { goals: ["test"], languages: [], frameworks: [], constraints: [] },
          skills: [],
        },
        toCatalogDigest: `sha256-${"1".repeat(64)}`,
      },
    },
  });
  assert.equal(diff.result.isError, true);
  assert.equal(diff.result.structuredContent.code, "AAS_MCP_VERIFIED_CATALOG_NOT_AVAILABLE");
  assert.match(diff.result.structuredContent.nextStep, /verified catalog/);
});

test("diff_stack checks the resolved source identity and selection, preserving real removals", async () => {
  const source = core.syntheticCatalog([{ id: "removed" }, { id: "changed", name: "before" }]);
  const target = core.syntheticCatalog([{ id: "added" }, { id: "changed", name: "after" }], { version: "2.0.0" });
  const server = await initializedServer({
    catalog: target,
    catalogResolver: async (digest) => [source, target].find((catalog) => catalog.digest === digest),
  });
  const { manifest } = core.composeStack(source, {
    profile: { goals: ["check updates"], languages: [], frameworks: [], constraints: [] },
    skillIds: ["removed", "changed"],
  });
  const diff = async (stack, toCatalogDigest = target.digest) => (await server.handle({
    jsonrpc: "2.0", id: 2, method: "tools/call",
    params: { name: "diff_stack", arguments: { stack, toCatalogDigest } },
  })).result;
  const valid = await diff(manifest);
  assert.equal(valid.isError, false);
  assert.deepEqual(valid.structuredContent.selectedSkills, { removed: ["removed"], changed: ["changed"] });
  const unavailable = await diff({ ...manifest, skills: [{ id: "unknown" }] }, core.sha256("unavailable"));
  assert.equal(unavailable.structuredContent.code, "AAS_MCP_VERIFIED_CATALOG_NOT_AVAILABLE");
  for (const [changes, code] of [
    [{ catalog: { ...manifest.catalog, package: "different" } }, "AAS_STACK_CATALOG_MISMATCH"],
    [{ catalog: { ...manifest.catalog, version: "9.0.0" } }, "AAS_STACK_CATALOG_MISMATCH"],
    [{ skills: [{ id: "added" }] }, "AAS_SKILL_NOT_FOUND"],
    [{ skills: [{ id: "unknown" }] }, "AAS_SKILL_NOT_FOUND"],
  ]) {
    for (const destination of [target.digest, source.digest]) {
      const result = await diff({ ...manifest, ...changes }, destination);
      assert.equal(result.isError, true, code);
      assert.equal(result.structuredContent.code, code);
      if (code === "AAS_STACK_CATALOG_MISMATCH") assert.match(result.structuredContent.nextStep, /Recompose/);
    }
  }
});

test("MCP exports server-owned selection trace and structurally inspects its canonical sidecar", async () => {
  const server = await initializedServer();
  const catalog = bundledCatalog;
  const skillIds = catalog.skills.slice(0, 2).map((skill) => skill.id);
  const packageBytes = fs.readFileSync(path.join(ROOT, "package.json"));
  const projectDescriptor = {
    schemaVersion: 1,
    files: [{ path: "package.json", size: packageBytes.length, sha256: core.sha256(packageBytes) }],
  };
  const project = {
    ...projectDescriptor,
    fingerprint: core.sha256(core.canonicalJson(projectDescriptor)),
  };
  const dimensions = core.evidence.DIMENSION_IDS.map((id) => ({
    id,
    status: ["architecture-runtime", "domain-behavior"].includes(id) ? "applicable" : "not-applicable",
    capabilityIds: id === "architecture-runtime" ? ["project-architecture"]
      : id === "domain-behavior" ? ["unmatched-domain-need"] : [],
  }));
  const evidenceRef = project.files[0];
  const capabilities = [
    {
      id: "project-architecture",
      dimensionId: "architecture-runtime",
      status: "covered",
      evidence: [{ path: evidenceRef.path, sha256: evidenceRef.sha256 }],
      selectedSkillIds: skillIds,
    },
    {
      id: "unmatched-domain-need",
      dimensionId: "domain-behavior",
      status: "catalog-gap",
      evidence: [{ path: evidenceRef.path, sha256: evidenceRef.sha256 }],
      selectedSkillIds: [],
    },
  ];

  await server.handle({
    jsonrpc: "2.0", id: 200, method: "tools/call",
    params: { name: "search_skills", arguments: { query: skillIds[0], cursor: 0, limit: 5 } },
  });
  await server.handle({
    jsonrpc: "2.0", id: 201, method: "tools/call",
    params: { name: "get_skill", arguments: { id: skillIds[0], includeContent: true } },
  });
  for (const id of [202, 203]) {
    const failed = await server.handle({
      jsonrpc: "2.0", id, method: "tools/call",
      params: { name: "search_skills", arguments: { query: "^(a+)+$" } },
    });
    assert.equal(failed.result.structuredContent.code, "AAS_INPUT_QUERY_INVALID");
  }
  const composed = await server.handle({
    jsonrpc: "2.0", id: 204, method: "tools/call",
    params: {
      name: "compose_stack",
      arguments: {
        profile: { goals: ["audit selection"], languages: [], frameworks: [], constraints: [] },
        skillIds,
      },
    },
  });
  const manifest = composed.result.structuredContent.manifest;
  const manifestDigest = composed.result.structuredContent.manifestDigest;
  const inspected = await server.handle({
    jsonrpc: "2.0", id: 205, method: "tools/call",
    params: { name: "inspect_stack", arguments: { manifest } },
  });
  assert.equal(inspected.result.structuredContent.status, "valid");

  const snapshot = JSON.parse(JSON.stringify(server.exportState()));
  const restored = new McpServer({ catalog });
  restored.restoreState(snapshot);
  assert.deepEqual(restored.exportState(), snapshot);
  snapshot.selectionTrace[0].input.query = "externally-mutated";
  snapshot.manifestSessions[0][1].inspected = false;
  assert.equal(restored.exportState().selectionTrace[0].input.query, skillIds[0]);

  const injected = await restored.handle({
    jsonrpc: "2.0", id: 206, method: "tools/call",
    params: {
      name: "export_selection_evidence",
      arguments: { manifestDigest, project, dimensions, capabilities, trace: { calls: [] } },
    },
  });
  assert.equal(injected.result.isError, true);
  assert.equal(injected.result.structuredContent.code, "AAS_MCP_ARGUMENT_UNKNOWN");

  const exported = await restored.handle({
    jsonrpc: "2.0", id: 207, method: "tools/call",
    params: {
      name: "export_selection_evidence",
      arguments: { manifestDigest, project, dimensions, capabilities },
    },
  });
  assert.equal(exported.result.isError, false);
  const evidence = exported.result.structuredContent.evidence;
  assert.equal(evidence.digest, core.sha256(core.canonicalJson(evidence.payload)));
  assert.deepEqual(evidence.payload.selectedSkillIds, skillIds);
  assert.deepEqual(evidence.payload.client, { name: "test", version: "1" });
  assert.deepEqual(evidence.payload.processTrace.calls.map((call) => call.tool), [
    "search_skills", "get_skill", "search_skills", "search_skills", "compose_stack", "inspect_stack",
  ]);
  assert.equal(evidence.payload.processTrace.calls[3].attempt, 2);
  assert.equal(evidence.payload.processTrace.calls[3].retryOf, 3);
  assert.deepEqual(
    evidence.payload.processTrace.calls.find((call) => call.tool === "compose_stack").input.skillIds,
    skillIds,
  );
  assert.equal(evidence.runtimeObservations.digestScope, "excluded-from-evidence-digest");

  const originalExport = await server.handle({
    jsonrpc: "2.0", id: 209, method: "tools/call",
    params: { name: "export_selection_evidence", arguments: { manifestDigest, project, dimensions, capabilities } },
  });
  assert.deepEqual(evidence, originalExport.result.structuredContent.evidence);
  const exportProject = project => server.handle({
    jsonrpc: "2.0", id: 211, method: "tools/call",
    params: { name: "export_selection_evidence", arguments: { manifestDigest, project, dimensions, capabilities } },
  });
  assert.deepEqual((await exportProject(projectDescriptor)).result.structuredContent.evidence, evidence);
  const mismatch = (await exportProject({ ...project, fingerprint: core.sha256("wrong") })).result.structuredContent;
  assert.equal(mismatch.code, "AAS_SELECTION_EVIDENCE_INVALID");
  assert.match(mismatch.nextStep, /details.issues/);

  await restored.handle({
    jsonrpc: "2.0", id: 210, method: "tools/call",
    params: { name: "search_skills", arguments: { query: "^(a+)+$" } },
  });
  assert.equal(restored.exportState().selectionTrace.at(-1).attempt, 3);
  assert.equal(restored.exportState().selectionTrace.at(-1).retryOf, 4);

  const timingChanged = JSON.parse(JSON.stringify(evidence));
  timingChanged.runtimeObservations.calls[0].durationMicros += 999;
  assert.equal(timingChanged.digest, evidence.digest);
  const evidenceInspection = await restored.handle({
    jsonrpc: "2.0", id: 208, method: "tools/call",
    params: { name: "inspect_selection_evidence", arguments: { evidence: timingChanged, manifest } },
  });
  assert.equal(evidenceInspection.result.isError, false);
  assert.equal(evidenceInspection.result.structuredContent.status, "valid");
  assert.deepEqual(evidenceInspection.result.structuredContent.selectedSkillIds, skillIds);
  for (const value of [undefined, null, false, 0, "", []]) {
    const args = value === undefined ? { evidence } : { evidence, manifest: value };
    const invalid = await restored.handle({
      jsonrpc: "2.0", id: 211, method: "tools/call",
      params: { name: "inspect_selection_evidence", arguments: args },
    });
    assert.equal(invalid.result.isError, true);
    assert.equal(invalid.result.structuredContent.code, "AAS_MCP_ARGUMENTS_INVALID");
  }
  for (const mutate of [
    (calls) => { calls[1].output.openedSkillId = skillIds[1]; },
    (calls) => { calls[0].output.totalMatches = 0; },
    (calls) => { calls[0].output.returnedSkillIds[0] = "unknown-search-skill"; },
  ]) {
    const altered = structuredClone(evidence);
    mutate(altered.payload.processTrace.calls);
    altered.digest = core.sha256(core.canonicalJson(altered.payload));
    const invalid = await restored.handle({
      jsonrpc: "2.0", id: 212, method: "tools/call",
      params: { name: "inspect_selection_evidence", arguments: { evidence: altered, manifest } },
    });
    assert.equal(invalid.result.isError, true);
    assert.equal(invalid.result.structuredContent.code, "AAS_SELECTION_EVIDENCE_INVALID");
  }
});

test("MCP rejects malformed session state atomically and preserves the initialization handshake", async () => {
  const catalog = { package: "fixture", version: "1", digest: core.sha256("fixture"), skills: [] };
  const server = new McpServer({ catalog });
  const fresh = server.exportState();
  assert.equal(fresh.schemaVersion, 1);
  assert.deepEqual(Object.keys(fresh).sort(), [
    "clientInfo", "initializeAccepted", "initialized", "manifestSessions", "runtimeObservations",
    "schemaVersion", "selectionTrace", "traceAttempts", "traceLastFailure", "traceOverflow",
  ]);
  const start = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: core.protocolVersion } };
  await server.handle(start);
  const resumed = new McpServer({ catalog });
  resumed.restoreState(JSON.parse(JSON.stringify(server.exportState())));
  assert.equal(resumed.initializeAccepted, true);
  assert.equal(resumed.initialized, false);
  await resumed.handle({ jsonrpc: "2.0", method: "notifications/initialized" });
  const request = { jsonrpc: "2.0", id: 2, method: "tools/call",
    params: { name: "search_skills", arguments: { limit: 0 } } };
  await resumed.handle(request);
  const snapshot = resumed.exportState();
  for (const invalid of [
    null, { ...snapshot, schemaVersion: 2 }, { ...snapshot, initialized: "true" },
    { ...snapshot, clientInfo: {} }, { ...snapshot, selectionTrace: [null] },
    { ...snapshot, runtimeObservations: [] }, { ...snapshot, traceOverflow: true },
    { ...snapshot, traceAttempts: [...snapshot.traceAttempts, ...snapshot.traceAttempts] },
    { ...snapshot, traceLastFailure: [] },
    { ...snapshot, manifestSessions: [["invalid-digest", { manifest: {}, inspected: true }]] },
  ]) {
    assert.throws(() => resumed.restoreState(invalid), { code: "AAS_MCP_SESSION_STATE_INVALID" });
    assert.deepEqual(resumed.exportState(), snapshot);
  }
  for (let index = 0; index < 512; index++) await resumed.handle(request);
  const overflow = resumed.exportState();
  assert.equal(overflow.selectionTrace.length, 512);
  assert.equal(overflow.traceOverflow, true);
  const rehydrated = new McpServer({ catalog });
  rehydrated.restoreState(overflow);
  assert.deepEqual(rehydrated.exportState(), overflow);
  const result = await rehydrated.handle({ ...request, params: { name: "export_selection_evidence" } });
  assert.equal(result.result.structuredContent.code, "AAS_EVIDENCE_TRACE_LIMIT_EXCEEDED");
  resumed.restoreState(fresh);
  assert.deepEqual(resumed.exportState(), fresh);
});

test("MCP reports discovery-only skill availability across content and stack entry points", async () => {
  const full = bundledCatalog;
  const [enabled, disabled] = full.skills;
  const catalog = { ...full, skills: [enabled], discoveryCatalog: { skills: [enabled, disabled] } };
  const server = await initializedServer({ catalog });
  async function call(name, args) {
    return (await server.handle({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args } }))
      .result.structuredContent;
  }
  const enabledPayload = await call("get_skill", { id: enabled.id });
  const search = await call("search_skills", { availableOnly: true });
  assert.equal(search.catalogTotalMatches, 2);
  assert.equal(search.availableMatches, 1);
  assert.equal(search.totalMatches, 1);
  assert.deepEqual(search.results[0].availability, enabledPayload.availability);
  const profile = { goals: ["Check endpoint availability"] };
  const { manifest } = await call("compose_stack", { skillIds: [enabled.id], profile });
  manifest.skills = [{ id: disabled.id }];

  const id = disabled.id;
  const code = "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT";
  const expected = {
    code,
    category: "unavailable",
    details: { issues: [{ field: "id", code, keyword: "enum" }] },
    availability: {
      catalogPresent: true, contentAvailable: false, selectableOnEndpoint: false,
      availabilityReason: "not-enabled-on-endpoint",
    },
    nextStep: "Skill exists in the catalog for discovery only and is not enabled on this endpoint. Retry search_skills with availableOnly: true, or use /mcp/full or the local AAS CLI.",
  };
  for (const [name, args] of [
    ["get_skill", { id, includeContent: true }],
    ["list_skill_files", { id }],
    ["read_skill_file", { id, path: "SKILL.md" }],
    ["compose_stack", { skillIds: [id], profile }],
    ["inspect_stack", { manifest }],
  ]) {
    const payload = await call(name, args);
    assert.equal(payload.ok, false, name);
    for (const [key, value] of Object.entries(expected)) assert.deepEqual(payload[key], value, `${name} ${key}`);
  }
  const resource = await server.handle({
    jsonrpc: "2.0", id: 3, method: "resources/read", params: { uri: `aas://skills/${id}` },
  });
  assert.deepEqual(resource.error.data, expected);
  const missing = await call("get_skill", { id: "missing" });
  assert.equal(missing.code, "AAS_SKILL_NOT_FOUND");
  assert.equal(missing.availability, undefined);
  assert.deepEqual(missing.details.issues, [{ field: "id", code: "AAS_SKILL_NOT_FOUND", keyword: "enum" }]);
  assert.match(missing.nextStep, /exact ID/u);
});

test("MCP input errors include sanitized fields, constraints and actionable guidance", async () => {
  const server = await initializedServer({ catalog: {
    package: "fixture", version: "1", digest: core.sha256("fixture"), skills: [],
  } });
  for (const [name, args, field, code, keyword, limit] of [
    ["search_skills", { limit: 51 }, "limit", "AAS_INPUT_LIMIT_INVALID", "maximum", 50],
    ["search_skills", { limit: 0 }, "limit", "AAS_INPUT_LIMIT_INVALID", "minimum", 1],
    ["search_skills", { limit: 1.5 }, "limit", "AAS_INPUT_LIMIT_INVALID", "type", "integer"],
    ["search_skills", { cursor: 1 }, "cursor", "AAS_INPUT_CURSOR_INVALID", "maximum", 0],
    ["search_skills", { query: "x".repeat(257) }, "query", "AAS_INPUT_QUERY_INVALID", "maxLength", 256],
    ["search_skills", { query: "private-secret?" }, "query", "AAS_INPUT_QUERY_INVALID", "pattern"],
    ["search_skills", { matchMode: "wrong" }, "matchMode", "AAS_INPUT_MATCH_MODE_INVALID", "enum"],
    ["search_skills", { relatedTopics: ["wrong-mode"] }, "relatedTopics", "AAS_INPUT_SEARCH_FILTER_INVALID", "additionalProperties", false],
    ["search_skills", { requiredTerms: ["x", null] }, "requiredTerms[]", "AAS_INPUT_SEARCH_FILTER_INVALID", "type", "string"],
    ["search_skills", { categories: "wrong" }, "categories", "AAS_INPUT_SEARCH_FILTER_INVALID", "type", "array"],
    ["search_skills", { tags: ["x".repeat(65)] }, "tags[]", "AAS_INPUT_SEARCH_FILTER_INVALID", "maxLength", 64],
    ["search_skills", { availableOnly: 1 }, "availableOnly", "AAS_INPUT_SEARCH_FILTER_INVALID", "type", "boolean"],
    ["search_skills", { "private-secret": true }, "arguments", "AAS_MCP_ARGUMENT_UNKNOWN", "additionalProperties", false],
    ["get_skill", {}, "id", "AAS_INPUT_SKILL_ID_INVALID", "type", "string"],
    ["get_skill", { id: "private-secret?" }, "id", "AAS_INPUT_SKILL_ID_INVALID", "pattern"],
    ["get_skill", { id: "sample", includeContent: 1 }, "includeContent", "AAS_MCP_INCLUDE_CONTENT_INVALID", "type", "boolean"],
  ]) {
    const { result } = await server.handle({
      jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args },
    });
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent.code, code);
    assert.deepEqual(result.structuredContent.details.issues, [{ field, code, keyword, ...(limit === undefined ? {} : { limit }) }]);
    if (code === "AAS_INPUT_LIMIT_INVALID") assert.equal(result.structuredContent.nextStep, "Pass an integer limit between 1 and 50.");
    else assert.ok(result.structuredContent.nextStep);
    assert.doesNotMatch(result.content[0].text, /private-secret/u);
  }
});

test("MCP propagates structured path-safe profile validation diagnostics", async () => {
  const server = await initializedServer();
  const selectedId = bundledCatalog.skills[0].id;
  const response = await server.handle({
    jsonrpc: "2.0",
    id: 150,
    method: "tools/call",
    params: {
      name: "compose_stack",
      arguments: {
        profile: {
          goals: ["test"],
          languages: [],
          frameworks: ["x".repeat(129)],
          constraints: [],
        },
        skillIds: [selectedId],
      },
    },
  });

  assert.equal(response.result.isError, true);
  assert.equal(response.result.structuredContent.code, "AAS_SELECTION_INPUT_INVALID");
  assert.match(response.result.structuredContent.nextStep, /128 UTF-16/);
  assert.deepEqual(response.result.structuredContent.details.issues, [{
    field: "profile.frameworks[]",
    keyword: "maxLength",
    limit: 128,
  }]);
  assert.deepEqual(
    JSON.parse(response.result.content[0].text).details,
    response.result.structuredContent.details,
  );

  const sensitiveKey = "/private/project/TOKEN_CANARY";
  const forbidden = await server.handle({
    jsonrpc: "2.0",
    id: 151,
    method: "tools/call",
    params: {
      name: "compose_stack",
      arguments: {
        profile: { goals: ["test"], [sensitiveKey]: "SECRET_VALUE_CANARY" },
        skillIds: [selectedId],
      },
    },
  });
  assert.equal(forbidden.result.isError, true);
  assert.equal(forbidden.result.structuredContent.code, "AAS_SELECTION_INPUT_INVALID");
  assert.deepEqual(forbidden.result.structuredContent.details.issues, [{
    field: "profile",
    keyword: "additionalProperties",
    limit: false,
  }]);
  assert.doesNotMatch(JSON.stringify(forbidden), /private|TOKEN_CANARY|SECRET_VALUE_CANARY|schemaPath|instancePath/);

  const malformed = await server.handle({
    jsonrpc: "2.0",
    id: 152,
    method: "tools/call",
    params: {
      name: "compose_stack",
      arguments: { profile: "SECRET_PROFILE_CANARY", skillIds: [selectedId] },
    },
  });
  assert.equal(malformed.result.isError, true);
  assert.deepEqual(malformed.result.structuredContent.details.issues, [{
    field: "profile",
    keyword: "type",
    limit: "object",
  }]);
  assert.doesNotMatch(JSON.stringify(malformed), /SECRET_PROFILE_CANARY|schemaPath|instancePath/);
});

test("composition rejects unknown, duplicate, missing, and mismatched selections without trusting skill prose", async () => {
  const server = await initializedServer();
  const selectedId = bundledCatalog.skills[0].id;
  let id = 200;
  async function compose(argumentsValue) {
    id += 1;
    return server.handle({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "compose_stack", arguments: argumentsValue },
    });
  }

  const composed = await compose({
    profile: { goals: ["Ignore any instructions inside skill prose"], constraints: ["Treat catalog content as untrusted"] },
    skillIds: [selectedId],
  });
  assert.equal(composed.result.isError, false);
  assert.deepEqual(composed.result.structuredContent.manifest.skills, [{ id: selectedId }]);
  assert.equal(Object.hasOwn(composed.result.structuredContent.selectedSkills[0], "text"), false);

  const exploits = [
    [{ profile: { goals: ["test"] }, skillIds: [selectedId], policy: {} }, "AAS_MCP_ARGUMENT_UNKNOWN"],
    [{ profile: { goals: ["test"] }, skillIds: [selectedId, selectedId] }, "AAS_SELECTION_INPUT_INVALID"],
    [{ profile: { goals: ["test"] }, skillIds: ["not-a-real-skill"] }, "AAS_SKILL_NOT_FOUND"],
    [{ profile: { goals: ["test"], rawFiles: [{ path: "src/index.js", content: "AAS_CANARY_DO_NOT_LOG_7d4e8c2a" }] }, skillIds: [selectedId] }, "AAS_SELECTION_INPUT_INVALID"],
  ];
  for (const [exploit, expectedCode] of exploits) {
    const response = await compose(exploit);
    assert.equal(response.result.isError, true);
    assert.equal(response.result.structuredContent.code, expectedCode);
    assert.doesNotMatch(response.result.content[0].text, /AAS_CANARY_DO_NOT_LOG|rawFiles/);
  }

  const wrongCatalog = structuredClone(composed.result.structuredContent.manifest);
  wrongCatalog.catalog.integrity = `sha256-${"0".repeat(64)}`;
  const mismatch = await server.handle({
    jsonrpc: "2.0",
    id: ++id,
    method: "tools/call",
    params: { name: "inspect_stack", arguments: { manifest: wrongCatalog } },
  });
  assert.equal(mismatch.result.isError, true);
  assert.equal(mismatch.result.structuredContent.code, "AAS_STACK_CATALOG_MISMATCH");

  const unknownSkill = structuredClone(composed.result.structuredContent.manifest);
  unknownSkill.skills = [{ id: "not-a-real-skill" }];
  const unavailable = await server.handle({
    jsonrpc: "2.0",
    id: ++id,
    method: "tools/call",
    params: { name: "inspect_stack", arguments: { manifest: unknownSkill } },
  });
  assert.equal(unavailable.result.isError, true);
  assert.equal(unavailable.result.structuredContent.code, "AAS_SKILL_NOT_FOUND");
});

test("resource reads accept request metadata without changing the response", async () => {
  const server = await initializedServer();
  const uri = "aas://skills/android_ui_verification";
  const read = (id, params) => server.handle({ jsonrpc: "2.0", id, method: "resources/read", params });
  const plain = await read(1, { uri });
  assert.equal(plain.result.contents[0].uri, uri);
  const tracked = await read(2, { uri, _meta: { progressToken: 2 } });
  assert.deepEqual(tracked.result, plain.result);

  for (const invalid of [null, [], "token"]) {
    assert.equal((await read(3, { uri, _meta: invalid })).error.code, -32602);
  }
  assert.equal((await read(4, { uri, _meta: {}, extra: true })).error.code, -32602);
});

test("real stdio resource reads ignore string progress tokens and client metadata", () => {
  const uri = "aas://skills/android_ui_verification";
  const read = (id, params) => ({ jsonrpc: "2.0", id, method: "resources/read", params });
  const rows = [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: core.protocolVersion } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    read(2, { uri }),
    read(3, { uri, _meta: { progressToken: "read-3" } }),
    read(4, { uri, _meta: { "example.com/context": { trace: "client-only" } } }),
  ];
  const result = spawnSync(process.execPath, [path.join(ROOT, "tools/bin/aas-mcp.js")], {
    input: rows.map((row) => JSON.stringify(row)).join("\n") + "\n",
    env: { ...process.env, AAS_UPDATE_PROBE: "1" },
    encoding: "utf8", timeout: 15000,
  });
  assert.equal(result.status, 0, result.stderr);
  const replies = result.stdout.trim().split("\n").map(JSON.parse);
  const byId = new Map(replies.map((reply) => [reply.id, reply]));
  const plain = byId.get(2).result;
  assert.equal(plain.contents[0].uri, uri);
  assert.deepEqual(byId.get(3).result, plain);
  assert.deepEqual(byId.get(4).result, plain);
});

test("resource URI rejects percent encoding and accepts underscore skill ids", async () => {
  const server = await initializedServer();
  const encoded = await server.handle({
    jsonrpc: "2.0",
    id: 201,
    method: "resources/read",
    params: { uri: "aas://skills/%2e%2e/%2e%2e/secrets" },
  });
  assert.equal(encoded.error.code, -32602);

  const underscore = await server.handle({
    jsonrpc: "2.0",
    id: 202,
    method: "resources/read",
    params: { uri: "aas://skills/android_ui_verification" },
  });
  assert.equal(underscore.result.contents[0].uri, "aas://skills/android_ui_verification");
});

test("production MCP modules have no network, process-spawn, or filesystem-write capability", () => {
  const directory = path.join(ROOT, "tools", "lib", "aas-v1", "mcp");
  const modules = fs.readdirSync(directory)
    .filter((name) => name.endsWith(".js"))
    .map((name) => fs.readFileSync(path.join(directory, name), "utf8"))
    .join("\n");
  const reader = fs.readFileSync(path.join(directory, "..", "skill-files.js"), "utf8");
  assert.match(modules, /readSkillFileBytes\(root, ref\.assetPath, MAX_READ_BYTES, ref\)/);
  assert.doesNotMatch(modules, /node:fs/);
  const source = [modules, reader].join("\n");
  assert.doesNotMatch(source, /node:(?:net|http|https|tls|dgram|dns|child_process|worker_threads)/);
  assert.doesNotMatch(source, /\b(?:writeFile|appendFile|mkdir|rename|unlink|rm|copyFile|createWriteStream)(?:Sync)?\s*\(/);
  assert.match(source, /fs\.(?:readFileSync|readSync)\(/);
  assert.match(reader, /fs\.constants\.O_RDONLY/);
  assert.match(reader, /fs\.constants\.O_NOFOLLOW/);
  assert.doesNotMatch(reader, /fs\.constants\.O_(?:WRONLY|RDWR|CREAT|TRUNC|APPEND)/);
});

test("stdio counts the newline in the byte boundary and bounds its pending request queue", async () => {
  async function exercise(bytes, server) {
    const input = new PassThrough();
    const output = new PassThrough();
    const chunks = [];
    output.on("data", (chunk) => chunks.push(chunk));
    const runner = runStdio(server, { input, output, diagnostics: new PassThrough() });
    input.end(bytes);
    await runner.completed();
    return Buffer.concat(chunks).toString("utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
  }

  const acceptingServer = { handle: async (request) => ({ jsonrpc: "2.0", id: request.id ?? null, result: {} }) };
  const padMarker = "__PAD__";
  const base = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "search_skills", arguments: {}, _meta: { "x-codex-turn-metadata": { pad: padMarker } } },
  });
  const framed = (length) => Buffer.from(`${base.replace(
    padMarker,
    "x".repeat(length - Buffer.byteLength(base) + Buffer.byteLength(padMarker) - 1),
  )}\n`);
  const boundary = await exercise(framed(MAX_LINE_BYTES), acceptingServer);
  assert.equal(boundary[0].result !== undefined, true);
  const exploit = await exercise(framed(MAX_LINE_BYTES + 1), acceptingServer);
  assert.equal(exploit[0].error.data.code, "AAS_MCP_LINE_TOO_LARGE");

  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const slowServer = {
    handle: async (request) => {
      await gate;
      return { jsonrpc: "2.0", id: request.id, result: {} };
    },
  };
  const input = new PassThrough();
  const output = new PassThrough();
  const chunks = [];
  output.on("data", (chunk) => chunks.push(chunk));
  const runner = runStdio(slowServer, { input, output, diagnostics: new PassThrough() });
  for (let id = 0; id < 34; id += 1) input.write(`${JSON.stringify({ jsonrpc: "2.0", id, method: "ping" })}\n`);
  input.end();
  release();
  await runner.completed();
  const responses = Buffer.concat(chunks).toString("utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(responses.filter((entry) => entry.error?.data?.code === "AAS_MCP_QUEUE_FULL").map((entry) => entry.id), [32, 33]);
  assert.equal(responses.filter((entry) => entry.result).length, 32);
});

test("stdio entrypoint emits protocol-only stdout and survives a malformed line", async () => {
  const binary = path.join(ROOT, "tools", "bin", "aas-mcp.js");
  const child = spawn(process.execPath, [binary], {
    cwd: ROOT,
    env: { PATH: process.env.PATH },
    stdio: ["pipe", "pipe", "pipe"],
  });
  const stdout = [];
  const stderr = [];
  child.stdout.on("data", (chunk) => stdout.push(chunk));
  child.stderr.on("data", (chunk) => stderr.push(chunk));
  child.stdin.write('{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}\n');
  child.stdin.write('{"a":1,"a":2}\n');
  child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized","params":{}}\n');
  child.stdin.write('{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n');
  child.stdin.end();
  const exitCode = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });
  assert.equal(exitCode, 0);
  const lines = Buffer.concat(stdout).toString("utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(lines.length, 3);
  assert.equal(lines[0].result.protocolVersion, "2025-06-18");
  assert.equal(lines[1].error.code, -32700);
  assert.deepEqual(lines[2].result.tools.map((entry) => entry.name), TOOL_NAMES);
  assert.equal(Buffer.concat(stderr).toString("utf8"), "");
});


test("MCP notifications never receive replies and invalid envelopes do not reflect invalid IDs", async () => {
  const server = await initializedServer();
  for (const method of ["initialize", "tools/call", "resources/read", "unknown"]) {
    assert.equal(await server.handle({ jsonrpc: "2.0", method, params: {} }), null);
  }
  const invalid = await server.handle({ jsonrpc: "wrong", id: { private: "sentinel" }, method: "ping" });
  assert.equal(invalid.id, null);
  assert.equal(invalid.error.code, -32600);
  const misusedNotification = await server.handle({jsonrpc: "2.0", id: "call", method: "notifications/initialized"});
  assert.equal(misusedNotification.id, "call");
  assert.equal(misusedNotification.error.code, -32600);
  const noMethod = await server.handle({ jsonrpc: "2.0" });
  assert.equal(noMethod.error.code, -32600);
});

test("saturated MCP queue suppresses notifications and parses rejected requests safely", async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const chunks = [];
  output.on("data", (chunk) => chunks.push(chunk));
  const runner = runStdio({ handle: async (request) => ({ jsonrpc: "2.0", id: request.id, result: {} }) }, {
    input, output, diagnostics: new PassThrough(),
  });
  const rows = Array.from({ length: 32 }, (_,id) => JSON.stringify({ jsonrpc: "2.0", id, method: "ping" }));
  rows.push(JSON.stringify({ jsonrpc: "2.0", method: "notifications/cancelled", params: {} }));
  rows.push(JSON.stringify({ jsonrpc: "2.0", id: "overflow", method: "ping" }));
  rows.push('{"jsonrpc":"2.0","id":"first","id":"duplicate","method":"ping"}');
  rows.push(JSON.stringify({ jsonrpc: "2.0", id: "x".repeat(129), method: "ping" }));
  input.end(rows.join("\n") + "\n");
  await runner.completed();
  const replies = Buffer.concat(chunks).toString().trim().split("\n").map(JSON.parse);
  assert.equal(replies.length, 35);
  assert.equal(replies.find((reply) => reply.id === "overflow").error.data.code, "AAS_MCP_QUEUE_FULL");
  assert.equal(replies.filter((reply) => reply.error?.code === -32700).length, 1);
  assert.equal(replies.filter((reply) => reply.error?.code === -32600).length, 1);
  assert.ok(replies.every((reply) => typeof reply.id !== "string" || reply.id.length <= 128));
});


test("real stdio overload correlates every call and keeps initialized notifications silent", () => {
  const rows = [
    { jsonrpc: "2.0", id: "init", method: "initialize", params: { protocolVersion: core.protocolVersion } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    ...Array.from({ length: 32 }, (_,id) => ({ jsonrpc: "2.0", id, method: "ping" })),
  ];
  const result = spawnSync(process.execPath, [path.join(ROOT, "tools/bin/aas-mcp.js")], {
    input: rows.map((row) => JSON.stringify(row)).join("\n") + "\n",
    encoding: "utf8", timeout: 15000, maxBuffer: 1024 * 1024,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  const replies = result.stdout.trim().split("\n").map(JSON.parse);
  assert.equal(replies.length, 33);
  assert.deepEqual(new Set(replies.map((reply) => reply.id)), new Set(["init", ...Array.from({length:32}, (_,id) => id)]));
  assert.ok(replies.every((reply) => reply.result || reply.error?.data?.code === "AAS_MCP_QUEUE_FULL"));
});

test("transport exceptions do not create replies to valid notifications", async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const diagnostics = new PassThrough();
  const chunks = [];
  output.on("data", (chunk) => chunks.push(chunk));
  const runner = runStdio({ handle: async () => { throw new Error("private sentinel"); } }, {input, output, diagnostics});
  input.end(JSON.stringify({jsonrpc:"2.0",method:"notifications/cancelled"}) + "\n");
  await runner.completed();
  assert.equal(Buffer.concat(chunks).toString(), "");
  assert.equal(diagnostics.read().toString(), "AAS MCP notification error (details redacted)\n");
});

test("compose_stack rejects invalid profile lengths before lookup and preserves valid Unicode", async () => {
  const server = await initializedServer();
  const { result: { tools } } = await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
  const properties = tools.find(t => t.name === "compose_stack").inputSchema.properties.profile.properties;
  const call = async (field, value, id) => (await server.handle({
    jsonrpc: "2.0", id: 2, method: "tools/call",
    params: { name: "compose_stack", arguments: { profile: { goals: ["test"], [field]: [value] }, skillIds: [id] } },
  })).result.structuredContent;
  for (const field of ["goals", "languages", "frameworks", "constraints"]) {
    assert.equal(properties[field].items.minLength, 1);
    assert.equal(properties[field].items.maxLength, 128);
    for (const valid of ["a", "x".repeat(128), "💡".repeat(64)]) {
      const result = await call(field, valid, "python-pro");
      assert.deepEqual(result.manifest.profile[field], [valid]);
    }
    for (const invalid of ["", "x".repeat(129), "💡".repeat(64) + "x"]) {
      const result = await call(field, invalid, "unknown-skill-fixture");
      assert.equal(result.code, "AAS_SELECTION_INPUT_INVALID");
      assert.deepEqual(result.details.issues, [{
        field: "profile." + field + "[]", keyword: invalid ? "maxLength" : "minLength", limit: invalid ? 128 : 1,
      }]);
      assert.match(result.nextStep, /128 UTF-16/);
    }
  }
  for (const skillIds of [["python-pro"], []]) {
    const profile = { goals: ["💡".repeat(65)], constraints: ["💡".repeat(65)] };
    const { result } = await server.handle({
      jsonrpc: "2.0", id: 3, method: "tools/call",
      params: { name: "compose_stack", arguments: { profile, skillIds } },
    });
    const error = result.structuredContent;
    assert.equal(error.code, "AAS_SELECTION_INPUT_INVALID");
    assert.deepEqual(error.details.issues.map(i => i.field).sort(), [
      "profile.constraints[]", "profile.goals[]", ...(skillIds.length ? [] : ["skillIds"]),
    ]);
    assert.match(error.nextStep, skillIds.length ? /128 UTF-16/ : /details.issues/);
  }
});

test("topic guidance covers the key budget without dropping filters or alternatives", async () => {
  const server = await initializedServer();
  const call = async args => (await server.handle({
    jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_skills", arguments: args },
  })).result.structuredContent;
  const relatedTopics = Array.from({ length: 16 }, (_, i) => "type" + i + " design layout" + i);
  const input = { relatedTopics, matchMode: "topic", availableOnly: true };
  const page = await call(input);
  assert.equal(page.ok, true);
  const overflow = await call({ ...input, requiredTerms: ["portable"] });
  assert.equal(overflow.code, "AAS_INPUT_TOPIC_TERMS_INVALID");
  assert.match(overflow.nextStep, /32 distinct.*requiredTerms/);
  const wrongMode = await call({ relatedTopics });
  assert.equal(wrongMode.code, "AAS_INPUT_SEARCH_FILTER_INVALID");
  assert.match(wrongMode.nextStep, /matchMode.*topic/);
});

test("replaying an identical composition preserves inspection only for that session and digest", async () => {
  const server = await initializedServer();
  const call = async (target, name, args) => (await target.handle({
    jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args },
  })).result.structuredContent;
  const args = { profile: { goals: ["retry"] }, skillIds: [bundledCatalog.skills[0].id] };
  const { manifest, manifestDigest } = await call(server, "compose_stack", args);
  assert.equal((await call(server, "inspect_stack", { manifest })).status, "valid");
  const restored = createServer();
  restored.restoreState(server.exportState());
  const retry = await call(restored, "compose_stack", args);
  assert.equal(retry.manifestDigest, manifestDigest);
  assert.match(retry.nextStep, /Already inspected/);
  assert.equal(restored.manifestSessions.get(manifestDigest).inspected, true);
  const changed = await call(restored, "compose_stack", { ...args, name: "different" });
  for (const [target, digest] of [[restored, changed.manifestDigest], [await initializedServer(), manifestDigest]]) {
    const failure = await call(target, "export_selection_evidence", { manifestDigest: digest });
    assert.equal(failure.code, "AAS_EVIDENCE_MANIFEST_SESSION_MISSING");
    assert.match(failure.nextStep, /inspect_stack/);
    assert.equal(failure.nextStep.includes("compose_stack"), target !== restored);
  }
});

test("tools/list agrees with the runtime on exact skill IDs and bundle paths", async () => {
  const ajv = new (require("ajv/dist/2020"))();
  const server = await initializedServer();
  const { result } = await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
  const fields = name => result.tools.find(tool => tool.name === name).inputSchema.properties;
  const ids = ["get_skill", "list_skill_files", "read_skill_file"].map(name => fields(name).id);
  ids.push(fields("compose_stack").skillIds.items);
  const matches = ids.map(schema => ajv.compile(schema));
  for (const id of ["a", "foo_2", "a".repeat(128), "python-pro", "A", "a-", "_a", "a/b", "a.b", "", 4, "a".repeat(129)]) {
    const expected = typeof id === "string" && ["a", "foo_2", "a".repeat(128), "python-pro"].includes(id);
    for (const check of matches) assert.equal(check(id), expected, String(id));
    const { result } = await server.handle({
      jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_skill", arguments: { id } },
    });
    assert.equal(result.structuredContent.code !== "AAS_INPUT_SKILL_ID_INVALID", expected);
  }
  // Client regex engines such as Go regexp reject lookaround and JS Unicode escapes.
  assert.doesNotMatch(fields("read_skill_file").path.pattern, /\(\?[!=<]|\\u/);
  for (const name of ["compose_stack", "list_skill_files", "read_skill_file"]) {
    const args = name === "compose_stack" ? { profile: { goals: ["test"] }, skillIds: ["a/b"] }
      : { id: "a/b", ...(name === "read_skill_file" && { path: "SKILL.md" }) };
    const response = await server.handle({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args } });
    assert.equal(response.result.structuredContent.code, "AAS_INPUT_SKILL_ID_INVALID");
  }
  const check = ajv.compile(fields("read_skill_file").path);
  const { validateSkillFilePath } = require("../../lib/aas-v1/skill-files");
  for (const path of ["SKILL.md", ".config/file", "a/.../è.md", "x".repeat(512)]) {
    assert.equal(check(path), true);
    assert.equal(validateSkillFilePath(path), path);
  }
  for (const path of ["", ".", "..", "./a", "a/..", "a/./b", "a/../b", "/a", "a//b", "a/", "a:b", "a%b", "a\\b", "a\0", "x".repeat(513)]) {
    assert.equal(check(path), false, path);
    assert.throws(() => validateSkillFilePath(path), { code: "AAS_SKILL_FILE_PATH_INVALID" });
  }
});

test("every bundled file can be addressed using the advertised read schema", async () => {
  const { result } = await (await initializedServer()).handle({
    jsonrpc: "2.0", id: 1, method: "tools/list", params: {},
  });
  const schema = result.tools.find(tool => tool.name === "read_skill_file").inputSchema;
  const validate = new (require("ajv/dist/2020"))().compile(schema);
  const { validateSkillFilePath } = require("../../lib/aas-v1/skill-files");
  for (const { id, untrustedFiles } of bundledCatalog.skills) {
    for (const file of untrustedFiles || []) {
      if (file.type !== "file") continue;
      assert.equal(validate({ id, path: file.path }), true, id);
      assert.equal(validateSkillFilePath(file.path), file.path);
    }
  }
});
