"use strict";

const { loadBundledCatalog, searchSkills } = require("../lib/aas-v1");
const { normalizeSearchInput } = require("../lib/aas-v1/search");
const { reviewedView } = require("../../apps/core-remote/reviewed.cjs");
const reviewedBundles = require("../../apps/core-remote/reviewed-bundles.json");

const LIMIT = 20;
const TOPIC_MATCH_SOURCES = new Set(["query", "relatedTopic", "both"]);

function topic(query, relatedTopics = []) {
  return { query, matchMode: "topic", relatedTopics };
}

const MCP_SECURITY = {
  ...topic("security", ["tool poisoning", "prompt injection"]),
  requiredTerms: ["mcp"],
};

// Expected IDs are hand-picked for the intent. Any one is enough for scenario recall.
const SCENARIOS = [
  ["mcp-security", MCP_SECURITY, ["mcp-server-security"]],
  ["prompt-injection", topic("prompt injection"), ["prompt-injection-defense"]],
  ["web-accessibility", topic("accessibility", ["ARIA", "WCAG"]),
    ["accessibility-compliance-accessibility-audit", "fixing-accessibility"]],
  ["pdf-generation", topic("PDF", ["LaTeX", "document generation"]),
    ["geo-report-pdf", "latex-paper-conversion"]],
  ["large-excel-processing", topic("excel", ["spreadsheet", "xlsx"]),
    ["calc", "xlsx-formula-cache-verification"]],
  ["italian-keyboard-accessibility", topic("accessibilità tastiera"),
    ["fixing-accessibility", "accessible-list-reordering"], topic("keyboard accessibility")],
  ["italian-pdf-generation", topic("generazione pdf"),
    ["geo-report-pdf", "latex-paper-conversion"], topic("pdf")],
  ["italian-mcp-security", topic("sicurezza mcp"), ["mcp-server-security"], MCP_SECURITY],
  ["italian-database-migration", topic("migrazione database"),
    ["database-migration", "database-migrations-sql-migrations"], topic("database migration")],
  ["rate-limiting", topic("rate limiting"), ["api-rate-limit-handler", "upstash-ratelimit"]],
  ["browser-automation", topic("browser automation"), ["browser-automation", "e2e-testing"]],
  ["ci-cd-pipeline", topic("ci cd pipeline"), ["ci-cd-and-automation", "github-actions-templates"],
    topic("continuous integration", ["deployment pipeline"])],
  ["code-review", topic("code review"), ["code-review", "code-review-excellence"]],
  ["api-authentication", topic("api authentication"), ["auth-implementation-patterns", "api-security-best-practices"]],
  ["observability-tracing", topic("observability tracing"), ["distributed-tracing"], topic("distributed tracing")],
  ["kubernetes-deployment", topic("kubernetes deployment"), ["kubernetes-deployment"]],
  ["sql-optimization", topic("sql optimization"), ["sql-optimization-patterns"]],
  ["unit-testing", topic("unit testing"), ["unit-testing-test-generate", "python-testing-patterns"]],
  ["react-performance", topic("react performance"), ["react-best-practices"],
    topic("react optimization", ["performance optimization"])],
  ["progressive-rollout", topic("progressive rollout", ["feature flags"]), ["feature-flags"]],
  ["credential-rotation", topic("credential rotation", ["secrets rotation"]), ["aws-secrets-rotation", "aws-secrets-manager"]],
  ["database-recovery", topic("restore database backup", ["backup recovery"]), ["database-backups", "backup-recovery"]],
  ["api-load-testing", topic("load testing", ["api scalability"]), ["k6-load-testing"]],
  ["validate-json-payload", topic("validate json payload", ["json schema"]), ["json-schema-manual"]],
  ["reusable-cloud-infrastructure", topic("reusable infrastructure modules", ["terraform modules"]),
    ["terraform-module-library", "terraform-infrastructure"]],
];

const DISAMBIGUATION = {
  "web-accessibility": [
    { id: "accessibility-compliance-accessibility-audit", snippet: /accessibility|wcag/i },
    { id: "aria", optional: true, source: "relatedTopic", snippet: /architect|structural foundation|non-accessibility/i },
  ],
  "pdf-generation": [
    { id: "geo-report-pdf", snippet: /generat|professional report|audit/i },
    { id: "postgresql-cli", optional: true, source: "relatedTopic", snippet: /postgresql interactive terminal|psql\b/i },
  ],
};

function reviewedCatalog(catalog, ids) {
  const enabled = new Set(ids);
  // Match the worker's public metadata for discovery-only entries.
  const discoverySkills = catalog.skills.map((skill) => {
    if (enabled.has(skill.id)) return skill;
    return {
      id: skill.id,
      name: skill.id,
      category: skill.category,
      description: "Catalog entry. Bundle content is unavailable on this endpoint.",
      searchTokens: skill.searchTokens,
      topicFilterTags: skill.tags,
      tags: [],
      triggers: [],
    };
  });
  return {
    ...catalog,
    skills: catalog.skills.filter((skill) => enabled.has(skill.id)),
    discoveryCatalog: { ...catalog, skills: discoverySkills },
  };
}

