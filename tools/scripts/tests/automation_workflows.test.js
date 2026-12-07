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
