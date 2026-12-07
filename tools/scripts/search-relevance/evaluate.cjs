"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { setTimeout: delay } = require("node:timers/promises");

const sourceRoot = path.resolve(__dirname, "../../..");
const defaultCases = [
  { id: "postgres", topic: "postgresql", input: { query: "postgres" } },
  { id: "postgresql", topic: "postgresql", input: { query: "PostgreSQL" } },
  { id: "terraform", topic: "terraform", input: { query: "Terraform" } },
  { id: "playwright", topic: "playwright", input: { query: "Playwright" } },
  { id: "game-design", topic: "game-design", input: { query: "game design" } },
  { id: "game-design-all-terms", topic: "game-design", input: { query: "game design", matchMode: "all" } },
  { id: "game-design-it", topic: "game-design", input: { query: "dammi le skill sul game design" } },
  { id: "game-design-indirect", topic: "game-design", input: { query: "come progetto livelli e progressione per un gioco" } },
];

function readJudgments() {
  const [, ...rows] = readFileSync(path.join(__dirname, "judgments.tsv"), "utf8").trimEnd().split("\n");
  const topics = new Map();
  for (const row of rows) {
    const [topic, id, label, file, anchor, reason] = row.split("\t");
    assert.ok(reason && ["include", "exclude"].includes(label), `Invalid judgment: ${row}`);
    const lines = readFileSync(path.join(sourceRoot, file), "utf8").split("\n");
    const line = 1 + lines.findIndex((value) => value.toLowerCase().includes(anchor.toLowerCase()));
    assert.ok(line, `Missing evidence anchor for ${id} in ${file}`);
    if (!topics.has(topic)) topics.set(topic, new Map());
    const judgments = topics.get(topic);
    assert.ok(!judgments.has(id), `Duplicate judgment for ${topic}/${id}`);
    judgments.set(id, { label, file, line, reason });
  }
  return topics;
}

function localTransport(root) {
  const { McpServer } = require(path.join(root, "tools/lib/aas-v1/mcp"));
  const server = new McpServer({ root });
  return { send: (request) => server.handle(request) };
}

function hostedTransport(endpoint) {
  let session;
  let protocol;
  return {
    async send(request) {
      const headers = {
        accept: "application/json, text/event-stream",
        "content-type": "application/json",
        ...(session && { "mcp-session-id": session }),
        ...(protocol && { "mcp-protocol-version": protocol }),
      };
      for (let attempt = 0; attempt < 3; attempt++) {
        const response = await fetch(endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(30_000),
        });
        if (response.status === 429 && attempt < 2) {
          const restSeconds = Number(response.headers.get("retry-after")) || 2 ** (attempt + 1);
          await response.body?.cancel();
          await delay(Math.min(restSeconds, 30) * 1000);
          continue;
        }
        assert.ok(response.ok, `Hosted MCP returned HTTP ${response.status} for ${request.method}`);
        session = response.headers.get("mcp-session-id") || session;
        if (response.status === 202 || response.status === 204) return undefined;
        const body = await response.text();
        const json = response.headers.get("content-type")?.includes("text/event-stream")
          ? body.split("\n").find((line) => line.startsWith("data: "))?.slice(6)
          : body;
        const reply = JSON.parse(json);
        if (request.method === "initialize") protocol = reply.result?.protocolVersion;
        return reply;
      }
    },
  };
}

async function start(transport) {
  let id = 0;
  async function call(method, params) {
    const requestId = ++id;
    const message = await transport.send({ jsonrpc: "2.0", id: requestId, method, params });
    assert.equal(message?.id, requestId);
    if (message.error) throw new Error(JSON.stringify(message.error));
    return message.result;
  }
  const initialized = await call("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "aas-search-relevance-evaluation", version: "1.0.0" },
  });
  await transport.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  return { initialized, call };
}

