"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { searchSkills, normalizeSearchInput, getSkill } = require("../../lib/aas-v1/search");
const { catalogTokensV1, normalizeToken, normalizeCategory, tokenize } = require("../../lib/aas-v1/normalize");
const { loadBundledCatalog } = require("../../lib/aas-v1/catalog");
const { McpServer } = require("../../lib/aas-v1/mcp");
const core = require("../../lib/aas-v1");

function deepFreeze(value) {
  if (value && (typeof value === "object" || typeof value === "function")) {
    for (const key of Reflect.ownKeys(value)) deepFreeze(value[key]);
    Object.freeze(value);
  }
  return value;
}

// The catalog privately caches its compiled lookup. Each query owns its postings.
const bundledCatalog = deepFreeze(loadBundledCatalog({ lockSkillIds: true }));

test("bundled catalog is immutable and topic postings are isolated", () => {
  const skill = bundledCatalog.skills[0];
  assert.ok(Object.isFrozen(bundledCatalog));
  assert.ok(Object.isFrozen(bundledCatalog.skills));
  assert.throws(() => { skill.name = "changed"; }, TypeError);
  assert.throws(() => skill.tags.push("changed"), TypeError);

  const result = bundledCatalog.topicIndex(["react"]);
  const postings = result.get("react");
  assert.ok(postings.length > 0);
  const expected = [...postings];
  postings.length = 0;
  result.clear();
  assert.deepEqual(bundledCatalog.topicIndex(["react"]).get("react"), expected);
});

const catalog = { skills: [
  { id: "a-migration", category: "frontend", searchTokens: ["migration", "react"], tags: ["migration"] },
  { id: "b-postgres", category: "databases", searchTokens: ["migration", "postgres"], tags: ["postgres", "migration"] },
  { id: "c-react", category: "front-end", searchTokens: ["react", "accessibility"], tags: ["react", "a11y"] },
  { id: "d-database", category: "database", searchTokens: ["postgres"], tags: ["postgres"] },
  { id: "e-unknown", category: "uncategorized", searchTokens: [], tags: [], risk: "unknown" },
].map((skill) => ({ name: skill.id, description: "", triggers: [], ...skill })) };

test("retired filters and intersecting technology tags keep a single primary category and result", () => {
  const fixture = { skills: [
    { ...catalog.skills[0], category: "animation", formerCategory: "media", tags: ["tech-blender", "tech-unity"] },
    { ...catalog.skills[1], category: "audio", formerCategory: "media", tags: ["tech-unity"] },
    { ...catalog.skills[2], category: "animation", tags: ["tech-blender"] },
  ] };
  assert.deepEqual(searchSkills(fixture, {}).categoryCounts, { animation: 2, audio: 1 });
  assert.equal(searchSkills(fixture, { categories: ["media"] }).totalMatches, 2);
  const result = searchSkills(fixture, { categories: ["animation", "media"], tags: ["tech-blender", "tech-unity"] });
  assert.equal(result.totalMatches, 1);
  assert.equal(result.results[0].categoryFacet, "animation");
});

test("any preserves broad retrieval; all requires separate query terms without a fabricated phrase token", () => {
  assert.deepEqual(searchSkills(catalog, { query: "postgres migration" }).results.map((s) => s.id), ["a-migration", "b-postgres", "d-database"]);
  const all = searchSkills(catalog, { query: "postgres migration", matchMode: "all" });
  assert.deepEqual(all.queryTokens, ["migration", "postgres"]);
  assert.deepEqual(all.results.map((s) => s.id), ["b-postgres"]);
  assert.deepEqual(all.results[0].matchedTokens, ["migration", "postgres"]);
  assert.equal(all.results[0].matchReason, "tokens");
  assert.equal(searchSkills(catalog, { query: "!!!", matchMode: "all" }).totalMatches, 0);
  assert.equal(searchSkills(catalog, { query: "a-migr" }).results[0].matchReason, "id-prefix");
});

