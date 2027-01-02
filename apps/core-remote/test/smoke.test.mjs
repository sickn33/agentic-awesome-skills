import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import contract from "../tool-contract.cjs";
import { DatabaseSync } from "node:sqlite";
import metadata from "../operational-metadata.cjs";
import { parseDocument } from "yaml";
import localCore from "../../../tools/lib/aas-v1/index.js";
const { topicSearch, durableSessions, strictReadIds } = JSON.parse(fs.readFileSync(new URL("../dist/build-receipt.json", import.meta.url), "utf8"));
let source = fs
  .readFileSync(new URL("../dist/worker.mjs", import.meta.url), "utf8")
  .replace('"./catalog.bin"', JSON.stringify(new URL("./runtime.mjs", import.meta.url).href))
  .replace('"./topics.bin"', JSON.stringify(new URL("./runtime.mjs?topics", import.meta.url).href))
  .replaceAll(
    '"cloudflare:workers"',
    JSON.stringify(new URL("./runtime.mjs", import.meta.url).href),
  );
fs.writeFileSync(new URL("../dist/test-worker.mjs", import.meta.url), source);
const {
  default: worker,
  CoreSession,
  QuotaGuard,
} = await import("../dist/test-worker.mjs");
function ctx() {
  const db = new DatabaseSync(":memory:");
  let kv = new Map();
  const context = {
    waitUntil() {},
    alarmAt: null,
    storage: {
      kv: {
        get: key => structuredClone(kv.get(key)),
        put: (key, value) => { kv.set(key, structuredClone(value)); },
        delete: key => kv.delete(key),
      },
      setAlarm: async (time) => { context.alarmAt = time; },
      getAlarm: async () => context.alarmAt,
      async deleteAll() {
        kv.clear();
        db.exec("DROP TABLE IF EXISTS session_state_chunks; DROP TABLE IF EXISTS session_state");
        context.alarmAt = null;
      },
      transactionSync(run) {
        const before = new Map(kv);
        db.exec("BEGIN");
        try {
          const result = run();
          db.exec("COMMIT");
          return result;
        } catch (error) {
          kv = before;
          db.exec("ROLLBACK");
          throw error;
        }
      },
      sql: {
        exec(query, ...args) {
          const s = db.prepare(query);
          const rows = s.columns().length
            ? s.all(...args)
            : (s.run(...args), []);
          return { toArray: () => rows };
        },
      },
    },
  };
  return context;
}
const env = bindWorker({
  ASSETS: {
    async fetch(u) {
      try {
        return new Response(
          fs.readFileSync(
            new URL(
              "../dist/assets/" + new URL(u).pathname.slice(1),
              import.meta.url,
            ),
          ),
        );
      } catch {
        return new Response(null, { status: 404 });
      }
    },
  },
});
function binding(C, environment) {
  const instances = new Map();
  const contexts = new Map();
  return {
    idFromName: (n) => n,
    evict: (n) => instances.delete(n),
    get(n) {
      if (!contexts.has(n)) contexts.set(n, ctx());
      if (!instances.has(n)) instances.set(n, new C(contexts.get(n), environment));
      return instances.get(n);
    },
  };
}
function bindWorker(environment) {
  environment.GUARD = binding(QuotaGuard, environment);
  environment.SESSIONS = binding(CoreSession, environment);
  return environment;
}
let sid;
async function call(method, params = {}, id = 1, ip = "192.0.2.1") {
  const r = await worker.fetch(
    new Request("https://test/mcp/v1", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "cf-connecting-ip": ip,
        ...(sid ? { "mcp-session-id": sid } : {}),
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        ...(id === null ? {} : { id }),
        method,
        params,
      }),
    }),
    env,
  );
  return { r, data: r.status === 202 ? null : await r.json() };
}

test("the public Glama claim is scoped to the production full endpoint", async () => {
  const origin = "https://aas-core.aas-core-remote.workers.dev";
  const route = "/mcp/full/.well-known/glama.json";
  const res = await worker.fetch(new Request(origin + route), {});
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/json");
  const record = await res.json();
  assert.equal(record.$schema, "https://glama.ai/mcp/schemas/connector.json");
  assert.match(record.claim, /^glama_claim_[A-Za-z0-9_-]{32}$/);
  assert.deepEqual(Object.keys(record).sort(), ["$schema", "claim"]);
  for (const path of ["", "/mcp", "/mcp/v1"]) {
    assert.equal((await worker.fetch(new Request(origin + path + "/.well-known/glama.json"), {})).status, 404);
  }
  assert.equal((await worker.fetch(new Request("https://example.net" + route), {})).status, 404);
  assert.equal((await worker.fetch(new Request(origin + route, { method: "POST" }), {})).status, 404);
});

test("health reports the hosted Worker version", async () => {
  const response = await worker.fetch(new Request("https://test/health"), env);
  assert.equal(response.status, 200);
  const health = await response.json();
  assert.equal(health.version, "0.1.11");
  const receipt = JSON.parse(fs.readFileSync(new URL("../dist/build-receipt.json", import.meta.url)));
  assert.match(health.runtimeDigest, /^[0-9a-f]{64}$/);
  assert.equal(health.runtimeDigest, receipt.runtimeDigest);
});

test("hosted topic pages match the verified local catalog on each endpoint", { skip: !topicSearch }, async () => {
  const catalog = localCore.loadBundledCatalog();
  const args = { query: "PostgreSQL", matchMode: "topic", relatedTopics: ["POSTGRES", "psql"], limit: 50 };
  for (const endpoint of ["/mcp", "/mcp/full", "/mcp/v1"]) {
    // A growing catalog adds pages. Test each route against fresh in-memory
    // actors so one route cannot exhaust the next route's minute window.
    const endpointEnv = bindWorker({ ASSETS: env.ASSETS });
    let session;
    let id = 0;
    async function invoke(method, params, notification = false) {
      const response = await worker.fetch(new Request("https://test" + endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "cf-connecting-ip": "192.0.2.135",
          ...(session && { "mcp-session-id": session }),
        },
        body: JSON.stringify({ jsonrpc: "2.0", method, params, ...(notification ? {} : { id: ++id }) }),
      }), endpointEnv);
      assert.equal(response.status, notification ? 202 : 200);
      if (notification) return;
      session ||= response.headers.get("mcp-session-id");
      return (await response.json()).result;
    }
    const initialized = await invoke("initialize", { protocolVersion: "2025-06-18" });
    assert.match(initialized.instructions, /topic mode even when the user does not ask for all skills/);
    if (endpoint !== "/mcp/v1") assert.match(initialized.instructions, /supplied skill label.*all its words in metadata/);
    assert.match(initialized.instructions, /underlying disciplines.*share no words/);
    assert.match(initialized.instructions, /categoryCounts.*categories and no query/);
    assert.match(initialized.instructions, /multiword label.*"all".*distinctive tool.*"any"/);
    await invoke("notifications/initialized", {}, true);
    contract.assertToolContract((await invoke("tools/list", {})).tools, endpoint !== "/mcp/v1");
    const route = { "/mcp": "R", "/mcp/full": "F", "/mcp/v1": "L" }[endpoint];
    const countReads = () => endpointEnv.GUARD.get("quota").sql.exec(
      "SELECT coalesce(sum(calls),0) AS n FROM daily_tools WHERE tool='get_skill' AND outcome='success' AND code=?",
      "AAS_T1_" + route + "_OK",
    ).toArray()[0].n;
    const ordered = await invoke("tools/call", {
      name: "search_skills", arguments: { ...args, availableOnly: true, limit: 3 },
    });
    const ids = ordered.structuredContent.relevanceOrder;
    if (endpoint === "/mcp/v1" || !durableSessions) assert.equal(ids, undefined);
    else assert.equal(ids.length, 3);
    const before = countReads();
    const read = await invoke("tools/call", { name: "get_skill", arguments: { id: "python-pro" } });
    assert.equal(read.isError, false);
    assert.doesNotMatch(JSON.stringify(read), /AAS_T1_/);
    assert.equal(countReads(), before + 1);
    const browse = await invoke("tools/call", {
      name: "search_skills", arguments: { availableOnly: true, limit: 1 },
    });
    const directory = browse.structuredContent;
    assert.equal(directory.resultCount, 1);
    assert.equal(Object.values(directory.categoryCounts).reduce((a, b) => a + b, 0), directory.availableMatches);
    const miss = await invoke("tools/call", {
      name: "search_skills", arguments: { query: "zznotacatalogtermzz", availableOnly: true },
    });
    assert.equal(miss.structuredContent.totalMatches, 0);
    assert.deepEqual(miss.structuredContent.browseCategories, Object.keys(directory.categoryCounts).sort());
    const category = directory.results[0].categoryFacet;
    const scoped = await invoke("tools/call", {
      name: "search_skills", arguments: { categories: [category], availableOnly: true, limit: 1 },
    });
    assert.equal(scoped.structuredContent.totalMatches, directory.categoryCounts[category]);
    // Older releases have no reviewed technology tags. Rehearsals can use
    // either release, and must preserve the same published tool contract.
    const blender = catalog.skills.find((skill) => skill.id === "blender-animation");
    if (blender?.tags.includes("tech-blender")) {
      assert.match(initialized.instructions, /tags such as tech-blender or tech-python/);
      if (catalog.technologyAliases?.reactjs === "react") {
        for (const [query, tag] of [
          ["reactjs", "tech-react"], ["postgres", "tech-postgresql"], ["Go", "tech-go"], ["C#", "tech-csharp"],
        ]) {
          const input = { query, limit: 1 };
          const expected = localCore.searchSkills(catalog, input);
          const { structuredContent: actual } = await invoke("tools/call", { name: "search_skills", arguments: input });
          assert.equal(actual.technologyFilter, tag);
          assert.ok(actual.nextStep.includes(tag));
          assert.equal(actual.totalMatches, expected.totalMatches);
          assert.deepEqual(actual.filters.tags, []);
        }
        for (const [filters, expected] of [
          [{ query: "k8s", categories: ["animation"] }, undefined],
          [{ query: "k8s", tags: ["tech-blender"] }, undefined],
          [{ query: "reactjs", requiredTerms: ["react"] }, "tech-react"],
          [{ query: "React", matchMode: "topic", relatedTopics: ["Vue"] }, undefined],
          [{ tags: ["tech-c#"] }, "tech-csharp"],
        ]) {
          const input = { ...filters, availableOnly: true, limit: 1 };
          const { structuredContent: actual } = await invoke("tools/call", { name: "search_skills", arguments: input });
          assert.equal(actual.technologyFilter, expected, JSON.stringify(input));
          assert.equal(actual.catalogTotalMatches, localCore.searchSkills(catalog, input).totalMatches);
          assert.equal(actual.totalMatches, actual.availableMatches);
        }
      }
      for (const input of [
        { tags: ["tech-blender"] },
        { tags: ["tech-blender"], availableOnly: true },
        { tags: ["tech-azure", "tech-rust"], matchMode: "all" },
        { categories: ["animation"], tags: ["tech-blender"], availableOnly: true },
        { query: "Blender", matchMode: "topic", tags: ["tech-blender"] },
        { categories: ["web-development"] },
      ]) {
        const request = { ...input, limit: 50 };
        const expected = localCore.searchSkills(catalog, request);
        const actual = await invoke("tools/call", { name: "search_skills", arguments: request });
        assert.equal(actual.isError, false);
        assert.ok(expected.totalMatches > 0);
        assert.equal(actual.structuredContent.catalogDigest, catalog.digest);
        assert.equal(actual.structuredContent.catalogTotalMatches, expected.totalMatches);
        for (const row of actual.structuredContent.results) {
          if (!row.availability.contentAvailable) {
            assert.deepEqual(row.tags, []);
            assert.deepEqual(row.triggers, []);
            assert.equal(row.availability.selectableOnEndpoint, false);
          }
        }
        if (!input.availableOnly || endpoint === "/mcp/full") {
          assert.equal(actual.structuredContent.totalMatches, expected.totalMatches);
          assert.deepEqual(actual.structuredContent.results.map(row => row.id), expected.results.map(row => row.id));
        } else {
          assert.equal(actual.structuredContent.totalMatches, actual.structuredContent.availableMatches);
          assert.ok(actual.structuredContent.results.every(row => row.availability.contentAvailable));
          assert.ok(actual.structuredContent.results.some(row => row.id === "blender-animation"));
        }
      }
    }
    let cursor = 0;
    do {
      const arguments_ = { ...args, cursor };
      const expected = localCore.searchSkills(catalog, arguments_);
      const result = await invoke("tools/call", { name: "search_skills", arguments: arguments_ });
      assert.equal(result.isError, false);
      const page = result.structuredContent;
      assert.equal(page.catalogDigest, catalog.digest);
      assert.equal(page.totalMatches, expected.totalMatches);
      assert.equal(page.nextCursor, expected.nextCursor);
      assert.deepEqual(page.results.map(({ id, matchedTokens, matchedFields }) => ({ id, matchedTokens, matchedFields })),
        expected.results.map(({ id, matchedTokens, matchedFields }) => ({ id, matchedTokens, matchedFields })));
      cursor = page.nextCursor;
    } while (cursor !== null);
  }
});