async function collect(call, tool, input, limit, identity) {
  let cursor = 0;
  let totalMatches;
  const visited = new Set();
  const ids = new Set();
  const pages = [];
  do {
    assert.ok(!visited.has(cursor), `Repeated cursor: ${cursor}`);
    visited.add(cursor);
    const result = await call("tools/call", { name: tool, arguments: { ...input, cursor, limit } });
    const page = result.structuredContent;
    if (result.isError) {
      assert.equal(pages.length, 0, "Tool failed after a partial retrieval");
      return { input, ids: [], pages, rejected: page?.code ?? page?.error?.code ?? page?.status ?? "tool-error" };
    }
    assert.ok(page && Array.isArray(page.results), "Expected structured search results");
    assert.ok(typeof page.catalogDigest === "string", "Missing catalog digest");
    identity.digest ??= page.catalogDigest;
    identity.version ??= page.catalog?.version;
    assert.equal(page.catalogDigest, identity.digest, "Catalog changed during audit");
    assert.ok(Number.isInteger(page.totalMatches) && page.totalMatches >= 0);
    totalMatches ??= page.totalMatches;
    assert.equal(page.totalMatches, totalMatches, "Total changed during pagination");
    assert.equal(page.cursor, cursor);
    assert.equal(page.results.length, page.resultCount);
    assert.ok(page.resultCount <= limit);
    for (const result of page.results) {
      assert.ok(typeof result.id === "string" && result.id.length > 0);
      assert.ok(!ids.has(result.id), `Duplicate result ID: ${result.id}`);
      ids.add(result.id);
    }
    pages.push({ cursor, resultCount: page.resultCount });
    cursor = page.nextCursor;
    if (cursor !== null) assert.ok(Number.isInteger(cursor) && cursor > page.cursor && page.resultCount > 0);
  } while (cursor !== null);
  assert.equal(ids.size, totalMatches, "Terminal page left matches uncollected");
  return { input, ids: [...ids], pages };
}

function score(testCase, searches, judgments) {
  const returned = new Set(searches.flatMap((search) => search.ids));
  const expected = [...judgments.entries()].filter(([, value]) => value.label === "include").map(([id]) => id).sort();
  const missing = expected.filter((id) => !returned.has(id));
  const outsideFixture = [...returned].filter((id) => judgments.get(id)?.label !== "include").sort();
  const found = expected.length - missing.length;
  return {
    id: testCase.id,
    topic: testCase.topic,
    expected,
    totalReturned: returned.size,
    found,
    recall: found / expected.length,
    fixturePrecision: returned.size ? found / returned.size : null,
    missing,
    spurious: outsideFixture.filter((id) => judgments.get(id)?.label === "exclude"),
    unjudged: outsideFixture.filter((id) => !judgments.has(id)),
    searches,
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      "candidate-root": { type: "string" },
      endpoint: { type: "string" },
      "expected-digest": { type: "string" },
      case: { type: "string", multiple: true },
      limit: { type: "string", default: "50" },
      plan: { type: "string" },
      "require-complete-recall": { type: "boolean" },
    },
  });
  assert.ok(!(values.endpoint && values["candidate-root"]), "Choose either --endpoint or --candidate-root");
  const limit = Number(values.limit);
  assert.ok(Number.isInteger(limit) && limit >= 1 && limit <= 50);
  const cases = defaultCases.filter((entry) => !values.case || values.case.includes(entry.id));
  assert.equal(cases.length, values.case ? new Set(values.case).size : defaultCases.length, "Unknown case");
  const plan = values.plan ? JSON.parse(readFileSync(values.plan, "utf8")) : {};
  for (const [id, searches] of Object.entries(plan)) {
    assert.ok(defaultCases.some((entry) => entry.id === id), `Unknown case in plan: ${id}`);
    assert.ok(Array.isArray(searches) && searches.length, `Plan must contain at least one search for ${id}`);
    for (const search of searches) {
      assert.ok(typeof search.input?.query === "string" && search.input.query.trim(), `Empty query for ${id}`);
      assert.ok(!Object.hasOwn(search.input, "cursor") && !Object.hasOwn(search.input, "limit"), "The evaluator supplies pagination arguments");
    }
  }

  const topics = readJudgments();
  const candidateRoot = path.resolve(values["candidate-root"] || sourceRoot);
  const transport = values.endpoint ? hostedTransport(values.endpoint) : localTransport(candidateRoot);
  const { initialized, call } = await start(transport);
  const identity = {
    digest: initialized._meta?.catalogDigest,
    version: initialized._meta?.catalog?.version,
  };
  const reports = [];
  for (const testCase of cases) {
    const searches = [];
    for (const spec of plan[testCase.id] ?? [{ input: testCase.input }]) {
      const tool = spec.tool ?? "search_skills";
      const search = await collect(call, tool, spec.input, limit, identity);
      searches.push({ tool, ...search });
    }
    reports.push(score(testCase, searches, topics.get(testCase.topic)));
  }
  if (values["expected-digest"]) assert.equal(identity.digest, values["expected-digest"]);
  const revision = values.endpoint ? null
    : execFileSync("git", ["-C", candidateRoot, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  console.log(JSON.stringify({
    target: values.endpoint || "local MCP handler",
    revision,
    server: initialized.serverInfo,
    catalog: identity,
    pageLimit: limit,
    cases: reports,
  }, null, 2));
  if (reports.some((report) => report.searches.some((search) => search.rejected))) process.exitCode = 1;
  if (values["require-complete-recall"] && reports.some((report) => report.missing.length)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
