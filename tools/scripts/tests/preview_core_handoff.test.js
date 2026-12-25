"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");
const yaml = require("yaml");

const handoff = require("../preview_core_handoff.cjs");
const cliPath = path.resolve(__dirname, "../preview_core_handoff.cjs");

const IDENTITY = {
  repository: "sickn33/agentic-awesome-skills",
  runId: "987654321",
  runAttempt: "1",
  workflowSha: "a".repeat(40),
  headSha: "b".repeat(40),
};

function createSourceFixture(root) {
  fs.mkdirSync(path.join(root, "data", "aas-v1"), { recursive: true });
  fs.writeFileSync(path.join(root, "data", "catalog.json"), '{"skills":[]}\n');
  fs.writeFileSync(path.join(root, "data", "plugin-compatibility.json"), '{"skills":[],"summary":{}}\n');
  fs.writeFileSync(path.join(root, "data", "skills_index.json"), "[]\n");
  fs.writeFileSync(path.join(root, "skills_index.json"), "[]\n");
  fs.writeFileSync(path.join(root, "data", "aas-v1", "catalog.v1.json"), '{"schemaVersion":1}\n');
  fs.writeFileSync(path.join(root, "data", "aas-v1", "manifest.v1.json"), '{"digest":"abc"}\n');
}