test("explicit required terms and normalized category/tag filters combine before stable pagination", () => {
  const first = searchSkills(catalog, { requiredTerms: ["postgres"], categories: ["database"], tags: ["postgres"], limit: 1 });
  assert.equal(first.totalMatches, 2);
  assert.deepEqual(first.results.map((s) => s.id), ["b-postgres"]);
  assert.deepEqual(first.results[0].matchedRequiredTerms, ["postgres"]);
  assert.equal(first.results[0].category, "databases");
  assert.equal(first.results[0].categoryFacet, "database");
  const next = searchSkills(catalog, { requiredTerms: ["postgres"], categories: ["databases"], tags: ["postgres"], limit: 1, cursor: first.nextCursor });
  assert.deepEqual(next.results.map((s) => s.id), ["d-database"]);
  assert.equal(next.nextCursor, null);
  assert.deepEqual(searchSkills(catalog, { categories: ["front-end"], tags: ["accessibility"] }).results.map((s) => s.id), ["c-react"]);
  assert.equal(searchSkills(catalog, { requiredTerms: ["migration"], query: "postgres" }).totalMatches, 1);
  assert.equal(searchSkills(catalog).totalMatches, catalog.skills.length);
});

test("filter inputs are bounded and do not access inherited object properties", () => {
  assert.equal(normalizeToken("constructor"), "constructor");
  assert.equal(normalizeCategory("constructor"), "constructor");
  for (const input of [{ matchMode: "best" }, { categories: "database" }, { requiredTerms: ["two words"] },
    { tags: Array(17).fill("react") }, { requiredTerms: ["*"] }, { tags: ["x".repeat(65)] }, { categories: [null] }]) {
    assert.throws(() => normalizeSearchInput(input));
  }
});

test("real audit queries can be narrowed without losing any canonical IDs", () => {
  for (const query of ["postgres migration", "react accessibility"]) {
    const broad = searchSkills(bundledCatalog, { query, limit: 50 });
    const narrowed = searchSkills(bundledCatalog, { query, matchMode: "all", limit: 50 });
    assert.ok(narrowed.totalMatches > 0);
    assert.ok(narrowed.totalMatches < broad.totalMatches);
    for (const skill of narrowed.results) assert.deepEqual(skill.matchedTokens, narrowed.queryTokens);
  }
  const ids = [];
  let cursor = 0;
  do {
    const page = searchSkills(bundledCatalog, { matchMode: "all", cursor, limit: 50 });
    ids.push(...page.results.map((skill) => skill.id)); cursor = page.nextCursor;
  } while (cursor !== null);
  assert.deepEqual(ids, bundledCatalog.skills.map((skill) => skill.id));
});

test("fullwidth queries preserve SQL ID-prefix matches in the bundled catalog", () => {
  const matches = [];
  let cursor = 0;
  do {
    const sql = searchSkills(bundledCatalog, { query: "SQL", cursor, limit: 50 });
    assert.deepEqual(searchSkills(bundledCatalog, { query: "ＳＱＬ", cursor, limit: 50 }), sql);
    matches.push(...sql.results);
    cursor = sql.nextCursor;
  } while (cursor !== null);
  for (const id of ["sqlalchemy-alembic", "sqlx-sqlite-transactions"]) {
    assert.equal(matches.find((skill) => skill.id === id)?.matchReason, "id-prefix", id);
  }
});

test("fullwidth technical queries match ASCII across legacy search modes", () => {
  for (const matchMode of ["any", "all"]) {
    let cursor = 0;
    do {
      const options = { matchMode, cursor, limit: 50 };
      const ascii = searchSkills(bundledCatalog, { ...options, query: "Next.js" });
      assert.ok(ascii.totalMatches > 0, matchMode);
      assert.deepEqual(searchSkills(bundledCatalog, { ...options, query: "Ｎｅｘｔ．ｊｓ" }), ascii);
      cursor = ascii.nextCursor;
    } while (cursor !== null);
  }
});

