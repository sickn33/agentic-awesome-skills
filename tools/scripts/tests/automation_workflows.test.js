const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { test } = require("node:test");
const yaml = require("yaml");
const root = path.resolve(__dirname,"../../..");
const read = file => fs.readFileSync(path.join(root,file),"utf8");
const load = file => yaml.parse(read(`.github/workflows/${file}.yml`));
const ci = load("ci"), hygiene = load("repo-hygiene"), candidate = load("distribution-candidate"), publish = load("publish-npm"), pages = load("pages"), catalog = load("catalog-distribution");
const commands = job => (job.steps || []).map(step=>step.run || "").join("\n");
for (const name of ["pr-policy","pr-evidence","source-validation","artifact-preview"]) assert.ok(ci.jobs[name]);
assert.equal(ci.on.pull_request.paths,undefined,"required workflows must not be path filtered");
assert.match(commands(ci.jobs["pr-policy"]), /trusted_root/);
assert.match(commands(ci.jobs["source-validation"]), /maintenance_validate\.cjs --base "\$BASE_SHA" --head "\$HEAD_SHA"/);
assert.match(commands(ci.jobs["artifact-preview"]), /manifest/);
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
assert.match(commands(candidate.jobs.build),/release_parallel_checks\.cjs/);
const parallelStep=candidate.jobs.build.steps.find(s=>s.run?.includes('release_parallel_checks.cjs'));
assert.equal(parallelStep.env.AAS_TEST_CANDIDATE_TARBALL,'${{ runner.temp }}/distribution/package.tgz');
assert.equal(parallelStep.env.VITE_BASE_PATH,'/');
assert.equal(parallelStep.env.SEO_SITE_URL,'https://aaskills.tech');
const {commandsFor}=require('../maintenance_validate.cjs');
assert.deepEqual(commandsFor('test',root),[['npm',['run','test']]]);
assert.deepEqual(commandsFor('web',root),[['npm',['run','app:install']],['npm',['run','app:ci']]]);
assert.match(read('tools/scripts/release_parallel_checks.cjs'),/'audit','--audit-level=high'/);
assert.match(read('tools/scripts/release_parallel_checks.cjs'),/'verify:seo'/);
assert.match(read('tools/scripts/web_ci.cjs'),/test:coverage/);
assert.match(read('tools/scripts/web_ci.cjs'),/build:finalize/);
assert.match(commands(candidate.jobs.runtime),/git merge-base --is-ancestor HEAD origin\/main/);
assert.match(commands(candidate.jobs.runtime),/distribution_pack\.cjs/,"the candidate must pack through the release-identity-aware packer");
assert.doesNotMatch(commands(candidate.jobs.build),/npm pack/,"the candidate must not pack a tarball without recording gitHead");
assert.match(commands(candidate.jobs.build),/distribution_manifest\.cjs create/);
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
for (const workflow of [publish,pages]) {
  const all = Object.values(workflow.jobs).map(commands).join("\n");
  assert.match(all,/distribution_fetch\.cjs/);
  assert.doesNotMatch(all,/npm run (test|app:build|sync:release-state)|npm pack/);
}
assert.deepEqual(Object.keys(publish.on),["workflow_dispatch"]);
assert.deepEqual(Object.keys(publish.on.workflow_dispatch.inputs),["tag","commit"]);
assert.equal(publish["run-name"],"Publish npm ${{ inputs.tag }} at ${{ inputs.commit }}");
assert.match(commands(publish.jobs.publish),/git merge-base --is-ancestor "\$tag_commit" "\$main_commit"/);
assert.match(commands(publish.jobs.publish),/test "\$tag_commit" = "\$RELEASE_COMMIT"/);
assert.match(commands(publish.jobs.publish),/npm publish "\$candidate" --ignore-scripts --tag "\$tag"/);
assert.match(commands(publish.jobs.publish),/then tag=next; else tag=latest/);
assert.match(commands(publish.jobs.publish),/verify_npm_candidate\.cjs/);
assert.deepEqual(pages.on.workflow_dispatch.inputs.deployment_target.options,["release"]);
assert.match(commands(pages.jobs.build),/\.draft == false/);
assert.match(commands(pages.jobs.build),/tag_commit[^\n]+GITHUB_SHA/);
assert.match(commands(pages.jobs.build),/site.tar/);
assert.equal(catalog.jobs.candidate.if,"github.ref == 'refs/heads/main'");
assert.doesNotMatch(Object.values(catalog.jobs).map(commands).join("\n"),/npm publish|npm version/);
assert.match(commands(catalog.jobs.candidate),/catalog_distribution_verify\.cjs/);
assert.deepEqual(catalog.jobs.deploy.needs,["candidate","publish"]);
for (const workflow of [ci,hygiene,candidate,publish,pages,catalog]) {
  for (const job of Object.values(workflow.jobs)) for (const step of job.steps || []) {
    if (step.uses && !step.uses.startsWith("./")) assert.match(step.uses,/@[a-f0-9]{40}$/,"actions must be immutable");
    if (step.run) assert.doesNotMatch(step.run,/git push origin (?:main|HEAD)|--admin/);
  }
}
const pkg=JSON.parse(read("package.json"));
assert.match(pkg.scripts.prepack,/distribution_snapshot/);
assert.match(pkg.scripts["sync:release-state"],/chain.*sync:web-assets.*audit:consistency.*check:warning-budget/);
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
  if (step.with?.['fetch-depth'] === 0) assert.equal(step.with.filter, 'blob:none', name + ': retain full history without eager historical blobs');
  if (step.with?.['sparse-checkout']) assert.equal(step.with.filter, undefined, 'filter must not override sparse checkout');
 }
}
for (const name of ['source-validation', 'main-validation-and-sync']) {
 assert.match(commands(ci.jobs[name]), /maintenance_validate\.cjs[^\n]* --parallel/);
}
assert.doesNotMatch(commands(ci.jobs['source-validation']), /--shard|turbo run|vercel/);

