const assert = require("node:assert/strict");
const { assertToolContract } = require("./tool-contract.cjs");
const endpoint =
  process.env.AAS_MCP_URL || "https://aas-core.aas-core-remote.workers.dev/mcp";
const product = !endpoint.endsWith("/v1");
let sid;
let selectionHandle;
const checks = [];
async function call(method, params = {}, notification = false) {
  const r = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(sid ? { "mcp-session-id": sid } : {}),
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      ...(notification ? {} : { id: checks.length + 1 }),
      method,
      params,
    }),
  });
  const txt = await r.text();
  let body;
  try {
    body = txt ? JSON.parse(txt) : null;
  } catch {
    throw Error(`HTTP ${r.status} returned invalid JSON for ${method}`);
  }
  assert.ok(r.ok, `HTTP ${r.status} for ${method}`);
  return { r, body };
}
async function connect() {
  sid = null;
  const init = await call("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "AAS deployed smoke", version: "0.1.0" },
  });
  sid = init.r.headers.get("mcp-session-id");
  assert.ok(sid);
  checks.push("initialize");
  await call("notifications/initialized", {}, true);
  checks.push("initialized");
}
async function checkModern() {
  const version = "2026-07-28";
  async function invoke(method, params = {}) {
    const name = params.name || params.uri;
    const response = await fetch(endpoint, {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": version,
        "Mcp-Method": method,
        ...(name && { "Mcp-Name": name }),
      },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1, method,
        params: { ...params, _meta: {
          "io.modelcontextprotocol/protocolVersion": version,
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "AAS deployed smoke", version: "0.1.0" },
        } },
      }),
    });
    assert.equal(response.status, 200, method);
    assert.equal(response.headers.has("mcp-session-id"), false);
    const { id, result } = await response.json();
    assert.equal(id, 1);
    assert.equal(result?.resultType, "complete", method);
    return result;
  }
  assert.ok((await invoke("server/discover")).supportedVersions.includes(version));
  assertToolContract((await invoke("tools/list")).tools, true);
  const lookup = await invoke("tools/call", {
    name: "get_skill", arguments: { id: "python-pro", includeContent: true },
  });
  assert.equal(lookup.structuredContent.skill.id, "python-pro");
  const resource = await invoke("resources/read", { uri: "aas://skills/python-pro" });
  assert.ok(lookup.structuredContent.untrustedContent.text.length > 0);
  assert.ok(JSON.parse(resource.contents[0].text).untrustedContent.text === lookup.structuredContent.untrustedContent.text);
  checks.push("stateless discovery, tools and resources");
}
(async () => {
  await connect();
  const tools = (await call("tools/list")).body.result.tools;
  assertToolContract(tools, product);
  for (const t of tools)
    for (const k of ["readOnlyHint", "openWorldHint", "destructiveHint"])
      assert.equal(typeof t.annotations[k], "boolean");
  checks.push(tools.length + " tools and annotations");
  async function tool(name, args, expectedError = false) {
    if (
      selectionHandle &&
      [
        "compare_skills",
        "get_skill",
        "compose_stack",
        "inspect_stack",
        "export_selection_evidence",
      ].includes(name)
    )
      args = { ...args, selectionHandle };
    const x = (await call("tools/call", { name, arguments: args })).body;
    assert.equal(
      x.result?.isError,
      expectedError,
      name +
        ": " +
        (x.result?.structuredContent?.code ||
          x.error?.code ||
          "unexpected response"),
    );
    checks.push(name + (expectedError ? " expected rejection" : ""));
    return x.result.structuredContent || JSON.parse(x.result.content[0].text);
  }
  if (new URL(endpoint).pathname === "/mcp") {
    const page = await tool("search_skills", { query: "", limit: 1 });
    assert.equal(page.totalMatches, require("./dist/build-receipt.json").skillCount);
    const excluded = "nsfw-ai-spicyapi";
    const listed = await tool("search_skills", { query: excluded, matchMode: "all" });
    assert.ok(listed.results.some(row => row.id === excluded && row.description.includes("unavailable")));
    await tool("get_skill", { id: excluded, includeContent: true }, true);
    await tool("read_skill_file", { id: excluded, path: "SKILL.md" }, true);
    await tool("list_skill_files", { id: excluded }, true);
    await tool("compare_skills", { ids: ["python-pro", excluded] }, true);
    assert.ok((await call("resources/read", {uri: "aas://skills/" + excluded})).body.error);
  }
  const first = await tool("search_skills", {
    query: "python",
    limit: 3,
    ...(product ? { startSelection: true } : {}),
  });
  if (product) {
    selectionHandle = first.selectionHandle;
    assert.match(selectionHandle, /^[a-f0-9]{64}$/);
    await fetch(endpoint, {
      method: "DELETE",
      headers: { "mcp-session-id": sid },
    });
    await connect();
    const comparison = await tool("compare_skills", {
      ids: ["python-pro", "better-accessibility"],
    });
    assert.deepEqual(
      comparison.results.map((r) => r.id),
      ["python-pro", "better-accessibility"],
    );
    assert.ok(
      comparison.results[1].source && comparison.results[1].limitationsExcerpt,
    );
  }
  await tool("get_skill", { id: "python-pro", includeContent: true });
  await tool("list_skill_files", { id: "python-pro" });
  await tool("read_skill_file", { id: "python-pro", path: "SKILL.md" });
  const result = await tool("compose_stack", {
    profile: { goals: ["Build a Python API"] },
    skillIds: ["python-pro"],
  });
  await tool("inspect_stack", { manifest: result.manifest });
  await tool("diff_stack", {
    stack: result.manifest,
    toCatalogDigest: result.manifest.catalog.integrity,
  });
  const core = require("../../tools/lib/aas-v1");
  const descriptor = {
    schemaVersion: 1,
    files: [
      { path: "package.json", size: 2, sha256: core.sha256(Buffer.from("{}")) },
    ],
  };
  const project = {
    ...descriptor,
    fingerprint: core.sha256(core.canonicalJson(descriptor)),
  };
  const dimensions = core.evidence.DIMENSION_IDS.map((id) => ({
    id,
    status: id === "architecture-runtime" ? "applicable" : "not-applicable",
    capabilityIds: id === "architecture-runtime" ? ["api-runtime"] : [],
  }));
  const capabilities = [
    {
      id: "api-runtime",
      dimensionId: "architecture-runtime",
      status: "covered",
      evidence: [{ path: "package.json", sha256: descriptor.files[0].sha256 }],
      selectedSkillIds: ["python-pro"],
    },
  ];
  const exported = await tool("export_selection_evidence", {
    manifestDigest: result.manifestDigest,
    project,
    dimensions,
    capabilities,
  });
  await tool("inspect_selection_evidence", {
    evidence: exported.evidence,
    manifest: result.manifest,
  });

  await tool("get_skill", { id: "zz-aas-nonexistent-fixture-20261029" }, true);
  await tool(
    "read_skill_file",
    { id: "python-pro", path: "../../package.json" },
    true,
  );
  const invalid = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
  });
  assert.equal(invalid.status, 400);
  checks.push("missing session rejected");
  const deleted = await fetch(endpoint, {
    method: "DELETE",
    headers: { "mcp-session-id": sid },
  });
  assert.equal(deleted.status, 204);
  checks.push("delete session");
  if (new URL(endpoint).pathname === "/mcp") {
    await checkModern();
    const asset = require("node:fs").readdirSync(require("node:path").join(__dirname, "dist/assets"))
      .find(name => /^[a-f0-9]{64}\.txt$/.test(name));
    assert.ok(asset);
    const direct = await fetch(new URL("/" + asset, endpoint), {
      redirect: "manual", signal: AbortSignal.timeout(10000),
    });
    assert.equal(direct.status, 404, "Internal catalog assets must stay behind the Worker");
    checks.push("private asset path");
  }
  console.log(JSON.stringify({ endpoint, checks, status: "passed" }, null, 2));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