test("MCP preserves explicit query options in server-owned evidence trace", async () => {
  const server = new McpServer({ catalog: bundledCatalog });
  await server.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  await server.handle({ jsonrpc: "2.0", method: "notifications/initialized" });
  const args = { query: "react accessibility", matchMode: "topic", relatedTopics: ["accessible web"],
    requiredTerms: ["react"], categories: ["frontend"], tags: [], availableOnly: true };
  const response = await server.handle({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "search_skills", arguments: args } });
  assert.equal(response.result.isError, false);
  const input = server.selectionTrace.at(-1).input;
  assert.deepEqual(input, { ...args, cursor: 0, limit: 20 });
  let callId = 10;
  const call = async (name, arguments_) => {
    const result = await server.handle({ jsonrpc: "2.0", id: callId++, method: "tools/call", params: { name, arguments: arguments_ } });
    assert.equal(result.result.isError, false, JSON.stringify(result.result.structuredContent));
    return result.result.structuredContent;
  };
  const skillIds = ["senior-frontend"];
  const { manifest, manifestDigest } = await call("compose_stack", { profile: { goals: ["test search evidence"] }, skillIds });
  await call("inspect_stack", { manifest });
  const descriptor = { schemaVersion: 1, files: [{ path: "fixture.txt", size: 7, sha256: core.sha256("fixture") }] };
  const { evidence } = await call("export_selection_evidence", {
    manifestDigest,
    project: { ...descriptor, fingerprint: core.sha256(core.canonicalJson(descriptor)) },
    dimensions: core.evidence.DIMENSION_IDS.map((id) => ({ id, status: id === "testing-quality" ? "applicable" : "not-applicable", capabilityIds: id === "testing-quality" ? ["search-evidence"] : [] })),
    capabilities: [{ id: "search-evidence", dimensionId: "testing-quality", status: "covered", evidence: [{ path: "fixture.txt", sha256: descriptor.files[0].sha256 }], selectedSkillIds: skillIds }],
  });
  assert.deepEqual(evidence.payload.processTrace.calls[0].input, input);
  assert.equal((await call("inspect_selection_evidence", { manifest, evidence })).status, "valid");
  const bad = await server.handle({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "search_skills", arguments: { tags: ["x".repeat(65)] } } });
  assert.equal(bad.result.isError, true);
  assert.deepEqual(server.selectionTrace.at(-1).input, { inputValid: false });
});

function retrieveTopic(catalog, input, limit) {
  const results = [];
  let cursor = 0;
  let totalMatches;
  do {
    const page = searchSkills(catalog, { matchMode: "topic", ...input, cursor, limit });
    totalMatches ??= page.totalMatches;
    assert.equal(page.totalMatches, totalMatches);
    assert.equal(page.cursor, results.length);
    results.push(...page.results);
    if (page.nextCursor !== null) assert.ok(page.nextCursor > cursor);
    cursor = page.nextCursor;
  } while (cursor !== null);
  assert.equal(new Set(results.map(({ id }) => id)).size, totalMatches);
  return results;
}

test("hyphenated and spaced topic queries return the same bundled catalog results", () => {
  for (const query of ["event-sourcing", "rate-limiting", "multi-agent", "zero-trust", "fine-tuning", "level-design"]) {
    const spaced = retrieveTopic(bundledCatalog, { query: query.replaceAll("-", " ") }, 50);
    assert.ok(spaced.length > 0, query);
    const hyphenated = retrieveTopic(bundledCatalog, { query }, 50);
    assert.equal(hyphenated.length, spaced.length, query);
    assert.deepEqual(hyphenated, spaced, query);
  }
});

test("invisible format characters do not change search terms or ID prefixes", () => {
  for (const matchMode of ["topic", "any", "all"]) {
    const options = { matchMode, limit: 50 };
    const plain = searchSkills(bundledCatalog, { ...options, query: "PostgreSQL" });
    assert.ok(plain.totalMatches > 0, matchMode);
    for (const character of "\u200B\u200C\u200D\u200E\u200F\u2060\uFEFF") {
      assert.deepEqual(searchSkills(bundledCatalog, { ...options, query: `Post${character}greSQL` }), plain);
    }
  }
  assert.deepEqual(
    searchSkills(catalog, { query: "a-\u200Bmigr" }),
    searchSkills(catalog, { query: "a-migr" }),
  );
  assert.deepEqual(searchTopicFixtures([["Post\u200BgreSQL"]])("PostgreSQL"), ["fixture-0"]);
  assert.deepEqual(tokenize("Use Post\u200BgreSQL."), tokenize("Use PostgreSQL."));
});

test("PostgreSQL topic alternatives discover body-only matches and exhaust deterministic pages", () => {
  const input = { query: "PostgreSQL", relatedTopics: ["POSTGRES", "psql"] };
  const pages = retrieveTopic(bundledCatalog, input, 11);
  const reordered = retrieveTopic(bundledCatalog, { query: "PSQL", relatedTopics: ["POSTGRESQL", "postgres"] }, 50);
  const withoutTopicPriority = ({ matchedBy, matchedTopics, ...result }) => ({
    ...result, matchedTopics: [...matchedTopics].sort(),
  });
  assert.deepEqual(pages.map(withoutTopicPriority), reordered.map(withoutTopicPriority));
  assert.ok(pages.some(({ id }) => id === "azure-resource-manager-postgresql-dotnet"));
  assert.ok(pages.some(({ id }) => id === "database-migration"));
  const metadata = new Set();
  for (const query of [input.query, ...input.relatedTopics]) {
    let cursor = 0;
    do {
      const page = searchSkills(bundledCatalog, { query, matchMode: "all", limit: 50, cursor });
      for (const row of page.results) metadata.add(row.id);
      cursor = page.nextCursor;
    } while (cursor !== null);
  }
  // The ADR template uses PostgreSQL as an illustration. The migration
  // guide targets PostgreSQL explicitly in catalogs with technology facets.
  assert.ok(pages.some(({ id }) => id === "architecture-decision-records"));
  assert.ok(!metadata.has("architecture-decision-records"));
  const migration = pages.find(({ id }) => id === "database-migration");
  assert.equal(metadata.has(migration.id), migration.tags.includes("tech-postgresql"));
  assert.ok(!pages.some(({ id }) => id === "css-custom-property-invalid-values"));
});

