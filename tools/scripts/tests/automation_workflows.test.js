const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const { createHash } = require("node:crypto");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { test } = require("node:test");
const yaml = require("yaml");
const root = path.resolve(__dirname,"../../..");
const read = file => fs.readFileSync(path.join(root,file),"utf8");
const load = file => yaml.parse(read(`.github/workflows/${file}.yml`));
const ci = load("ci"), hygiene = load("repo-hygiene"), candidate = load("distribution-candidate"), pages = load("pages"), catalog = load("catalog-distribution");
const commands = job => (job.steps || []).map(step=>step.run || "").join("\n");
for (const name of ["pr-policy","pr-evidence","source-validation","artifact-preview"]) assert.ok(ci.jobs[name]);
assert.equal(ci.on.pull_request.paths,undefined,"required workflows must not be path filtered");
assert.match(commands(ci.jobs["pr-policy"]), /trusted_root/);
assert.match(commands(ci.jobs["source-prerequisites"]), /maintenance_validate\.cjs --base "\$BASE_SHA" --head "\$HEAD_SHA"/);
assert.match(commands(ci.jobs["artifact-preview"]), /manifest/);
const previewPrerequisites = "needs.pr-policy.result == 'success' && needs.source-validation.result == 'success'";
assert.equal(ci.jobs["artifact-preview"].if,
  "always() && !cancelled() && (github.event_name == 'pull_request' || inputs.canonical_sync_pr == true) && " + previewPrerequisites,
  "artifact preview must run after successful validation even when optional lanes were skipped");
for (const job of [ci.jobs["main-validation-and-sync"],hygiene.jobs["source-health"]]) {
  assert.match(commands(job), /maintenance_validate\.cjs/);
  assert.doesNotMatch(commands(job), /create-pull-request|merge_canonical|git push|sync:repo-state/);
}
assert.deepEqual(ci.jobs["main-validation-and-sync"].permissions,{contents:"read"});
assert.deepEqual(hygiene.permissions,{contents:"read"});
for (const command of ["distribution:verify","sync:release-state","validate:strict","validate:glossary","validate:references","security:docs","security:scan:strict","plugin-compat:check","bundles:check"])
  assert.ok(commands(candidate.jobs["prepared-distribution"]).includes(`npm run ${command}`),`candidate must execute ${command}`);
