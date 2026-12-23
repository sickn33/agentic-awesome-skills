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
    assert.match(first.nextStep, /exactIdMatch\.cursor/);
    const visible = searchSkills(catalog, { ...input, limit: 2 });
    assert.doesNotMatch(visible.nextStep || "", /exactIdMatch\.cursor/);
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
  const hidden = searchSkills({ ...catalog, skills: catalog.skills.slice(0, 2) }, { query: "react", limit: 1 });
  assert.equal(hidden.exactIdMatch.contentAvailable, false);
  assert.doesNotMatch(hidden.nextStep || "", /exactIdMatch\.cursor/);
});

test("a whole technology alias offers a filter without rewriting queries or overriding author tags", () => {
  const catalog = fixture();
  const aliases = { reactjs: "react", ui: "web-ui", "react-query": "tanstack-query" };
  catalog.discoveryCatalog.skills[1].tags.push("tech-react", "tech-reactjs", "tech-web-ui", "tech-tanstack-query");
  const withNames = { ...catalog, discoveryCatalog: { ...catalog.discoveryCatalog, technologyAliases: aliases } };
  for (const matchMode of ["any", "all", "topic"]) {
    for (const [query, tag] of [["ReactJS", "tech-react"], ["UI", "tech-web-ui"], ["React Query", "tech-tanstack-query"]]) {
      const request = { query, matchMode, availableOnly: true, limit: 1 };
      const before = searchSkills(catalog, request);
      const after = searchSkills(withNames, request);
      assert.equal(after.technologyFilter, tag);
      assert.ok(after.nextStep.includes(tag));
      for (const field of ["queryTokens", "totalMatches", "availableMatches", "results", "nextCursor", "filters"]) {
        assert.deepEqual(after[field], before[field]);
      }
      assert.equal(searchSkills(withNames, { ...request, cursor: 1 }).technologyFilter, undefined);
    }
  }
  for (const request of [{ query: "reactjs migration" }, { requiredTerms: ["reactjs"] },
    { query: "constructor" }, { query: "reactjs", tags: ["tech-react"] }]) {
    assert.equal(searchSkills(withNames, request).technologyFilter, undefined);
  }
  const related = searchSkills(withNames, { query: "performance", matchMode: "topic", relatedTopics: ["reactjs"] });
  assert.equal(related.technologyFilter, "tech-react");
  const author = searchSkills(withNames, { tags: ["tech-reactjs"] });
  assert.deepEqual(author.results.map(row => row.id), ["b"]);
  assert.equal(author.technologyFilter, undefined);
  const missed = searchSkills(withNames, { tags: ["tech-react-query"] });
  assert.equal(missed.totalMatches, 0);
  assert.equal(missed.technologyFilter, "tech-tanstack-query");
  assert.deepEqual(missed.filters.tags, ["tech-react-query"]);
});

test("only suggest a technology that has a readable member, even with prose matches", () => {
  const catalog = fixture();
  const directory = catalog.discoveryCatalog;
  directory.technologyNames = { react: "react", performance: "performance", ui: "web-ui" };
  directory.technologyAliases = { reactjs: "react" };
  directory.skills[0].tags.push("tech-react"); // Discovery-only, while other guides mention React.
  for (const matchMode of ["any", "all", "topic"]) {
    for (const query of ["React", "reactjs"]) {
      const page = searchSkills(catalog, { query, matchMode, availableOnly: true });
      assert.equal(page.technologyFilter, undefined);
      assert.doesNotMatch(page.nextStep ?? "", /tech-react/);
    }
  }
  directory.skills[3].tags.push("tech-react", "tech-performance");
  directory.skills[1].tags.push("tech-web-ui");
  const first = searchSkills(catalog, { query: "React", limit: 1, matchMode: "topic", availableOnly: true });
  assert.equal(first.technologyFilter, "tech-react");
  assert.equal(first.results[0].id, "b");
  assert.ok(!first.results[0].tags.includes(first.technologyFilter));
  assert.deepEqual(searchSkills(catalog, { tags: [first.technologyFilter], availableOnly: true })
    .results.map(row => row.id), ["react"]);
  const related = relatedTopics => searchSkills(catalog, { query: "unrelated", relatedTopics, matchMode: "topic" });
  assert.equal(related(["react", "reactjs"]).technologyFilter, "tech-react");
  assert.equal(related(["react", "performance"]).technologyFilter, undefined);
  assert.equal(related(["performance", "react"]).technologyFilter, undefined);
  assert.equal(searchSkills(catalog, { query: "UI" }).technologyFilter, undefined); // Already all tagged.
  assert.equal(searchSkills(catalog, { query: "React", tags: ["tech-react"] }).technologyFilter, undefined);
  assert.equal(searchSkills(catalog, { query: "React performance" }).technologyFilter, undefined);
});