test("agent expansions for direct and indirect game-design requests retrieve distinct design capabilities", () => {
  // These are representative agent calls, with the original user phrasing retained as test context.
  const cases = [
    { prompt: "dammi le skill sul game design", query: "game design" },
    { prompt: "Voglio progettare livelli, calibrare la difficoltà e far progredire il giocatore",
      query: "playable prototype" },
  ];
  const relatedTopics = ["game mechanics", "level design", "tilemap design", "level building",
    "difficulty balancing", "progression design", "core loop", "difficulty curve"];
  for (const { prompt, query } of cases) {
    const matches = retrieveTopic(bundledCatalog, { query, relatedTopics }, 5);
    const results = new Map(matches.map((skill) => [skill.id, skill]));
    assert.deepEqual(results.get("2d-games")?.matchedTokens, ["design", "tilemap"], prompt);
    for (const id of ["game-design", "unity-ai-game-creator"]) assert.ok(results.has(id), prompt);
    for (const id of ["css-custom-property-invalid-values", "monopoly", "temporal-golang-pro"]) {
      assert.ok(!results.has(id), `${prompt}: exclude incidental CSS and architecture terms (${id})`);
    }
  }
});

function searchTopicFixtures(documents) {
  const { indexTopicFields } = require("../../lib/aas-v1/topic-index");
  const index = new Map();
  const skills = documents.map((document, position) => {
    indexTopicFields(index, position, document);
    return { id: `fixture-${position}`, name: `Fixture ${position}`, category: "test", tags: [], triggers: [] };
  });
  return (query, options) => searchSkills({ skills }, { ...options, query, matchMode: "topic" }, index)
    .results.map(({ id }) => id);
}

test("topic search matches regular singulars and plurals as terms and adjacent pairs", () => {
  const cases = [
    ["database", "migration", "migrations"],
    ["game", "mechanic", "mechanics"],
    ["postgres", "index", "indexes"],
    ["kubernetes", "deployment", "deployments"],
    ["security", "policy", "policies"],
    ["feature", "branch", "branches"],
    ["item", "status", "statuses"],
    ["mail", "address", "addresses"],
    ["worker", "process", "processes"],
    ["training", "class", "classes"],
    ["shell", "alias", "aliases"],
    ["server", "database", "databases"],
    ["server", "response", "responses"],
    ["scheduled", "release", "releases"],
    ["test", "case", "cases"],
    ["project", "phase", "phases"],
  ];
  for (const [prefix, singular, plural] of cases) {
    const search = searchTopicFixtures([
      [`${prefix}-${singular}`],
      { text: `## ${prefix} ${plural}` },
      [`${prefix} and ${plural}`],
    ]);
    for (const word of [singular, plural]) {
      assert.deepEqual(search(word), ["fixture-0", "fixture-1", "fixture-2"], word);
      assert.deepEqual(search(`${prefix} ${word}`), ["fixture-0", "fixture-1"], word);
      assert.deepEqual(search(prefix, { requiredTerms: [word] }), ["fixture-0", "fixture-1", "fixture-2"], word);
    }
  }
});