for (const name of ["source-validation", "main-validation-and-sync"]) {
 assert.equal(ci.jobs[name].env.AAS_TEST_COHORT_WORKERS, "2");
}

const metadata=load('pr-metadata');
assert.deepEqual(ci.on.pull_request.types,['opened','synchronize','reopened']);
assert.deepEqual(metadata.on.pull_request.types,['edited','ready_for_review','converted_to_draft']);
assert.deepEqual(Object.keys(metadata.jobs),['pr-policy','pr-evidence','technical-plan','source-validation','artifact-preview']);
assert.equal(metadata.concurrency['cancel-in-progress'],false,'metadata corrections must not cancel first technical execution');
for(const name of ['source-validation','artifact-preview']) {
 assert.deepEqual(metadata.jobs[name].steps,ci.jobs[name].steps,'first technical execution retains all original steps');
 assert.match(metadata.jobs[name].name,/metadata-.*-reuse/,'skipped fallback must never shadow required check names');
 assert.equal(metadata.jobs[name].if,"needs.technical-plan.outputs.needed == 'true'");
}
assert.deepEqual(metadata.jobs['pr-policy'].steps.slice(1),ci.jobs['pr-policy'].steps,'metadata must retain the exact protected policy implementation');
assert.deepEqual(metadata.jobs['pr-evidence'].steps,ci.jobs['pr-evidence'].steps);
assert.match(metadata.jobs['pr-policy'].steps[0].if,/changes.base/);
assert.match(metadata.jobs['pr-policy'].steps[0].run,/exit 1/);
assert.notEqual(metadata.concurrency.group,ci.concurrency.group,'body edits must not cancel source validation');
assert.equal(candidate.jobs.build.needs,'runtime');
assert.equal(candidate.jobs.functional.needs,'runtime');
assert.match(commands(candidate.jobs.runtime),/create-runtime/);
assert.match(commands(candidate.jobs.build),/verify-runtime/);
assert.doesNotMatch(commands(candidate.jobs.build),/distribution_pack/,'site branch must consume identical runtime bytes');
assert.equal(candidate.jobs.runtime.steps.find(s=>s.uses?.startsWith('actions/upload-artifact@')).with['retention-days'],1);

