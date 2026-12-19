"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { searchSkills } = require("../../lib/aas-v1/search");
const { indexTopicFields } = require("../../lib/aas-v1/topic-index");
const { tokenize } = require("../../lib/aas-v1/normalize");

function fixture() {
  const index = new Map();
  const skills = [
    ["a", "Front End", "React performance", ["app"]],
    ["b", "frontend", "React UI", ["app"]],
    ["c", "database", "Keyboard and accessibility", []],
    ["react", "frontend", "React performance", ["app"]],
    ["z", "database", "Performance", []],
  ].map(([id, category, description, tags], position) => {
    indexTopicFields(index, position, [description]);
    return { id, name: id, category, description, tags, triggers: [], searchTokens: tokenize(description) };
  });
  const catalog = { skills, topicIndex: () => index };
  return { skills: skills.slice(1), discoveryCatalog: catalog };
}

test("an exact ID is an address in the filtered sequence, never a reorder or an eligibility bypass", () => {
  const catalog = fixture();
  for (const matchMode of ["any", "all", "topic"]) {
    const input = { query: "Ｒｅａｃｔ", matchMode, limit: 1, availableOnly: true };
    const first = searchSkills(catalog, input);
    assert.deepEqual(first.results.map(row => row.id), ["b"]);
    assert.equal(first.nextCursor, 1);
    assert.deepEqual(first.exactIdMatch, { id: "react", cursor: 1, contentAvailable: true });
    const target = searchSkills(catalog, { ...input, cursor: first.exactIdMatch.cursor });
    assert.equal(target.results[0].id, "react");
    assert.equal(target.exactIdMatch, undefined);
    assert.equal(searchSkills(catalog, { ...input, categories: ["database"] }).exactIdMatch, undefined);
    assert.equal(searchSkills(catalog, { ...input, tags: ["nonexistent"] }).exactIdMatch, undefined);
    assert.equal(searchSkills(catalog, { ...input, requiredTerms: ["keyboard"] }).exactIdMatch, undefined);
  }
  assert.equal(searchSkills(catalog, { query: "a", availableOnly: true }).exactIdMatch, undefined);
  assert.equal(searchSkills(catalog, { query: "a" }).exactIdMatch.contentAvailable, false);
  assert.equal(searchSkills(catalog, { query: "rea" }).exactIdMatch, undefined);
});

test("adjacency remains strict and the agent can choose an explicit metadata retry", () => {
  const catalog = fixture();
  const input = { query: "keyboard accessibility", matchMode: "topic" };
  const page = searchSkills(catalog, input);
  assert.equal(page.totalMatches, 0);
  assert.deepEqual(page.catalogTermCounts, [{ term: "keyboard accessibility", count: 0 }]);
  assert.match(page.nextStep, /adjacent|neighbor/i);
  assert.match(page.nextStep, /"all"/);
  assert.doesNotMatch(page.nextStep, /English/);
  const han = searchSkills(catalog, { ...input, query: "健康分析系统" });
  assert.match(han.nextStep, /2 to 4/);
  const retry = searchSkills(catalog, { ...input, matchMode: "all" });
  assert.deepEqual(retry.results.map(r => r.id), ["c"]);
  assert.match(searchSkills(catalog, { query: "accessibilità tastiera", matchMode: "all" }).nextStep, /English/);
});

test("counts separate index keys before filters from the active, overlapping topic union", () => {
  const catalog = fixture();
  const input = { query: "React", relatedTopics: ["performance", "React", "missing"], matchMode: "topic",
    requiredTerms: ["react"], availableOnly: true, limit: 1 };
  const page = searchSkills(catalog, input);
  assert.equal(page.totalMatches, 2);
  assert.deepEqual(page.catalogTermCounts, [
    { term: "missing", count: 0 }, { term: "performance", count: 3 }, { term: "react", count: 3 },
  ]);
  assert.deepEqual(page.topicCounts, [
    { topic: "react", relatedTopicIndexes: [1], count: 2, firstCursor: 0 },
    { topic: "missing", relatedTopicIndexes: [2], count: 0, firstCursor: null },
    { topic: "performance", relatedTopicIndexes: [0], count: 1, firstCursor: 1 },
  ]);
  assert.match(page.nextStep, /requiredTerms/);
  const next = searchSkills(catalog, { ...input, cursor: page.nextCursor });
  assert.equal(next.topicCounts, undefined);
  assert.equal(next.catalogTermCounts, undefined);
  assert.equal(next.categoryCounts, undefined);
  assert.equal(next.nextStep, undefined);
});