test("topic plural rules preserve technical spellings and exact ontology aliases", () => {
  for (const [literal, nearMiss] of [
    ["alias", "alia"],
    ["postgres", "postgre"],
    ["redis", "redi"],
    ["status", "statu"],
    ["analysis", "analysi"],
    ["class", "clas"],
    ["ingress", "ingres"],
    ["css", "cs"],
    ["aws", "aw"],
    ["rds", "rd"],
    ["pg_dump", "pg_dumps"],
    ["Next.js", "Next.j"],
  ]) {
    const search = searchTopicFixtures([[literal], [nearMiss]]);
    assert.deepEqual(search(literal), ["fixture-0"], literal);
    assert.deepEqual(search(nearMiss), ["fixture-1"], nearMiss);
  }

  const { aliases } = require("../../lib/aas-v1/ontology.v1.json");
  for (const [alias, target] of Object.entries(aliases)) {
    const search = searchTopicFixtures([[`${alias} deployments`], [`${target} deployment`]]);
    assert.deepEqual(search(`${alias} deployment`), ["fixture-0", "fixture-1"], alias);
    assert.deepEqual(search(`${target} deployments`), ["fixture-0", "fixture-1"], target);
  }
});

test("topic index keeps technical punctuation, compound words and literal Unicode distinct", () => {
  const { indexTopicFields } = require("../../lib/aas-v1/topic-index");
  const index = new Map();
  indexTopicFields(index, 0, ["Use pg_dump with .NET, C++, C#, CI/CD and accessibilità. See level-design."]);
  indexTopicFields(index, 1, ["A pg service. Dump records. NET, C, CI and CD. Generic high-level design."]);
  const skills = ["technical", "generic"].map((id) => ({ id, name: id, category: "test", tags: [], triggers: [] }));
  for (const query of ["PG_DUMP", ".NET", "C++", "C#", "CI/CD", "ACCESSIBILITÀ", "level-design", "level design"]) {
    const page = searchSkills({ skills }, { query, matchMode: "topic" }, index);
    assert.deepEqual(page.results.map(({ id }) => id), ["technical"]);
  }
  const search = searchTopicFixtures([["transform file-name, cache-key.cpp"], ["transform file name, cache key.cpp"]]);
  assert.deepEqual(search("transform", { requiredTerms: ["file-name"] }), ["fixture-0"]);
  assert.deepEqual(search("cache-key.cpp"), ["fixture-0"]);
  for (const invalid of [{ matchMode: "topic" }, { matchMode: "topic", query: "a b", relatedTopics: Array(17).fill("a") },
    { matchMode: "topic", query: Array.from({ length: 34 }, (_, i) => "x" + i).join(" ") },
    { query: "a", relatedTopics: ["b"] }]) {
    assert.throws(() => normalizeSearchInput(invalid));
  }
});


test("literal technical names survive punctuation in indexed descriptions", () => {
  const skills = ["Next.js", "Node.js", "CI/CD", ".NET", "C++", "C#"].map((name, i) => ({
    id: `technical-${i}`, name, category: "test", description: `Build (${name}), safely.`,
    searchTokens: tokenize(`Build (${name}), safely.`), tags: [], triggers: [],
  }));
  for (const skill of skills) {
    const found = searchSkills({ skills }, { query: skill.name, matchMode: "all", requiredTerms: [skill.name] });
    assert.deepEqual(found.results.map((result) => result.id), [skill.id]);
  }
  assert.ok(tokenize("Use Next.js.").includes("next.js"));
  assert.ok(tokenize("A CI/CD pipeline").includes("ci-cd"));
});

test("topic mode reports matchedFields across metadata, headings, body, and repeated matches", () => {
  const { indexTopicFields } = require("../../lib/aas-v1/topic-index");
  const index = new Map();
  indexTopicFields(index, 0, {
    metadata: ["alpha-guide", "Alpha Guide", "General workflow"],
    text: "---\nname: alpha-guide\n---\n\n## Alpha Setup\nRun alpha once, then configure alpha again and verify alpha.\n",
  });
  indexTopicFields(index, 1, {
    metadata: ["beta-guide", "Beta Guide", "General workflow"],
    text: "---\nname: beta-guide\n---\n\n## Overview\nOptionally interoperates with alpha.\n",
  });
  indexTopicFields(index, 2, {
    metadata: ["gamma-guide", "Gamma Guide", "General workflow"],
    text: "---\nname: gamma-guide\n---\n\n```sh\n# alpha inside code fence is body, not heading\n```\n",
  });
  indexTopicFields(index, 3, {
    metadata: ["alpha", "Alpha reference", "Alpha summary"],
    text: "---\nname: alpha\ndescription: alpha alpha\n---\n\n## Overview\nGeneral workflow.\n",
  });
  indexTopicFields(index, 4, {
    metadata: ["alpha", "Alpha reference"],
    text: "## Alpha Setup\nRun alpha once.\n",
  });
  indexTopicFields(index, 5, {
    text: "## Alpha Setup\nRun alpha, then verify alpha.\n",
  });
  const skills = ["alpha-guide", "beta-guide", "gamma-guide", "metadata-only", "two-in-content", "three-in-content"].map((id) => ({
    id, name: id, category: "test", description: "General workflow", tags: [], triggers: [],
  }));
  const page = searchSkills({ skills }, { query: "alpha", matchMode: "topic" }, index);
  const byId = new Map(page.results.map((r) => [r.id, r.matchedFields]));
  assert.deepEqual(byId.get("alpha-guide"), ["metadata", "headings", "body", "repeated"]);
  assert.deepEqual(byId.get("beta-guide"), ["body"]);
  assert.deepEqual(byId.get("gamma-guide"), ["body"]);
  assert.deepEqual(byId.get("metadata-only"), ["metadata"]);
  assert.deepEqual(byId.get("two-in-content"), ["metadata", "headings", "body"]);
  assert.deepEqual(byId.get("three-in-content"), ["headings", "body", "repeated"]);
});