test("technology hints respect the other filters, aliases and readable scope of the retry", () => {
  const catalog = fixture();
  const directory = catalog.discoveryCatalog;
  directory.technologyNames = { react: "react", vue: "vue", "c#": "csharp", ".net": "dotnet", "next.js": "nextjs" };
  directory.technologyAliases = { reactjs: "react", vuejs: "vue" };
  directory.skills[1].tags.push("tech-react", "tech-csharp", "tech-dotnet", "tech-nextjs");
  directory.skills[1].formerCategory = "legacy";
  directory.skills[4].tags.push("tech-vue");
  const hint = request => searchSkills(catalog, request).technologyFilter;
  for (const matchMode of ["any", "all", "topic"]) {
    const request = { query: "ReactJS", availableOnly: true, matchMode };
    assert.equal(hint({ ...request, categories: ["database"] }), undefined);
    assert.equal(hint({ ...request, tags: ["tech-vue"] }), undefined);
    assert.equal(hint({ ...request, requiredTerms: ["keyboard"] }), undefined);
    assert.equal(hint({ ...request, categories: ["legacy"], tags: ["app"] }), "tech-react");
    assert.equal(hint({ ...request, categories: ["front-end"] }), "tech-react");
    assert.equal(hint({ ...request, tags: ["tech-reactjs", "tech-vuejs"] }), undefined);
  }
  assert.equal(hint({ query: "ReactJS", requiredTerms: ["ui"] }), "tech-react");
  assert.equal(hint({ query: "React", relatedTopics: ["Vue"], matchMode: "topic" }), undefined);
  assert.equal(hint({ query: "React", relatedTopics: ["reactjs"], matchMode: "topic" }), "tech-react");
  assert.equal(hint({ tags: ["app", "tech-reactjs"], categories: ["database"] }), undefined);
  for (const [label, tag] of [["c#", "csharp"], [".net", "dotnet"], ["next.js", "nextjs"]]) {
    assert.equal(hint({ tags: ["app", "tech-" + label] }), "tech-" + tag);
  }
  const full = Array.from({ length: 16 }, (_, i) => "facet" + i);
  directory.skills[1].tags.push(...full);
  assert.equal(hint({ query: "ReactJS", tags: full }), undefined);
  // Only a hidden result matches the literal, but a separate readable guide has this technology.
  directory.skills[0].searchTokens.push("reactjs");
  for (const availableOnly of [true, false]) {
    const page = searchSkills(catalog, { query: "reactjs", availableOnly });
    assert.equal(page.catalogTotalMatches, 1);
    assert.equal(page.availableMatches, 0);
    assert.equal(page.technologyFilter, "tech-react");
    assert.match(page.nextStep, /Only discovery entries.*tech-react/);
    assert.equal(hint({ query: "reactjs", availableOnly, tags: ["no-such-tag"] }), undefined);
  }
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
  assert.equal(searchSkills({ skills }, { limit: 1 }).categoryCounts, undefined);
  assert.equal(searchSkills({ skills }, { query: "missing" }).browseCategories, undefined);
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
    for (const { nextStep, exactIdMatch, technologyFilter, fieldCounts, topicCounts, catalogTermCounts, categoryCounts, idInitialCursors, offPageMetadataIds, offPageTopicIds } of [page, broad]) {
      const diagnostic = { nextStep, exactIdMatch, technologyFilter, fieldCounts, topicCounts, catalogTermCounts, categoryCounts, idInitialCursors, offPageMetadataIds, offPageTopicIds };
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
  const directory = await search({ query: "stripe", matchMode: "topic", availableOnly: true, limit: 1 });
  assert.ok(directory.offPageMetadataIds.length);
  assert.equal(server.selectionTrace.length, 5);
  assert.deepEqual(server.selectionTrace.at(-1).output.returnedSkillIds, [directory.results[0].id]);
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

test("jumping to a query initial can skip a matching label with a different ID initial", () => {
  const catalog = fixture();
  const input = { query: "react UI", limit: 1 };
  const broad = searchSkills(catalog, input);
  assert.match(broad.nextStep, /idInitialCursors.*skip/);
  assert.match(broad.nextStep, /nextCursor/);
  assert.ok(broad.idInitialCursors.r > broad.nextCursor);
  const jumped = searchSkills(catalog, { ...input, cursor: broad.idInitialCursors.r });
  const next = searchSkills(catalog, { ...input, cursor: broad.nextCursor });
  assert.equal(jumped.results[0].id, "react");
  assert.equal(next.results[0].id, "b");
  assert.equal(next.nextStep, undefined);
  const label = searchSkills(catalog, { ...input, matchMode: "all" });
  assert.deepEqual(label.results.map(row => row.id), ["b"]);
  assert.match(label.nextStep, /If none fit.*"any".*ID prefixes.*"topic".*requiredTerms.*relatedTopics.*without the main topic/);
  assert.equal(label.nextCursor, null);
});

test("metadata refinement is optional and keeps filters and discovery boundaries explicit", () => {
  const catalog = fixture();
  const label = { query: "rea performance", matchMode: "all", availableOnly: true };
  const empty = searchSkills(catalog, label);
  assert.equal(empty.totalMatches, 0);
  assert.match(empty.nextStep, /"any".*ID prefixes/);
  const prefix = searchSkills(catalog, { ...label, query: "rea", matchMode: "any" });
  assert.deepEqual(prefix.results.map(row => row.id), ["react"]);
  assert.equal(prefix.nextStep, undefined);
  const constrained = searchSkills(catalog, { ...label, requiredTerms: ["keyboard"] });
  assert.match(constrained.nextStep, /Keep the constraints/);
  assert.doesNotMatch(constrained.nextStep, /ID prefixes/);
  const limited = { ...catalog, skills: catalog.skills.filter(row => row.id !== "react") };
  const hidden = searchSkills(limited, { ...label, query: "react performance" });
  assert.equal(hidden.catalogTotalMatches, 2);
  assert.equal(hidden.totalMatches, 0);
  assert.match(hidden.nextStep, /Only discovery entries/);
  assert.doesNotMatch(hidden.nextStep, /If none fit/);
});

test("the agent can discover and browse a discipline with no shared words or inferred filters", () => {
  const catalog = fixture();
  const miss = searchSkills(catalog, { query: "sluggish dashboard", matchMode: "topic" });
  assert.equal(miss.totalMatches, 0);
  assert.match(miss.nextStep, /underlying work.*categories.*no query/);
  assert.deepEqual(miss.browseCategories, ["database", "frontend"]);
  assert.equal(miss.categoryCounts, undefined);
  const input = { availableOnly: true, limit: 1 };
  const page = searchSkills(catalog, input);
  assert.deepEqual(page.categoryCounts, { database: 2, frontend: 2 });
  assert.equal(page.results.length, 1);
  assert.equal(searchSkills(catalog, { ...input, cursor: page.nextCursor }).categoryCounts, undefined);
  const area = { ...input, categories: ["frontend"] };
  const first = searchSkills(catalog, area);
  const second = searchSkills(catalog, { ...area, cursor: first.nextCursor });
  assert.equal(first.totalMatches, page.categoryCounts.frontend);
  assert.deepEqual([...first.results, ...second.results].map(row => row.id), ["b", "react"]);
  assert.equal(second.nextCursor, null);
  assert.deepEqual(searchSkills(catalog, {}).categoryCounts, { database: 2, frontend: 3 });
  assert.equal(miss.categoryCounts, undefined);
});

test("alternative methods remain addressable after the first page with no change in order", () => {
  const catalog = fixture();
  const args = { query: "keyboard", relatedTopics: ["performance", "react"],
    matchMode: "topic", availableOnly: true, limit: 1 };
  const page = searchSkills(catalog, args);
  assert.match(page.nextStep, /action and outcome/);
  assert.deepEqual(page.results.map(r => r.id), ["b"]);
  assert.deepEqual(page.topicCounts.map(t => [t.topic, t.firstCursor, t.cursors]), [
    ["keyboard", 1, undefined], ["performance", 2, [2, 3]], ["react", 0, [0, 2]],
  ]);
  assert.deepEqual(page.offPageTopicIds, [
    { topic: "keyboard", ids: ["c"] },
    { topic: "performance", ids: ["react", "z"] },
    { topic: "react", ids: ["react"] },
  ]);
  assert.equal(searchSkills(catalog, { ...args, availableOnly: false }).offPageTopicIds, undefined);
  assert.equal(searchSkills(catalog, { ...args, cursor: 1 }).offPageTopicIds, undefined);
  assert.equal(searchSkills(catalog, { ...args, limit: 4 }).offPageTopicIds, undefined);
  for (const t of page.topicCounts) {
    for (const cursor of t.cursors ?? [t.firstCursor]) {
      const row = searchSkills(catalog, { ...args, cursor }).results[0];
      assert.ok(row.matchedTopics.includes(t.topic));
    }
  }
  const filtered = searchSkills(catalog, { ...args, categories: ["frontend"] });
  assert.equal(filtered.totalMatches, 2);
  assert.equal(filtered.topicCounts[0].firstCursor, null);
  assert.deepEqual(filtered.offPageTopicIds, [
    { topic: "performance", ids: ["react"] }, { topic: "react", ids: ["react"] },
  ]);
  assert.ok(filtered.topicCounts.every(t => !t.cursors));
});

test("topic navigation omits oversized groups rather than sampling them", () => {
  const index = new Map();
  const skills = Array.from({ length: 34 }, (_, position) => {
    const id = "row-" + position;
    const description = position === 0 ? "initial" : "alternative";
    indexTopicFields(index, position, [description]);
    return { id, name: id, category: "example", description };
  });
  const page = searchSkills({ skills }, { query: "initial", matchMode: "topic",
    relatedTopics: ["alternative"], availableOnly: true, limit: 1 }, index);
  assert.equal(page.offPageTopicIds, undefined);
  assert.equal(page.topicCounts[1].count, 33);
  assert.equal(page.topicCounts[1].firstCursor, 1);
  assert.equal(page.topicCounts[1].cursors, undefined);
});

test("topic counts survive when a full collection of offsets exceeds the guidance budget", () => {
  const index = new Map();
  const labels = Array.from({ length: 17 }, (_, i) => "method" + i);
  const skills = Array.from({ length: 544 }, (_, i) => {
    const id = "row-" + i;
    const description = labels[i % labels.length];
    indexTopicFields(index, i, [description]);
    return { id, name: id, category: "example", description };
  });
  const page = searchSkills({ skills }, { query: labels[0], relatedTopics: labels.slice(1),
    matchMode: "topic", availableOnly: true, limit: 1 }, index);
  assert.equal(page.offPageTopicIds, undefined);
  assert.equal(page.topicCounts.length, labels.length);
  assert.ok(page.topicCounts.every(t => t.count === 32 && !t.cursors));
});

test("the agent can distinguish a related subject from the requested action", () => {
  const page = searchSkills(fixture(), {
    query: "unseen", relatedTopics: ["react"], availableOnly: true, matchMode: "topic",
  });
  assert.equal(page.totalMatches, 2);
  assert.match(page.nextStep, /Only alternatives matched/);
  assert.match(page.nextStep, /Compare plausible candidates.*includeContent: true/);
  assert.ok(page.results.every(row => row.matchedBy === "relatedTopic"));
  const relatedOnly = searchSkills(fixture(), { relatedTopics: ["react", "missing"], matchMode: "topic" });
  assert.doesNotMatch(relatedOnly.nextStep, /Only alternatives matched/);
  const primary = searchSkills(fixture(), { query: "react", relatedTopics: ["missing"], matchMode: "topic" });
  assert.doesNotMatch(primary.nextStep, /Only alternatives matched/);
});

test("an empty first page exposes only readable browse areas, without changing filters or matching", () => {
  const catalog = fixture();
  catalog.discoveryCatalog.skills[0].category = "discovery only";
  catalog.skills[0].category = "Front End";
  const directory = searchSkills(catalog, { availableOnly: true, limit: 1 });
  assert.equal(directory.browseCategories, undefined);
  for (const matchMode of ["any", "all", "topic"]) {
    const input = { query: "react", matchMode, categories: ["missing"] };
    const miss = searchSkills(catalog, input);
    assert.deepEqual(miss.browseCategories, Object.keys(directory.categoryCounts));
    assert.deepEqual(miss.filters.categories, ["missing"]);
    assert.deepEqual(miss.results, []);
    assert.equal(miss.nextCursor, null);
    assert.equal(searchSkills(catalog, { ...input, cursor: 1 }).browseCategories, undefined);
    const hit = searchSkills(catalog, { query: "react", matchMode });
    assert.equal(hit.browseCategories, undefined);
    assert.match(hit.nextStep, /includeContent: true.*batch.*relatedTopics/);
  }
});

test("later metadata addresses respect the active search, omit body-only hits and preserve pages", () => {
  const index = new Map();
  const skills = ["a", "b", "c", "d", "e", "f", "g"].map((id, i) => {
    indexTopicFields(index, i, { metadata: [id === "b" ? "other" : "react"], text: "keyboard" });
    return { id, name: id, description: "", category: id === "e" ? "other" : "code", tags: id === "f" ? [] : ["app"] };
  });
  const catalog = { skills: skills.filter(s => s.id !== "d"), discoveryCatalog: { skills } };
  const input = { query: "keyboard", relatedTopics: ["react"], availableOnly: true, matchMode: "topic",
    tags: ["app"], categories: ["code"], limit: 1 };
  const page = searchSkills(catalog, input, index);
  assert.deepEqual(page.results.map(r => r.id), ["a"]);
  assert.deepEqual(page.offPageMetadataIds, ["c", "g"]);
  const tail = searchSkills(catalog, { ...input, cursor: page.nextCursor, limit: 50 }, index);
  assert.deepEqual(tail.results.map(r => r.id), ["b", "c", "g"]);
  assert.deepEqual(tail.results.filter(r => r.matchedFields.includes("metadata")).map(r => r.id), page.offPageMetadataIds);
  assert.equal(tail.offPageMetadataIds, undefined);
  for (const change of [{ availableOnly: false }, { limit: 4 }, { requiredTerms: ["missing"] }, { relatedTopics: [] }]) {
    assert.equal(searchSkills(catalog, { ...input, ...change }, index).offPageMetadataIds, undefined);
  }
});

test("later metadata addresses are all or nothing under both count and byte limits", () => {
  for (const [size, prefix, fits] of [[97, "s", true], [98, "s", false], [40, "s".repeat(90), false]]) {
    const index = new Map();
    const skills = Array.from({ length: size }, (_, i) => {
      indexTopicFields(index, i, ["react"]);
      const id = prefix + i;
      return { id, name: id, description: "", category: "code" };
    });
    const page = searchSkills({ skills }, { query: "react", matchMode: "topic", availableOnly: true, limit: 1 }, index);
    assert.deepEqual(page.offPageMetadataIds, fits ? skills.slice(1).map(s => s.id) : undefined);
    assert.equal(page.nextCursor, 1);
    assert.equal(page.totalMatches, size);
  }
});

test("later IDs keep complete small topics together when a larger group cannot fit", () => {
  const index = new Map();
  const skills = Array.from({ length: 33 }, (_, position) => {
    const id = "long-identifier-".repeat(7) + position;
    const description = position === 0 ? "initial" : position < 30 ? "broad" : position < 32 ? "specific" : "another";
    indexTopicFields(index, position, [description]);
    return { id, name: id, category: "example", description };
  });
  const input = {
    query: "initial", matchMode: "topic", availableOnly: true,
    relatedTopics: ["broad", "specific", "another"], limit: 1,
  };
  const page = searchSkills({ skills }, input, index);
  assert.deepEqual(page.offPageTopicIds, [
    { topic: "another", ids: [skills[32].id] },
    { topic: "specific", ids: [skills[30].id, skills[31].id] },
  ]);
  assert.equal(page.topicCounts.find(row => row.topic === "broad").count, 29);
  assert.equal(page.totalMatches, 33);
  assert.equal(page.nextCursor, 1);
  assert.deepEqual(searchSkills({ skills }, {
    ...input, relatedTopics: input.relatedTopics.slice().reverse(),
  }, index).offPageTopicIds, page.offPageTopicIds);
});
