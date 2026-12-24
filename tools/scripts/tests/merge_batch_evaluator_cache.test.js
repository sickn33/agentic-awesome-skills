"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  createTrustedEvaluatorCache,
  recomputeChangedSkillEvidence,
  waitForRequiredChecks,
  parseArgs,
} = require("../merge_batch.cjs");

// Exercise the real Git archive. The scanner must load its own policy even
// when the proposed change replaces the file in the checkout.
{
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "aas-evaluator-policy-"));
  const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
  const evaluator = createTrustedEvaluatorCache();
  const policy = "tools/config/security-scan.json";
  const trusted = '{"binaryExtensions":[".png"]}';
  try {
    git("init", "--quiet");
    git("config", "user.email", "fixture@example.test");
    git("config", "user.name", "fixture");
    fs.mkdirSync(path.join(repo, "tools/scripts"), { recursive: true });
    fs.writeFileSync(path.join(repo, "tools/scripts/changed_skill_evidence.py"), "# fixture\n");
    git("add", "tools");
    git("commit", "-qm", "Evaluator without scanner policy");
    const incomplete = git("rev-parse", "HEAD");
    fs.mkdirSync(path.dirname(path.join(repo, policy)));
    fs.writeFileSync(path.join(repo, policy), trusted);
    git("add", policy);
    git("commit", "-qm", "Include protected scanner policy");
    const base = git("rev-parse", "HEAD");
    fs.writeFileSync(path.join(repo, policy), "untrusted checkout");
    git("commit", "-qam", "Proposed policy replacement");
    const materialize = (oid) => evaluator.materialize(repo, oid, { pythonCommand: ["python3"] });
    const { evaluatorDir } = materialize(base);
    assert.equal(fs.readFileSync(path.join(evaluatorDir, policy), "utf8"), trusted);
    assert.throws(() => materialize(incomplete), /security-scan\.json/);
  } finally {
    evaluator.cleanup();
    fs.rmSync(repo, { recursive: true, force: true });
  }
}

const oid1 = "1".repeat(40);
const oid2 = "2".repeat(40);
const baseOid = "a".repeat(40);
const head1 = "b".repeat(40);
const head2 = "c".repeat(40);

let archiveCalls = 0;
const observedEnvs = [];
const observedOutputs = [];
const observedEvaluatorDirs = [];

function fakeRunCommandBuffer(_cmd, args) {
  assert.equal(args[0], "archive");
  archiveCalls += 1;
  return Buffer.from("fake-tar");
}

function fakeSpawnSync(cmd, args, opts) {
  if (cmd === "tar") {
    const targetDir = args[args.indexOf("-C") + 1];
    const scriptsDir = path.join(targetDir, "tools", "scripts");
    fs.mkdirSync(scriptsDir, { recursive: true });
    fs.writeFileSync(path.join(scriptsDir, "changed_skill_evidence.py"), "# stub\n");
    return { status: 0, stdout: "", stderr: "" };
  }
  const outputPath = args[args.indexOf("--output") + 1];
  const headOid = args[args.indexOf("--head") + 1];
  const scriptsDir = args[3];
  observedEvaluatorDirs.push(path.dirname(path.dirname(scriptsDir)));
  observedEnvs.push({ TMPDIR: opts.env.TMPDIR, HOME: opts.env.HOME });
  observedOutputs.push(outputPath);

  // Per-PR isolation check: outputPath must be inside PR's TMPDIR and NOT inside shared evaluatorDir
  assert.equal(path.dirname(outputPath), opts.env.TMPDIR);
  assert.notEqual(opts.env.TMPDIR, path.dirname(path.dirname(scriptsDir)));

  fs.writeFileSync(
    outputPath,
    JSON.stringify({
      schema_version: 1,
      base_oid: baseOid,
      head_oid: headOid,
      base_ref: baseOid,
      head_ref: headOid,
      blocking: false,
      reasons: [],
      changes: [],
    }),
  );
  return { status: 0, stdout: "", stderr: "" };
}

