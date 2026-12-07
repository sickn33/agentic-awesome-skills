import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import contract from "../tool-contract.cjs";
import { DatabaseSync } from "node:sqlite";
import localCore from "../../../tools/lib/aas-v1/index.js";
const { topicSearch } = JSON.parse(fs.readFileSync(new URL("../dist/build-receipt.json", import.meta.url), "utf8"));
let source = fs
  .readFileSync(new URL("../dist/worker.mjs", import.meta.url), "utf8")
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
  return {
    storage: {
      async setAlarm() {},
      async deleteAll() {},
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
}
const env = {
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
};
function binding(C) {
  const instances = new Map();
  return {
    idFromName: (n) => n,
    get(n) {
      if (!instances.has(n)) instances.set(n, new C(ctx(), env));
      return instances.get(n);
    },
  };
}
env.GUARD = binding(QuotaGuard);
env.SESSIONS = binding(CoreSession);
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

test("hosted topic pages match the verified local catalog on each endpoint", { skip: !topicSearch }, async () => {
  const catalog = localCore.loadBundledCatalog();
  const args = { query: "PostgreSQL", matchMode: "topic", relatedTopics: ["POSTGRES", "psql"], limit: 50 };
  for (const endpoint of ["/mcp", "/mcp/full", "/mcp/v1"]) {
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
      }), env);
      assert.equal(response.status, notification ? 202 : 200);
      if (notification) return;
      session ||= response.headers.get("mcp-session-id");
      return (await response.json()).result;
    }
    const initialized = await invoke("initialize", { protocolVersion: "2025-06-18" });
    assert.match(initialized.instructions, /topic mode even when the user does not ask for all skills/);
    await invoke("notifications/initialized", {}, true);
    contract.assertToolContract((await invoke("tools/list", {})).tools, endpoint !== "/mcp/v1");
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
  assert.match((await (await rpc("/mcp", "tools/call", lookup, reviewed)).json()).error.message, /expired/i);
});