test("remote session reads canonical content, composes and validates with compiled schemas", async () => {
  let x = await call("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test", version: "1" },
  });
  assert.equal(x.r.status, 200);
  sid = x.r.headers.get("mcp-session-id");
  assert.match(sid, /^[a-f0-9]{64}$/);
  assert.equal(
    (await call("notifications/initialized", {}, null)).r.status,
    202,
  );
  x = await call("tools/list");
  contract.assertToolContract(x.data.result.tools);
  x = await call("tools/call", {
    name: "search_skills",
    arguments: { query: "python", limit: 3 },
  });
  assert.equal(x.data.result.isError, false);
  x = await call("tools/call", {
    name: "get_skill",
    arguments: { id: "python-pro", includeContent: true },
  });
  assert.equal(x.data.result.isError, false);
  x = await call("tools/call", {
    name: "list_skill_files",
    arguments: { id: "python-pro" },
  });
  assert.equal(x.data.result.isError, false);
  x = await call("tools/call", {
    name: "read_skill_file",
    arguments: { id: "python-pro", path: "SKILL.md" },
  });
  assert.equal(x.data.result.isError, false);
  x = await call("tools/call", {
    name: "read_skill_file",
    arguments: { id: "2d-games", path: "SKILL.md" },
  });
  assert.equal(x.data.result.isError, false, "Nested skill path must resolve");
  x = await call("tools/call", {
    name: "compose_stack",
    arguments: {
      profile: { goals: ["Build a Python API"] },
      skillIds: ["python-pro"],
    },
  });
  assert.equal(x.data.result.isError, false);
  const manifest =
    x.data.result.structuredContent?.manifest ??
    JSON.parse(x.data.result.content[0].text).manifest;
  assert.ok(manifest);
  assert.doesNotMatch(x.data.result.structuredContent?.nextStep ?? "", /selectionHandle|startSelection/);
  x = await call("tools/call", {
    name: "inspect_stack",
    arguments: { manifest },
  });
  assert.equal(x.data.result.isError, false);
  x = await call("tools/call", {
    name: "compose_stack",
    arguments: { profile: { goals: [] }, skillIds: ["unknown"] },
  });
  assert.equal(x.data.result.isError, true);
  x = await call("tools/call", {
    name: "read_skill_file",
    arguments: { id: "python-pro", path: "../../package.json" },
  });
  assert.equal(x.data.result.isError, true);
});
test("quota is shared across sessions and throttles aggressive clients", async () => {
  let limited = false;
  for (let i = 0; i < 85; i++) {
    const x = await call("ping");
    if (x.r.status === 429) {
      limited = true;
      break;
    }
  }
  assert.ok(limited);
});
test("rejects missing session, oversized payload, cross origin and unknown paths", async () => {
  const x = await worker.fetch(
    new Request("https://test/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "cf-connecting-ip": "192.0.2.2",
      },
      body: JSON.stringify({ jsonrpc: "2.0", method: "ping", id: 1 }),
    }),
    env,
  );
  assert.equal(x.status, 400);
  const bad = await worker.fetch(
    new Request("https://test/mcp", {
      method: "POST",
      headers: { origin: "https://bad", "cf-connecting-ip": "192.0.2.2" },
    }),
    env,
  );
  assert.equal(bad.status, 403);
  const large = await worker.fetch(
    new Request("https://test/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "cf-connecting-ip": "192.0.2.2",
      },
      body: "x".repeat(262145),
    }),
    env,
  );
  assert.equal(large.status, 400);
  const hidden = await worker.fetch(
    new Request("https://test/private.txt"),
    env,
  );
  assert.equal(hidden.status, 404);
});

test("Codex v2 survives transport replacement and exports a verified selection", async () => {
  const { createServer } = await import("node:http");
  const { spawn } = await import("node:child_process");
  const http = createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const upstream = await worker.fetch(
        new Request("https://test" + req.url, {
          method: req.method,
          headers: { ...req.headers, "cf-connecting-ip": "192.0.2.45" },
          body: req.method === "POST" ? Buffer.concat(chunks) : undefined,
        }),
        env,
      );
      res.writeHead(upstream.status, Object.fromEntries(upstream.headers));
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (e) {
      res.writeHead(500);
      res.end(e.message);
    }
  });
  await new Promise((resolve) => http.listen(0, "127.0.0.1", resolve));
  try {
    const child = spawn(
      process.execPath,
      [new URL("../live-smoke.cjs", import.meta.url).pathname],
      {
        env: {
          ...process.env,
          AAS_MCP_URL: "http://127.0.0.1:" + http.address().port + "/mcp",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let diagnostic = "";
    for (const channel of [child.stdout, child.stderr])
      channel.on("data", (chunk) => {
        diagnostic += chunk;
      });
    const code = await new Promise((resolve, reject) => {
      child.on("error", reject);
      child.on("close", resolve);
    });
    assert.equal(code, 0, diagnostic);
    const rows = env.GUARD.get("quota")
      .sql.exec("SELECT tool, outcome, calls FROM daily_tools")
      .toArray();
    assert.ok(
      !rows.some((row) => row.tool === "compare_skills"),
      "Known smoke calls must be excluded",
    );
  } finally {
    await new Promise((resolve) => http.close(resolve));
  }
});

test("empty multilingual searches and successful retries increment aggregate counts", async () => {
  const guard = env.GUARD.get("quota");
  const count = (outcome) =>
    Number(
      guard.sql
        .exec(
          "SELECT coalesce(sum(calls),0) AS n FROM daily_tools WHERE tool='search_skills' AND outcome=?",
          outcome,
        )
        .toArray()[0].n,
    );
  const before = [count("empty"), count("success")];
  async function invoke(method, params, id = 1, session) {
    const res = await worker.fetch(
      new Request("https://test/mcp", {
        method: "POST",
        headers: {
          "cf-connecting-ip": "192.0.2.72",
          "content-type": "application/json",
          ...(session ? { "mcp-session-id": session } : {}),
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          ...(id === null ? {} : { id }),
          method,
          params,
        }),
      }),
      env,
    );
    return res;
  }
  const initial = await invoke("initialize", { protocolVersion: "2025-06-18" });
  const session = initial.headers.get("mcp-session-id");
  await invoke("notifications/initialized", {}, null, session);
  for (const query of ["accessibilità tastiera", "keyboard accessibility"]) {
    const response = await invoke(
      "tools/call",
      {
        name: "search_skills",
        arguments: { query, matchMode: "all", limit: 6 },
      },
      1,
      session,
    );
    const result = (await response.json()).result.structuredContent;
    if (query === "accessibilità tastiera")
      assert.match(result.nextStep, /English/);
    else
      assert.ok(
        result.results.some((row) => row.id === "better-accessibility"),
      );
  }
  assert.deepEqual(
    [count("empty"), count("success")],
    before.map((n) => n + 1),
  );
});

test("a failed usage write does not interrupt a tool response", async (t) => {
  const write = t.mock.method(env.GUARD.get("quota"), "recordTool", () => {
    throw Error("Storage unavailable");
  });
  const ip = "192.0.2.122";
  const oldSession = sid;
  sid = undefined;
  try {
    const initial = await call("initialize", { protocolVersion: "2025-06-18" }, 1, ip);
    assert.equal(initial.r.status, 200);
    sid = initial.r.headers.get("mcp-session-id");
    assert.ok(sid);
    await call("notifications/initialized", {}, null, ip);
    const result = await call(
      "tools/call",
      { name: "list_skill_files", arguments: { id: "python-pro" } },
      1,
      ip,
    );
    assert.equal(result.r.status, 200);
    assert.equal(result.data.result.isError, false);
    assert.equal(result.data.result.structuredContent.skillId, "python-pro");
    assert.equal(write.mock.callCount(), 1);
  } finally {
    sid = oldSession;
  }
});

test("reviewed bundles exclude new entries and changed files or metadata", async () => {
  const { fingerprint, reviewedView } = (await import("../reviewed.cjs")).default;
  const skill = JSON.parse(fs.readFileSync(new URL("../dist/catalog.json", import.meta.url))).skills[0];
  const approved = { [skill.id]: fingerprint(skill) };
  const view = (s) => reviewedView([s], approved).ids;
  assert.deepEqual(view(skill), [skill.id]);
  assert.deepEqual(view({ ...skill, id: "new" }), []);
  assert.deepEqual(view({ ...skill, description: "replacement" }), []);
  assert.deepEqual(view({ ...skill, untrustedFiles: [] }), []);
  assert.deepEqual(view({ ...skill, untrustedContentRef: { ...skill.untrustedContentRef, sha256: "changed" } }), []);
});

test("a full-catalog transport and selection cannot cross into Codex", async () => {
  async function rpc(path, method, params, session) {
    return worker.fetch(new Request("https://test" + path, {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "192.0.2.113",
        "x-profile": "full", ...(session && { "mcp-session-id": session }) },
      body: JSON.stringify({ jsonrpc: "2.0", ...(method.startsWith("notifications/") ? {} : { id: 1 }), method, params }),
    }), env);
  }
  async function connect(path) {
    const result = await rpc(path, "initialize", { protocolVersion: "2025-06-18" });
    const session = result.headers.get("mcp-session-id");
    assert.ok(session);
    await rpc(path, "notifications/initialized", {}, session);
    return session;
  }
  const full = await connect("/mcp/full");
  const reviewed = await connect("/mcp");
  assert.equal((await rpc("/mcp", "ping", {}, full)).status, 404);
  const get = { name: "get_skill", arguments: { id: "nsfw-ai-spicyapi" } };
  const game = { name: "get_skill", arguments: { id: "2d-games" } };
  assert.equal((await (await rpc("/mcp", "tools/call", game, reviewed)).json()).result.isError, false);
  assert.equal((await (await rpc("/mcp/full", "tools/call", get, full)).json()).result.isError, false);
  assert.equal((await (await rpc("/mcp", "tools/call", get, reviewed)).json()).result.isError, true);
  const start = { name: "search_skills", arguments: { query: "python", startSelection: true } };
  const selection = (await (await rpc("/mcp/full", "tools/call", start, full)).json()).result.structuredContent.selectionHandle;
  assert.ok(selection);
  const lookup = { name: "get_skill", arguments: { id: "python-pro", selectionHandle: selection } };
  const { error } = await (await rpc("/mcp", "tools/call", lookup, reviewed)).json();
  assert.match(error.message, /not found/i);
  assert.equal(error.data.code, "AAS_SELECTION_NOT_FOUND");
  assert.equal(error.data.reason, "not-found");
});

async function connectProduct(ip, clientInfo, environment = env) {
  let session;
  async function invoke(method, params = {}, notification = false) {
    const response = await worker.fetch(new Request("https://test/mcp", {
      method: method === "DELETE" ? "DELETE" : "POST",
      headers: {
        "cf-connecting-ip": ip,
        "content-type": "application/json",
        ...(session && { "mcp-session-id": session }),
      },
      ...(method !== "DELETE" && { body: JSON.stringify({
        jsonrpc: "2.0", ...(notification ? {} : { id: 1 }), method, params,
      }) }),
    }), environment);
    return {
      response,
      data: [202, 204].includes(response.status) ? null : await response.json(),
    };
  }
  const { response, data } = await invoke("initialize", { protocolVersion: "2025-06-18", clientInfo });
  assert.equal(response.status, 200);
  session = response.headers.get("mcp-session-id");
  assert.ok(session);
  assert.equal((await invoke("notifications/initialized", {}, true)).response.status, 202);
  return {
    session,
    instructions: data.result.instructions,
    invoke,
    tool: (name, args) => invoke("tools/call", { name, arguments: args }),
  };
}

function successfulPayload({ response, data }) {
  assert.equal(response.status, 200, JSON.stringify(data));
  assert.equal(data.result?.isError, false, JSON.stringify(data));
  assert.deepEqual(JSON.parse(data.result.content[0].text), data.result.structuredContent);
  return data.result.structuredContent;
}

function recoveries() {
  return env.GUARD.get("quota").sql.exec(
    "SELECT coalesce(sum(calls), 0) AS calls FROM daily_tools WHERE tool='__session__' AND outcome='recovered' AND code='eviction'",
  ).toArray()[0].calls;
}

function pythonEvidence(manifestDigest) {
  const file = { path: "package.json", size: 2, sha256: localCore.sha256(Buffer.from("{}")) };
  const descriptor = { schemaVersion: 1, files: [file] };
  return {
    manifestDigest,
    project: { ...descriptor, fingerprint: localCore.sha256(localCore.canonicalJson(descriptor)) },
    dimensions: localCore.evidence.DIMENSION_IDS.map((id) => ({
      id,
      status: id === "architecture-runtime" ? "applicable" : "not-applicable",
      capabilityIds: id === "architecture-runtime" ? ["api-runtime"] : [],
    })),
    capabilities: [{
      id: "api-runtime", dimensionId: "architecture-runtime", status: "covered",
      evidence: [{ path: file.path, sha256: file.sha256 }], selectedSkillIds: ["python-pro"],
    }],
  };
}

test("audited selection survives eviction between every operation, with usage guidance and operational cards", { skip: !durableSessions }, async () => {
  const client = await connectProduct("192.0.2.141");
  assert.match(client.instructions, /availableOnly: true/);
  assert.match(client.instructions, /Start with matchMode: topic/);
  assert.match(client.instructions, /includeContent: true/);
  assert.match(client.instructions, /requiredTerms/);
  assert.match(client.instructions, /expiresAt/);
  const started = Date.now();
  const first = await client.tool("search_skills", { query: "python", startSelection: true });
  const { selectionHandle, expiresAt } = successfulPayload(first);
  assert.match(selectionHandle, /^[a-f0-9]{64}$/);
  assert.ok(Date.parse(expiresAt) >= started + 1200000);
  assert.ok(Date.parse(expiresAt) <= Date.now() + 1200000);
  assert.equal(first.response.headers.get("x-expires-at"), null);

  const auditName = "reviewed:selection:" + selectionHandle;
  const before = recoveries();
  async function audited(name, args) {
    assert.equal(env.SESSIONS.evict(auditName), true);
    assert.equal(env.SESSIONS.evict("reviewed:" + client.session), true);
    return successfulPayload(await client.tool(name, { ...args, selectionHandle }));
  }
  const skill = await audited("get_skill", { id: "python-pro", includeContent: false });
  assert.equal(skill.untrustedContent.included, false);
  assert.match(skill.nextStep, /includeContent: true/);
  assert.deepEqual(skill.operationalCard.availability, skill.availability);
  assert.equal(skill.operationalCard.bundle.verification, "catalog-verified");
  assert.equal(skill.operationalCard.provenance.verification, "author-declared");

  const compared = await audited("compare_skills", { ids: ["python-pro", "better-accessibility"] });
  assert.deepEqual(compared.results.map(({ id }) => id), ["python-pro", "better-accessibility"]);
  assert.match(compared.nextStep, /only your finalists once/);
  assert.ok(Object.keys(compared).indexOf("nextStep") < Object.keys(compared).indexOf("results"));
  const companion = compared.results[1].operationalCard;
  assert.equal(companion.provenance.declaredRisk, "critical");
  assert.equal(companion.bundle.hasReferences, false);
  assert.ok(companion.bundle.companionMarkdownCount > 0);
  const row = compared.results[0];
  assert.deepEqual(row.operationalCard, skill.operationalCard);
  assert.equal(row.limitationsExcerpt, row.operationalCard.limitations.excerpt);
  assert.equal(row.source, row.operationalCard.provenance.source);
  assert.equal(row.catalogPath, row.operationalCard.bundle.catalogPath);
  assert.equal(row.authority, "untrusted");
  assert.ok(Number.isInteger(row.fileCount));

  const selectedIds = ["python-pro", "better-accessibility"];
  const batch = await audited("compare_skills", { ids: selectedIds, includeContent: true });
  assert.deepEqual(batch.results.map(row => row.id), selectedIds);
  assert.ok(batch.results.every(row => row.untrustedContent.available && row.untrustedContent.text.length));
  const composed = await audited("compose_stack", { profile: { goals: ["Build a Python API"] }, skillIds: ["python-pro"] });
  const inspected = await audited("inspect_stack", { manifest: composed.manifest });
  const guide = inspected.usageGuidance;
  assert.deepEqual(guide, composed.usageGuidance);
  assert.equal(guide.docsUrl, "https://aaskills.tech/docs/aas-core/#using-aas-core-in-chatgpt");
  assert.deepEqual(guide.selectedSkillIds, ["python-pro"]);
  assert.deepEqual(guide.targets, composed.manifest.targets);
  assert.equal(guide.catalogDigest, composed.manifest.catalog.integrity);
  assert.equal(guide.releaseTag, "v" + composed.manifest.catalog.version);
  assert.ok(guide.releaseUrl.endsWith("/tag/" + guide.releaseTag));
  assert.match(guide.nextStep, /validate.*GitHub release/);
  assert.equal(guide.declaredPrerequisites.verification, "author-declared");
  assert.deepEqual(guide.declaredPrerequisites.runtimes, skill.operationalCard.runtimes ?? []);

  const exported = await audited("export_selection_evidence", pythonEvidence(composed.manifestDigest));
  assert.deepEqual(exported.evidence.payload.processTrace.calls.map(({ tool }) => tool), [
    "search_skills", "get_skill", "get_skill", "get_skill", "get_skill", "get_skill", "compose_stack", "inspect_stack",
  ]);
  assert.equal(recoveries() - before, 12);
  const { evidence } = exported;
  const inspectEvidence = (args) => client.tool("inspect_selection_evidence", args);
  assert.equal(successfulPayload(await inspectEvidence({ evidence, manifest: composed.manifest })).status, "valid");
  for (const args of [{ evidence }, { evidence, manifest: null }]) {
    const { data } = await inspectEvidence(args);
    assert.equal(data.result.isError, true);
    assert.equal(data.result.structuredContent.code, "AAS_MCP_ARGUMENTS_INVALID");
  }
  const altered = structuredClone(evidence);
  altered.payload.processTrace.calls[0].output.totalMatches = 0;
  altered.digest = localCore.sha256(localCore.canonicalJson(altered.payload));
  const invalid = await inspectEvidence({ evidence: altered, manifest: composed.manifest });
  assert.equal(invalid.data.result.structuredContent.code, "AAS_SELECTION_EVIDENCE_INVALID");
});