const cache = createTrustedEvaluatorCache();
try {
  // PR 1 with oid1: miss -> materializes once
  recomputeChangedSkillEvidence(
    "/repo-a",
    { evaluatorOid: oid1, mergeBaseOid: baseOid, headOid: head1, rawRecords: [] },
    { runCommandBuffer: fakeRunCommandBuffer, spawnSync: fakeSpawnSync, pythonCommand: ["python3"], evaluatorCache: cache },
  );
  // PR 2 with same oid1: hit -> reuses materialized evaluatorDir, isolated PR temp dir
  recomputeChangedSkillEvidence(
    "/repo-a",
    { evaluatorOid: oid1, mergeBaseOid: baseOid, headOid: head2, rawRecords: [] },
    { runCommandBuffer: fakeRunCommandBuffer, spawnSync: fakeSpawnSync, pythonCommand: ["python3"], evaluatorCache: cache },
  );
  assert.equal(archiveCalls, 1, "same OID must reuse materialized evaluator");
  assert.deepEqual(cache.stats(), { hits: 1, misses: 1, invalidations: 0 });
  assert.equal(observedEvaluatorDirs[0], observedEvaluatorDirs[1]);
  assert.notEqual(observedEnvs[0].TMPDIR, observedEnvs[1].TMPDIR, "each PR must have isolated TMPDIR");
  assert.notEqual(observedOutputs[0], observedOutputs[1], "each PR must have isolated output path");
  assert(!fs.existsSync(observedEnvs[0].TMPDIR), "PR 1 temp dir must be cleaned up");
  assert(!fs.existsSync(observedEnvs[1].TMPDIR), "PR 2 temp dir must be cleaned up");

  // Negative / OID drift: different evaluatorOid MUST invalidate and rematerialize
  const prevDir = observedEvaluatorDirs[0];
  recomputeChangedSkillEvidence(
    "/repo-a",
    { evaluatorOid: oid2, mergeBaseOid: baseOid, headOid: head1, rawRecords: [] },
    { runCommandBuffer: fakeRunCommandBuffer, spawnSync: fakeSpawnSync, pythonCommand: ["python3"], evaluatorCache: cache },
  );
  assert.equal(archiveCalls, 2, "different OID must not reuse prior evaluator");
  assert.deepEqual(cache.stats(), { hits: 1, misses: 2, invalidations: 1 });
  assert(!fs.existsSync(prevDir), "invalidated evaluator dir must be removed");
  assert.notEqual(observedEvaluatorDirs[2], prevDir);

  // Negative / projectRoot drift: different repo MUST invalidate even with same OID
  recomputeChangedSkillEvidence(
    "/repo-b",
    { evaluatorOid: oid2, mergeBaseOid: baseOid, headOid: head1, rawRecords: [] },
    { runCommandBuffer: fakeRunCommandBuffer, spawnSync: fakeSpawnSync, pythonCommand: ["python3"], evaluatorCache: cache },
  );
  assert.equal(archiveCalls, 3, "different projectRoot must not reuse evaluator");
  assert.deepEqual(cache.stats(), { hits: 1, misses: 3, invalidations: 2 });
} finally {
  cache.cleanup();
}
assert(!fs.existsSync(observedEvaluatorDirs[3]), "cleanup must remove materialized evaluator dir");

// Wait-time measurement without changing default polling cadence (20s)
assert.equal(parseArgs([]).pollSeconds, 20, "default polling cadence must remain 20s");

(async () => {
  let polls = 0;
  let captured = null;
  const summaries = await waitForRequiredChecks(
    "/unused",
    "owner/repo",
    head1,
    [{ label: "pr-policy", aliases: ["pr-policy"], appId: 15368 }],
    20,
    5,
    null,
    {
      listCheckRuns: () => {
        polls += 1;
        return [
          {
            name: "pr-policy",
            status: polls < 3 ? "in_progress" : "completed",
            conclusion: polls < 3 ? null : "success",
            app: { id: 15368 },
          },
        ];
      },
      sleep: async () => {},
      onWaitMetrics: (metrics) => {
        captured = metrics;
      },
    },
  );
  assert.equal(summaries[0].state, "success");
  assert.equal(captured.attempts, 3);
  assert.equal(captured.pollSeconds, 20);
  assert.equal(captured.scheduledSleepMs, 40000);
  assert.equal(captured.headSha, head1);

  // Wait metrics also emitted on CI_FAILED
  let failedMetrics = null;
  await assert.rejects(
    waitForRequiredChecks(
      "/unused",
      "owner/repo",
      head2,
      [{ label: "pr-policy", aliases: ["pr-policy"], appId: 15368 }],
      20,
      5,
      null,
      {
        listCheckRuns: () => [{ name: "pr-policy", status: "completed", conclusion: "failure", app: { id: 15368 } }],
        sleep: async () => {},
        onWaitMetrics: (metrics) => {
          failedMetrics = metrics;
        },
      },
    ),
    /Required checks failed/,
  );
  assert.equal(failedMetrics.attempts, 1);
  assert.equal(failedMetrics.scheduledSleepMs, 0);
  console.log("OID-bound trusted evaluator cache with per-PR isolation and wait metrics passed");
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