test("create and verify-apply round-trip exact Core preview bytes and remove stale data/aas-v1 files", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aas-core-handoff-"));
  try {
    const src = path.join(tmp, "src");
    const out = path.join(tmp, "handoff");
    const dst = path.join(tmp, "dst");
    const ghOut = path.join(tmp, "github-output");
    fs.writeFileSync(ghOut, "");
    createSourceFixture(src);
    fs.mkdirSync(path.join(dst, "data", "aas-v1"), { recursive: true });
    fs.writeFileSync(path.join(dst, "data", "aas-v1", "stale.json"), "stale\n");

    const createRun = spawnSync(
      process.execPath,
      [
        cliPath, "create",
        "--source-root", src,
        "--output", out,
        "--repository", IDENTITY.repository,
        "--run-id", IDENTITY.runId,
        "--run-attempt", IDENTITY.runAttempt,
        "--workflow-sha", IDENTITY.workflowSha,
        "--head-sha", IDENTITY.headSha,
        "--write-github-output",
      ],
      { encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: ghOut } },
    );
    assert.equal(createRun.status, 0, createRun.stderr);
    const digest = createRun.stdout.trim();
    assert.match(digest, /^[0-9a-f]{64}$/);
    assert.equal(fs.readFileSync(ghOut, "utf8").trim(), `manifest_digest=${digest}`);

    const applyRun = spawnSync(
      process.execPath,
      [
        cliPath, "verify-apply",
        "--handoff-dir", out,
        "--target-root", dst,
        "--expected-repository", IDENTITY.repository,
        "--expected-run-id", IDENTITY.runId,
        "--expected-run-attempt", IDENTITY.runAttempt,
        "--expected-workflow-sha", IDENTITY.workflowSha,
        "--expected-head-sha", IDENTITY.headSha,
        "--expected-digest", digest,
      ],
      { encoding: "utf8" },
    );
    assert.equal(applyRun.status, 0, applyRun.stderr);
    assert.equal(fs.existsSync(path.join(dst, "data", "aas-v1", "stale.json")), false);
    assert.equal(fs.readFileSync(path.join(dst, "data", "aas-v1", "catalog.v1.json"), "utf8"), '{"schemaVersion":1}\n');
    assert.equal(fs.readFileSync(path.join(dst, "skills_index.json"), "utf8"), "[]\n");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("verify-apply fails closed on identity mismatch, digest mismatch, tampered file, extra file, or symlink without mutating target", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aas-core-handoff-neg-"));
  try {
    const src = path.join(tmp, "src");
    const out = path.join(tmp, "handoff");
    const dst = path.join(tmp, "dst");
    createSourceFixture(src);
    fs.mkdirSync(dst, { recursive: true });
    fs.writeFileSync(path.join(dst, "skills_index.json"), "ORIGINAL\n");

    const { digest } = handoff.createHandoff({
      sourceRoot: src,
      output: out,
      ...IDENTITY,
    });

    const baseVerify = {
      handoffDir: out,
      targetRoot: dst,
      expectedRepository: IDENTITY.repository,
      expectedRunId: IDENTITY.runId,
      expectedRunAttempt: IDENTITY.runAttempt,
      expectedWorkflowSha: IDENTITY.workflowSha,
      expectedHeadSha: IDENTITY.headSha,
      expectedDigest: digest,
    };

    for (const [label, override] of [
      ["wrong digest", { expectedDigest: "0".repeat(64) }],
      ["wrong repository", { expectedRepository: "attacker/repo" }],
      ["wrong runId", { expectedRunId: "111" }],
      ["wrong runAttempt", { expectedRunAttempt: "2" }],
      ["wrong workflowSha", { expectedWorkflowSha: "c".repeat(40) }],
      ["wrong headSha", { expectedHeadSha: "d".repeat(40) }],
    ]) {
      assert.throws(() => handoff.verifyAndApplyHandoff({ ...baseVerify, ...override }), label);
      assert.equal(fs.readFileSync(path.join(dst, "skills_index.json"), "utf8"), "ORIGINAL\n", `${label} must not mutate target`);
    }

    // Tampered file bytes
    const tampered = path.join(out, "files", "data", "catalog.json");
    const originalCatalog = fs.readFileSync(tampered);
    fs.writeFileSync(tampered, '{"skills":["tampered"]}\n');
    assert.throws(() => handoff.verifyAndApplyHandoff(baseVerify), /digest mismatch/);
    fs.writeFileSync(tampered, originalCatalog);

    // Unexpected extra file inside handoff
    const extra = path.join(out, "files", "data", "aas-v1", "extra.json");
    fs.writeFileSync(extra, "{}\n");
    assert.throws(() => handoff.verifyAndApplyHandoff(baseVerify), /inventory/);
    fs.unlinkSync(extra);

    // Symlink inside handoff
    const symlinkPath = path.join(out, "files", "data", "aas-v1", "link.json");
    fs.symlinkSync(tampered, symlinkPath);
    assert.throws(() => handoff.verifyAndApplyHandoff(baseVerify), /Symlink/);
    fs.unlinkSync(symlinkPath);

    // Path outside allowlist
    assert.throws(() => handoff.validateAllowedPath("package.json"), /allowlist/);
    assert.throws(() => handoff.validateAllowedPath("data/aas-v1/../../evil.json"), /Non-canonical|Unsafe/);

    assert.equal(fs.readFileSync(path.join(dst, "skills_index.json"), "utf8"), "ORIGINAL\n");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("aas-agent-first-preview workflow hands off Core preview via digest and preserves check:aas-v1-catalog and test:aas-v1", () => {
  const workflow = yaml.parse(
    fs.readFileSync(path.resolve(__dirname, "../../../.github/workflows/aas-agent-first-preview.yml"), "utf8"),
  );
  const candidateRun = workflow.jobs.candidate.steps.map((s) => s.run || "").join("\n");
  const contractsRun = workflow.jobs.contracts.steps.map((s) => s.run || "").join("\n");

  assert.equal(workflow.jobs.candidate.outputs.core_handoff_digest, "${{ steps.core_handoff.outputs.manifest_digest }}");
  assert.match(candidateRun, /preview_core_handoff\.cjs create/);
  assert.match(contractsRun, /preview_core_handoff\.cjs verify-apply/);
  assert.match(contractsRun, /npm run check:aas-v1-catalog/);
  assert.match(contractsRun, /npm run test:aas-v1/);
  assert.doesNotMatch(contractsRun, /plugin-compat:sync|npm run index|npm run catalog|build:aas-v1-catalog/);
});

test("only Core candidate and contracts omit the generated plugin replicas", () => {
  const workflow = yaml.parse(fs.readFileSync(path.resolve(__dirname,
    "../../../.github/workflows/aas-agent-first-preview.yml"), "utf8"));
  for (const name of ["candidate", "contracts", "plan", "workbench"]) {
    const checkout = workflow.jobs[name].steps.find(step => step.uses?.startsWith("actions/checkout@"));
    assert.equal(checkout.with["persist-credentials"], false);
    if (name === "plan" || name === "workbench") {
      assert.equal(checkout.with["sparse-checkout"], undefined);
      continue;
    }
    assert.equal(checkout.with["fetch-depth"], 0);
    assert.equal(checkout.with.filter, undefined);
    assert.equal(checkout.with["sparse-checkout-cone-mode"], false);
    assert.equal(checkout.with["sparse-checkout"].trim(), "/*\n!/plugins/");
  }
  // Revisit checkout scope before extending the runtime package to another tree.
  const { files } = require("../../../package.json");
  for (const item of files.filter(item => !item.startsWith("!"))) {
    assert.match(item, /^(?:DISCLOSURE|skills_index\.json|skills|(?:data|schemas|tools)\/.+)$/);
  }
});