test("discovery catalog results expose endpoint availability and paginate the active match set", () => {
  const endpoint = { skills: [catalog.skills[2], catalog.skills[3]], discoveryCatalog: catalog };
  const input = { query: "migration postgres", limit: 1 };
  const first = searchSkills(endpoint, input);
  assert.equal(first.catalogTotalMatches, 3);
  assert.equal(first.totalMatches, 3);
  assert.equal(first.availableMatches, 1);
  assert.equal(first.nextCursor, 1);
  assert.deepEqual(first.results[0].availability, {
    catalogPresent: true, contentAvailable: false, selectableOnEndpoint: false,
    availabilityReason: "not-enabled-on-endpoint",
  });

  const enabled = searchSkills(endpoint, { ...input, availableOnly: true });
  assert.equal(enabled.catalogTotalMatches, 3);
  assert.equal(enabled.availableMatches, 1);
  assert.equal(enabled.totalMatches, 1);
  assert.equal(enabled.nextCursor, null);
  assert.equal(enabled.results[0].id, "d-database");
  assert.deepEqual(enabled.results[0].availability, {
    catalogPresent: true, contentAvailable: true, selectableOnEndpoint: true,
    availabilityReason: "enabled-on-endpoint",
  });
  assert.equal(searchSkills(endpoint, { ...input, cursor: 2 }).results[0].id, "d-database");
  const enabledFirst = searchSkills(endpoint, { availableOnly: true, limit: 1 });
  assert.equal(enabledFirst.nextCursor, 1);
  assert.equal(searchSkills(endpoint, { availableOnly: true, limit: 1, cursor: enabledFirst.nextCursor }).results[0].id, "d-database");
  assert.equal(searchSkills(endpoint, { query: "migration", availableOnly: true }).totalMatches, 0);
  assert.equal(searchSkills(catalog, input).availableMatches, 3);
  assert.throws(() => getSkill(endpoint, "b-postgres"), { code: "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT" });
  assert.throws(() => getSkill(endpoint, "missing"), { code: "AAS_SKILL_NOT_FOUND" });
});

test("technology counts include discovery entries without exposing their tags or changing author filters", () => {
  const { discoverySkill } = require("../../../apps/core-remote/reviewed.cjs");
  const { indexTopicFields } = require("../../lib/aas-v1/topic-index");
  const enabled = new Set(["readable"]);
  const rows = ["hidden", "readable"].map((id) => ({
    id, name: id, category: "animation", description: "Blender",
    tags: ["tech-blender", "tech-python", "studio"], triggers: ["motion"],
    searchTokens: ["blender"],
  }));
  const index = new Map();
  rows.forEach((row, i) => indexTopicFields(index, i, { metadata: [row.description] }));
  const endpoint = {
    skills: [rows[1]], discoveryCatalog: { skills: rows.map((row) => discoverySkill(row, enabled)) },
  };
  const filters = { categories: ["animation"], tags: ["tech-blender", "tech-python"] };
  for (const options of [{}, ...["any", "all", "topic"].map((matchMode) => ({ matchMode, query: "Blender" }))]) {
    const input = { ...filters, ...options };
    const page = searchSkills(endpoint, input, index);
    assert.equal(page.catalogTotalMatches, 2);
    assert.equal(page.availableMatches, 1);
    assert.deepEqual(page.results.map((r) => r.id), ["hidden", "readable"]);
    assert.deepEqual(page.results[0].tags, []);
    assert.deepEqual(page.results[0].triggers, []);
    assert.equal(page.results[0].availability.contentAvailable, false);
    assert.equal(Object.hasOwn(page.results[0], "topicFilterTags"), false);
    const readable = searchSkills(endpoint, { ...input, availableOnly: true }, index);
    assert.equal(readable.catalogTotalMatches, 2);
    assert.equal(readable.totalMatches, 1);
    assert.deepEqual(readable.results.map((r) => r.id), ["readable"]);
  }
  assert.equal(searchSkills(endpoint, { tags: ["studio"] }).totalMatches, 1);
  assert.equal(searchSkills(endpoint, { tags: ["tech-blender", "studio"] }).totalMatches, 1);
  assert.throws(() => getSkill(endpoint, "hidden"), { code: "AAS_SKILL_UNAVAILABLE_ON_ENDPOINT" });
});