assert.match(commands(candidate.jobs["prepared-distribution"]), /npm audit --audit-level=high/);
assert.match(commands(candidate.jobs["prepared-distribution"]), /git diff --exit-code/);
const testSuite = candidate.jobs["test-suite"];
const webSite = candidate.jobs["web-site"];
const gate = candidate.jobs["candidate-ready"];
const suiteStep = testSuite.steps.find(step => step.run?.includes("npm run test"));
assert.equal(suiteStep.env.AAS_TEST_CANDIDATE_TARBALL, '${{ runner.temp }}/distribution/package.tgz');
assert.equal(suiteStep.env.AAS_TEST_CANDIDATE_TARBALL_SHA256, '${{ steps.verify_runtime.outputs.sha256 }}');
assert.equal(suiteStep.env.AAS_TEST_COHORT_WORKERS, "4");
assert.doesNotMatch(commands(testSuite), /--shard|app:ci/);
const siteStep = webSite.steps.find(step => step.run?.includes("npm run app:ci"));
assert.equal(siteStep.env.VITE_BASE_PATH, "/");
assert.equal(siteStep.env.SEO_SITE_URL, "https://aaskills.tech");
assert.match(siteStep.run, /release_parallel_checks\.cjs[^\n]*verifyWeb/);
assert.doesNotMatch(commands(webSite), /npm run test|package\.tgz/);
const {commandsFor}=require('../maintenance_validate.cjs');
assert.deepEqual(commandsFor('test',root),[['npm',['run','test']]]);
assert.deepEqual(commandsFor('web',root),[['npm',['run','app:install']],['npm',['run','app:ci']]]);
assert.match(read('tools/scripts/release_parallel_checks.cjs'),/'audit','--audit-level=high'/);
assert.match(read('tools/scripts/release_parallel_checks.cjs'),/'verify:seo'/);
assert.match(read('tools/scripts/web_ci.cjs'),/test:coverage/);
assert.match(read('tools/scripts/web_ci.cjs'),/build:finalize/);
assert.match(commands(candidate.jobs.runtime),/git merge-base --is-ancestor HEAD origin\/main/);
assert.match(commands(candidate.jobs.runtime),/distribution_pack\.cjs/,"the candidate must pack through the release-identity-aware packer");
assert.doesNotMatch(commands(gate), /npm pack|distribution_pack/, "the seal must use the tested runtime bytes");
assert.deepEqual(candidate.jobs.functional.strategy, {
  "fail-fast": false,
  matrix: {
    include: [
      { os: "ubuntu-24.04", node: "22.23.1", "job-id": "linux-node-22" },
      { os: "ubuntu-24.04", node: "24.22.1", "job-id": "linux-node-24" },
      { os: "windows-2025", node: "22.23.1", "job-id": "windows-node-22" },
      { os: "windows-2025", node: "24.22.1", "job-id": "windows-node-24" },
    ],
  },
});
assert.match(commands(candidate.jobs.functional),/distribution_manifest\.cjs verify-runtime/);
assert.match(commands(candidate.jobs.functional),/run-installed-candidate\.mjs/);
const pagesCommands = Object.values(pages.jobs).map(commands).join("\n");
assert.match(pagesCommands,/distribution_fetch\.cjs/);
assert.doesNotMatch(pagesCommands,/npm run (test|app:build|sync:release-state)|npm pack/);
assert.deepEqual(pages.on.workflow_dispatch.inputs.deployment_target.options,["release"]);
assert.match(commands(pages.jobs.build),/\.draft == false/);
assert.match(commands(pages.jobs.build),/tag_commit[^\n]+GITHUB_SHA/);
assert.match(commands(pages.jobs.build),/site.tar/);
assert.equal(catalog.jobs.candidate.if,"github.ref == 'refs/heads/main'");
assert.doesNotMatch(Object.values(catalog.jobs).map(commands).join("\n"),/npm publish|npm version/);
assert.match(commands(catalog.jobs.candidate),/catalog_distribution_verify\.cjs/);
assert.deepEqual(catalog.jobs.deploy.needs,["candidate","publish"]);
for (const workflow of [ci,hygiene,candidate,pages,catalog]) {
  for (const job of Object.values(workflow.jobs)) for (const step of job.steps || []) {
    if (step.uses && !step.uses.startsWith("./")) assert.match(step.uses,/@[a-f0-9]{40}$/,"actions must be immutable");
    if (step.run) assert.doesNotMatch(step.run,/git push origin (?:main|HEAD)|--admin/);
  }
}
const pkg=JSON.parse(read("package.json"));
assert.match(pkg.scripts.prepack,/distribution_snapshot/);
assert.match(pkg.scripts["sync:release-state"],/npm run maintenance:categories -- --check/);
assert.equal(pkg.scripts.chain, "npm run validate && npm run chain:generate");
assert.doesNotMatch(pkg.scripts["chain:generate"], /validate|check:warning-budget/);
for (const name of ["sync:release-state", "sync:repo-state"]) {
  const steps = pkg.scripts[name].split(" && ");
  assert.deepEqual(steps.slice(0, 3), ["npm run validate:with-budget", "npm run chain:generate", "npm run sync:web-assets"]);
  assert.equal(steps.at(-1), "npm run audit:consistency");
  assert.deepEqual(steps.filter(step => /validate|check:warning-budget|run chain$/.test(step)), ["npm run validate:with-budget"]);
}
assert.match(read("tools/scripts/release_workflow.js"),/distribution_snapshot\.cjs.*seal/);
console.log("Component, snapshot and immutable publication workflow contracts passed");

const previewPrepared = yaml.parse(fs.readFileSync(path.join(root,".github/workflows/aas-agent-first-preview.yml"),"utf8"));
assert.match(commands(previewPrepared.jobs.plan),/distribution_snapshot.cjs verify/);
for (const job of ["candidate","workbench"]) {
  assert.equal(previewPrepared.jobs[job].needs,"plan");
  assert.match(previewPrepared.jobs[job].if,/run-preview == 'true'/);
}

const catalogBootstrap = catalog.jobs.candidate.steps.find(step => step.name === "Verify immutable protected source and catalog compatibility").run;
assert(catalogBootstrap.indexOf("npm ci --ignore-scripts") >= 0);
assert(catalogBootstrap.indexOf("npm ci --ignore-scripts") < catalogBootstrap.indexOf("catalog-release"), "install dependencies before loading the schema-backed compatibility verifier");

