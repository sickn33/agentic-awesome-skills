const assert = require("node:assert/strict");
const { classifyImpact, checkPlan, verifyResults } = require("../../lib/maintenance-impact");
const change = (file, extra = {}) => ({ status: "M", old_path: file, new_path: file, old_mode: "100644", new_mode: "100644", ...extra });
for (const [file, expected] of [
  ["CHANGELOG.md", "editorial"], ["docs/users/getting-started.md", "editorial"],
  ["skills/example/SKILL.md", "catalog"], ["skills/example/references/api.md", "catalog"],
  ["AGENTS.md", "full"], ["docs/users/AGENTS.md", "full"],
  ["skills/antigravity-maintainer-batch-release/SKILL.md", "full"],
  ["tools/lib/aas-v1/cli/main.js", "runtime"], ["tools/lib/workflow-contract.js", "full"],
  ["apps/web-app/src/App.tsx", "web"], ["apps/web-app/package-lock.json", "full"],
  ["package.json", "full"], [".github/workflows/ci.yml", "full"], ["unknown.md", "full"],
  ["docs/users/../../AGENTS.md", "full"],
]) assert.equal(classifyImpact([change(file)]).profile, expected, file);
assert.equal(classifyImpact([]).profile, "full");
assert.equal(classifyImpact([change("CHANGELOG.md", { new_mode: "120000" })]).profile, "full");
assert.equal(classifyImpact([change("CHANGELOG.md", { status: "T" })]).profile, "full");
assert.equal(classifyImpact([change("CHANGELOG.md"), change("tools/bin/aas.js")]).profile, "full");
assert.equal(classifyImpact([change("AGENTS.md", { status: "R", new_path: "CHANGELOG.md" })]).profile, "full");
assert.equal(classifyImpact([change("AGENTS.md", { status: "C", new_path: "skills/example/SKILL.md" })]).profile, "catalog");
assert(!checkPlan("editorial").includes("test"));
assert(!checkPlan("catalog").includes("test:aas-v1"));
assert(checkPlan("full").includes("test"));
const plan = checkPlan("editorial");
assert(verifyResults(plan, plan.map(check => ({ check, exitCode: 0 }))));
assert.throws(() => verifyResults(plan, []), /Incomplete/);
assert.throws(() => verifyResults(plan, plan.map(check => ({ check, exitCode: 0, skipped: true }))), /did not pass/);
assert.throws(() => verifyResults(plan, plan.map(check => ({ check, exitCode: 1 }))), /did not pass/);
console.log("maintenance impact negative and coverage checks passed");
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-impact-snapshot-'));
try {
  const git = args => {
    const result = spawnSync('git', args, {cwd: fixture, encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  git(['init', '-q']); git(['config', 'user.name', 'Fixture']); git(['config', 'user.email', 'fixture@example.invalid']);
  fs.writeFileSync(path.join(fixture, 'CHANGELOG.md'), '# Example\n');
  git(['add', '.']); git(['commit', '-qm', 'fixture']);
  const head = git(['rev-parse', 'HEAD']);
  fs.appendFileSync(path.join(fixture, 'CHANGELOG.md'), 'uncommitted\n');
  const result = spawnSync(process.execPath, [path.resolve(__dirname, '../maintenance_validate.cjs'), '--repo', fixture, '--base', head, '--head', head], {encoding: 'utf8'});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /clean immutable source checkout/);
} finally { fs.rmSync(fixture, {recursive: true, force: true}); }

const { splitComponentChecks } = require("../../lib/maintenance-impact");
const { commandsFor } = require("../maintenance_validate.cjs");
const standalone = [
  "tools/scripts/tests/installer_cli_args.test.js",
  "tools/scripts/tests/installer_filters.test.js",
  "tools/scripts/tests/test_skill_installer_copy_tree.py",
  "tools/scripts/tests/test_yaml_loader.py",
];
const full = checkPlan("full");
const scoped = standalone.map(file => change(file));
for (const records of [...scoped.map(record => [record]), scoped]) {
  const { profile } = classifyImpact(records);
  assert.equal(profile, "script-tests");
  const checks = checkPlan(profile);
  assert.deepEqual(checks, full.filter(check => check !== "web"));
  assert.deepEqual(splitComponentChecks(checks).dedicatedChecks, ["test"]);
  assert.deepEqual(checks.flatMap(check => commandsFor(check)).filter(([, args]) => args[1].startsWith("app:")), []);
}
for (const file of [
  "tools/scripts/tests/new.test.js", "tools/scripts/tests/test_new.py",
  "tools/scripts/tests/run-test-suite.js", "tools/scripts/tests/pr_preflight.test.js",
  "tools/scripts/ci_component_lanes.cjs", "tools/scripts/_yaml_loader.py",
  "tools/config/maintenance-policy.json", "tools/lib/maintenance-impact.js",
  "package.json", "AGENTS.md", ".github/workflows/ci.yml", "unknown",
]) {
  assert.equal(classifyImpact([change(file)]).profile, "full", file);
  assert.equal(classifyImpact([scoped[0], change(file)]).profile, "full", file);
}
const webChange = change("apps/web-app/src/App.tsx");
assert(checkPlan(classifyImpact([webChange]).profile).includes("web"));
assert.equal(classifyImpact([scoped[0], webChange]).profile, "full");
assert.deepEqual(splitComponentChecks(full).dedicatedChecks, ["test", "web"]);
for (const extra of [
  { new_mode: "100755" }, { new_mode: "120000" },
  { status: "R", old_path: "tools/scripts/tests/unknown.test.js" },
]) assert.equal(classifyImpact([change(standalone[0], extra)]).profile, "full");