test("a missed technology filter suggests how to find the exact slug", () => {
  const page = searchSkills(catalog, { tags: ["tech-next-js"] });
  assert.equal(page.totalMatches, 0);
  assert.match(page.nextStep, /copy.*tech-.*tags/i);
  assert.doesNotMatch(searchSkills(catalog, { tags: ["not-a-technology"] }).nextStep, /tech-/);
});

test("topic results identify query and alternative matches with normalized topic strings", () => {
  const { indexTopicFields } = require("../../lib/aas-v1/topic-index");
  const skills = [
    { id: "security", name: "Security", description: "MCP security guidance." },
    { id: "prompts", name: "Prompt review", description: "Prompt injection in MCP." },
    { id: "both", name: "Tool review", description: "MCP security. Review prompt injection and tool poisoning." },
    { id: "no-mcp", name: "General guidance", description: "Review security and prompt injection." },
  ];
  const index = new Map();
  skills.forEach((skill, position) => indexTopicFields(index, position, { metadata: [skill.description] }));
  const endpoint = { skills: [skills[1]], discoveryCatalog: { skills } };
  const input = { matchMode: "topic", query: "SECURITY", relatedTopics: ["Prompt Injection", "Tool Poisoning"], requiredTerms: ["mcp"] };
  const page = searchSkills(endpoint, input, index);
  assert.deepEqual(page.results.map(({ matchedBy, matchedTopics }) => [matchedBy, matchedTopics]), [
    ["query", ["security"]],
    ["relatedTopic", ["prompt injection"]],
    ["both", ["security", "prompt injection", "tool poisoning"]],
  ]);
  assert.match(page.results[1].matchSnippet, /Prompt review — Prompt injection/);
  const hostedCore = require("../../../apps/core-remote/pure-core.cjs");
  const enabled = hostedCore.searchSkills(endpoint, { ...input, availableOnly: true }, index);
  assert.deepEqual(enabled.results.map(({ id }) => id), ["prompts"]);
  assert.equal(enabled.availableMatches, 1);
  assert.equal(enabled.catalogTotalMatches, 3);
  assert.deepEqual(searchSkills(endpoint, { ...input, relatedTopics: ["security"] }, index)
    .results[0].matchedTopics, ["security"]);
});

test("legacy modes provide deterministic snippets with a matching trigger or bounded description", () => {
  const skills = [
    { id: "aria", name: "Aria", description: "The Architect defines the system.", searchTokens: ["aria"] },
    { id: "wai-aria", name: "WAI-ARIA", description: "Accessibility " + "patterns ".repeat(30), searchTokens: ["aria", "accessibility"] },
    { id: "trigger", name: "Trigger guide", description: "General guidance.", searchTokens: ["aria"], triggers: ["Validate WAI-ARIA labels"] },
  ];
  for (const matchMode of ["any", "all"]) {
    const { results } = searchSkills({ skills }, { query: "aria", matchMode });
    assert.equal(results[0].matchSnippet, "Aria — The Architect defines the system.");
    assert.match(results[1].matchSnippet, /^WAI-ARIA — Accessibility.*patterns…$/u);
    assert.ok([...results[1].matchSnippet].length <= 160);
    assert.equal(results[2].matchSnippet, "Trigger guide — Validate WAI-ARIA labels");
  }
});

