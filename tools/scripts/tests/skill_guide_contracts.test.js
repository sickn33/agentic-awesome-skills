"use strict";

// Inspect the Markdown as data. Never load a package or execute a command from a guide.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { parse, parseDocument } = require("yaml");
const { extractLimitations, extractOperationalMetadata, markdownSections } = require("../../../apps/core-remote/operational-metadata.cjs");

const skills = path.resolve(__dirname, "../../../skills");
function guide(id) {
  return fs.readFileSync(path.join(skills, id, "SKILL.md"), "utf8");
}

// These guides explicitly describe all four fields. Incomplete metadata in
// other guides must never affect their availability or eligibility for Core.
const guides = [
  "bazel-build-optimization", "business-analyst", "code-review-ai-ai-review",
  "code-reviewer", "comprehensive-review-full-review", "data-engineering-data-driven-feature",
  "data-scientist", "data-storytelling", "database-admin",
  "database-migration", "database-migrations-sql-migrations", "database-optimizer",
  "debugger", "debugging-toolkit-smart-debug", "dependency-upgrade",
  "deployment-pipeline-design", "error-detective", "error-diagnostics-smart-debug",
  "git-advanced-workflows", "git-pr-workflows-onboard", "gitlab-ci-patterns",
  "incident-runbook-templates", "machine-learning-ops-ml-pipeline", "ml-engineer",
  "ml-pipeline-workflow", "mlops-engineer", "monorepo-architect",
  "nx-workspace-patterns", "on-call-handoff-patterns", "performance-testing-review-ai-review",
  "posix-shell-pro", "prometheus-configuration", "service-mesh-expert",
  "service-mesh-observability", "shellcheck-configuration", "spark-optimization",
  "tdd-orchestrator", "tdd-workflows-tdd-cycle", "tdd-workflows-tdd-refactor",
  "test-automator", "turborepo-caching",
];

test("operational guides expose inputs, results, side effects and limits outside code fences", () => {
  for (const id of guides) {
    const source = guide(id);
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
    assert.ok(header, id);
    const prose = source.slice(header[0].length);
    const sections = markdownSections(prose);
    const card = extractOperationalMetadata(prose, parseDocument(header[1]), sections);
    for (const field of ["setup", "outputs", "networkAndSideEffects"]) {
      assert.ok(card[field]?.trim(), `${id} lost ${field}`);
    }
    const limits = extractLimitations(prose, 380, sections);
    assert.ok(limits?.excerpt.trim(), `${id} lost limitations`);
    assert.equal(limits.truncated, false, `${id} hides part of its limitations in the excerpt`);
    assert.doesNotMatch(prose, /Clarify goals, constraints, and required inputs\.\s*\n- Apply relevant best practices/, id);
  }
});

function examples(id) {
  return [...guide(id).matchAll(/^```ya?ml\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)]
    .map(([, body]) => parse(body, { maxAliasCount: 0 }));
}

test("the ML example has a closed acyclic graph and cannot skip evaluation or approval", () => {
  const { stages } = examples("ml-pipeline-workflow").find(doc => Array.isArray(doc.stages));
  const dependencies = new Map(stages.map(stage => [stage.name, stage.dependencies]));
  assert.equal(dependencies.size, stages.length, "duplicate stage");
  const cache = new Map();
  function upstream(stage, visiting = new Set()) {
    if (cache.has(stage)) return cache.get(stage);
    assert.ok(dependencies.has(stage), `missing stage ${stage}`);
    assert.ok(!visiting.has(stage), `cycle at ${stage}`);
    const ancestors = new Set();
    for (const parent of dependencies.get(stage)) {
      ancestors.add(parent);
      for (const key of upstream(parent, new Set(visiting).add(stage))) ancestors.add(key);
    }
    cache.set(stage, ancestors);
    return ancestors;
  }
  for (const stage of dependencies.keys()) upstream(stage);
  for (const [stage, required] of [
    ["deploy", "approve"], ["approve", "package"], ["package", "evaluate"],
    ["evaluate", "baseline"], ["evaluate", "train_and_select"],
    ["baseline", "split"], ["train_and_select", "split"], ["split", "validate_data"],
  ]) assert.ok(upstream(stage).has(required), `${stage} can skip ${required}`);
});

test("the GitLab example checks the built artifact before manual review on the protected branch", () => {
  const pipeline = examples("gitlab-ci-patterns").find(doc => doc.review_candidate);
  const review = pipeline.review_candidate;
  const job = pipeline.inspect_site;
  assert.ok(pipeline.package_site.artifacts.paths.includes("dist/"));
  assert.ok(job.needs.some(item => item.job === "package_site" && item.artifacts === true));
  const stages = [pipeline.package_site, job, review].map(item => pipeline.stages.indexOf(item.stage));
  assert.ok(stages[0] >= 0 && stages[0] < stages[1] && stages[1] < stages[2]);
  assert.match(review.rules[0].if, /CI_COMMIT_REF_PROTECTED/);
  assert.match(review.rules[0].if, /CI_DEFAULT_BRANCH/);
  assert.equal(review.rules[0].when, "manual");
  assert.equal(review.rules[0].allow_failure, false);
  assert.equal(review.rules.at(-1).when, "never");
});

test("the Prometheus example distinguishes failed scrapes from missing samples", () => {
  const docs = examples("prometheus-configuration");
  const config = docs.find(doc => doc.scrape_configs);
  const rules = docs.find(doc => doc.groups).groups.flatMap(group => group.rules);
  const failed = rules.find(rule => rule.alert && /==\s*0/.test(rule.expr));
  const missing = rules.find(rule => rule.alert && /absent_over_time/.test(rule.expr));
  assert.ok(failed && missing);
  assert.notEqual(failed.alert, missing.alert);
  const selector = `up{job="${config.scrape_configs[0].job_name}"}`;
  assert.ok(failed.expr.includes(selector) && missing.expr.includes(selector));
});