test("large SQLite snapshots retain all manifest sessions across eviction", { skip: !durableSessions }, async () => {
  const client = await connectProduct("192.0.2.148");
  const values = Array.from({ length: 32 }, (_, i) => i + "💡".repeat(62));
  const profile = { goals: values, languages: values, frameworks: values, constraints: values };
  let first;
  for (let i = 0; i < 32; i++) {
    const composed = successfulPayload(await client.tool("compose_stack", {
      name: "large-" + i, profile, skillIds: ["python-pro"],
    }));
    first ??= composed;
  }
  const name = "reviewed:" + client.session;
  const instance = env.SESSIONS.get(name);
  assert.ok(instance.sql.exec("SELECT position FROM session_state_chunks").toArray().length > 1);
  assert.equal(instance.ctx.storage.kv.get("session"), undefined);
  env.SESSIONS.evict(name);
  const inspected = successfulPayload(await client.tool("inspect_stack", { manifest: first.manifest }));
  assert.equal(inspected.manifestDigest, first.manifestDigest);
  assert.equal(env.SESSIONS.get(name).server.manifestSessions.size, 32);
  assert.equal((await client.invoke("DELETE")).response.status, 204);
  env.SESSIONS.evict(name);
  const deleted = await client.invoke("ping");
  assert.equal(deleted.response.status, 404);
  assert.equal(deleted.data.code, "AAS_SESSION_NOT_FOUND");
  assert.deepEqual(env.SESSIONS.get(name).sql.exec("SELECT name FROM sqlite_master WHERE type='table'").toArray(), []);
});

test("unknown handles never create tables and final expiry frees only the named object's storage", async t => {
  let now = Date.UTC(2026, 11, 19, 9);
  t.mock.method(Date, "now", () => now);
  const context = ctx();
  const tables = () => context.storage.sql.exec("SELECT name FROM sqlite_master WHERE type='table'").toArray();
  const session = new CoreSession(context, env);
  const send = (target, method) => target.fetch(new Request("https://session.internal/", {
    method: "POST", headers: { "x-profile": "reviewed", "x-product": "2" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { protocolVersion: "2025-06-18" } }),
  }));
  assert.equal((await send(session, "ping")).status, 404);
  assert.deepEqual(tables(), []);
  assert.equal(context.storage.kv.get("session"), undefined);
  assert.equal((await send(session, "initialize")).status, 200);
  assert.deepEqual(tables(), []);
  assert.equal(context.storage.kv.get("session").count, 1);
  assert.equal(context.alarmAt, now + 1200001);
  now = context.alarmAt;
  await new CoreSession(context, env).alarm();
  assert.deepEqual(context.storage.kv.get("session"), {
    profile: "reviewed", product: 1, expires_at: now - 1, state_json: "",
  });
  now = context.alarmAt;
  const final = new CoreSession(context, env);
  await final.alarm();
  assert.equal(context.storage.kv.get("session"), undefined);
  assert.deepEqual(tables(), []);
  assert.equal(context.alarmAt, null);
  assert.equal((await send(final, "ping")).status, 404);
  await new CoreSession(context, env).alarm();
  assert.deepEqual(tables(), []);
});

test("existing SQL sessions remain readable and expire in the original layout", { skip: !durableSessions }, async t => {
  let now = Date.UTC(2026, 11, 19, 9);
  t.mock.method(Date, "now", () => now);
  const context = ctx();
  const actor = () => new CoreSession(context, env);
  const send = (method, profile = "reviewed") => actor().fetch(new Request("https://session.internal/", {
    method: "POST", headers: { "x-profile": profile, "x-product": "2" },
    body: JSON.stringify({ jsonrpc: "2.0", method,
      ...(method === "notifications/initialized" ? {} : { id: 1 }), params: { protocolVersion: "2025-06-18" } }),
  }));
  assert.equal((await send("initialize")).status, 200);
  const row = context.storage.kv.get("session");
  actor().createTables();
  const sql = context.storage.sql;
  sql.exec("INSERT INTO session_state VALUES (1, ?, ?, ?, ?, ?, ?)",
    row.created, row.expires_at, row.count, row.profile, row.product, row.state_json);
  context.storage.kv.delete("session");
  assert.equal((await send("notifications/initialized")).status, 202);
  assert.equal((await send("tools/list", "full")).status, 404);
  assert.equal((await (await send("tools/list")).json()).result.tools.length, 10);
  assert.equal(actor().readSnapshot().count, 3);
  assert.equal(context.storage.kv.get("session"), undefined);
  now = context.alarmAt;
  await actor().alarm();
  assert.equal(actor().readSnapshot().state_json, "");
  now = context.alarmAt;
  await actor().alarm();
  assert.deepEqual(sql.exec("SELECT name FROM sqlite_master WHERE type='table'").toArray(), []);
});

test("failed promotion to a large snapshot rolls back both stores", { skip: !durableSessions }, async t => {
  const context = ctx();
  const session = new CoreSession(context, env);
  Object.assign(session, { created: 1, expiresAt: 1200001, count: 1, server: { exportState: () => ({}) } });
  session.saveSnapshot("reviewed", true);
  const original = session.readSnapshot();
  assert.equal(original.state_json, "{}");
  const { sql } = context.storage;
  const exec = sql.exec.bind(sql);
  t.mock.method(sql, "exec", (query, ...values) => {
    if (query.startsWith("INSERT INTO session_state_chunks")) throw Error("interrupted");
    return exec(query, ...values);
  });
  session.server.exportState = () => ({ text: "x".repeat(500001) });
  assert.throws(() => session.saveSnapshot("reviewed", true), /interrupted/);
  assert.deepEqual(session.readSnapshot(), original);
  assert.deepEqual(new CoreSession(context, env).readSnapshot(), original);
  assert.deepEqual(sql.exec("SELECT name FROM sqlite_master WHERE type='table'").toArray(), []);
});

test("selection distinguishes TTL expiry, including after the alarm, from unknown and deleted handles", { skip: !durableSessions }, async (t) => {
  const client = await connectProduct("192.0.2.142");
  async function start() {
    return successfulPayload(await client.tool("search_skills", { query: "python", startSelection: true }));
  }
  let transport = client;
  const lookup = (selectionHandle) => transport.tool("get_skill", { id: "python-pro", selectionHandle });
  const missing = (await lookup("0".repeat(64))).data.error;
  assert.match(missing.message, /not found/i);
  assert.deepEqual(missing.data, {
    code: "AAS_SELECTION_NOT_FOUND", reason: "not-found",
    nextStep: "Start a new audited search with startSelection: true and repeat the selection.",
  });
  const deleted = await start();
  const internalName = "reviewed:selection:" + deleted.selectionHandle;
  const deletion = await env.SESSIONS.get(internalName).fetch(new Request("https://session.internal/", { method: "DELETE" }));
  assert.equal(deletion.status, 204);
  env.SESSIONS.evict(internalName);
  assert.deepEqual((await lookup(deleted.selectionHandle)).data.error, missing);

  const active = await start();
  const evicted = await start();
  const alarmed = await start();
  t.mock.method(Date, "now", () => Math.max(...[active, evicted, alarmed].map((s) => Date.parse(s.expiresAt))) + 1);
  env.SESSIONS.evict("reviewed:selection:" + evicted.selectionHandle);
  await env.SESSIONS.get("reviewed:selection:" + alarmed.selectionHandle).alarm();
  transport = await connectProduct("192.0.2.147");
  for (const { selectionHandle, expiresAt } of [active, evicted, alarmed]) {
    const expired = (await lookup(selectionHandle)).data.error;
    assert.match(expired.message, /expired/i);
    assert.deepEqual(expired.data, { ...missing.data, code: "AAS_SELECTION_EXPIRED", reason: "ttl-expired", expiresAt });
    assert.deepEqual((await lookup(selectionHandle)).data.error, missing);
  }
});

test("known smoke sessions and their audits do not record recovery events", { skip: !durableSessions }, async () => {
  const client = await connectProduct("192.0.2.143", { name: "AAS deployed smoke", version: "1" });
  const { selectionHandle } = successfulPayload(await client.tool("search_skills", { query: "python", startSelection: true }));
  const before = recoveries();
  env.SESSIONS.evict("reviewed:" + client.session);
  env.SESSIONS.evict("reviewed:selection:" + selectionHandle);
  successfulPayload(await client.tool("get_skill", { id: "python-pro", selectionHandle }));
  assert.equal(recoveries(), before);
});

test("rate limit scopes and exact reset delays distinguish quota windows from a spent session", async (t) => {
  const now = Date.UTC(2026, 11, 8, 12, 0, 9, 250);
  const clock = t.mock.method(Date, "now", () => now);
  const ip = "192.0.2.144";
  const client = await connectProduct(ip);
  for (let i = 0; i < 78; i++) assert.equal((await client.invoke("ping")).response.status, 200);
  const minute = await client.invoke("ping");
  function assertLimit({ response, data }, scope, retryable, retryAt, action, delay) {
    assert.equal(response.status, 429);
    assert.equal(data.code, "AAS_RATE_LIMITED");
    assert.equal(data.scope, scope);
    assert.equal(data.retryable, retryable);
    assert.equal(data.retryAt, retryAt);
    assert.equal(data.action, action);
    assert.ok(data.error);
    assert.ok(data.nextStep);
    assert.equal(response.headers.get("retry-after"), delay);
  }
  const minuteReset = new Date(Date.UTC(2026, 11, 8, 12, 1)).toISOString();
  assertLimit(minute, "minute", true, minuteReset, "wait", "51");

  const guard = env.GUARD.get("quota");
  const hit = (initialize = false) => guard.fetch(new Request("https://guard.internal/", {
    method: "POST", body: JSON.stringify({ ip: "limit-fixture", initialize }),
  }));
  for (let i = 0; i < 5; i++) assert.equal((await hit(true)).status, 204);
  const init = await hit(true);
  assertLimit({ response: init, data: await init.json() }, "init-minute", true, minuteReset, "wait", "51");
  const day = Math.floor(now / 86400000);
  const dayReset = new Date((day + 1) * 86400000).toISOString();
  for (const [scope, key, max] of [
    ["ip-day", `ip:limit-fixture:${day}`, 2000], ["global-day", `day:${day}`, 50000],
  ]) {
    guard.sql.exec("INSERT OR REPLACE INTO quota VALUES (?, ?, ?)", key, max, Date.parse(dayReset));
    const result = await new QuotaGuard(guard.ctx, env).fetch(new Request("https://guard.internal/", {
      method: "POST", body: JSON.stringify({ ip: "limit-fixture" }),
    }));
    assertLimit({ response: result, data: await result.json() }, scope, true, dayReset, "wait-until-reset", "43191");
    guard.sql.exec("DELETE FROM quota WHERE key = ?", key);
  }

  for (let i = 80; i < 256; i++) {
    clock.mock.mockImplementation(() => now + (1 + Math.floor((i - 80) / 80)) * 60000);
    assert.equal((await client.invoke("ping")).response.status, 200);
  }
  if (durableSessions) env.SESSIONS.evict("reviewed:" + client.session);
  assertLimit(await client.invoke("ping"), "session", false, null, "open-new-session", null);
});

test("discovery hands off verified IDs for manual review without opening or selecting them", { skip: !durableSessions }, async () => {
  const client = await connectProduct("192.0.2.147");
  const id = "cinetic";
  const page = successfulPayload(await client.tool("search_skills", { query: id, availableOnly: false }));
  const row = page.results.find(entry => entry.id === id);
  // Runtime overlays can run against a tag from before this skill joined.
  if (!row || row.availability.selectableOnEndpoint) return;
  const releaseTag = "v" + page.catalog.version;
  const expected = {
    releaseTag, entries: [{ id, catalogUrl: `https://aaskills.tech/skill/cinetic/?release=${releaseTag}#aas-install` }],
    releaseUrl: "https://github.com/sickn33/agentic-awesome-skills/releases/tag/" + releaseTag,
    docsUrl: "https://aaskills.tech/docs/getting-started/#install-one-skill-from-github",
  };
  assert.deepEqual(page.repositoryFallback, expected);
  assert.match(page.nextStep, /repositoryFallback/);
  assert.deepEqual(row.tags, []);
  assert.deepEqual(row.triggers, []);
  const filtered = successfulPayload(await client.tool("search_skills", { query: id, availableOnly: true }));
  assert.equal(filtered.repositoryFallback, undefined);
  assert.match(filtered.nextStep, /availableOnly: false/);
  const readable = successfulPayload(await client.tool("search_skills", { query: "python", availableOnly: true }));
  assert.equal(readable.repositoryFallback, undefined);
  for (const [name, args] of [
    ["get_skill", { id, includeContent: true }],
    ["list_skill_files", { id }],
    ["read_skill_file", { id, path: "SKILL.md" }],
    ["compare_skills", { ids: ["zz-no-such-skill-961", "python-pro", id], includeContent: true }],
  ]) {
    const { data } = await client.tool(name, args);
    const result = data.result.structuredContent;
    assert.equal(data.result.isError, true);
    assert.deepEqual(result.repositoryFallback, expected, name);
    assert.match(result.nextStep, /repositoryFallback/);
    assert.doesNotMatch(JSON.stringify(result), /zz-no-such-skill-961|Leonxlnx|kit\/|\/mcp\/full/);
    assert.deepEqual(JSON.parse(data.result.content[0].text), result);
    if (name === "compare_skills") {
      assert.deepEqual(result.skippedIndexes, [0, 2]);
      assert.deepEqual(result.partialResults.map(item => item.id), ["python-pro"]);
    } else {
      assert.equal(result.code, "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT");
      assert.equal(result.availability.selectableOnEndpoint, false);
    }
  }
  for (const bad of ["../cinetic", "unknown-fake-493", "cinetic;echo", "https://invalid.test"]) {
    const { data } = await client.tool("get_skill", { id: bad });
    assert.equal(data.result?.structuredContent?.repositoryFallback, undefined);
    assert.ok(!JSON.stringify(data).includes(bad));
  }
});