function collectPages(catalog, input, postings) {
  const first = searchSkills(catalog, { ...input, limit: LIMIT }, postings);
  const results = [...first.results];
  let pageCount = 1;
  let cursor = first.nextCursor;
  while (cursor !== null) {
    if (cursor !== pageCount * LIMIT || cursor !== results.length || cursor >= first.totalMatches) {
      throw new Error(`Invalid search continuation for "${input.query}" at cursor ${cursor}`);
    }
    const page = searchSkills(catalog, { ...input, limit: LIMIT, cursor }, postings);
    if (!page.results.length || page.totalMatches !== first.totalMatches
      || page.availableMatches !== first.availableMatches || page.catalogTotalMatches !== first.catalogTotalMatches) {
      throw new Error(`Inconsistent search page for "${input.query}" at cursor ${cursor}`);
    }
    pageCount += 1;
    results.push(...page.results);
    cursor = page.nextCursor;
  }
  if (results.length !== first.totalMatches || new Set(results.map(({ id }) => id)).size !== results.length) {
    throw new Error(`Invalid paginated result count for "${input.query}"`);
  }
  return {
    results,
    pageCount,
    totalMatches: first.totalMatches,
    catalogTotalMatches: first.catalogTotalMatches,
    availableMatches: first.availableMatches,
  };
}

function measureAttempt(catalog, input, postings, expected, checks) {
  const { results, ...counts } = collectPages(catalog, input, postings);
  const firstExpectedIndex = results.findIndex(({ id }) => expected.includes(id));
  const availableIds = results.filter(({ availability }) => availability?.contentAvailable === true).map(({ id }) => id);
  const disambiguation = checks.map(({ id, optional, source, snippet }) => {
    const result = results.find((candidate) => candidate.id === id);
    const matchSnippet = result?.matchSnippet ?? null;
    const matchedBy = result?.matchedBy ?? null;
    const passed = result
      ? typeof matchSnippet === "string" && snippet.test(matchSnippet) && TOPIC_MATCH_SOURCES.has(matchedBy)
        && (source === undefined || source === matchedBy)
      : optional === true;
    return { id, present: Boolean(result), matchSnippet, matchedBy, passed };
  });
  return {
    ...counts,
    availableIds,
    firstExpectedId: results[firstExpectedIndex]?.id ?? null,
    firstExpectedPage: firstExpectedIndex < 0 ? null : Math.floor(firstExpectedIndex / LIMIT) + 1,
    hasAvailableExpected: availableIds.some((id) => expected.includes(id)),
    disambiguation,
  };
}

function summarize(scenarios, mode) {
  let scenariosWithExpectedCandidate = 0;
  let scenariosWithAvailableCandidate = 0;
  let totalMatches = 0;
  let availableMatches = 0;
  let pagesToFirstExpected = 0;
  let disambiguationChecksPassed = 0;
  let disambiguationChecksTotal = 0;
  for (const { attempts } of scenarios) {
    let pages = 0;
    let foundExpected = false;
    let foundAvailable = false;
    // Count matches from all scheduled attempts. Page cost stops at the first hit,
    // including pages exhausted on earlier attempts. Misses have no first-hit cost.
    for (const attempt of attempts) {
      const result = attempt[mode];
      totalMatches += result.totalMatches;
      availableMatches += result.availableMatches;
      if (!foundExpected && result.firstExpectedPage !== null) {
        pagesToFirstExpected += pages + result.firstExpectedPage;
        foundExpected = true;
      }
      pages += result.pageCount;
      foundAvailable ||= result.hasAvailableExpected;
      disambiguationChecksTotal += result.disambiguation.length;
      disambiguationChecksPassed += result.disambiguation.filter(({ passed }) => passed).length;
    }
    scenariosWithExpectedCandidate += Number(foundExpected);
    scenariosWithAvailableCandidate += Number(foundAvailable);
  }
  const totalScenarios = scenarios.length;
  return {
    totalScenarios,
    scenariosWithExpectedCandidate,
    recallRate: scenariosWithExpectedCandidate / totalScenarios,
    scenariosWithAvailableCandidate,
    reviewedAvailableRate: scenariosWithAvailableCandidate / totalScenarios,
    meanTotalMatches: totalMatches / totalScenarios,
    meanAvailableMatches: availableMatches / totalScenarios,
    meanPagesToFirstExpected: scenariosWithExpectedCandidate
      ? pagesToFirstExpected / scenariosWithExpectedCandidate
      : null,
    disambiguationChecksPassed,
    disambiguationChecksTotal,
  };
}

function runSearchBenchmark() {
  const catalog = loadBundledCatalog();
  const review = reviewedView(catalog.skills, reviewedBundles);
  const reviewed = reviewedCatalog(catalog, review.ids);
  const lookupTerms = new Set();
  for (const [, input, , retry] of SCENARIOS) {
    for (const query of retry ? [input, retry] : [input]) {
      for (const term of normalizeSearchInput(query).lookupTerms) lookupTerms.add(term);
    }
  }
  // Load the bundled postings once and share them across pages and endpoint views.
  const postings = catalog.topicIndex([...lookupTerms].sort());
  const scenarios = SCENARIOS.map(([id, input, expected, retry]) => ({
    id,
    expected,
    attempts: (retry ? [input, retry] : [input]).map((query) => {
      const checks = DISAMBIGUATION[id] || [];
      return {
        query,
        full: measureAttempt(catalog, query, postings, expected, checks),
        reviewedDiscovery: measureAttempt(reviewed, { ...query, availableOnly: false }, postings, expected, checks),
        reviewedAvailable: measureAttempt(reviewed, { ...query, availableOnly: true }, postings, expected, checks),
      };
    }),
  }));
  const summary = {
    catalog: {
      version: catalog.version,
      digest: catalog.digest,
      skills: catalog.skills.length,
      reviewedSkills: review.ids.length,
      reviewedDigest: review.digest,
    },
    pageSize: LIMIT,
    full: summarize(scenarios, "full"),
    reviewedDiscovery: summarize(scenarios, "reviewedDiscovery"),
    reviewedAvailable: summarize(scenarios, "reviewedAvailable"),
  };
  return { summary, scenarios };
}

if (require.main === module) {
  console.log(JSON.stringify(runSearchBenchmark().summary, null, 2));
}

module.exports = { runSearchBenchmark };