test("category facets count only active rows, merge aliases, and use lexical order", () => {
  const catalog = fixture();
  const input = { query: "react performance", matchMode: "any", limit: 1 };
  const page = searchSkills(catalog, input);
  assert.deepEqual(page.categoryCounts, { database: 1, frontend: 3 });
  assert.deepEqual(searchSkills(catalog, { ...input, availableOnly: true }).categoryCounts,
    { database: 1, frontend: 2 });
  assert.equal(searchSkills(catalog, { ...input, limit: 5 }).categoryCounts, undefined);
  assert.match(searchSkills(catalog, { ...input, cursor: 4 }).nextStep, /cursor/i);
  assert.match(searchSkills(catalog, { query: "nothing", cursor: 1 }).nextStep, /cursor/i);
  assert.match(searchSkills(catalog, { ...input, categories: ["missing"] }).nextStep, /filter/i);
  assert.match(searchSkills(catalog, { query: "react", matchMode: "topic", requiredTerms: ["performance"], tags: ["app"], availableOnly: true }).results[0].id, /^react$/);
});

test("bounded diagnostics reject syntax with no input reflection and never truncate category lists", () => {
  const catalog = fixture();
  assert.throws(() => searchSkills(catalog, { query: "private-secret?" }), err =>
    err.code === "AAS_INPUT_QUERY_INVALID" && err.nextStep.includes("?") && !err.nextStep.includes("private-secret"));
  const skills = Array.from({ length: 140 }, (_, i) =>
    ({ ...catalog.skills[0], id: "sample-" + i, category: "x".repeat(60) + i }));
  const page = searchSkills({ skills }, { query: "react", limit: 1 });
  assert.equal(page.totalMatches, 140);
  assert.equal(page.categoryCounts, undefined);
  assert.equal(page.results.length, 1);
});

test("normalized alternatives keep their input positions without adding extra matches", () => {
  const page = searchSkills(fixture(), { query: "keyboard", matchMode: "topic",
    relatedTopics: ["A11Y", "accessibility", "Keyboard"], requiredTerms: ["accessibility"] });
  assert.equal(page.totalMatches, 1);
  assert.deepEqual(page.topicCounts, [
    { topic: "keyboard", relatedTopicIndexes: [2], count: 1, firstCursor: 0 },
    { topic: "accessibility", relatedTopicIndexes: [0, 1], count: 1, firstCursor: 0 },
  ]);
  assert.match(page.nextStep, /requiredTerms/);
  assert.equal(page.results[0].matchedBy, "both");
});

test("field offsets cover the active union without ordering skills by match location", () => {
  const idx = new Map();
  const skills = ["a", "b", "c", "d"].map((id, i) => {
    indexTopicFields(idx, i, { metadata: i === 3 ? ["testing"] : [],
      text: ["React", "React", "## Testing\nReact", "Testing testing testing"][i] });
    return { id, name: id, description: "", category: "code" };
  });
  const catalog = { skills: skills.slice(1), discoveryCatalog: { skills } };
  const input = { query: "React", matchMode: "topic", relatedTopics: ["testing"], availableOnly: true, limit: 1 };
  const first = searchSkills(catalog, input, idx);
  assert.equal(first.results[0].id, "b");
  assert.deepEqual(first.fieldCounts, [
    { field: "metadata", count: 1, firstCursor: 2 },
    { field: "headings", count: 1, firstCursor: 1 },
    { field: "body", count: 3, firstCursor: 0 },
    { field: "repeated", count: 1, firstCursor: 2 },
  ]);
  for (const { field, firstCursor } of first.fieldCounts) {
    const row = searchSkills(catalog, { ...input, cursor: firstCursor }, idx).results[0];
    assert.ok(row.matchedFields.includes(field));
  }
});

test("the seventeenth topic survives a full union and diagnostics fit in three KiB of UTF-8", () => {
  const index = new Map();
  const skills = Array.from({ length: 128 }, (_, i) => {
    const id = "topic" + i;
    indexTopicFields(index, i, [id]);
    return { id, name: id, description: "", category: "category" + i };
  });
  const args = { query: "topic0", relatedTopics: skills.slice(1, 17).map(s => s.id), matchMode: "topic", limit: 1 };
  for (const prepared of [undefined, {}]) {
    const { results, ...page } = searchSkills({ skills }, args, index, prepared);
    assert.equal(page.totalMatches, 17);
    assert.equal(page.topicCounts.length, 17);
    assert.deepEqual(page.topicCounts.at(-1), { topic: "topic9", relatedTopicIndexes: [8], count: 1, firstCursor: 9 });
    assert.equal(page.topicCounts.find(row => row.topic === "topic16").firstCursor, 16);
    assert.deepEqual(results.map(r => r.id), ["topic0"]);
    const broad = searchSkills({ skills }, { ...args, relatedTopics: args.relatedTopics.map((t, i) => "字".repeat(60) + i) }, index, prepared);
    for (const { nextStep, exactIdMatch, fieldCounts, topicCounts, catalogTermCounts, categoryCounts, idInitialCursors } of [page, broad]) {
      const diagnostic = { nextStep, exactIdMatch, fieldCounts, topicCounts, catalogTermCounts, categoryCounts, idInitialCursors };
      assert.ok(Buffer.byteLength(JSON.stringify(diagnostic)) <= 3072);
      if (topicCounts) assert.equal(topicCounts.length, 17);
      if (catalogTermCounts) assert.equal(catalogTermCounts.length, 17);
    }
  }
});

