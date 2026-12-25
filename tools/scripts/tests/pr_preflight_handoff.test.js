"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");
const yaml = require("yaml");

const handoff = require("../pr_preflight_handoff.cjs");
const cliPath = path.resolve(__dirname, "../pr_preflight_handoff.cjs");
const repoRoot = path.resolve(__dirname, "../../..");

const IDENTITY = {
  repository: "sickn33/agentic-awesome-skills",
  runId: "123456789",
  runAttempt: "1",
  workflowSha: "1".repeat(40),
  baseOid: "2".repeat(40),
  headOid: "3".repeat(40),
};

test("create and verify reuse exact trusted preflight bytes when base, head, and event inputs match", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aas-preflight-handoff-"));
  try {
    const preflightIn = path.join(tmp, "in.json");
    const eventPath = path.join(tmp, "event.json");
    const handoffDir = path.join(tmp, "handoff");
    const preflightOut = path.join(tmp, "out.json");
    const ghOut = path.join(tmp, "gh-out");
    fs.writeFileSync(ghOut, "");
    const payload = JSON.stringify({ baseOid: IDENTITY.baseOid, headOid: IDENTITY.headOid, categories: ["skill"] }, null, 2) + "\n";
    fs.writeFileSync(preflightIn, payload);
    fs.writeFileSync(eventPath, JSON.stringify({ pull_request: { number: 42, body: "Verified" } }) + "\n");

    const createRun = spawnSync(
      process.execPath,
      [
        cliPath, "create",
        "--preflight", preflightIn,
        "--output", handoffDir,
        "--repository", IDENTITY.repository,
        "--run-id", IDENTITY.runId,
        "--run-attempt", IDENTITY.runAttempt,
        "--workflow-sha", IDENTITY.workflowSha,
        "--base-oid", IDENTITY.baseOid,
        "--head-oid", IDENTITY.headOid,
        "--event-path", eventPath,
        "--write-github-output",
      ],
      { encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: ghOut } },
    );
    assert.equal(createRun.status, 0, createRun.stderr);
    const digest = createRun.stdout.trim();
    assert.match(digest, /^[0-9a-f]{64}$/);
    assert.equal(fs.readFileSync(ghOut, "utf8").trim(), `preflight_digest=${digest}`);

    const verifyRun = spawnSync(
      process.execPath,
      [
        cliPath, "verify",
        "--handoff-dir", handoffDir,
        "--output", preflightOut,
        "--expected-repository", IDENTITY.repository,
        "--expected-run-id", IDENTITY.runId,
        "--expected-run-attempt", IDENTITY.runAttempt,
        "--expected-workflow-sha", IDENTITY.workflowSha,
        "--expected-base-oid", IDENTITY.baseOid,
        "--expected-head-oid", IDENTITY.headOid,
        "--expected-event-path", eventPath,
        "--expected-digest", digest,
        "--allow-base-drift",
      ],
      { encoding: "utf8" },
    );
    assert.equal(verifyRun.status, 0, verifyRun.stderr);
    assert.equal(fs.readFileSync(preflightOut, "utf8"), payload);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("verify signals base-drift (exit 10) only when base moved and all other checks pass; fails closed on tampering or identity/input mismatch", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aas-preflight-handoff-neg-"));
  try {
    const preflightIn = path.join(tmp, "in.json");
    const eventPath = path.join(tmp, "event.json");
    const changedEventPath = path.join(tmp, "event-changed.json");
    const handoffDir = path.join(tmp, "handoff");
    const preflightOut = path.join(tmp, "out.json");
    fs.writeFileSync(preflightIn, JSON.stringify({ baseOid: IDENTITY.baseOid, headOid: IDENTITY.headOid }) + "\n");
    fs.writeFileSync(eventPath, JSON.stringify({ pull_request: { number: 42, body: "v1" } }) + "\n");
    fs.writeFileSync(changedEventPath, JSON.stringify({ pull_request: { number: 42, body: "v2" } }) + "\n");

    const { digest } = handoff.createHandoff({
      preflight: preflightIn,
      output: handoffDir,
      eventPath,
      ...IDENTITY,
    });

    // Base moved with --allow-base-drift -> exit 10, does not write output
    const driftRun = spawnSync(
      process.execPath,
      [
        cliPath, "verify",
        "--handoff-dir", handoffDir,
        "--output", preflightOut,
        "--expected-repository", IDENTITY.repository,
        "--expected-run-id", IDENTITY.runId,
        "--expected-run-attempt", IDENTITY.runAttempt,
        "--expected-workflow-sha", IDENTITY.workflowSha,
        "--expected-base-oid", "9".repeat(40),
        "--expected-head-oid", IDENTITY.headOid,
        "--expected-event-path", eventPath,
        "--expected-digest", digest,
        "--allow-base-drift",
      ],
      { encoding: "utf8" },
    );
    assert.equal(driftRun.status, handoff.BASE_DRIFT_EXIT_CODE);
    assert.equal(fs.existsSync(preflightOut), false);

    // Base moved without --allow-base-drift -> fail closed (exit 2)
    const strictBase = spawnSync(
      process.execPath,
      [
        cliPath, "verify",
        "--handoff-dir", handoffDir,
        "--output", preflightOut,
        "--expected-repository", IDENTITY.repository,
        "--expected-run-id", IDENTITY.runId,
        "--expected-run-attempt", IDENTITY.runAttempt,
        "--expected-workflow-sha", IDENTITY.workflowSha,
        "--expected-base-oid", "9".repeat(40),
        "--expected-head-oid", IDENTITY.headOid,
        "--expected-event-path", eventPath,
        "--expected-digest", digest,
      ],
      { encoding: "utf8" },
    );
    assert.equal(strictBase.status, 2);

    // Any identity/digest/event mismatch fails closed even with --allow-base-drift
    const baseVerify = {
      handoffDir,
      output: preflightOut,
      expectedRepository: IDENTITY.repository,
      expectedRunId: IDENTITY.runId,
      expectedRunAttempt: IDENTITY.runAttempt,
      expectedWorkflowSha: IDENTITY.workflowSha,
      expectedBaseOid: IDENTITY.baseOid,
      expectedHeadOid: IDENTITY.headOid,
      expectedEventPath: eventPath,
      expectedDigest: digest,
      allowBaseDrift: true,
    };
    for (const [label, override] of [
      ["wrong digest", { expectedDigest: "0".repeat(64) }],
      ["wrong repository", { expectedRepository: "other/repo" }],
      ["wrong runId", { expectedRunId: "999" }],
      ["wrong runAttempt", { expectedRunAttempt: "2" }],
      ["wrong workflowSha", { expectedWorkflowSha: "f".repeat(40) }],
      ["wrong headOid", { expectedHeadOid: "e".repeat(40) }],
      ["changed event payload", { expectedEventPath: changedEventPath }],
    ]) {
      assert.throws(() => handoff.verifyHandoff({ ...baseVerify, ...override }), label);
      assert.equal(fs.existsSync(preflightOut), false, `${label} must not write output`);
    }

    // Tampered preflight.json bytes
    const stored = path.join(handoffDir, "preflight.json");
    const original = fs.readFileSync(stored);
    fs.writeFileSync(stored, JSON.stringify({ baseOid: IDENTITY.baseOid, headOid: IDENTITY.headOid, tampered: true }) + "\n");
    assert.throws(() => handoff.verifyHandoff(baseVerify), /SHA-256/);
    fs.writeFileSync(stored, original);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("CI workflows reuse trusted preflight safely while merge_batch continues to recompute", () => {
  for (const name of ["ci.yml", "pr-metadata.yml"]) {
    const workflow = yaml.parse(fs.readFileSync(path.join(repoRoot, ".github/workflows", name), "utf8"));
    assert.equal(
      workflow.jobs["pr-policy"].outputs.preflight_digest,
      "${{ steps.seal_preflight.outputs.preflight_digest }}",
      `${name} must export preflight_digest from pr-policy`,
    );
    const evidenceRun = workflow.jobs["pr-evidence"].steps.map((s) => s.run || "").join("\n");
    const evidence = workflow.jobs["pr-evidence"];
    const checkouts = evidence.steps.filter((step) => (step.uses || "").startsWith("actions/checkout@"));
    assert.equal(checkouts.length, 1);
    assert.equal(checkouts[0].with.ref, "${{ github.event.pull_request.base.sha }}");
    assert.equal(checkouts[0].with["persist-credentials"], false);
    assert.equal(checkouts[0].with["fetch-depth"], 0);
    assert.equal(checkouts[0].with["sparse-checkout-cone-mode"], false);
    assert.equal(checkouts[0].with["sparse-checkout"].trim(), "/*\n!/plugins/");
    assert.equal(checkouts[0].with.filter, undefined);
    assert.equal(evidence.env.PR_HEAD_SHA, "${{ github.event.pull_request.head.sha }}");
    assert.equal(evidence.env.PR_BASE_SHA, checkouts[0].with.ref);
    const fetch = evidence.steps.find((step) => step.name === "Fetch base branch");
    assert.match(fetch.if, /github\.event_name == 'pull_request'/);
    assert.equal(evidence.env.PR_NUMBER, undefined);
    assert.ok(fetch.run.includes('git fetch --no-tags origin "$GITHUB_SHA"'));
    assert.ok(fetch.run.includes('test "$(git rev-parse FETCH_HEAD^2)" = "$PR_HEAD_SHA"'));
    for (const step of evidence.steps.filter((step) => step.uses?.startsWith("actions/setup-"))) {
      assert.equal(step.with.cache, undefined);
      if (step.uses.startsWith("actions/setup-node@")) assert.equal(step.with["package-manager-cache"], false);
    }
    assert.match(evidenceRun, /git cat-file -e "\$PR_HEAD_SHA\^\{commit\}"/);
    assert.match(evidenceRun, /helper="\$GITHUB_WORKSPACE\/tools\/scripts\/pr_preflight_handoff\.cjs"/);
    const changed = evidence.steps.find((step) => step.id === "changed_skill_evidence").run;
    assert.ok(changed.includes('--base "$EVIDENCE_BASE"'));
    assert.ok(changed.includes('--policy-ref "$PR_BASE_SHA"'));
    assert.ok(changed.includes('--head "$PR_HEAD_SHA"'));
    assert.doesNotMatch(evidenceRun, /git (?:checkout|switch|worktree add)|--head HEAD/);
    assert.match(evidenceRun, /node "\$helper" verify/);
    assert.match(evidenceRun, /--allow-base-drift/);
    assert.match(evidenceRun, /if \[ "\$status" -eq 10 \]/);
  }

  const mergeBatch = fs.readFileSync(path.join(repoRoot, "tools/scripts/merge_batch.cjs"), "utf8");
  assert.doesNotMatch(mergeBatch, /pr_preflight_handoff/, "merge_batch must continue to recompute independently");
});

test("functional matrix sparse-checkout supports distribution_manifest and run-installed-candidate without full skills tree", () => {
  for (const name of ["distribution-candidate.yml", "aas-agent-first-preview.yml"]) {
    const workflow = yaml.parse(fs.readFileSync(path.join(repoRoot, ".github/workflows", name), "utf8"));
    const checkout = workflow.jobs.functional.steps.find((s) => (s.uses || "").startsWith("actions/checkout@"));
    assert.equal(checkout.with["fetch-depth"], 1, `${name} functional checkout should be shallow`);
    assert.match(checkout.with["sparse-checkout"], /verification\/aas-preview/);
    assert.match(checkout.with["sparse-checkout"], /tools\/scripts/);
    assert.match(checkout.with["sparse-checkout"], /tools\/lib/);
    assert.equal(checkout.with.filter, undefined);
  }

  const distWorkflow = yaml.parse(fs.readFileSync(path.join(repoRoot, ".github/workflows/distribution-candidate.yml"), "utf8"));
  const webSteps = distWorkflow.jobs["web-site"].steps;
  assert.ok(webSteps.some((s) => (s.uses || "").startsWith("actions/cache/restore@")));
  assert.ok(webSteps.some((s) => (s.uses || "").startsWith("actions/cache/save@")));
  const siteStep = webSteps.find((s) => s.run?.includes("npm run app:ci"));
  assert.equal(siteStep.env.AAS_WEB_CACHE_COMPACT, "1");

  // Exercise a real sparse checkout from the local repository HEAD.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aas-sparse-functional-"));
  try {
    const sparse = path.join(tmp, "repo");
    const runGit = (args, cwd) => {
      const r = spawnSync("git", args, { cwd, encoding: "utf8" });
      assert.equal(r.status, 0, `git ${args.join(" ")} failed: ${r.stderr}`);
    };
    runGit(["clone", "--shared", "--no-checkout", repoRoot, sparse], tmp);
    runGit(["sparse-checkout", "init", "--cone"], sparse);
    runGit(["sparse-checkout", "set", "verification/aas-preview", "tools/scripts", "tools/lib"], sparse);
    runGit(["checkout", "HEAD"], sparse);

    assert.equal(fs.existsSync(path.join(sparse, "skills")), false, "sparse checkout must skip skills/");
    const digestCheck = spawnSync(
      process.execPath,
      ["-e", 'const { lockfileDigest } = require("./tools/scripts/distribution_manifest.cjs"); const d = lockfileDigest(process.cwd()); if (!/^[0-9a-f]{64}$/.test(d)) process.exit(1);'],
      { cwd: sparse, encoding: "utf8" },
    );
    assert.equal(digestCheck.status, 0, digestCheck.stderr);

    const runnerCheck = spawnSync(
      process.execPath,
      ["--check", "verification/aas-preview/run-installed-candidate.mjs"],
      { cwd: sparse, encoding: "utf8" },
    );
    assert.equal(runnerCheck.status, 0, runnerCheck.stderr);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