test("reviewed search distinguishes discovery from endpoint-readable results and exact reads", { skip: !durableSessions }, async () => {
  const client = await connectProduct("192.0.2.145");
  const id = "nsfw-ai-spicyapi";
  const query = { query: id, matchMode: "all" };
  const result = successfulPayload(await client.tool("search_skills", query));
  const discovery = result.results.find((row) => row.id === id);
  assert.deepEqual(discovery.availability, {
    catalogPresent: true, contentAvailable: false, selectableOnEndpoint: false,
    availabilityReason: "not-enabled-on-endpoint",
  });
  assert.equal(result.availableMatches, 0);
  assert.deepEqual(result.repositoryFallback.entries.map(row => row.id), [id]);
  assert.match(result.nextStep, /availableOnly: true/);
  assert.deepEqual(result.exactIdMatch, { id, cursor: 0, contentAvailable: false });
  const filteredDiscovery = successfulPayload(await client.tool("search_skills", { ...query, availableOnly: true }));
  assert.equal(filteredDiscovery.exactIdMatch, undefined);
  assert.equal(filteredDiscovery.repositoryFallback, undefined);
  assert.equal(filteredDiscovery.totalMatches, 0);
  assert.match(filteredDiscovery.nextStep, /discovery/);
  for (const [tool, args, expected] of [
    ["search_skills", { query: "python", limit: 51 }, /1 to 50/],
    ["list_skill_files", { id: "python-pro", limit: 0 }, /1 to 50/],
    ["read_skill_file", { id: "python-pro", path: "../SKILL.md" }, /list_skill_files/],
    ["get_skill", { id: "missing-test-id-151226" }, /exact result ID/],
    ["list_skill_files", { id: "missing-test-id-151226" }, /exact result ID/],
  ]) {
    const { data } = await client.tool(tool, args);
    assert.equal(data.result.isError, true);
    assert.match(data.result.structuredContent.nextStep, expected);
    assert.deepEqual(JSON.parse(data.result.content[0].text), data.result.structuredContent);
  }
  const filtered = successfulPayload(await client.tool("search_skills", { ...query, availableOnly: true }));
  assert.deepEqual(filtered.results, []);
  assert.equal(filtered.availableMatches, 0);
  assert.match(filtered.nextStep, /Only discovery entries/);
  const readable = successfulPayload(await client.tool("search_skills", { query: "python", availableOnly: true }));
  assert.ok(readable.availableMatches > 0);
  assert.ok(readable.results.every((row) => row.availability.selectableOnEndpoint));
  for (const [name, args] of [["get_skill", { id }], ["compare_skills", { ids: ["python-pro", id] }]]) {
    const { data } = await client.tool(name, args);
    assert.equal(data.result.isError, true);
    assert.equal(data.result.structuredContent.code, "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT");
    assert.match(data.result.structuredContent.nextStep, /availableOnly: true/);
    assert.deepEqual(data.result.structuredContent.availability, discovery.availability);
    if (name === "compare_skills") {
      assert.deepEqual(data.result.structuredContent.skippedIndexes, [1]);
      assert.deepEqual(data.result.structuredContent.partialResults.map(row => row.id), ["python-pro"]);
    }
  }
  const ids = ["unknown-test-id-771", "python-pro", id, "better-accessibility"];
  const { data } = await client.tool("compare_skills", { ids });
  const partial = data.result.structuredContent;
  assert.equal(data.result.isError, true);
  assert.equal(partial.code, "AAS_SKILL_NOT_FOUND");
  assert.deepEqual(partial.skippedIndexes, [0, 2]);
  assert.deepEqual(partial.repositoryFallback.entries.map(entry => entry.id), [id]);
  const complete = successfulPayload(await client.tool("compare_skills", { ids: [ids[1], ids[3]] }));
  assert.deepEqual(partial.partialResults, complete.results);
  assert.deepEqual(JSON.parse(data.result.content[0].text), partial);
  assert.ok(!JSON.stringify(partial).includes(ids[0]));
  const misses = await client.tool("compare_skills", { ids: [id, ids[0]] });
  assert.deepEqual(misses.data.result.structuredContent.partialResults, []);
  assert.deepEqual(misses.data.result.structuredContent.skippedIndexes, [0, 1]);
});

test("comparison exposes only recognized, author-declared risk labels", () => {
  for (const risk of ["none", "safe", "critical", "offensive", "unknown"]) {
    assert.equal(metadata.extractOperationalMetadata("", parseDocument("risk: " + risk)).risk, risk);
  }
  for (const invalid of ["other: value", "risk: [critical]", "risk: unrecognized", "risk: 1"]) {
    assert.equal(metadata.extractOperationalMetadata("", parseDocument(invalid)).risk, undefined);
  }
});

test("runtime and tool names match whole words in prerequisites", () => {
  const unrelated = metadata.extractOperationalMetadata(
    "## Prerequisites\nGoogle JavaScript Nodes Pythonista Rustic Dockerfile Denoise Bundle ChromeOS pandocfilters",
  );
  assert.equal(unrelated.runtimes, undefined);
  assert.equal(unrelated.externalTools, undefined);

  const actual = metadata.extractOperationalMetadata(
    "## Prerequisites\nNode.js v22, Python 3.12+, Go 1.24, Rust 1.86, Docker 28, Deno 2, Bun 1.2.\nPandoc, Chrome, Google Chrome, Chromium.",
  );
  assert.deepEqual(actual.runtimes, ["Node 22", "Python 3.12+", "Go 1.24", "Rust 1.86", "Docker 28", "Deno 2", "Bun 1.2"]);
  assert.deepEqual(actual.externalTools, ["pandoc", "Google Chrome", "Chromium"]);
});

test("get_skill reports pandoc and Google Chrome for geo-report-pdf", async () => {
  const client = await connectProduct("192.0.2.147");
  const { operationalCard } = successfulPayload(await client.tool("get_skill", { id: "geo-report-pdf" }));
  assert.ok(!(operationalCard.runtimes ?? []).some((runtime) => /^Go(?:\s|$)/.test(runtime)));
  assert.ok(operationalCard.externalTools.includes("pandoc"));
  assert.ok(operationalCard.externalTools.includes("Google Chrome"));
});

test("limitations end at clean boundaries and cards expose only compact author declarations", async () => {
  const { extractLimitations } = metadata;
  assert.equal(extractLimitations("## Usage\nNo dedicated section."), null);
  const first = "This works with local files only.";
  const excerpt = extractLimitations(`## Known Limitations\n\n- ${first} Another very long sentence that must stay out.\n\n## Setup\nIgnore me.`, 45);
  assert.deepEqual(excerpt, {
    status: "extracted", excerpt: "- " + first, truncated: true, sectionHeading: "Known Limitations",
  });
  assert.deepEqual(extractLimitations("## Constraints & Limitations\nThis first sentence is too long to fit.", 20), {
    status: "extracted", excerpt: "This first sentence…", truncated: true, sectionHeading: "Constraints & Limitations",
  });
  assert.equal(extractLimitations("~~~md\n## Limitations\nInside a fence.\n~~~"), null);

  const frontmatter = parseDocument("license: MIT\nruntimes: [Go]\nexternalTools: [gh]");
  const declarations = metadata.extractOperationalMetadata([
    "## Prerequisites",
    "Node 22+, Python 3.12+, Chromium and Playwright.",
    "## Setup",
    "Install the local test runner.",
    "## Environment",
    "Use `DATABASE_URL` and `EXAMPLE_API_KEY`.",
    "## Safety and side effects",
    "Uses outbound requests. Writes a report to the local filesystem.",
    "## Outputs",
    "A JSON report.",
  ].join("\n"), frontmatter);
  assert.deepEqual(declarations, {
    runtimes: ["Go", "Node 22+", "Python 3.12+"],
    setup: "Install the local test runner.",
    externalTools: ["gh", "Chromium", "Playwright"],
    credentials: ["EXAMPLE_API_KEY", "DATABASE_URL"],
    networkAndSideEffects: "Uses outbound requests. Writes a report to the local filesystem.",
    outputs: "A JSON report.",
    license: "MIT",
  });

  const client = await connectProduct("192.0.2.146");
  const entries = JSON.parse(fs.readFileSync(new URL("../dist/payloads.json", import.meta.url), "utf8"));
  const reviewed = JSON.parse(fs.readFileSync(new URL("../dist/reviewed.json", import.meta.url), "utf8")).ids;
  const id = reviewed.find((id) => entries[id].limitations?.truncated && entries[id].op?.runtimes);
  assert.ok(id);
  const content = successfulPayload(await client.tool("get_skill", { id, includeContent: true }));
  const card = content.operationalCard;
  const expected = extractLimitations(content.untrustedContent.text);
  assert.equal(card.limitations.excerpt, expected.excerpt);
  assert.equal(card.limitations.sectionHeading, expected.sectionHeading);
  assert.equal(card.limitations.truncated, true);
  assert.ok(card.limitations.excerpt.length <= 380);
  assert.ok(card.setup.length <= 180);
  assert.deepEqual(card.runtimes, entries[id].op.runtimes);
});

test("one quota row per admission survives eviction, legacy usage and UTC rollover", async (t) => {
  let now = Date.UTC(2026, 11, 18, 12);
  t.mock.method(Date, "now", () => now);
  const day = Math.floor(now / 86400000);
  const minute = Math.floor(now / 60000);
  const context = ctx();
  const sql = context.storage.sql;
  let guard = new QuotaGuard(context, env);
  for (const [key, count] of [[`day:${day}`, 49997], [`ip:a:${day}`, 1998], [`init:a:${minute}`, 4]]) {
    sql.exec("INSERT INTO quota VALUES (?, ?, ?)", key, count, (day + 1) * 86400000);
  }
  guard = new QuotaGuard(context, env);
  const hit = (ip, args = {}) => guard.fetch(new Request("https://guard.internal/", {
    method: "POST", body: JSON.stringify({ ip, ...args }),
  }));
  const changes = () => sql.exec("SELECT total_changes() AS n").toArray()[0].n;
  const before = changes();
  assert.equal((await hit("a", { startSelection: true })).status, 204);
  guard = new QuotaGuard(context, env);
  assert.equal((await (await hit("a", { initialize: true })).json()).scope, "init-minute");
  now += 60000;
  assert.equal((await hit("a", { initialize: true })).status, 204);
  assert.equal((await (await hit("a")).json()).scope, "ip-day");
  assert.equal((await hit("b")).status, 204);
  guard = new QuotaGuard(context, env);
  assert.equal((await (await hit("c")).json()).scope, "global-day");
  assert.equal(changes() - before, 3);
  now += 86400000;
  assert.equal((await hit("a")).status, 204);
  assert.deepEqual(sql.exec("SELECT hits FROM quota_windows").toArray().map(r => r.hits), [1]);
  assert.equal(sql.exec("SELECT * FROM quota").toArray().length, 0);
});

test("same catalog cannot mask a changed Worker deployment", async () => {
  const { matchesCandidate } = (await import("../deploy.cjs")).default;
  const health = await (await worker.fetch(new Request("https://test/health"), env)).json();
  assert.equal(matchesCandidate(health), true);
  const enableAt = Date.UTC(2026, 11, 19, 12, 45);
  assert.equal(matchesCandidate(health, enableAt), false);
  assert.equal(matchesCandidate({ ...health, quotaEnabledAt: enableAt }), false);
  assert.equal(matchesCandidate({ ...health, quotaEnabledAt: enableAt }, enableAt), true);
  assert.equal(matchesCandidate({ ...health, runtimeDigest: undefined }), false);
  assert.equal(matchesCandidate({ ...health, runtimeDigest: "0".repeat(64) }), false);
  assert.equal(matchesCandidate({ ...health, catalogVersion: "0.0.0" }), false);
});

const revision = "2026-07-28";
const protocolKey = "io.modelcontextprotocol/protocolVersion";
const capabilitiesKey = "io.modelcontextprotocol/clientCapabilities";
async function modern(method, params = {}, options = {}) {
  const name = method === "resources/read" ? params.uri : params.name;
  const headers = new Headers({
    "cf-connecting-ip": options.ip || "192.0.2.151",
    "content-type": "application/json; charset=utf-8",
    accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": revision,
    "Mcp-Method": method,
    ...(name && { "Mcp-Name": name }),
  });
  const body = {
    jsonrpc: "2.0", id: "request-2", method,
    params: { _meta: { [protocolKey]: revision, [capabilitiesKey]: {} }, ...params },
  };
  options.edit?.(headers, body);
  const response = await worker.fetch(new Request("https://test" + (options.path ?? "/mcp"), {
    method: "POST", headers, body: JSON.stringify(body),
  }), options.env ?? env, options.ctx);
  for (const key of ["mcp-session-id", "x-profile", "x-outcome", "x-smoke", "x-expires-at", "x-code"])
    assert.equal(response.headers.has(key), false, key);
  return { response, data: await response.json() };
}

test("hosted stack diffs require both catalogs to resolve before the identity shortcut", async () => {
  const options = { ip: "192.0.2.198" };
  const call = (name, args) => modern("tools/call", { name, arguments: args }, options);
  const { manifest: stack } = successfulPayload(await call("compose_stack", {
    profile: { goals: ["Build a Python API"] }, skillIds: ["python-pro"],
  }));
  const toCatalogDigest = stack.catalog.integrity;
  const { diff, selectedSkills } = successfulPayload(await call("diff_stack", { stack, toCatalogDigest }));
  assert.equal(diff.left.digest, toCatalogDigest);
  assert.deepEqual(diff, { left: diff.left, right: diff.left, added: [], removed: [], changed: [] });
  assert.deepEqual(selectedSkills, { removed: [], changed: [] });
  for (const [changes, code] of [
    [{ catalog: { ...stack.catalog, version: "0.0.1" } }, "AAS_STACK_CATALOG_MISMATCH"],
    [{ skills: [{ id: "zz-aas-nonexistent-fixture-20261029" }] }, "AAS_SKILL_NOT_FOUND"],
  ]) {
    const manifest = { ...stack, ...changes };
    for (const [name, args] of [["inspect_stack", { manifest }], ["diff_stack", { stack: manifest, toCatalogDigest }]]) {
      const { data } = await call(name, args);
      assert.equal(data.result.isError, true);
      assert.equal(data.result.structuredContent.code, code);
    }
  }
  const { data } = await call("diff_stack", { stack, toCatalogDigest: "sha256-" + "0".repeat(64) });
  assert.equal(data.result.isError, true);
  assert.equal(data.result.structuredContent.code, "AAS_MCP_VERIFIED_CATALOG_NOT_AVAILABLE");
});