for (const [name, job] of Object.entries(ci.jobs)) {
 for (const step of job.steps || []) {
  if (!(step.uses || '').startsWith('actions/checkout@')) continue;
  if (step.with?.['fetch-depth'] === 0 && !step.with['sparse-checkout']) assert.equal(step.with.filter, 'blob:none', name + ': retain full history without eager historical blobs');
  if (step.with?.['sparse-checkout']) assert.equal(step.with.filter, undefined, 'filter must not override sparse checkout');
 }
}
assert.match(commands(ci.jobs['main-validation-and-sync']), /maintenance_validate\.cjs[^\n]* --parallel/);
assert.equal(ci.jobs['main-validation-and-sync'].env.AAS_TEST_COHORT_WORKERS, "2");
assert.match(commands(ci.jobs['source-prerequisites']), /maintenance_validate\.cjs[^\n]* --prerequisites/);

const metadata = load("pr-metadata");
assert.equal(metadata.jobs["artifact-preview"].if,
  "always() && !cancelled() && needs.technical-plan.outputs.needed == 'true' && " + previewPrerequisites,
  "metadata fallback must verify the artifact only for a needed and successful technical plan");
assert.deepEqual(ci.on.pull_request.types, ["opened", "synchronize", "reopened"]);
assert.deepEqual(metadata.on.pull_request.types, ["edited", "ready_for_review", "converted_to_draft"]);
const technicalJobs = ["source-prerequisites", "source-test", "source-web", "source-validation", "artifact-preview"];
assert.deepEqual(Object.keys(metadata.jobs), ["pr-policy", "pr-evidence", "technical-plan", ...technicalJobs]);
assert.equal(metadata.concurrency["cancel-in-progress"], false, "metadata corrections must not cancel first technical execution");
for (const name of technicalJobs) {
  assert.deepEqual(metadata.jobs[name].steps, ci.jobs[name].steps,
    "first technical execution retains the same validation steps");
}
for (const name of ["source-validation", "artifact-preview"]) {
  assert.match(metadata.jobs[name].name, /metadata-.*-reuse/, "skipped fallback must never shadow required check names");
  assert.match(metadata.jobs[name].if, /needs\.technical-plan\.outputs\.needed == 'true'/);
}

test("Core review gates only protected release PRs and precedes both kinds of distribution", () => {
  for (const workflow of [ci, metadata]) {
    const gates = workflow.jobs["pr-policy"].steps.filter(step => step.run?.includes("core_review.cjs"));
    assert.equal(gates.length, 1);
    assert.match(gates[0].if, /startsWith\(github.head_ref, 'release\/v'\)/);
    assert.match(gates[0].run, /assertReviewed\(process.cwd\(\)\).*"\$RUNNER_TEMP\/pr-policy-main\/tools\/scripts\/core_review.cjs"/);
  }
  assert.match(commands(candidate.jobs.runtime), /npm run distribution:verify\s+npm run core:review[\s\S]*distribution_pack\.cjs/);
  assert.match(commands(catalog.jobs.candidate), /npm run check:aas-v1-catalog\s+npm run core:review[\s\S]*catalog_distribution\.cjs/);
});