test("candidate starts its independent lanes early and retains the exact read-only runtime handoff", () => {
  const { runtime, "prepared-distribution": prepared, build, functional } = candidate.jobs;
  assert.equal(runtime.needs, undefined);
  assert.equal(prepared.needs, undefined);
  assert.deepEqual(prepared.steps.slice(0, 2), runtime.steps.slice(0, 2), "both independent jobs must check protected tag ancestry");
  assert.doesNotMatch(commands(runtime), /sync:release-state|validate:strict|pip install/);
  assert.doesNotMatch(commands(prepared), /distribution_pack\.cjs/);
  assert.deepEqual(candidate.permissions, { contents: "read" });
  const runtimeUpload = runtime.steps.find(step => step.uses?.startsWith("actions/upload-artifact@"));
  assert.equal(runtimeUpload.with.name, 'runtime-candidate-${{ github.run_attempt }}');
  assert.equal(runtimeUpload.with.path, '${{ runner.temp }}/distribution/*');
  for (const job of [runtime, prepared, build, functional]) {
    assert.equal(job.permissions, undefined, "candidate lanes inherit contents: read");
    assert.equal(job.if, undefined);
    assert.equal(job["continue-on-error"], undefined);
    for (const step of job.steps) assert.equal(step["continue-on-error"], undefined);
  }
  for (const [job, consumer] of [[build, parallelStep], [functional, functional.steps.find(step => step.run?.includes("run-installed-candidate.mjs"))]]) {
    const download = job.steps.find(step => step.uses?.startsWith("actions/download-artifact@"));
    const verify = job.steps.find(step => step.run?.includes("distribution_manifest.cjs verify-runtime"));
    assert.deepEqual(download.with, { name: runtimeUpload.with.name, path: '${{ runner.temp }}/distribution' });
    assert.equal(verify.if, undefined);
    assert.equal(consumer.if, undefined);
    assert.ok(job.steps.indexOf(download) < job.steps.indexOf(verify));
    assert.ok(job.steps.indexOf(verify) < job.steps.indexOf(consumer));
  }
  const seal = build.steps.find(step => step.id === "seal");
  assert.match(seal.run, /verify-runtime[^\n]*\n[\s\S]*distribution_manifest\.cjs create /);
  assert.match(seal.run, /echo "attempt=\$GITHUB_RUN_ATTEMPT" >> "\$GITHUB_OUTPUT"/);
  assert.equal(build.outputs.attempt, '${{ steps.seal.outputs.attempt }}');
});

test("a failed, skipped or cancelled lane and an old artifact attempt block publication", () => {
  const gate = candidate.jobs["candidate-ready"];
  assert.deepEqual(gate.needs, ["runtime", "prepared-distribution", "build", "functional"]);
  assert.equal(gate.if, '${{ always() }}', "the gate must run even when a dependency is skipped");
  assert.deepEqual(gate.permissions, {});
  assert.equal(gate["continue-on-error"], undefined);
  const [step] = gate.steps;
  assert.equal(step.if, undefined);
  assert.equal(step["continue-on-error"], undefined);
  const resultVariables = {
    RUNTIME_RESULT: '${{ needs.runtime.result }}',
    PREPARED_RESULT: '${{ needs.prepared-distribution.result }}',
    BUILD_RESULT: '${{ needs.build.result }}',
    FUNCTIONAL_RESULT: '${{ needs.functional.result }}',
  };
  assert.deepEqual(step.env, { ...resultVariables, BUILD_ATTEMPT: '${{ needs.build.outputs.attempt }}' });
  const successful = Object.fromEntries(Object.keys(resultVariables).map(name => [name, "success"]));
  const executeGate = overrides => {
    const result = spawnSync("bash", ["-e", "-c", step.run], {
      env: { ...process.env, ...successful, BUILD_ATTEMPT: "2", GITHUB_RUN_ATTEMPT: "2", ...overrides },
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
  assert.equal(executeGate({ BUILD_ATTEMPT: "1" }), 1);
  assert.equal(executeGate({ BUILD_ATTEMPT: "" }), 1);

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