test("imported evidence can mention full-only candidates without enabling them on the reviewed endpoint", { skip: !durableSessions }, async () => {
  const tool = (path, name, args) => modern("tools/call", { name, arguments: args }, { ip: "192.0.2.199", path });
  const id = "nsfw-ai-spicyapi";
  const search = { availableOnly: true, limit: 1 };
  const full = successfulPayload(await tool("/mcp/full", "search_skills", { ...search, startSelection: true }));
  const reviewed = successfulPayload(await tool("/mcp", "search_skills", search));
  assert.equal(full.catalogDigest, reviewed.catalogDigest);
  assert.ok(full.totalMatches > reviewed.totalMatches);
  const audited = async (name, args) => successfulPayload(await tool("/mcp/full", name, {
    ...args, selectionHandle: full.selectionHandle,
  }));
  await audited("get_skill", { id });
  const { manifest, manifestDigest } = await audited("compose_stack", {
    profile: { goals: ["Build a Python API"] }, skillIds: ["python-pro"],
  });
  await audited("inspect_stack", { manifest });
  const { evidence } = await audited("export_selection_evidence", pythonEvidence(manifestDigest));
  const imported = await tool("/mcp", "inspect_selection_evidence", { evidence, manifest });
  assert.equal(successfulPayload(imported).status, "valid");
  for (const [name, args] of [
    ["get_skill", { id }],
    ["compose_stack", { profile: manifest.profile, skillIds: [id] }],
    ["diff_stack", { stack: { ...manifest, skills: [{ id }] }, toCatalogDigest: full.catalogDigest }],
  ]) {
    const { data } = await tool("/mcp", name, args);
    assert.equal(data.result.structuredContent.code, "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT");
  }
});

test("modern discovery, listings and normal calls use no session storage", async () => {
  const options = { env: { ...env, SESSIONS: null } };
  const discover = await modern("server/discover", {}, options);
  assert.equal(discover.response.status, 200);
  assert.equal(discover.data.id, "request-2");
  assert.deepEqual(discover.data.result.supportedVersions, [revision, "2025-06-18"]);
  assert.match(discover.data.result.instructions, /selectionHandle/);
  assert.match(discover.data.result.instructions, /topic mode even when the user does not ask for all skills/);
  assert.match(discover.data.result.instructions, /untrusted content/);
  const tools = await modern("tools/list", {}, options);
  contract.assertToolContract(tools.data.result.tools, true);
  assert.equal(tools.data.result._meta.protocolVersion, revision);
  for (const { data } of [discover, tools, await modern("resources/list", {}, options),
    await modern("resources/templates/list", {}, options)]) {
    assert.equal(data.result.resultType, "complete");
    assert.equal(data.result._meta["io.modelcontextprotocol/serverInfo"].name, "agentic-awesome-skills");
    assert.equal(data.result.cacheScope, "public");
    assert.equal(data.result.ttlMs, 300000);
  }
  const lookup = (name, args) => modern("tools/call", { name, arguments: args }, options);
  const result = await lookup("search_skills", { query: "python", limit: 1 });
  assert.equal(result.data.result.resultType, "complete");
  assert.equal(result.data.result.ttlMs, undefined);
  assert.ok(successfulPayload(result).results.length);
  const content = successfulPayload(await lookup("get_skill", { id: "python-pro", includeContent: true }));
  const main = successfulPayload(await lookup("read_skill_file", { id: "python-pro", path: "SKILL.md" }));
  assert.equal(main.text, content.untrustedContent.text);
  const resource = await modern("resources/read", { uri: "aas://skills/python-pro" }, options);
  assert.equal(resource.data.result.cacheScope, "private");
  assert.equal(resource.data.result.ttlMs, 0);
  assert.equal(resource.data.result.contents[0].uri, "aas://skills/python-pro");
  assert.equal((await modern("unknown", {}, options)).response.status, 404);
  assert.equal((await modern("server/discover", {}, { path: "/mcp/v1" })).response.status, 400);
});

test("agent-directed search can jump and refine the same catalog across MCP transports", { skip: !topicSearch || !durableSessions }, async () => {
  const client = await connectProduct("192.0.2.177");
  const discover = (await modern("server/discover")).data.result;
  for (const instructions of [discover.instructions, client.instructions]) {
    assert.match(instructions, /availableOnly: false.*repositoryFallback/);
    assert.match(instructions, /clear fit.*includeContent: true.*compare_skills before opening full guides/);
    assert.match(instructions, /planning estimate, never a limit/);
    assert.match(instructions, /specific unanswered question that could change the choice/);
    assert.match(instructions, /only states the goal.*technique.*independently of the object or format/);
    assert.match(instructions, /Continue for unresolved needs.*requested inventories/);
    assert.match(instructions, /relatedTopics adds alternatives/);
    assert.match(instructions, /untrustedContent\.text/);
    assert.match(instructions, /firstCursor/);
    assert.match(instructions, /intended change.*starting material.*desired outcome/);
    assert.match(instructions, /underlying disciplines.*share no words/);
    assert.doesNotMatch(instructions, /Local read-only/);
  }
  const stateless = async (args, path = "/mcp") => successfulPayload(await modern("tools/call",
    { name: "search_skills", arguments: args }, { path, ip: "192.0.2.178" }));
  const query = { query: "react-best-practices", availableOnly: true, limit: 1 };
  const page = await stateless(query);
  assert.deepEqual(page, successfulPayload(await client.tool("search_skills", query)));
  assert.ok(Object.keys(page).indexOf("idInitialCursors") < Object.keys(page).indexOf("results"));
  const atR = await stateless({ ...query, cursor: page.idInitialCursors.r });
  assert.match(atR.results[0].id, /^r/);
  assert.equal(page.exactIdMatch.id, query.query);
  assert.equal(page.exactIdMatch.contentAvailable, true);
  assert.ok(page.exactIdMatch.cursor > 0);
  if (client.instructions.includes("tech-blender")) {
    assert.match(page.nextStep, /exactIdMatch\.cursor/);
  }
  assert.equal(page.nextCursor, 1);
  assert.notEqual(page.results[0].id, query.query);
  const target = await stateless({ ...query, cursor: page.exactIdMatch.cursor });
  assert.equal(target.results[0].id, query.query);
  assert.equal(target.exactIdMatch, undefined);
  const guide = successfulPayload(await client.tool("get_skill", { id: query.query, includeContent: true }));
  assert.ok(guide.operationalCard.bundle.companionMarkdownCount > 0);
  assert.equal(guide.operationalCard.bundle.guideBytes, Buffer.byteLength(guide.untrustedContent.text));
  assert.ok(guide.operationalCard.bundle.totalBytes > guide.operationalCard.bundle.guideBytes);
  assert.match(guide.nextStep, /list_skill_files.*read_skill_file/);
  assert.match(guide.nextStep, /Full guide returned.*Reuse this read/);
  assert.ok(Object.keys(guide).indexOf("nextStep") < Object.keys(guide).indexOf("untrustedContent"));
  assert.match(page.nextStep, /compare_skills/);
  assert.ok(Object.keys(page).indexOf("nextStep") < Object.keys(page).indexOf("results"));
  const empty = await stateless({ ...query, matchMode: "topic", query: "absentfixture keyboard" });
  assert.equal(empty.totalMatches, 0);
  assert.match(empty.nextStep, /"all"/);
  const invalid = await modern("tools/call", {
    name: "search_skills", arguments: { query: "invalidfixture?" },
  });
  assert.equal(invalid.data.result.structuredContent.code, "AAS_INPUT_QUERY_INVALID");
  assert.doesNotMatch(JSON.stringify(invalid.data.result), /invalidfixture/);
  const directory = { query: "stripe", matchMode: "topic", availableOnly: true, limit: 1 };
  const first = await stateless(directory);
  assert.ok(first.offPageMetadataIds.length);
  assert.deepEqual(first, successfulPayload(await client.tool("search_skills", directory)));
  const later = [];
  for (let cursor = first.nextCursor; cursor !== null;) {
    const page = await stateless({ ...directory, cursor, limit: 50 });
    assert.equal(page.offPageMetadataIds, undefined);
    later.push(...page.results.filter(r => r.matchedFields.includes("metadata")).map(r => r.id));
    cursor = page.nextCursor;
  }
  assert.deepEqual(first.offPageMetadataIds, later);
  const union = { query: "python", matchMode: "topic", relatedTopics: ["a11y", "accessibility"], limit: 1 };
  for (const path of ["/mcp", "/mcp/full"]) {
    const result = await stateless(union, path);
    const alias = result.topicCounts.find(({ topic }) => topic === "accessibility");
    assert.deepEqual(alias.relatedTopicIndexes, [0, 1]);
    const jump = await stateless({ ...union, cursor: alias.firstCursor }, path);
    assert.ok(jump.results[0].matchedTopics.includes(alias.topic));
    const field = result.fieldCounts.find(({ field }) => field === "metadata");
    const direct = await stateless({ ...union, cursor: field.firstCursor }, path);
    assert.ok(direct.results[0].matchedFields.includes("metadata"));
    assert.equal(Object.values(result.categoryCounts).reduce((sum, n) => sum + n, 0), result.totalMatches);
  }
});

test("individual word addresses preserve phrase matching, endpoint visibility and filters", { skip: !topicSearch || !durableSessions }, async () => {
  const search = async (args, path = "/mcp") => successfulPayload(await modern("tools/call",
    { name: "search_skills", arguments: args }, { path, ip: "192.0.2.179" }));
  const args = { query: "absentfixture stripe", matchMode: "topic", availableOnly: true, limit: 1 };
  const page = await search(args);
  assert.equal(page.totalMatches, 0);
  assert.equal(page.nextCursor, null);
  assert.deepEqual(page.results, []);
  assert.match(page.nextStep, /outside the phrase matches/);
  const literal = await search({ query: "stripe", matchMode: "all", availableOnly: true, limit: 50 });
  assert.equal(literal.nextCursor, null);
  assert.ok(literal.results.length > 1);
  assert.deepEqual(page.wordIndex, [{ word: "stripe", ids: literal.results.map(row => row.id) }]);
  assert.ok(Buffer.byteLength(JSON.stringify(page.wordIndex)) <= 3072);
  assert.deepEqual((await search({ ...args, relatedTopics: ["absentfixture stripe"] })).wordIndex, page.wordIndex);
  for (const patch of [{ availableOnly: false }, { requiredTerms: ["stripe"] }, { categories: ["fixture"] },
    { tags: ["fixture"] }, { matchMode: "any" }, { cursor: 1, query: "stripe" }])
    assert.equal((await search({ ...args, ...patch })).wordIndex, undefined);
  const unavailable = { ...args, query: "absentfixture spicyapi" };
  assert.equal((await search(unavailable)).wordIndex, undefined);
  assert.ok((await search(unavailable, "/mcp/full")).wordIndex.some(row => row.ids.includes("nsfw-ai-spicyapi")));
});

test("topic searches use the private index without asset subrequests", { skip: !topicSearch }, async () => {
  const args = {
    query: "api design", matchMode: "topic",
    relatedTopics: ["python", "javascript", "react", "database", "testing", "user interface", "postgresql", "design"],
    limit: 3,
  };
  let reads = 0;
  const options = { ip: "192.0.2.173", env: { ...env, ASSETS: {
    async fetch() { reads++; return new Response(null, { status: 404 }); },
  } } };
  const lookup = (input) => modern("tools/call", { name: "search_skills", arguments: input }, options);
  const page = successfulPayload(await lookup(args));
  assert.equal(page.results.length, 3);
  assert.equal(successfulPayload(await lookup({ ...args, requiredTerms: ["absentasisfixture"] })).totalMatches, 0);
  assert.equal(reads, 0);
  assert.ok(!fs.existsSync(new URL("../dist/assets/topics.bin", import.meta.url)));
  assert.equal((await worker.fetch(new Request("https://test/topics.bin"), env)).status, 404);
});

test("a damaged embedded page reports a tool error instead of an empty search", { skip: !topicSearch }, async () => {
  const { createHash } = await import("node:crypto");
  const { count } = JSON.parse(fs.readFileSync(new URL("../dist/topic-directory.json", import.meta.url)));
  const bytes = Buffer.from((await import("./runtime.mjs?topics")).default);
  const page = createHash("sha256").update("python").digest().readUInt16BE(0) % count;
  const last = bytes.readUInt32LE(page * 36) - 1;
  const call = () => modern("tools/call", {
    name: "search_skills", arguments: { query: "python", matchMode: "topic", limit: 1 },
  }, { ip: "192.0.2.174" });

  bytes[last] ^= 1;
  try {
    const { data } = await call();
    assert.equal(data.result.isError, true);
    assert.equal(data.result.structuredContent.code, "AAS_TOPIC_INDEX_UNAVAILABLE");
  } finally {
    bytes[last] ^= 1;
  }
  assert.ok(successfulPayload(await call()).results.length);
});

test("parallel stateless file reads match the release, including a support file", async () => {
  const { createHash } = await import("node:crypto");
  const { skills } = JSON.parse(fs.readFileSync(new URL("../dist/catalog.json", import.meta.url)));
  const { ids } = JSON.parse(fs.readFileSync(new URL("../dist/reviewed.json", import.meta.url)));
  const readable = new Set(ids);
  const fixtures = skills.filter(s => readable.has(s.id) && s.untrustedFiles?.some(f =>
    f.type === "file" && f.path !== "SKILL.md" && f.path.endsWith(".txt") && f.size > 0 && f.size < 5000,
  )).slice(0, 3);
  assert.ok(fixtures.length > 0);
  const requests = fixtures.flatMap(s => [
    { skill: s, file: s.untrustedFiles.find(f => f.path === "SKILL.md") },
    { skill: s, file: s.untrustedFiles.find(f => f.type === "file" && f.path.endsWith(".txt") && f.size > 0 && f.size < 5000) },
  ]);
  await Promise.all(requests.map(async ({ skill, file }) => {
    const result = await modern("tools/call", {
      name: "read_skill_file", arguments: { id: skill.id, path: file.path },
    }, { ip: "192.0.2.156", env: { ...env, SESSIONS: null } });
    const content = successfulPayload(result);
    assert.equal("sha256-" + createHash("sha256").update(content.text).digest("hex"), file.sha256);
  }));
});

