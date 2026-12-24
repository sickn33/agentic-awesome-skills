"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { runSearchBenchmark } = require("../benchmark_aas_core_search");
const { loadBundledCatalog, searchSkills } = require("../../lib/aas-v1");

const benchmark = runSearchBenchmark();
const { summary, scenarios } = benchmark;
const modes = ["full", "reviewedDiscovery", "reviewedAvailable"];

// Keep the published examples separate from the fixed before/after benchmark.
test("the Core guide's ambiguous requests find the intended task on page one", () => {
  const catalog = loadBundledCatalog();
  const guide = fs.readFileSync(path.resolve(__dirname, "../../../docs/users/aas-core.md"), "utf8");
  const examples = guide.split("### Search examples for ambiguous requests")[1].split("\n### ")[0];
  const inputs = [...examples.matchAll(/^\|[^|]+\| `(\{.*?\})` \|/gm)].map(match => JSON.parse(match[1]));
  const expected = [
    "go-concurrency-patterns", "code-showcase-react-ui-patterns", "database-migration",
    "azure-identity-rust", "faster-whisper-karaoke-silence-cutter", "fixing-accessibility",
  ];
  assert.equal(inputs.length, expected.length);
  for (const [i, input] of inputs.entries()) {
    const page = searchSkills(catalog, { ...input, limit: 20 });
    assert.ok(page.results.some(row => row.id === expected[i]), JSON.stringify(input));
    for (const row of page.results) {
      assert.ok(input.categories.includes(row.categoryFacet), row.id);
      assert.ok((input.tags ?? []).every(tag => row.tags.includes(tag)), row.id);
    }
  }
});

test("bundled search benchmark runs each curated scenario deterministically", () => {
  assert.ok(scenarios.length >= 24 && scenarios.length <= 30);
  assert.equal(new Set(scenarios.map(({ id }) => id)).size, scenarios.length);
  assert.equal(summary.pageSize, 20);
  assert.ok(summary.catalog.reviewedSkills > 0);
  assert.ok(summary.catalog.reviewedSkills < summary.catalog.skills);
  for (const id of ["keyboard-accessibility", "pdf-generation", "mcp-security", "database-migration"]) {
    assert.equal(scenarios.find((scenario) => scenario.id === `italian-${id}`).attempts.length, 2);
  }
  assert.deepEqual(runSearchBenchmark(), benchmark);
});

test("curated searches find an expected candidate in at least 95% of scenarios", () => {
  for (const mode of modes) {
    const misses = scenarios.filter(({ attempts }) => attempts.every((attempt) => attempt[mode].firstExpectedPage === null));
    assert.equal(summary[mode].totalScenarios, scenarios.length);
    assert.equal(summary[mode].scenariosWithExpectedCandidate, scenarios.length - misses.length);
    assert.ok(summary[mode].recallRate >= 0.95, `${mode} missed: ${misses.map(({ id }) => id).join(", ")}`);
  }
});

test("availableOnly returns precisely the available results from reviewed discovery", () => {
  let unavailableMatches = 0;
  for (const { id, attempts } of scenarios) {
    for (const { query, full, reviewedDiscovery, reviewedAvailable } of attempts) {
      const label = `${id} / ${query.query}`;
      assert.equal(full.catalogTotalMatches, reviewedDiscovery.totalMatches, label);
      assert.equal(reviewedAvailable.catalogTotalMatches, reviewedDiscovery.totalMatches, label);
      assert.equal(reviewedAvailable.totalMatches, reviewedAvailable.availableMatches, label);
      assert.equal(reviewedAvailable.availableMatches, reviewedDiscovery.availableMatches, label);
      assert.equal(reviewedAvailable.availableIds.length, reviewedAvailable.totalMatches, label);
      assert.deepEqual(new Set(reviewedAvailable.availableIds), new Set(reviewedDiscovery.availableIds), label);
      unavailableMatches += reviewedDiscovery.totalMatches - reviewedAvailable.totalMatches;
    }
  }
  assert.ok(unavailableMatches > 0, "At least one scenario must exercise removal by the availability filter");
});

test("accessibility and PDF searches explain relevant and ambiguous matches", () => {
  const failures = [];
  for (const mode of modes) {
    const checks = scenarios.flatMap(({ id, attempts }) => attempts.flatMap((attempt) =>
      attempt[mode].disambiguation.map((check) => ({ scenario: id, ...check }))));
    assert.ok(checks.length >= 4, mode);
    assert.equal(checks.length, summary[mode].disambiguationChecksTotal, mode);
    for (const { scenario, id, present, matchSnippet, matchedBy, passed } of checks) {
      if (!passed || (present && (!matchSnippet?.trim() || !matchedBy?.trim()))) {
        failures.push(`${mode} / ${scenario} / ${id}: ${JSON.stringify({ matchSnippet, matchedBy })}`);
      }
    }
  }
  assert.deepEqual(failures, [], "Each ambiguous result must disclose its actual purpose");
});

test("MCP security with required term mcp finds mcp-server-security deterministically", () => {
  const { query, ...results } = scenarios.find(({ id }) => id === "mcp-security").attempts[0];
  assert.deepEqual(query.requiredTerms, ["mcp"]);
  for (const mode of modes) {
    assert.equal(results[mode].firstExpectedId, "mcp-server-security", mode);
    assert.ok(Number.isInteger(results[mode].firstExpectedPage) && results[mode].firstExpectedPage >= 1, mode);
    assert.ok(results[mode].availableIds.includes("mcp-server-security"), mode);
  }
});
