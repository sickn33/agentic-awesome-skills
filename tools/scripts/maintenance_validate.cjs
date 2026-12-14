#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { isolatedCheckoutArgs } = require("./isolated_checkout.cjs");
const os = require("node:os");
const { spawn, spawnSync } = require("node:child_process");
const { parseRawDiff } = require("../lib/git-raw-diff");
const { classifyImpact, checkPlan, splitComponentChecks, verifyResults } = require("../lib/maintenance-impact");
const { resolveCommandInvocation } = require("./release_workflow");

function git(root, args) {
  const r = spawnSync("git", args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
  if (r.error || r.status !== 0) throw new Error(r.error?.message || r.stderr.toString());
  return r.stdout;
}
function planFor(root, base, head) {
  const resolve = ref => {
    const sha = git(root, ["rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`]).toString().trim();
    if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error("Invalid commit identity");
    return sha;
  };
  const baseSha = resolve(base), headSha = resolve(head);
  const records = parseRawDiff(git(root, ["diff", "--raw", "--no-abbrev", "-z", "-M", `${baseSha}...${headSha}`]), { allowEmpty: true });
  let impact = classifyImpact(records);
  // An exact prepared snapshot has already converged in the protected release
  // PR. The immutable tag candidate owns full distribution/platform execution.
  if (fs.existsSync(path.join(root, "data/distribution-snapshot.json"))
      && git(root, ["rev-parse", "HEAD"]).toString().trim() === headSha) {
    try { require("./distribution_snapshot.cjs").verify(root); impact = { ...impact, profile: "distribution" }; }
    catch { /* development snapshots intentionally fail this proof */ }
  }
  return { ...impact, baseSha, headSha, checks: checkPlan(impact.profile) };
}
function commandsFor(check, root, plan = {}) {
  if (check === "source-credits") return [["npm", ["run", "check:readme-credits", "--", "--base", plan.baseSha, "--head", plan.headSha]]];
  if (check === "documentation") return [["node", ["tools/scripts/run-python.js", "tools/scripts/tests/test_documentation_consistency.py"]]];
  if (check === "preview") return ["registry:preview", "sync:metadata", "catalog", "build:aas-v1-catalog", "sync:web-assets"].map(s => ["npm", ["run", s]]);
  if (check === "web") return ["app:install", "app:ci"].map(s => ["npm", ["run", s]]);
  if (check === "package-tests") return fs.readdirSync(path.join(root, "tools/scripts/tests"))
    .filter(f => /^(installer_.*|npm_package_contents)\.test\.js$/.test(f)).sort()
    .map(f => ["node", [`tools/scripts/tests/${f}`]]);
  return [["npm", ["run", check]]];
}
const CANONICAL_VALIDATE_SCRIPT = "node tools/scripts/run-python.js tools/scripts/validate_skills.py";
const CANONICAL_WARNING_BUDGET_SCRIPT = "node tools/scripts/run-python.js tools/scripts/check_validation_warning_budget.py";
const CANONICAL_UNIFIED_VALIDATE_SCRIPT = "node tools/scripts/run-python.js tools/scripts/validate_skills.py --check-warning-budget";

function canUnifyValidateAndBudget(root, checks, index) {
  if (checks[index] !== "validate" || checks[index + 1] !== "check:warning-budget") return false;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    const scripts = pkg?.scripts || {};
    if (
      scripts.validate !== CANONICAL_VALIDATE_SCRIPT ||
      scripts["check:warning-budget"] !== CANONICAL_WARNING_BUDGET_SCRIPT ||
      scripts["validate:with-budget"] !== CANONICAL_UNIFIED_VALIDATE_SCRIPT
    ) {
      return false;
    }
    return (
      fs.existsSync(path.join(root, "tools/scripts/validate_skills.py")) &&
      fs.existsSync(path.join(root, "tools/scripts/check_validation_warning_budget.py")) &&
      fs.existsSync(path.join(root, "tools/config/validation-budget.json"))
    );
  } catch {
    return false;
  }
}

const INDEPENDENT_CHECKS = new Map([
  ["security:docs", ["security:docs", "node tools/scripts/tests/docs_security_content.test.js"]],
  ["source-credits", ["check:readme-credits", "node tools/scripts/run-python.js tools/scripts/check_readme_credits.py"]],
  ["validate:references", ["validate:references", "node tools/scripts/run-python.js tools/scripts/validate_references.py"]],
  ["check:aas-v1-catalog", ["check:aas-v1-catalog", "node tools/scripts/build-aas-v1-offline-catalog.js --check"]],
]);

function independentChecks(root) {
  try {
    const { scripts } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    return new Set([...INDEPENDENT_CHECKS].filter(([, [name, command]]) =>
      scripts?.[name] === command && !Object.hasOwn(scripts, `pre${name}`) && !Object.hasOwn(scripts, `post${name}`)
    ).map(([check]) => check));
  } catch {
    return new Set();
  }
}

function spawnCheck(command, args, options) {
  return new Promise(resolve => {
    const child = spawn(command, args, options);
    let error;
    child.once("error", failure => { error = failure; });
    child.once("close", status => resolve({ status, error }));
  });
}

async function executeCheckAsync(root, check, plan, execute = spawnCheck, commands = commandsFor(check, root, plan)) {
  const started = Date.now();
  if (!commands.length) throw new Error(`Empty required check: ${check}`);
  const commandTimings = [];
  let exitCode = 0;
  for (const [command, args] of commands) {
    const invocation = resolveCommandInvocation(command, args);
    const commandStarted = Date.now();
    const result = await execute(invocation.command, invocation.args, { cwd: root, stdio: "inherit", shell: false });
    exitCode = result?.error ? 1 : (result?.status ?? 1);
    commandTimings.push({ command, args, elapsedMs: Date.now() - commandStarted, exitCode });
    if (exitCode) break;
  }
  return { check, exitCode, elapsedMs: Date.now() - started, commands: commandTimings };
}

function failedCheck(check, error) {
  return { check, exitCode: 1, error: String(error?.message || error) };
}

async function executePlan(root, plan, execute = spawnCheck) {
  const results = [];
  const independent = independentChecks(root);
  for (let i = 0; i < plan.checks.length; i++) {
    const check = plan.checks[i];
    if (canUnifyValidateAndBudget(root, plan.checks, i)) {
      const result = await executeCheckAsync(root, check, plan, execute, [["npm", ["run", "validate:with-budget"]]])
        .catch(error => failedCheck(check, error));
      results.push({ ...result, unifiedWith: "check:warning-budget" });
      if (result.exitCode) break;
      results.push({ check: "check:warning-budget", exitCode: 0, elapsedMs: 0, commands: [], unifiedWith: check });
      i += 1;
      continue;
    }
    // Only overlap adjacent, audited read-only commands. In particular preview
    // remains a barrier before references and catalog checks read its outputs.
    const group = [check];
    if (independent.has(check) && independent.has(plan.checks[i + 1])) {
      group.push(plan.checks[++i]);
    }
    const settled = await Promise.allSettled(group.map(name => executeCheckAsync(root, name, plan, execute)));
    const receipts = settled.map((result, index) => result.status === "fulfilled" ? result.value
      : failedCheck(group[index], result.reason));
    results.push(...receipts);
    if (receipts.some(result => result.exitCode)) break;
  }
  let passed = false;
  try { passed = verifyResults(plan.checks, results); } catch { /* retain incomplete evidence */ }
  return { ...plan, results, passed };
}
// The complete, unsharded script suite and isolated web validation overlap
// after their prerequisites have drained.
function prepareWebCopy(root, headSha) {
  const directory = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "aas-validation-web-"));
  const cleanup = () => fs.rmSync(directory, { recursive: true, force: true });
  try {
    git(root, ["clone", "--shared", "--no-checkout", root, directory]);
    git(directory, isolatedCheckoutArgs(headSha));
    git(directory, ["remote", "remove", "origin"]);
    // Preview generators have already run once. Copy their actual bytes, not a
    // second generation, and retain exact Git history for prerender lastmod.
    // Generated registries can exceed spawnSync's output buffer. Keep the
    // binary diff outside both checkouts and only apply a completed patch.
    const scratch = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "aas-preview-diff-"));
    try {
      const patch = path.join(scratch, "preview.patch");
      git(root, ["diff", "--binary", "--no-ext-diff", "--no-textconv", "--output", patch, "HEAD", "--"]);
      if (fs.statSync(patch).size) git(directory, ["apply", "--binary", "--", patch]);
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
    const untracked = git(root, ["ls-files", "--others", "--exclude-standard", "-z"]).toString().split("\0").filter(Boolean);
    for (const file of untracked) {
      const destination = path.resolve(directory, file);
      if (!destination.startsWith(directory + path.sep)) throw new Error("Unsafe preview path");
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.cpSync(path.join(root, file), destination, { dereference: false });
    }
    // app:setup also writes ignored public assets needed by coverage before build.
    const publicPath = path.join("apps", "web-app", "public");
    if (fs.existsSync(path.join(root, publicPath))) {
      fs.rmSync(path.join(directory, publicPath), { recursive: true, force: true });
      fs.cpSync(path.join(root, publicPath), path.join(directory, publicPath), { recursive: true, dereference: false });
    }
    const invocation = resolveCommandInvocation("npm", ["ci", "--ignore-scripts", "--audit=false"]);
    const result = spawnSync(invocation.command, invocation.args, { cwd: directory, stdio: "inherit", shell: false });
    if (result.error || result.status !== 0) throw new Error("Isolated web dependencies could not be installed");
    return { root: directory, cleanup };
  } catch (error) { cleanup(); throw error; }
}
async function executeParallelPlan(root, plan, { prepare = prepareWebCopy, run = executeCheckAsync, serial = executePlan } = {}) {
  const started = Date.now();
  if (plan.checks.slice(-2).join(",") !== "test,web") return serial(root, plan);
  const prerequisites = await serial(root, { ...plan, checks: plan.checks.slice(0, -2) });
  if (!prerequisites.passed) return { ...plan, results: prerequisites.results, passed: false };
  let copy;
  const preparationStarted = Date.now();
  try {
    copy = prepare(root, plan.headSha);
    const preparationMs = Date.now() - preparationStarted;
    // allSettled waits for both branches even when one fails, before cleanup.
    const settled = await Promise.allSettled([
      Promise.resolve().then(() => run(root, "test", plan)),
      Promise.resolve().then(() => run(copy.root, "web", plan)),
    ]);
    const tail = settled.map((result, i) => result.status === "fulfilled" ? result.value
      : { check: ["test", "web"][i], exitCode: 1, error: String(result.reason?.message || result.reason) });
    const results = [...prerequisites.results, ...tail];
    let passed = false;
    try { passed = verifyResults(plan.checks, results); } catch { /* fail closed */ }
    return { ...plan, results, passed, execution: { mode: "isolated-parallel", preparationMs, elapsedMs: Date.now() - started } };
  } catch (error) {
    return { ...plan, results: prerequisites.results, passed: false, error: error.message };
  } finally { copy?.cleanup(); }
}
async function main(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--plan") options.plan = true;
    else if (argv[i] === "--parallel") options.parallel = true;
    else if (argv[i] === "--prerequisites") options.prerequisites = true;
    else if (["--repo", "--base", "--head", "--output"].includes(argv[i]) && argv[i + 1]) options[argv[i++].slice(2)] = argv[i];
    else throw new Error(`Unknown or incomplete option: ${argv[i]}`);
  }
  if (!options.base || !options.head) throw new Error("Exact --base and --head are required");
  const root = path.resolve(options.repo || process.cwd());
  if (options.prerequisites && (options.plan || options.parallel)) {
    throw new Error("--prerequisites requires ordered execution");
  }
  const plan = planFor(root, options.base, options.head);
  if (options.prerequisites) {
    const { prerequisites, dedicatedChecks } = splitComponentChecks(plan.checks);
    plan.checks = prerequisites;
    plan.dedicatedChecks = dedicatedChecks;
  }
  if (!options.plan && git(root, ["rev-parse", "HEAD"]).toString().trim() !== plan.headSha)
    throw new Error("Validation checkout must equal the requested head");
  if (!options.plan && git(root, ["status", "--porcelain", "--untracked-files=normal"]).toString().trim())
    throw new Error("Validation requires a clean immutable source checkout");
  const receipt = options.plan ? plan : options.parallel ? await executeParallelPlan(root, plan) : await executePlan(root, plan);
  const json = JSON.stringify(receipt, null, 2) + "\n";
  if (options.output) { fs.mkdirSync(path.dirname(path.resolve(options.output)), { recursive: true }); fs.writeFileSync(options.output, json); }
  process.stdout.write(json);
  if (!options.plan && !receipt.passed) process.exitCode = 1;
}
module.exports = { planFor, commandsFor, canUnifyValidateAndBudget, executePlan, prepareWebCopy, executeCheckAsync, executeParallelPlan };
if (require.main === module) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