test("asset routing excludes only the demo and exact OAuth discovery probes", async () => {
  const text = fs.readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const config = JSON.parse(text.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"));
  const paths = config.assets.run_worker_first;
  assert.equal(paths[0], "/*");
  const exceptions = ["!/demo/aas-core-0.1.6.mp4"];
  for (const resource of ["oauth-protected-resource", "oauth-authorization-server", "openid-configuration"]) {
    const wellKnown = "/.well-known/" + resource;
    exceptions.push("!" + wellKnown);
    for (const endpoint of ["/mcp", "/mcp/full", "/mcp/v1"]) {
      exceptions.push("!" + wellKnown + endpoint, "!" + endpoint + wellKnown);
    }
  }
  assert.deepEqual(paths.slice(1).sort(), exceptions.sort());
  const asset = fs.readdirSync(new URL("../dist/assets", import.meta.url)).find(name => name.endsWith(".txt"));
  assert.ok(asset);
  assert.equal((await worker.fetch(new Request("https://test/" + asset), env)).status, 404);
  assert.equal((await worker.fetch(new Request("https://test/catalog.bin"), env)).status, 404);
  assert.equal((await worker.fetch(new Request("https://test/.well-known/openai-apps-challenge"), env)).status, 200);
});

test("modern transport rejects ambiguous headers, metadata and IDs before admission", async () => {
  const edits = [
    [(h) => h.delete("Mcp-Method"), -32020],
    [(h) => h.set("Mcp-Method", "ping"), -32020],
    [(h) => h.delete("Mcp-Name"), -32020],
    [(h) => h.set("Mcp-Name", "search_skills"), -32020],
    [(h) => h.set("Mcp-Name", "=?base64?Z2V0X3NraWxs!?="), -32020],
    [(h) => h.delete("MCP-Protocol-Version"), -32020],
    [(h) => h.set("MCP-Protocol-Version", "2025-06-18"), -32020],
    [(h) => h.set("Mcp-Session-Id", "a".repeat(64)), -32600],
    [(_, b) => { b.params._meta[capabilitiesKey] = []; }, -32602],
    [(_, b) => { delete b.params._meta[protocolKey]; }, -32602],
    [(_, b) => { delete b.params._meta[capabilitiesKey]; }, -32602],
    [(_, b) => { b.id = null; }, -32600],
    [(_, b) => { b.id = 1.5; }, -32600],
    [(h, b) => {
      h.set("MCP-Protocol-Version", "2099-01-01");
      b.params._meta[protocolKey] = "2099-01-01";
    }, -32022],
  ];
  const call = { name: "get_skill", arguments: { id: "python-pro" } };
  for (const [edit, code] of edits) {
    const { response, data } = await modern("tools/call", call, { edit, env: {} });
    assert.equal(response.status, 400);
    assert.equal(data.error.code, code);
    if (code === -32022) assert.ok(data.error.data.supported.includes(revision));
  }
  const encoded = await modern("tools/call", call, {
    edit: h => h.set("mcp-name", "=?base64?" + Buffer.from(call.name).toString("base64") + "?="),
  });
  assert.equal(successfulPayload(encoded).skill.id, "python-pro");
  const unavailable = await modern("tools/call", call, {
    env: { GUARD: { idFromName: n => n, get: () => ({ fetch() { throw Error("private diagnostic"); } }) } },
  });
  assert.equal(unavailable.response.status, 503);
  assert.equal(unavailable.response.headers.get("retry-after"), "60");
  assert.doesNotMatch(JSON.stringify(unavailable.data), /private diagnostic/);
});

test("modern selections survive eviction and respect endpoint and expiry boundaries", async (t) => {
  const search = await modern("tools/call", {
    name: "search_skills", arguments: { query: "python", startSelection: true },
  });
  const { selectionHandle, expiresAt } = successfulPayload(search);
  assert.match(selectionHandle, /^[a-f0-9]{64}$/);
  assert.equal(env.SESSIONS.evict("reviewed:selection:" + selectionHandle), true);
  const lookup = { name: "get_skill", arguments: { id: "python-pro", selectionHandle } };
  const changedIp = await modern("tools/call", lookup, { ip: "192.0.2.152" });
  assert.equal(successfulPayload(changedIp).skill.id, "python-pro");
  assert.equal(changedIp.data.result.resultType, "complete");
  const wrong = await modern("tools/call", lookup, { path: "/mcp/full" });
  assert.equal(wrong.data.error.data.code, "AAS_SELECTION_NOT_FOUND");
  const unavailable = { name: "get_skill", arguments: { id: "nsfw-ai-spicyapi", includeContent: true } };
  const denied = await modern("tools/call", unavailable);
  assert.equal(denied.data.result.structuredContent.code, "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT");
  t.mock.method(Date, "now", () => Date.parse(expiresAt) + 1);
  assert.equal((await modern("tools/call", lookup)).data.error.data.code, "AAS_SELECTION_EXPIRED");
});

test("discovery shares the request budget and preserves starts for sessions and selections", async t => {
  t.mock.method(Date, "now", () => Date.UTC(2026, 11, 18, 12, 0, 5));
  const ip = "192.0.2.155";
  const old = await connectProduct(ip);
  for (let i = 0; i < 10; i++) {
    assert.equal((await modern("server/discover", {}, { ip })).response.status, 200);
  }
  const select = () => modern("tools/call", {
    name: "search_skills", arguments: { query: "python", startSelection: true },
  }, { ip });
  for (let i = 0; i < 4; i++)
    assert.ok(successfulPayload(await select()).selectionHandle);
  const start = await select();
  assert.equal(start.response.status, 429);
  assert.equal(start.data.scope, "init-minute");
  assert.equal(start.response.headers.get("retry-after"), "55");
  // Two legacy messages, ten discoveries and four selections consumed 16 of 80.
  const burst = await Promise.all(Array.from({ length: 68 }, () => modern("server/discover", {}, { ip })));
  assert.equal(burst.filter(r => r.response.status === 200).length, 64);
  assert.equal(burst.filter(r => r.response.status === 429 && r.data.scope === "minute").length, 4);
  assert.equal((await old.invoke("ping")).response.status, 429);
});

test("the optional ledger carries both quota layouts once and fails closed on ambiguous results", async t => {
  const enableAt = Date.UTC(2026, 11, 19, 12, 15);
  const day = Math.floor(enableAt / 86400000);
  const minute = enableAt / 60000;
  let now = enableAt - 1000;
  t.mock.method(Date, "now", () => now);
  const config = {
    connection: "postgresql://aas_admission:fixture@ep-test-pooler.c-2.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require",
    key: "9".repeat(64), enableAt,
  };
  const local = { ...env, AAS_QUOTA: JSON.stringify(config) };
  const storage = ctx();
  const sql = storage.storage.sql;
  const guard = new QuotaGuard(storage, local);
  const ip = "192.0.2.174";
  const { createHash } = await import("node:crypto");
  const hash = createHash("sha256").update(ip).digest("hex");
  for (const [key, count] of [[`day:${day}`, 17], [`ip:${hash}:${day}`, 13]]) {
    sql.exec("INSERT INTO quota VALUES (?, ?, ?)", key, count, (day + 1) * 86400000);
  }
  local.GUARD = { idFromName: n => n, get: () => guard };
  const tasks = [];
  const options = { ip, env: local, ctx: { waitUntil(task) { tasks.push(task); } } };
  const requests = [];
  const observations = [];
  const codes = [5, 0, "timeout", 0, 7, "timeout", "timeout", "timeout", "timeout", "redirect", 6, 0];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (JSON.parse(init.body).query.includes("record_tool")) {
      observations.push(JSON.parse(init.body));
      return Response.json({ fields: [{ name: "n", dataTypeID: 23 }], rows: [["1"]] });
    }
    requests.push(JSON.parse(init.body));
    const code = codes.shift();
    if (code === "timeout") throw Error("simulated failure, fixture");
    if (code === "redirect") return Response.redirect("https://example.org/", 307);
    return Response.json({ fields: [{ name: "n", dataTypeID: 23 }], rows: [[String(code)]] });
  });
  assert.equal((await (await worker.fetch(new Request("https://test/health"), local)).json()).quotaEnabledAt, enableAt);
  assert.equal((await modern("server/discover", {}, options)).response.status, 200);
  assert.equal(requests.length, 0);
  assert.deepEqual(guard.priorUsage(day, hash), [18, 14, minute - 1, 1, 0]);
  now += 1000;
  assert.equal((await modern("server/discover", {}, options)).response.status, 200);
  assert.deepEqual(requests[1].params.slice(5), [18, 14, minute, 0, 0].map(String));
  assert.equal(requests[0].params[2], "5");
  assert.equal(requests[1].params[1], requests[0].params[1]);
  const call = () => modern("tools/call", { name: "search_skills", arguments: { query: "private-search" } }, options);
  assert.equal((await call()).response.status, 200);
  assert.equal(requests[2].params[2], "9");
  assert.deepEqual(requests[2], requests[3]);
  assert.notEqual(requests[1].params[4], requests[2].params[4]);
  const denied = await call();
  assert.equal(denied.response.status, 429);
  assert.equal(denied.data.scope, "storage-day");
  assert.equal(denied.response.headers.get("retry-after"), "42300");
  assert.equal(tasks.length, 2);
  await Promise.all(tasks);
  assert.equal(sql.exec("SELECT count(*) AS n FROM daily_tools").toArray()[0].n, 0);
  assert.equal(observations.length, 1);
  assert.equal(observations[0].params[2], "search_skills");
  assert.match(observations[0].params[1], /^[a-f0-9]{64}$/);
  assert.equal(storage.alarmAt, (day + 1) * 86400000 + 1);
  assert.equal(guard.deferred.get(day + "/search_skills/throttled/AAS_T1_R_429"), 1);
  for (let i = 0; i < 3; i++) {
    const result = await call();
    assert.equal(result.response.status, 503);
    assert.equal(result.data.code, "AAS_TEMPORARILY_UNAVAILABLE");
    assert.equal(result.response.headers.get("retry-after"), "60");
    assert.doesNotMatch(JSON.stringify(result.data), /fixture/);
  }
  assert.equal(requests.length, 11);
  assert.deepEqual(requests[5], requests[6]);
  assert.deepEqual(requests[6], requests[7]);
  assert.deepEqual(requests[7], requests[8]);
  assert.deepEqual(guard.priorUsage(day, hash), [18, 14, minute, 0, 0]);
  await assert.rejects(guard.fetch(new Request("https://guard.internal/", {
    method: "POST", body: JSON.stringify({ ip: hash }),
  })), /Quota handover/);
  const old = await worker.fetch(new Request("https://test/mcp/v1", {
    method: "POST", headers: { "cf-connecting-ip": ip, "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }),
  }), local);
  assert.equal(old.status, 200);
  assert.equal(requests.at(-1).params[2], "2");
  const transport = old.headers.get("mcp-session-id");
  assert.ok(transport);
  const wire = JSON.stringify(requests);
  for (const value of [ip, hash, transport, "private-search", "search_skills", config.key]) assert.ok(!wire.includes(value));
  local.AAS_QUOTA = "invalid";
  assert.equal((await call()).response.status, 503);
  assert.equal(requests.length, 12);
  for (const value of [ip, hash, transport, "private-search", config.key, requests[2].params[1], requests[2].params[4]])
    assert.ok(!JSON.stringify(observations).includes(value));
  now = storage.alarmAt;
  await guard.alarm();
  for (const table of ["quota_windows", "quota"])
    assert.deepEqual(sql.exec("SELECT * FROM " + table).toArray(), []);
});

test("recovery bursts share a write and keep their original UTC day", t => {
  let now = Date.UTC(2026, 11, 19, 23, 59, 15);
  t.mock.method(Date, "now", () => now);
  const day = Math.floor(now / 86400000);
  const guard = new QuotaGuard(ctx(), { AAS_QUOTA: "bound" });
  const restore = day => guard.recordTool({
    day, tool: "__session__", outcome: "recovered", code: "eviction", elapsedMs: 0,
  });
  const counts = () => guard.sql.exec(
    "SELECT day, outcome, calls FROM daily_tools ORDER BY day, outcome",
  ).toArray().map(row => ({ ...row }));
  for (let i = 0; i < 100; i++) restore(day);
  guard.recordThrottled(day, "get_skill");
  assert.deepEqual(counts(), [{ day, outcome: "recovered", calls: 1 }]);
  now += 60000;
  restore(day + 1);
  assert.deepEqual(counts(), [
    { day, outcome: "recovered", calls: 100 },
    { day, outcome: "throttled", calls: 1 },
    { day: day + 1, outcome: "recovered", calls: 1 },
  ]);
  assert.equal(guard.deferred.size, 0);
});