test("shared Core changes exercise the compiled Worker before source validation can pass", () => {
  const { steps } = ci.jobs["source-prerequisites"];
  const plan = steps.find((step) => step.id === "plan");
  const worker = steps.find((step) => step["working-directory"] === "apps/core-remote");
  for (const prefix of ["tools/lib/aas-v1/", "schemas/aas-v1/", "apps/core-remote/"]) {
    assert.ok(plan.run.includes('startswith("' + prefix + '")'));
  }
  assert.match(plan.run, /worker=.*any\(\.paths\[\]/);
  assert.ok(steps.findIndex((step) => step.run?.includes("--prerequisites")) < steps.indexOf(plan));
  assert.ok(steps.indexOf(plan) < steps.indexOf(worker));
  assert.equal(worker.if, "steps.plan.outputs.worker == 'true'");
  assert.equal(worker["continue-on-error"], undefined);
  assert.match(worker.run, /npm ci --ignore-scripts[^\n]*\n\s*npm run build\s+npm test/);
});

test("dedicated PR jobs use the generated exact-head preview and preserve the fast path", () => {
  const prerequisites = ci.jobs["source-prerequisites"];
  const { checkPlan, splitComponentChecks } = require("../../lib/maintenance-impact.js");
  for (const [profile, expected] of [["full", ["test", "web"]], ["web", ["web"]],
    ["catalog", []], ["editorial", []], ["runtime", []], ["distribution", []]]) {
    assert.deepEqual(splitComponentChecks(checkPlan(profile)).dedicatedChecks, expected);
  }
  assert.equal(prerequisites.needs, "pr-policy");
  assert.match(commands(prerequisites), /ci_component_lanes\.cjs seal/);
  const previewUpload = prerequisites.steps.find(step => step.with?.name?.startsWith("pr-preview-"));
  for (const lane of ["test", "web"]) {
    const job = ci.jobs[`source-${lane}`];
    assert.equal(job.needs, "source-prerequisites");
    assert.equal(job.if, `needs.source-prerequisites.outputs.${lane} == 'true'`);
    assert.equal(job["runs-on"], "ubuntu-24.04");
    assert.equal(job.steps[0].with.ref, '${{ github.event.pull_request.head.sha }}');
    assert.equal(job.steps[0].with["persist-credentials"], false);
    assert.equal(job["continue-on-error"], undefined);
    const run = job.steps.find(step => step.run?.includes(`ci_component_lanes.cjs ${lane}`));
    const download = job.steps.find(step => step.with?.name === previewUpload.with.name);
    assert.ok(job.steps.indexOf(download) < job.steps.indexOf(run));
    assert.equal(run.env.HEAD_SHA, job.steps[0].with.ref);
    if (lane === "test") assert.equal(run.env.AAS_TEST_COHORT_WORKERS, "4");
  }
});

test("source-validation accepts only passing required lanes and skipped unplanned lanes", () => {
  const job = ci.jobs["source-validation"];
  assert.match(job.if, /always\(\)/);
  assert.deepEqual(job.needs, ["pr-policy", "source-prerequisites", "source-test", "source-web"]);
  const gate = job.steps[0];
  const full = {
    POLICY_RESULT: "success",
    PREREQUISITES_RESULT: "success",
    TEST_PLANNED: "true",
    TEST_RESULT: "success",
    WEB_PLANNED: "true",
    WEB_RESULT: "success",
    IS_TRUSTED_CANONICAL_SYNC_PR: "false",
  };
  const evaluate = overrides => spawnSync("bash", ["-e", "-c", gate.run], {
    env: { ...process.env, ...full, ...overrides },
  }).status;
  assert.equal(evaluate({}), 0);
  assert.equal(evaluate({ TEST_PLANNED: "false", TEST_RESULT: "skipped" }), 0);
  assert.equal(evaluate({ TEST_PLANNED: "false", WEB_PLANNED: "false", TEST_RESULT: "skipped", WEB_RESULT: "skipped" }), 0);
  assert.equal(evaluate({ IS_TRUSTED_CANONICAL_SYNC_PR: "true", TEST_PLANNED: "", WEB_PLANNED: "",
    TEST_RESULT: "skipped", WEB_RESULT: "skipped" }), 0);
  for (const result of ["failure", "cancelled", "skipped", ""]) {
    for (const key of ["POLICY_RESULT", "PREREQUISITES_RESULT", "TEST_RESULT", "WEB_RESULT"]) {
      assert.equal(evaluate({ [key]: result }), 1, `${key}=${result}`);
    }
  }
  assert.equal(evaluate({ TEST_PLANNED: "false" }), 1);
  assert.equal(evaluate({ WEB_PLANNED: "" }), 1);
});

test("the component receipt rejects missing, stale and unsuccessful dedicated evidence", () => {
  const { checkPlan, splitComponentChecks } = require("../../lib/maintenance-impact.js");
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "aas-component-lanes-"));
  const baseSha = "a".repeat(40);
  const headSha = "b".repeat(40);
  const env = {
    ...process.env,
    BASE_SHA: baseSha,
    HEAD_SHA: headSha,
    GITHUB_REPOSITORY: "owner/repository",
    GITHUB_WORKFLOW_SHA: "c".repeat(40),
    GITHUB_RUN_ID: "100",
    GITHUB_RUN_ATTEMPT: "2",
  };
  const identity = {
    repository: env.GITHUB_REPOSITORY,
    head: env.HEAD_SHA,
    workflow: env.GITHUB_WORKFLOW_SHA,
    run: env.GITHUB_RUN_ID,
    attempt: env.GITHUB_RUN_ATTEMPT,
  };
  const write = (name, value) => fs.writeFileSync(path.join(directory, name), JSON.stringify(value));
  const complete = () => spawnSync(process.execPath, ["tools/scripts/ci_component_lanes.cjs", "complete", directory], {
    cwd: root, env, encoding: "utf8",
  }).status;
  try {
    const checks = checkPlan("full");
    const { prerequisites } = splitComponentChecks(checks);
    write("component-validation.json", {
      baseSha, headSha, profile: "full", passed: true,
      results: prerequisites.map(check => ({ check, exitCode: 0 })),
    });
    write("test.json", { ...identity, result: { check: "test", exitCode: 0 } });
    assert.equal(complete(), 1);
    write("web.json", { ...identity, attempt: "1", result: { check: "web", exitCode: 0 } });
    assert.equal(complete(), 1);
    write("web.json", { ...identity, result: { check: "web", exitCode: 1 } });
    assert.equal(complete(), 1);
    write("web.json", { ...identity, result: { check: "web", exitCode: 0 } });
    assert.equal(complete(), 0);
    const receipt = JSON.parse(fs.readFileSync(path.join(directory, "component-validation.json")));
    assert.deepEqual(receipt.results.map(result => result.check), checks);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
assert.deepEqual(metadata.jobs['pr-policy'].steps.slice(1),ci.jobs['pr-policy'].steps,'metadata must retain the exact protected policy implementation');
assert.deepEqual(metadata.jobs['pr-evidence'].steps,ci.jobs['pr-evidence'].steps);
assert.match(metadata.jobs['pr-policy'].steps[0].if,/changes.base/);
assert.match(metadata.jobs['pr-policy'].steps[0].run,/exit 1/);
assert.notEqual(metadata.concurrency.group,ci.concurrency.group,'body edits must not cancel source validation');
test("candidate starts its independent lanes early and retains the exact read-only runtime handoff", () => {
  const { runtime, "prepared-distribution": prepared, functional } = candidate.jobs;
  for (const job of [runtime, prepared, webSite]) {
    assert.equal(job.needs, undefined);
    assert.deepEqual(job.steps.slice(0, 2), runtime.steps.slice(0, 2), "independent jobs must check protected tag ancestry");
  }
  for (const job of [testSuite, functional]) assert.equal(job.needs, "runtime");
  for (const job of [testSuite, webSite]) assert.equal(job["runs-on"], "ubuntu-24.04");
  assert.doesNotMatch(commands(runtime), /sync:release-state|validate:strict|pip install/);
  assert.match(commands(runtime), /create-runtime/);
  assert.doesNotMatch(commands(prepared), /distribution_pack\.cjs/);
  assert.deepEqual(candidate.permissions, { contents: "read" });
  const runtimeUpload = runtime.steps.find(step => step.uses?.startsWith("actions/upload-artifact@"));
  assert.equal(runtimeUpload.with.name, 'runtime-candidate-${{ github.run_attempt }}');
  assert.equal(runtimeUpload.with.path, '${{ runner.temp }}/distribution/*');
  assert.equal(runtimeUpload.with["retention-days"], 1);
  for (const job of [runtime, prepared, testSuite, webSite, functional, gate]) {
    assert.equal(job.permissions, undefined, "candidate lanes inherit contents: read");
    if (job !== gate) assert.equal(job.if, undefined);
    assert.equal(job["continue-on-error"], undefined);
    for (const step of job.steps) assert.equal(step["continue-on-error"], undefined);
  }
  const functionalStep = functional.steps.find(step => step.run?.includes("run-installed-candidate.mjs"));
  const seal = gate.steps.find(step => step.name === "Seal immutable publication bytes");
  for (const [job, consumer] of [[testSuite, suiteStep], [functional, functionalStep], [gate, seal]]) {
    const download = job.steps.find(step => step.uses?.startsWith("actions/download-artifact@"));
    const verify = job.steps.find(step => step.run?.includes("distribution_manifest.cjs verify-runtime"));
    assert.deepEqual(download.with, { name: runtimeUpload.with.name, path: '${{ runner.temp }}/distribution' });
    assert.equal(verify.if, undefined);
    assert.equal(consumer.if, undefined);
    assert.ok(job.steps.indexOf(download) < job.steps.indexOf(verify));
    assert.ok(job.steps.indexOf(verify) < job.steps.indexOf(consumer));
  }

  const siteUpload = webSite.steps.find(step => step.uses?.startsWith("actions/upload-artifact@"));
  const siteDownload = gate.steps.find(step => step.with?.name === siteUpload.with.name);
  const verifySite = gate.steps.find(step => step.name === "Verify exact site handoff");
  assert.equal(siteUpload.with.name, 'site-candidate-${{ github.run_attempt }}');
  assert.match(siteUpload.with.path, /site\.tar[^]*site\.manifest/);
  assert.ok(gate.steps.indexOf(siteDownload) < gate.steps.indexOf(verifySite));
  assert.ok(gate.steps.indexOf(verifySite) < gate.steps.indexOf(seal));
  assert.match(seal.run, /distribution_manifest\.cjs create /);
  const publication = gate.steps.find(step => step.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(gate.steps.indexOf(seal) < gate.steps.indexOf(publication));
  assert.equal(publication.if, undefined);
  assert.equal(publication.with.name, "distribution-candidate");
  assert.equal(publication.with.path, runtimeUpload.with.path);
});

test("release checkouts retain required history and preserve functional sparse checkout", () => {
  assert.equal(
    load("release-final-verification").jobs.verify.env.AAS_LEGACY_CONCURRENCY,
    "4",
    "hosted full live audit must avoid GitHub Pages CDN 503 burst concurrency",
  );
  for (const workflow of [candidate, pages, load("pages-site"), load("release-final-verification")]) {
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps.filter(step => step.uses?.startsWith("actions/checkout@"))) {
        if (step.with["sparse-checkout"]) {
          assert.equal(step.with["fetch-depth"], 1);
          assert.equal(step.with.filter, undefined);
        } else {
          assert.equal(step.with["fetch-depth"], 0);
          assert.equal(step.with.filter, "blob:none");
        }
        assert.equal(step.with["persist-credentials"], false);
      }
    }
  }
});

test("sealing rejects stale or altered site handoffs", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "aas-site-handoff-"));
  try {
    const head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" });
    assert.equal(head.status, 0, head.stderr);
    const identity = {
      GITHUB_REPOSITORY: "owner/repo",
      GITHUB_REF: "refs/tags/v21.11.0",
      GITHUB_SHA: head.stdout.trim(),
      GITHUB_RUN_ID: "100",
      GITHUB_RUN_ATTEMPT: "2",
    };
    const site = path.join(temp, "site");
    fs.mkdirSync(site);
    const archive = path.join(site, "site.tar");
    const manifest = path.join(site, "site.manifest");
    const bytes = "verified website archive";
    const checksum = createHash("sha256").update(bytes).digest("hex");
    const writeManifest = overrides => {
      fs.writeFileSync(manifest, [...Object.values({ ...identity, ...overrides }), checksum, ""].join("\n"));
    };
    const step = gate.steps.find(item => item.name === "Verify exact site handoff");
    const verify = () => {
      const result = spawnSync("bash", ["-e", "-o", "pipefail", "-c", step.run], {
        cwd: root, env: { ...process.env, RUNNER_TEMP: temp, ...identity }, encoding: "utf8",
      });
      assert.ifError(result.error);
      return result.status;
    };
    fs.writeFileSync(archive, bytes);
    writeManifest();
    assert.equal(verify(), 0);
    for (const [field, value] of Object.entries(identity)) {
      writeManifest({ [field]: value + "-different" });
      assert.equal(verify(), 1, `${field} must match the current workflow`);
    }
    writeManifest();
    fs.writeFileSync(archive, "different website archive");
    assert.equal(verify(), 1, "changed site bytes must block the candidate");
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test("a failed, skipped or cancelled lane blocks publication", () => {
  assert.deepEqual(gate.needs, ["runtime", "prepared-distribution", "test-suite", "web-site", "functional"]);
  assert.equal(gate.if, '${{ always() }}', "the gate must run even when a dependency is skipped");
  assert.equal(gate["continue-on-error"], undefined);
  const [step] = gate.steps;
  assert.equal(step.if, undefined);
  assert.equal(step["continue-on-error"], undefined);
  const resultVariables = {
    RUNTIME_RESULT: '${{ needs.runtime.result }}',
    PREPARED_RESULT: '${{ needs.prepared-distribution.result }}',
    TEST_RESULT: '${{ needs.test-suite.result }}',
    WEB_RESULT: '${{ needs.web-site.result }}',
    FUNCTIONAL_RESULT: '${{ needs.functional.result }}',
  };
  assert.deepEqual(step.env, resultVariables);
  const successful = Object.fromEntries(Object.keys(resultVariables).map(name => [name, "success"]));
  const executeGate = overrides => {
    const result = spawnSync("bash", ["-e", "-c", step.run], {
      env: { ...process.env, ...successful, ...overrides },
      encoding: "utf8",
    });
    assert.ifError(result.error);
    return result.status;
  };
  assert.equal(executeGate({}), 0);
  for (const name of Object.keys(resultVariables)) {
    for (const result of ["failure", "skipped", "cancelled", ""]) {
      assert.equal(executeGate({ [name]: result }), 1, `${name}=${result} must block the candidate`);
    }
  }

  const { trustedRun } = require("../distribution_fetch.cjs");
  const expected = { commit: "a".repeat(40), repository: "owner/repo", tag: "v21.10.0" };
  const run = {
    head_sha: expected.commit, head_branch: expected.tag,
    repository: { full_name: expected.repository }, head_repository: { full_name: expected.repository },
    path: ".github/workflows/distribution-candidate.yml", event: "push",
    status: "completed", conclusion: "success", id: 42, run_attempt: 2,
  };
  assert.equal(trustedRun(run, expected), true);
  assert.equal(trustedRun({ ...run, conclusion: "failure" }, expected), false);
  assert.equal(trustedRun({ ...run, status: "in_progress", conclusion: null }, expected), false);
});

test("policy keeps complete history and isolates protected tooling from PR files", () => {
  for (const workflow of [ci, metadata]) {
    const policy = workflow.jobs["pr-policy"];
    const checkouts = policy.steps.filter(step => step.uses?.startsWith("actions/checkout@"));
    assert.equal(checkouts.length, 2);
    const [full, sparse] = checkouts;
    assert.equal(full.if, "env.IS_TRUSTED_CANONICAL_SYNC_PR == 'true' || env.TRUSTED_RELEASE_INTAKE == 'true'");
    assert.equal(sparse.if, "env.IS_TRUSTED_CANONICAL_SYNC_PR != 'true' && env.TRUSTED_RELEASE_INTAKE != 'true'");
    assert.equal(full.with["sparse-checkout"], undefined);
    assert.equal(sparse.with["sparse-checkout"], "tools\nskills\n");
    for (const step of checkouts) {
      assert.equal(step.with["fetch-depth"], 0);
      assert.equal(step.with["persist-credentials"], false);
    }
    const { run: intake, env } = policy.steps.find(step => step.id === "intake");
    assert.equal(workflow.env.TRUSTED_RELEASE_INTAKE, "${{ github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name == github.repository && startsWith(github.head_ref, 'release/v') && github.event.pull_request.user.login == github.repository_owner }}");
    assert.equal(env.PR_BASE_SHA, "${{ github.event.pull_request.base.sha }}");
    assert.equal(env.PR_HEAD_SHA, "${{ github.event.pull_request.head.sha }}");
    assert.ok(!intake.includes("${{ github.event.pull_request."));
    assert.ok(intake.includes('--base "$PR_BASE_SHA"'));
    assert.ok(intake.includes('--head "$PR_HEAD_SHA"'));
    assert.equal(env.RELEASE_BRANCH, "${{ env.TRUSTED_RELEASE_INTAKE }}");
    assert.match(intake, /if \[ "\$RELEASE_BRANCH" = true \]; then\s+git worktree add --detach "\$trusted_root" .*\$PR_BASE_SHA.*\s+else/);
    assert.match(intake, /worktree add --detach --no-checkout .*\$PR_BASE_SHA/);
    assert.match(intake, /sparse-checkout set --cone tools\s+git -C "\$trusted_root" checkout --detach .*\$PR_BASE_SHA/);
  }
});