test("literal queries keep non-Latin words and accent distinctions in all explicit filters", () => {
  const skills = ["Accessibilità 東京、検索。", "Accessibilitè 速度"].map((description, i) => ({
    id: "literal-" + i, name: "Example", category: "test", description,
    tags: [i === 0 ? "検索" : "速度"], searchTokens: catalogTokensV1([description]),
  }));
  const before = JSON.stringify(skills);
  assert.deepEqual(catalogTokensV1(["Build API.", "español", "東京"]), ["build-api.", "build", "api", "build", "api", "espa-ol"]);
  for (const matchMode of ["any", "all"]) {
    for (const query of ["ACCESSIBILITA\u0300", "東京", "検索"]) {
      const result = searchSkills({ skills }, { matchMode, query });
      assert.deepEqual(result.results.map((entry) => entry.id), ["literal-0"]);
    }
    const result = searchSkills({ skills }, { matchMode, requiredTerms: ["accessibilitè"], tags: ["速度"] });
    assert.deepEqual(result.results.map((entry) => entry.id), ["literal-1"]);
    assert.equal(searchSkills({ skills }, { matchMode, query: "未収録" }).totalMatches, 0);
  }
  assert.equal(normalizeToken("CI/CD."), "ci-cd");
  assert.equal(normalizeToken("Node.js."), "node.js");
  assert.equal(normalizeToken(".NET."), ".net");
  assert.equal(JSON.stringify(skills), before);
});

test("compact topic lookup matches all hosted postings, field masks and document positions", () => {
  const { compileTopicLookup, indexTopicFields } = require("../../lib/aas-v1/topic-index");
  const documents = [
    { metadata: ["CI/CD", ".NET integrations", "ci-cd"], text: "## CI/CD pipelines\nCI/CD with CI/CD." },
    { metadata: [], text: "" },
    { metadata: ["first second", "second first"], text: "## 説明\nアクセス 手順\npg_dump file-name.cpp\n" },
    { text: "---\nsecret: hidden\n---\n## Accessibilità\nC++ C# and \u200BNet. Net. Net." },
    { metadata: ["__proto__", "constructor"], text: "~~~\n# example\n~~~\nAn end-to-end example." },
  ];
  const hosted = new Map();
  documents.forEach((doc, i) => indexTopicFields(hosted, i, doc));
  const lookup = compileTopicLookup(documents);
  const keys = [...hosted.keys()].reverse();
  assert.deepEqual(lookup([...keys, "unseen", "second unseen", "first first first"]), hosted);
  const result = lookup(["ci-cd", "first second", "second first"]);
  result.get("ci-cd").length = 0;
  result.delete("first second");
  assert.deepEqual(lookup(keys), hosted);
  assert.deepEqual(lookup([]), new Map());
  assert.deepEqual(compileTopicLookup([])(keys), new Map());
  for (const field of ["words", "characters", "postings"]) {
    assert.equal(compileTopicLookup(documents, { words: 100, characters: 1000, postings: 100, [field]: 1 }), null);
  }
});

test("counting off-page results never constructs a snippet or reads unrelated tokens", () => {
  const input = {
    skills: Array.from({ length: 60 }, (_, index) => ({
      id: "skill-" + index, name: "Entry", category: "test",
      get searchTokens() { throw new Error("empty search does not need tokens"); },
      get description() {
        assert.ok(index >= 10 && index < 15);
        return "Only visible on this page.";
      },
    })),
  };
  const page = searchSkills(input, { cursor: 10, limit: 5 });
  assert.equal(page.totalMatches, 60);
  assert.equal(page.nextCursor, 15);
  assert.deepEqual(page.results.map(({ id }) => id), ["skill-10", "skill-11", "skill-12", "skill-13", "skill-14"]);
});

test("topic compilation preserves normalized compounds and exact occurrence bits across fields", () => {
  const { compileTopicLookup, indexTopicFields } = require("../../lib/aas-v1/topic-index");
  const document = {
    metadata: ["CAFÉ", "foo-bar", "aliases", "aliases", "aliases"],
    text: "## Cafe\u0301 foo-bar\nca\u200bfé foo-bar\nＣＡＦÉ foo_bar.baz/qux",
  };
  // Position one contributes 16. Only non-metadata occurrences count toward repetition.
  const expected = new Map([
    ["café", [31]], ["foo-bar", [23]], ["foo", [31]], ["bar", [31]], ["foo bar", [31]],
    ["alias", [17]], ["café foo-bar", [22]], ["foo_bar.baz/qux", [20]],
    ["baz", [20]], ["qux", [20]], ["café foo_bar.baz/qux", [20]],
  ]);
  const hosted = new Map();
  indexTopicFields(hosted, 1, document);
  assert.deepEqual(hosted, expected);
  const lookup = compileTopicLookup([[], document]);
  assert.deepEqual(lookup([...expected.keys(), "cafe", "bar baz", "baz qux"]), expected);
});