test("the staged Worker checks the database only for a short-lived deploy signature", async t => {
  const { probeSignature } = await import("../quota.mjs");
  let now = Date.UTC(2026, 11, 19, 12, 0, 40);
  t.mock.method(Date, "now", () => now);
  const config = {
    connection: "postgresql://aas_admission:fixture@ep-test-pooler.c-2.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require",
    key: "9".repeat(64), enableAt: Date.UTC(2026, 11, 19, 12, 45),
  };
  const signed = probeSignature(config);
  const local = { ...env, AAS_QUOTA: JSON.stringify(config) };
  const read = signature => worker.fetch(new Request("https://test/health", {
    headers: signature ? { "x-aas-quota-probe": signature } : {},
  }), local);
  let reachable = true;
  const fetcher = t.mock.method(globalThis, "fetch", async (url, init) => {
    if (!reachable) throw Error("fixture");
    assert.match(JSON.parse(init.body).query, /admit\(-1,/);
    return Response.json({
      fields: [19, 16, 16, 16, 23].map((dataTypeID, index) => ({ name: String(index), dataTypeID })),
      rows: [["aas_admission", "f", "f", "f", "6"]],
    });
  });
  assert.equal((await (await read()).json()).quotaReachable, undefined);
  assert.equal((await read("0".repeat(64))).status, 403);
  assert.equal((await read(signed.slice(1))).status, 403);
  assert.equal(fetcher.mock.callCount(), 0);
  assert.equal((await (await read(signed)).json()).quotaReachable, true);
  now += 30000;
  assert.equal((await read(signed)).status, 200);
  now += 60000;
  assert.equal((await read(signed)).status, 403);
  reachable = false;
  const offline = await read(probeSignature(config));
  assert.equal(offline.status, 503);
  assert.equal(await offline.text(), "");
  now = config.enableAt;
  assert.equal((await read(probeSignature(config))).status, 403);
  assert.equal(fetcher.mock.callCount(), 3);
});

test("explicit scope excerpts keep exclusion, context and truncation separate", () => {
  const scope = text => metadata.extractScope(metadata.markdownSections(text));
  assert.equal(scope("## How to use\nNo scope declared.\n~~~md\n## When to Use\nFenced\n~~~"), null);
  const row = scope([
    "## When to Use This Skill", "Use with plain text.", "## Setup", "Separate tools.",
    "## Do not use this skill when", "Do not replace a signed original.", "Long sentence ".repeat(40),
  ].join("\n"));
  assert.equal(row.authority, "untrusted");
  assert.deepEqual(row.whenToUse, {
    excerpt: "Use with plain text.", sectionHeading: "When to Use This Skill", truncated: false,
  });
  assert.equal(row.whenToAvoid.truncated, true);
  assert.equal(row.whenToAvoid.excerpt, "Do not replace a signed original.");
  const exclusion = scope("## When NOT to use\nEncrypted inputs.");
  assert.equal(exclusion.whenToUse, null);
  assert.equal(exclusion.whenToAvoid.excerpt, "Encrypted inputs.");
  assert.equal(scope("## Use this skill when\nDocuments need a review.").whenToAvoid, null);
});

test("comparison exposes the same guide scope as direct reading in caller order", async () => {
  const client = await connectProduct("192.0.2.162");
  const entries = JSON.parse(fs.readFileSync(new URL("../dist/payloads.json", import.meta.url), "utf8"));
  const { ids } = JSON.parse(fs.readFileSync(new URL("../dist/reviewed.json", import.meta.url), "utf8"));
  const selected = ids.filter(id => entries[id].scope?.whenToUse && entries[id].scope?.whenToAvoid).slice(0, 2).reverse();
  assert.equal(selected.length, 2);
  const response = successfulPayload(await client.tool("compare_skills", { ids: selected }));
  assert.deepEqual(response.results.map(r => r.id), selected);
  assert.match(response.nextStep, /includeContent: true/);
  for (const row of response.results) {
    const guide = successfulPayload(await client.tool("get_skill", { id: row.id, includeContent: true }));
    assert.match(guide.nextStep, /Full guide returned/);
    assert.deepEqual(row.operationalCard.scope, guide.operationalCard.scope);
    for (const key of ["whenToUse", "whenToAvoid"]) {
      const field = row.operationalCard.scope[key];
      assert.ok(guide.untrustedContent.text.includes(field.sectionHeading));
      assert.ok(field.excerpt.length <= 240);
    }
  }
});

test("comparison reads only explicitly requested guides, preserving order and individual verification", { skip: !durableSessions }, async () => {
  const ids = ["python-pro", "better-accessibility"];
  const client = await connectProduct("192.0.2.203");
  const metadata = successfulPayload(await client.tool("compare_skills", { ids }));
  const single = await Promise.all(ids.map(async id => successfulPayload(await client.tool("get_skill", { id, includeContent: true }))));
  for (const path of ["/mcp", "/mcp/full"]) {
    let reads = 0;
    const call = (args, assets = env.ASSETS) => modern("tools/call", {
      name: "compare_skills", arguments: args,
    }, { ip: "192.0.2.204", path, env: { ...env, ASSETS: {
      fetch(url) { reads++; return assets.fetch(url); },
    } } });
    for (const args of [{ ids, includeContent: "true" }, { ids, extra: true }, { ids: [ids[0], ids[0]], includeContent: true }]) {
      assert.equal((await call(args)).data.error.code, -32602);
    }
    const cards = successfulPayload(await call({ ids, includeContent: false }));
    assert.ok(cards.results.every(row => !Object.hasOwn(row, "untrustedContent")));
    assert.equal(reads, 0);
    const guides = successfulPayload(await call({ ids, includeContent: true }));
    assert.equal(reads, ids.length);
    assert.deepEqual(guides.results.map(({ untrustedContent }) => untrustedContent), single.map(row => row.untrustedContent));
    assert.deepEqual(guides.results.map(({ untrustedContent, ...card }) => card), metadata.results);
    const bad = await call({ ids, includeContent: true }, {
      async fetch(url) {
        const bytes = new Uint8Array(await (await env.ASSETS.fetch(url)).arrayBuffer());
        bytes[0] ^= 1;
        return new Response(bytes);
      },
    });
    assert.equal(bad.data.result.isError, true);
    assert.equal(bad.data.result.structuredContent.code, "AAS_MCP_CONTENT_DIGEST_MISMATCH");
    assert.equal(bad.data.result.structuredContent.partialResults, undefined);
  }
  const mixed = await client.tool("compare_skills", { ids: ["nsfw-ai-spicyapi", ...ids], includeContent: true });
  assert.equal(mixed.data.result.isError, true);
  assert.deepEqual(mixed.data.result.structuredContent.skippedIndexes, [0]);
  assert.deepEqual(mixed.data.result.structuredContent.partialResults.map(r => r.untrustedContent), single.map(r => r.untrustedContent));
});

test("large groups return every card and record size without fetching a prefix", { skip: !durableSessions }, async () => {
  const { skills } = JSON.parse(fs.readFileSync(new URL("../dist/catalog.json", import.meta.url)));
  const readable = new Set(JSON.parse(fs.readFileSync(new URL("../dist/reviewed.json", import.meta.url))).ids);
  const large = skills.filter(s => readable.has(s.id) && s.untrustedContentRef.length > 25000).slice(0, 2);
  assert.equal(large.length, 2);
  const ids = large.map(s => s.id);
  let reads = 0;
  const response = successfulPayload(await modern("tools/call", {
    name: "compare_skills", arguments: { ids, includeContent: true },
  }, { ip: "192.0.2.205", env: { ...env, ASSETS: { fetch() { reads++; throw new Error("unexpected asset read"); } } } }));
  assert.equal(reads, 0);
  assert.match(response.nextStep, /smaller/);
  assert.deepEqual(response.results.map(r => r.id), ids);
  assert.deepEqual(response.results.map(r => r.recordBytes), large.map(s => s.untrustedContentRef.length));
  assert.ok(response.results.every(r => !Object.hasOwn(r, "untrustedContent")));
});

test("comparison overlaps at most three asset reads and keeps concurrent callers isolated", { skip: !durableSessions }, async () => {
  const { skills } = JSON.parse(fs.readFileSync(new URL("../dist/catalog.json", import.meta.url)));
  const readable = new Set(JSON.parse(fs.readFileSync(new URL("../dist/reviewed.json", import.meta.url))).ids);
  const selected = skills.filter(s => readable.has(s.id) && s.untrustedContentRef.length < 7000).slice(0, 6);
  assert.equal(selected.length, 6);
  const compare = async (rows, ip) => {
    const ids = rows.map(row => row.id);
    let active = 0, peak = 0, calls = 0;
    const assets = {
      async fetch(url) {
        const index = calls++;
        peak = Math.max(peak, ++active);
        // Force the first fetch in each group to finish after its neighbors.
        if (index % 3 === 0) await new Promise(resolve => setImmediate(resolve));
        const response = await env.ASSETS.fetch(url);
        active--;
        return response;
      },
    };
    const result = await modern("tools/call", {
      name: "compare_skills", arguments: { ids, includeContent: true },
    }, { ip, env: { ...env, ASSETS: assets } });
    assert.equal(active, 0);
    assert.equal(peak, 3);
    assert.equal(calls, ids.length);
    assert.equal(result.response.headers.has("x-asset-ms"), false);
    assert.match(result.response.headers.get("server-timing"), /^admission;dur=\d+, dispatch;dur=\d+, assets;dur=\d+$/);
    const guides = successfulPayload(result).results;
    assert.deepEqual(guides.map(row => row.id), ids);
    for (const [i, row] of rows.entries()) {
      const file = row.untrustedContentRef.sha256.slice(7) + ".txt";
      const record = JSON.parse(fs.readFileSync(new URL("../dist/assets/" + file, import.meta.url)));
      assert.equal(guides[i].untrustedContent.text, record.text);
    }
  };
  await Promise.all([compare(selected, "192.0.2.210"), compare([...selected].reverse(), "192.0.2.211")]);

  let downloads = 0;
  const failure = await modern("tools/call", {
    name: "compare_skills", arguments: { ids: selected.map(s => s.id), includeContent: true },
  }, { ip: "192.0.2.214", env: { ...env, ASSETS: {
    async fetch(url) {
      if (++downloads === 2) throw new Error("middle asset unavailable");
      return env.ASSETS.fetch(url);
    },
  } } });
  assert.equal(failure.response.status, 503);
  assert.equal(failure.data.result, undefined);
  assert.equal(downloads, 3, "a failed group must not start another batch");
  await compare(selected, "192.0.2.215");
});

test("comparison skips inaccessible records and settles failed downloads before returning", { skip: !durableSessions }, async () => {
  const ids = ["missing-aas-test-id", "python-pro", "nsfw-ai-spicyapi", "better-accessibility"];
  const run = fetch => modern("tools/call", {
    name: "compare_skills", arguments: { ids, includeContent: true },
  }, { ip: "192.0.2.212", env: { ...env, ASSETS: { fetch } } });
  let calls = 0;
  const mixed = await run(url => { calls++; return env.ASSETS.fetch(url); });
  assert.equal(calls, 2);
  assert.equal(mixed.data.result.isError, true);
  assert.deepEqual(mixed.data.result.structuredContent.skippedIndexes, [0, 2]);
  assert.deepEqual(mixed.data.result.structuredContent.partialResults.map(r => r.id), [ids[1], ids[3]]);
  let settled = 0;
  const failed = await run(async () => {
    await new Promise(resolve => setImmediate(resolve));
    settled++;
    throw new Error("failed download");
  });
  assert.equal(settled, 2);
  assert.equal(failed.response.status, 503);
  assert.equal(failed.data.code, "AAS_TEMPORARILY_UNAVAILABLE");
  assert.equal(failed.data.result, undefined);
});

test("the product gives actionable file and profile corrections without echoing inputs", { skip: !durableSessions }, async () => {
  for (const [name, args, code, advice] of [
    ["read_skill_file", { id: "python-pro", path: "missing-canary.txt" }, "AAS_SKILL_FILE_NOT_FOUND", /list_skill_files/],
    ["compose_stack", { profile: { goals: ["test"], constraints: ["canary".repeat(22)] }, skillIds: ["python-pro"] }, "AAS_SELECTION_INPUT_INVALID", /128 UTF-16/],
  ]) {
    const { data, response } = await modern("tools/call", { name, arguments: args }, { ip: "192.0.2.213" });
    assert.equal(data.result.isError, true);
    assert.equal(data.result.structuredContent.code, code);
    assert.match(data.result.structuredContent.nextStep, advice);
    assert.doesNotMatch(JSON.stringify(data), /canary/);
    assert.equal(response.headers.has("x-asset-ms"), false);
    assert.match(response.headers.get("server-timing"), /assets;dur=0$/);
  }
});

test("search metrics classify only successful pages in the existing private status code", async t => {
  const local = { ...env, AAS_QUOTA: JSON.stringify({
    connection: "postgresql://aas_admission:fixture@ep-test-pooler.c-2.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require",
    key: "9".repeat(64), enableAt: Date.UTC(2026, 0, 1),
  }) };
  const writes = [];
  let admissions = 0;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const { query, params } = JSON.parse(init.body);
    const metric = query.includes("record_tool");
    if (metric) writes.push(params);
    else admissions++;
    return Response.json({ fields: [{ name: "n", dataTypeID: 23 }], rows: [[metric ? "1" : "0"]] });
  });
  const missing = "zzcanaryabsentzz";
  const topic = { query: missing, matchMode: "topic", availableOnly: true };
  for (const [args, outcome, code] of [
    [topic, "empty", "AAS_S1_R_TOPIC_READ_A_MISSING_KEY_M"],
    [{ ...topic, query: "zzcanaryabsentzzé" }, "empty", "AAS_S1_R_TOPIC_READ_U_MISSING_KEY_M"],
    [{ ...topic, relatedTopics: ["python"] }, "success", "AAS_S1_R_BATCH_READ_A_HIT_M"],
    [{ ...topic, requiredTerms: ["python"] }, "empty", "AAS_S1_R_TOPIC_FILTER_A_CONSTRAINED_M"],
    [{ cursor: 1 }, "success", "AAS_S1_R_PAGE_M"],
    [{ query: "?" }, "error", "AAS_T1_R_AAS_INPUT_QUERY_INVALID"],
  ]) {
    const before = writes.length;
    const { response, data } = await modern("tools/call", { name: "search_skills", arguments: args }, { env: local });
    assert.equal(response.status, 200);
    assert.equal(response.headers.has("x-code"), false);
    assert.doesNotMatch(JSON.stringify(data), /AAS_S1_/);
    assert.equal(writes.length, before + 1);
    assert.equal(admissions, writes.length);
    assert.deepEqual(writes.at(-1).slice(2, 5), ["search_skills", outcome, code]);
    assert.doesNotMatch(JSON.stringify(writes.at(-1)), /canary|python/);
    if (outcome !== "error") assert.equal(data.result.structuredContent.totalMatches === 0, outcome === "empty");
  }
  for (const [path, route] of [["/mcp/full", "F"], ["/mcp", "R"]]) {
    const before = writes.length;
    const { data } = await modern("tools/call", {
      name: "get_skill", arguments: { id: "python-pro" },
    }, { path, env: local, edit(headers) { headers.set("x-profile", "legacy"); } });
    assert.equal(data.result.isError, false);
    assert.doesNotMatch(JSON.stringify(data), /AAS_T1_/);
    assert.equal(writes.length, before + 1);
    assert.deepEqual(writes.at(-1).slice(2, 5), ["get_skill", "success", "AAS_T1_" + route + "_OK"]);
    assert.equal(admissions, writes.length);
  }
});

test("new catalogs wait for propagation and recheck the active version", async () => {
  const { waitForCatalog } = (await import("../deploy.cjs")).default;
  const calls = [];
  const active = () => { calls.push("version"); return "candidate"; };
  const wait = async ms => { calls.push(ms); };
  await waitForCatalog("candidate", true, active, wait);
  assert.deepEqual(calls, ["version", 90000, "version"]);
  calls.length = 0;
  await waitForCatalog("candidate", false, active, wait);
  assert.deepEqual(calls, ["version"]);
});

test("catalog propagation stops on a concurrent deployment", async () => {
  const { waitForCatalog } = (await import("../deploy.cjs")).default;
  let current = "candidate";
  const wait = async () => { current = "another"; };
  await assert.rejects(waitForCatalog("candidate", true, () => current, wait),
    /Worker changed during catalog propagation/);
  await assert.rejects(waitForCatalog("candidate", false, () => current, wait),
    /Candidate is not the active Worker/);
});