test("sparse field cursors cover every applicable offset and omit partial or redundant lists", () => {
  const skills = Array.from({ length: 60 }, (_, i) =>
    ({ id: "s" + i, name: "Skill", category: "code", description: "" }));
  const postings = new Map([["test", skills.map((_, i) =>
    i * 16 + 4 + ([2, 20, 54].includes(i) ? 1 : 0) + (i < 34 ? 2 : 0))]]);
  const args = { query: "test", matchMode: "topic", limit: 3, availableOnly: true };
  const catalog = { skills: skills.slice(1), discoveryCatalog: { skills } };
  const first = searchSkills(catalog, args, postings, {});
  const [metadata, headings, body] = first.fieldCounts;
  assert.deepEqual(metadata.cursors, [1, 19, 53]);
  assert.equal(headings.count, 33);
  assert.equal(headings.cursors, undefined);
  assert.equal(body.cursors, undefined);
  for (const cursor of metadata.cursors) {
    const page = searchSkills(catalog, { ...args, cursor }, postings, {});
    assert.ok(page.results[0].matchedFields.includes("metadata"));
    assert.equal(page.fieldCounts, undefined);
  }
});

test("navigation records only actual agent requests and IDs on the returned pages", async () => {
  const { McpServer } = require("../../lib/aas-v1/mcp/server");
  const { loadBundledCatalog } = require("../../lib/aas-v1/catalog");
  const server = new McpServer({ catalog: loadBundledCatalog() });
  await server.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  await server.handle({ jsonrpc: "2.0", method: "notifications/initialized" });
  async function search(args) {
    const { result } = await server.handle({ jsonrpc: "2.0", id: server.selectionTrace.length + 2,
      method: "tools/call", params: { name: "search_skills", arguments: args } });
    assert.equal(result.isError, false);
    return result.structuredContent;
  }
  const input = { query: "react-best-practices", limit: 1 };
  const page = await search(input);
  const target = page.exactIdMatch;
  assert.ok(target.cursor > 1);
  assert.equal(server.selectionTrace.length, 1);
  assert.deepEqual(server.selectionTrace[0].output, {
    ok: true, returnedSkillIds: [page.results[0].id], nextCursor: 1, totalMatches: page.totalMatches,
  });
  const jumped = await search({ ...input, cursor: target.cursor });
  assert.equal(jumped.results[0].id, input.query);
  assert.equal(server.selectionTrace[1].input.cursor, target.cursor);
  assert.deepEqual(server.selectionTrace[1].output.returnedSkillIds, [input.query]);

  const phrase = { query: "keyboard accessibility", matchMode: "topic" };
  const first = await search(phrase);
  assert.equal(server.selectionTrace.length, 3);
  assert.equal(first.matchMode, "topic");
  const separate = await search({ ...phrase, matchMode: "all" });
  assert.ok(separate.results.some(row => ["fixing-accessibility", "accessible-list-reordering"].includes(row.id)));
  assert.deepEqual(server.selectionTrace.slice(2).map(call => call.input.matchMode), ["topic", "all"]);
  assert.ok(server.selectionTrace.every(call => call.tool === "search_skills"));
});

test("the alphabetical directory points to the first filtered ID for each initial", () => {
  const { skills } = fixture().discoveryCatalog;
  const catalog = { skills: skills.slice(1), discoveryCatalog: { skills } };
  const page = searchSkills(catalog, { limit: 1 });
  assert.deepEqual(page.idInitialCursors, { a: 0, b: 1, c: 2, r: 3, z: 4 });
  const input = { query: "react", availableOnly: true, limit: 1 };
  const active = searchSkills(catalog, input);
  assert.deepEqual(active.idInitialCursors, { b: 0, r: 1 });
  assert.equal(searchSkills(catalog, { ...input, categories: ["database"] }).idInitialCursors, undefined);
  const jumped = searchSkills(catalog, { ...input, cursor: active.idInitialCursors.r });
  assert.equal(jumped.results[0].id, "react");
  assert.equal(jumped.idInitialCursors, undefined);
  const duplicate = searchSkills({ skills: [skills[1], { ...skills[1], id: "b2" }, ...skills.slice(2)] }, { limit: 1 });
  assert.deepEqual(duplicate.idInitialCursors, { b: 0, c: 2, r: 3, z: 4 });
});

test("broad search guidance respects existing constraints and single-term queries", () => {
  const catalog = fixture();
  const broad = searchSkills(catalog, { query: "react", limit: 1 });
  assert.doesNotMatch(broad.nextStep, /"all"/);
  assert.match(broad.nextStep, /nextCursor/);
  const compound = searchSkills(catalog, { query: "react performance", limit: 1 });
  assert.match(compound.nextStep, /"all"/);
  const scoped = searchSkills(catalog, { query: "react", matchMode: "topic", requiredTerms: ["performance"], limit: 1 });
  assert.doesNotMatch(scoped.nextStep, /requiredTerms/);
  assert.match(scoped.nextStep, /nextCursor/);
});