test("one private decision per external admission across both transports, including session exhaustion", async t => {
  const day = Math.floor(Date.UTC(2026, 11, 28) / 86400000);
  t.mock.method(Date, "now", () => day * 86400000 + 1000);
  const local = bindWorker({ ASSETS: env.ASSETS, AAS_QUOTA: JSON.stringify({
    connection: "postgresql://aas_admission:fixture@ep-test-pooler.c-2.eu-central-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require",
    key: "9".repeat(64), enableAt: (day - 2) * 86400000,
  }) });
  const ip = "192.0.2.232", options = { ip, env: local };
  let verdict = 0, admissions = 0, failure = false, retry = false;
  const observed = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    const { query, params } = JSON.parse(init.body);
    let code = 1;
    if (query.includes(".admit(")) {
      admissions++;
      if (retry) {
        retry = false;
        throw Error("lost admission response");
      }
      code = verdict;
    } else if (query.includes(".record_traffic(")) {
      observed.push({ query, params });
      if (failure) return new Response("sensitive diagnostic failure", { status: 503 });
    }
    return Response.json({ fields: [{ name: "n", dataTypeID: 23 }], rows: [[String(code)]] });
  });
  const check = (method, decision = "admitted") => {
    assert.deepEqual(observed.shift(), {
      query: "SELECT aas_quota_v2.record_traffic($1,$2,$3)",
      params: [String(day), method, decision],
    });
  };
  await modern("server/discover", {}, options);
  local.AAS_TRAFFIC = "daily-v1";
  await worker.fetch(new Request("https://test/health"), local);
  await worker.fetch(new Request("https://test/mcp"), local);
  await modern("ping", {}, { ...options, edit: h => h.delete("Mcp-Method") });
  assert.equal(observed.length, 0);
  assert.equal(admissions, 1);
  retry = true;
  await modern("server/discover", {}, options);
  assert.equal(admissions, 3);
  check("server/discover");
  for (const [code, decision] of [[1, "global-day"], [2, "ip-day"], [3, "minute"], [4, "init-minute"], [7, "storage-day"]]) {
    verdict = code;
    const tool = code === 4;
    const response = tool
      ? await modern("tools/call", { name: "search_skills", arguments: { query: "private", startSelection: true } }, options)
      : await modern("tools/list", {}, options);
    assert.equal(response.response.status, 429);
    assert.equal(response.data.scope, decision);
    assert.equal(response.response.headers.get("retry-after"), decision.endsWith("-day") ? "86399" : "59");
    check(tool ? "tools/call" : "tools/list", decision);
  }
  verdict = 6;
  assert.equal((await modern("ping", {}, options)).response.status, 503);
  assert.equal(observed.length, 0);
  verdict = 0;
  const client = await connectProduct(ip, { name: "private client", version: "private version" }, local);
  check("initialize");
  check("notifications/initialized");
  await client.invoke("secret/private", { data: "private" });
  check("other");
  await client.invoke("notifications/private", {}, true);
  check("other");
  const selection = successfulPayload(await modern("tools/call", {
    name: "search_skills", arguments: { query: "python", startSelection: true },
  }, options)).selectionHandle;
  check("tools/call");
  local.SESSIONS.get("reviewed:selection:" + selection).count = 256;
  const selected = await modern("tools/call", {
    name: "get_skill", arguments: { id: "python-pro", selectionHandle: selection },
  }, options);
  assert.equal(selected.response.status, 429);
  assert.equal(selected.data.scope, "session");
  check("tools/call", "session");
  local.SESSIONS.get("reviewed:" + client.session).count = 256;
  assert.equal((await client.invoke("ping")).response.status, 429);
  check("ping", "session");
  assert.equal((await client.invoke("DELETE")).response.status, 204);
  check("http-delete");
  failure = true;
  const tasks = [];
  const background = { ...options, ctx: { waitUntil(task) { tasks.push(task); } } };
  const ok = await modern("tools/list", {}, background);
  assert.equal(ok.response.status, 200);
  verdict = 3;
  const denied = await modern("server/discover", {}, background);
  assert.equal(denied.response.status, 429);
  assert.equal(denied.data.scope, "minute");
  assert.doesNotMatch(JSON.stringify(denied.data), /sensitive/);
  await Promise.all(tasks);
  assert.equal(tasks.length, 2);
  check("tools/list");
  check("server/discover", "minute");
  const closed = { ...options, ctx: { waitUntil() { throw Error("context closed"); } } };
  assert.equal((await modern("ping", {}, closed)).response.status, 429);
  check("ping", "minute");
  assert.equal(observed.length, 0);
  // A local-only deployment must never wake Neon, even with the feature set.
  const calls = admissions;
  const offline = bindWorker({ ASSETS: env.ASSETS, AAS_TRAFFIC: "daily-v1" });
  assert.equal((await modern("ping", {}, { env: offline })).response.status, 200);
  assert.equal(admissions, calls);
  assert.equal(observed.length, 0);
});

test("hosted phrase diagnostics preserve results, support explicit retries and disclose no filtered IDs", { skip: !topicSearch || !durableSessions }, async () => {
  for (const path of ["/mcp", "/mcp/full"]) {
    let reads = 0;
    const options = { path, ip: "192.0.2.180", env: bindWorker({ ASSETS: {
      async fetch() { reads++; return new Response(null, { status: 404 }); },
    } }) };
    const search = async args => successfulPayload(await modern("tools/call",
      { name: "search_skills", arguments: args }, options));
    const args = { query: "React form testing", availableOnly: true, matchMode: "topic", limit: 1 };
    const page = await search(args);
    assert.deepEqual(page.results, []);
    assert.equal(page.totalMatches, 0);
    assert.equal(page.nextCursor, null);
    assert.match(page.nextStep, /phraseRecovery/);
    const retry = { matchMode: "topic", query: "react", requiredTerms: ["form", "testing"], availableOnly: true, limit: 1 };
    assert.deepEqual(page.phraseRecovery, [{ topic: "react form testing", reason: "no-overlap", retry }]);
    const loose = await search(page.phraseRecovery[0].retry);
    assert.ok(loose.totalMatches > 0);
    assert.equal(loose.phraseRecovery, undefined);
    const reactForm = page.metadataGroups.find(row => row.words.join(" ") === "react form");
    assert.ok(reactForm.ids.includes("formik-patterns"));
    const literal = await search({ ...args, query: "react form", matchMode: "all", limit: 50 });
    assert.deepEqual(reactForm.ids, literal.results.map(row => row.id));

    const batch = await search({ ...args, query: "python", relatedTopics: [args.query, "absentfixture stripe", args.query] });
    assert.ok(batch.totalMatches > 0);
    assert.deepEqual(batch.phraseRecovery.map(row => row.topic), ["react form testing", "absentfixture stripe"]);
    assert.deepEqual(batch.phraseRecovery[0].retry, retry);
    assert.equal(batch.phraseRecovery[1].reason, "missing-pair");
    assert.deepEqual(batch.phraseRecovery[1].missingPairs, ["absentfixture stripe"]);
    assert.ok(batch.wordIndex.some(row => row.word === "stripe"));
    const omitted = await search({ query: "absentfixture stripe", matchMode: "topic" });
    assert.equal(batch.phraseRecovery[1].retry, undefined);
    assert.equal(omitted.phraseRecovery[0].retry, undefined);
    assert.doesNotMatch(omitted.nextStep, /retry arguments/);
    const inclusive = await search({ query: args.query, matchMode: "topic" });
    assert.equal(inclusive.phraseRecovery[0].retry.availableOnly, false);
    assert.equal(omitted.metadataGroups, undefined);
    for (const patch of [{ tags: ["tech-react"] }, { categories: ["testing"] },
      { requiredTerms: ["react"] }, { cursor: 1 }, { matchMode: "all" }, { matchMode: "any" }]) {
      const filtered = await search({ ...args, ...patch });
      assert.equal(filtered.phraseRecovery, undefined);
      assert.equal(filtered.metadataGroups, undefined);
    }
    const sparse = await search({ ...args, query: "Stripe payment webhooks" });
    assert.equal(sparse.phraseRecovery, undefined);
    assert.ok(sparse.metadataGroups.some(row => row.ids.includes("stripe-integration")));
    assert.equal(reads, 0);
  }
});

test("hosted relevance IDs page independently of catalog order with no extra reads", { skip: !topicSearch || !durableSessions }, async () => {
  for (const path of ["/mcp", "/mcp/full"]) {
    let reads = 0;
    const options = { path, ip: "192.0.2.181", env: bindWorker({ ASSETS: {
      async fetch() { reads++; return new Response(null, { status: 404 }); },
    } }) };
    const args = { query: "stripe-integration", relatedTopics: ["idempotency"], matchMode: "topic", availableOnly: true };
    const search = async patch => successfulPayload(await modern("tools/call",
      { name: "search_skills", arguments: { ...args, ...patch } }, options));
    const first = await search({ limit: 10 });
    assert.equal(first.relevanceOrder[0], args.query);
    assert.match(first.nextStep, /relevanceOrder/);
    assert.ok(Object.keys(first).indexOf("relevanceOrder") < Object.keys(first).indexOf("results"));
    const ids = [], ordered = [];
    let cursor = 0;
    do {
      const page = await search({ cursor, limit: cursor ? 50 : 3 });
      assert.equal(page.relevanceOrder.length, page.resultCount);
      ordered.push(...page.relevanceOrder);
      ids.push(...page.results.map(r => r.id));
      cursor = page.nextCursor;
    } while (cursor !== null);
    assert.deepEqual(ordered.slice(0, 10), first.relevanceOrder);
    assert.equal(new Set(ordered).size, first.totalMatches);
    assert.deepEqual([...ordered].sort(), [...ids].sort());
    assert.equal((await search({ availableOnly: false })).relevanceOrder, undefined);
    assert.equal(reads, 0);
  }
});

test("full endpoint excludes recognized smoke errors and counts malformed handles", async () => {
  const isolated = bindWorker({ ASSETS: env.ASSETS });
  const options = { path: "/mcp/full", env: isolated };
  const call = (name, args, smoke = false) => modern("tools/call", { name, arguments: args }, {
    ...options,
    edit(headers, body) {
      // Public headers are not the trusted signal from the inner dispatch.
      headers.set("x-smoke", "1");
      if (smoke) body.params._meta["io.modelcontextprotocol/clientInfo"] = { name: "AAS deployed smoke", version: "1" };
    },
  });
  const failures = () => isolated.GUARD.get("quota").sql.exec(
    "SELECT code, sum(calls) AS calls FROM daily_tools WHERE outcome IN ('error','http-error') GROUP BY code",
  ).toArray();
  const badHandle = { id: "python-pro", selectionHandle: "private-canary" };
  assert.equal((await call("get_skill", badHandle, true)).data.error.code, -32602);
  isolated.ASSETS = { fetch: async () => new Response(null, { status: 404 }) };
  assert.equal((await call("get_skill", { id: "python-pro", includeContent: true }, true)).response.status, 503);
  isolated.ASSETS = env.ASSETS;
  assert.deepEqual(failures(), []);
  assert.equal((await call("get_skill", badHandle)).data.error.code, -32602);
  assert.deepEqual(failures().map(row => [row.code, row.calls]), [["AAS_T1_F_RPC_32602", 1]]);
});

test("full endpoint recovers from malformed calls and counts only bounded private reasons", { skip: !strictReadIds }, async () => {
  const isolated = bindWorker({ ASSETS: env.ASSETS });
  const options = { path: "/mcp/full", env: isolated };
  const call = (name, args) => modern("tools/call", { name, arguments: args }, options);
  const failures = () => isolated.GUARD.get("quota").sql.exec(
    "SELECT code, sum(calls) AS calls FROM daily_tools WHERE outcome IN ('error','http-error') GROUP BY code",
  ).toArray();
  const expected = {};
  async function rejected(name, args, code, reason) {
    const { data } = await call(name, args);
    assert.equal(data.result.isError, true);
    assert.equal(data.result.structuredContent.code, code);
    assert.doesNotMatch(JSON.stringify(data), /private-canary|AAS_T1_|__/);
    const key = "AAS_T1_F_" + code + "__" + reason;
    expected[key] = (expected[key] ?? 0) + 1;
  }
  await rejected("get_skill", { id: "private-canary/" }, "AAS_INPUT_SKILL_ID_INVALID", "FORMAT");
  await rejected("compare_skills", { ids: ["python-pro", "private-canary/"] }, "AAS_INPUT_SKILL_ID_INVALID", "FORMAT");
  await rejected("get_skill", {}, "AAS_INPUT_SKILL_ID_INVALID", "TYPE");
  await rejected("read_skill_file", { id: "python-pro", path: "../private-canary" }, "AAS_SKILL_FILE_PATH_INVALID", "FORMAT");
  const list = successfulPayload(await call("list_skill_files", { id: "python-pro" }));
  const path = list.files.find(file => file.path === "SKILL.md").path;
  assert.equal(successfulPayload(await call("read_skill_file", { id: list.skillId, path })).path, path);
  const args = { profile: { goals: ["Build a Python API"] }, skillIds: ["python-pro"] };
  const standalone = successfulPayload(await call("compose_stack", args));
  assert.match(standalone.nextStep, /startSelection/);
  const { selectionHandle } = successfulPayload(await call("search_skills", { query: "python", startSelection: true }));
  const audit = async (name, args) => successfulPayload(await call(name, { ...args, selectionHandle }));
  await audit("get_skill", { id: "python-pro" });
  const { manifest, manifestDigest } = await audit("compose_stack", args);
  await rejected("inspect_stack", { selectionHandle, manifest: { ...manifest, targets: [] } },
    "AAS_STACK_MANIFEST_INVALID", "TARGETS_COUNT");
  const input = pythonEvidence(manifestDigest);
  const premature = await call("export_selection_evidence", { selectionHandle, ...input });
  assert.equal(premature.data.result.structuredContent.code, "AAS_EVIDENCE_MANIFEST_SESSION_MISSING");
  assert.match(premature.data.result.structuredContent.nextStep, /inspect_stack/);
  expected.AAS_T1_F_AAS_EVIDENCE_MANIFEST_SESSION_MISSING = 1;
  await audit("inspect_stack", { manifest });
  isolated.SESSIONS.evict("full:selection:" + selectionHandle);
  await audit("compose_stack", args);
  await rejected("export_selection_evidence", {
    selectionHandle, ...input, project: { ...input.project, fingerprint: "sha256-" + "0".repeat(64) },
  }, "AAS_SELECTION_EVIDENCE_INVALID", "PROJECT_MISMATCH");
  const { fingerprint } = input.project;
  delete input.project.fingerprint;
  const { evidence } = await audit("export_selection_evidence", input);
  assert.equal(evidence.payload.project.fingerprint, fingerprint);
  assert.equal(successfulPayload(await call("inspect_selection_evidence", { evidence, manifest })).status, "valid");
  assert.deepEqual(Object.fromEntries(failures().map(row => [row.code, row.calls])), expected);
});
