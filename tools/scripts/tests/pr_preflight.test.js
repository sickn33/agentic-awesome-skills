const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const repoRoot = path.resolve(__dirname, "..", "..", "..");
const scriptPath = path.join(repoRoot, "tools", "scripts", "pr_preflight.cjs");
const {
  assertCleanSnapshot,
  changedFilesFromRecords,
  evaluateForkSafety,
  parseArgs,
} = require("../pr_preflight.cjs");
const {
  getDirectDerivedChanges,
  loadWorkflowContract,
} = require("../../lib/workflow-contract");

const snapshotSha = "a".repeat(40);
assert.doesNotThrow(() =>
  assertCleanSnapshot("/fixture", snapshotSha, (_, args) => ({
    status: 0,
    stdout: args[0] === "rev-parse" ? snapshotSha : "",
  })),
);
assert.throws(
  () =>
    assertCleanSnapshot("/fixture", snapshotSha, (_, args) => ({
      status: 0,
      stdout: args[0] === "rev-parse" ? snapshotSha : " M source.js",
    })),
  /clean committed checkout/,
);
assert.throws(
  () =>
    assertCleanSnapshot("/fixture", snapshotSha, (_, args) => ({
      status: 0,
      stdout: args[0] === "rev-parse" ? "b".repeat(40) : "",
    })),
  /selected head/,
);
const copyOrigin =
  "plugins/agentic-awesome-skills/skills/internal-comms/examples/faq-answers.md";
const copyTarget = "skills/internal-comms-community/examples/faq-answers.md";
const copyRecord = { status: "C", old_path: copyOrigin, new_path: copyTarget };
const workflowContract = loadWorkflowContract(repoRoot);
assert.deepStrictEqual(changedFilesFromRecords([copyRecord]), [copyTarget]);
assert.deepStrictEqual(
  getDirectDerivedChanges(
    changedFilesFromRecords([copyRecord]),
    workflowContract,
  ),
  [],
);
for (const record of [
  { ...copyRecord, status: "R" },
  { status: "C", old_path: copyTarget, new_path: copyOrigin },
  { status: "M", old_path: copyOrigin, new_path: copyOrigin },
]) {
  assert.ok(
    getDirectDerivedChanges(
      changedFilesFromRecords([record]),
      workflowContract,
    ).includes(copyOrigin),
    "rename/removal, copy into, and modification of a generated path remain source-only violations",
  );
}

assert.strictEqual(
  parseArgs(["--repo", repoRoot, "--check-fork-safety"]).repo,
  repoRoot,
);
assert.strictEqual(
  parseArgs(["--repo", repoRoot, "--check-fork-safety"]).checkForkSafety,
  true,
);

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "aas-pr-preflight-"));
const eventPath = path.join(tempDir, "event.json");

fs.writeFileSync(
  eventPath,
  JSON.stringify({
    pull_request: {
      body: "## Quality Bar Checklist ✅\n\n- [x] Canonical skill location\n",
      base: { repo: { full_name: "sickn33/agentic-awesome-skills" } },
      head: { repo: { full_name: "sickn33/agentic-awesome-skills" } },
    },
  }),
  "utf8",
);

const result = spawnSync(
  process.execPath,
  [
    scriptPath,
    "--base",
    "HEAD",
    "--head",
    "HEAD",
    "--event-path",
    eventPath,
    "--no-run",
    "--json",
  ],
  {
    cwd: repoRoot,
    encoding: "utf8",
  },
);

assert.strictEqual(result.status, 0, result.stderr || result.stdout);

const parsed = JSON.parse(result.stdout);
assert.match(parsed.headOid, /^[a-f0-9]{40}$/);
assert.strictEqual(parsed.baseOid, parsed.headOid);
assert.strictEqual(parsed.prBody.available, true);
assert.strictEqual(parsed.prBody.hasQualityChecklist, true);
assert.strictEqual(parsed.forkSafety.applicable, false);
assert.strictEqual(parsed.forkSafety.approvalSafe, true);
assert.strictEqual(parsed.shadowImpact.profile, "unknown");

const ZERO_OID = "0".repeat(40);
const WALKTHROUGH_OID = "1".repeat(40);
const walkthroughPolicy = evaluateForkSafety(
  repoRoot,
  [
    {
      status: "A",
      old_path: null,
      new_path: "walkthrough.md",
      old_mode: "000000",
      new_mode: "100644",
      old_oid: ZERO_OID,
      new_oid: WALKTHROUGH_OID,
    },
  ],
  {
    base: { repo: { full_name: "sickn33/agentic-awesome-skills" } },
    head: { repo: { full_name: "community/example-fork" } },
  },
);
assert.strictEqual(walkthroughPolicy.applicable, true);
assert.strictEqual(walkthroughPolicy.approvalSafe, false);
assert.ok(
  walkthroughPolicy.reasons.some((reason) =>
    reason.includes("new_unapproved_path"),
  ),
  `PR #974-style root walkthrough.md must fail before merge: ${walkthroughPolicy.reasons.join(", ")}`,
);

for (const ledger of ["reviewed", "excluded"]) {
  const file = `apps/core-remote/${ledger}-bundles.json`;
  const base = { repo: { full_name: "sickn33/agentic-awesome-skills" } };
  const fork = { repo: { full_name: "community/example-fork" } };
  const change = {
    status: "M", old_path: file, new_path: file, old_mode: "100644", new_mode: "100644",
    old_oid: WALKTHROUGH_OID, new_oid: "2".repeat(40),
  };
  for (const [head, login] of [[fork, "sickn33"], [base, "collaborator"], [base, undefined]]) {
    for (const record of [change, { ...change, status: "R", similarity: 100, new_path: "docs/archive.md" }]) {
      const policy = evaluateForkSafety(repoRoot, [record], { base, head, user: { login } });
      assert.strictEqual(policy.applicable, true);
      assert.strictEqual(policy.approvalSafe, false);
      assert.ok(policy.reasons.includes("record_0:old_core_bundle_ledger_owner_only"));
    }
  }
  const owner = evaluateForkSafety(repoRoot, [change], { base, head: base, user: { login: "sickn33" } });
  assert.strictEqual(owner.applicable, false);
}

const emptyForkPolicy = evaluateForkSafety(repoRoot, [], {
  base: { repo: { full_name: "sickn33/agentic-awesome-skills" } },
  head: { repo: { full_name: "community/example-fork" } },
});
assert.strictEqual(emptyForkPolicy.applicable, true);
assert.strictEqual(emptyForkPolicy.approvalSafe, true);
assert.strictEqual(emptyForkPolicy.requiresHumanReview, false);
assert.deepStrictEqual(emptyForkPolicy.reasons, []);

const readmeOid = spawnSync("git", ["rev-parse", "HEAD:README.md"], {
  cwd: repoRoot,
  encoding: "utf8",
});
assert.strictEqual(readmeOid.status, 0, readmeOid.stderr);
const safeForkPolicy = evaluateForkSafety(
  repoRoot,
  [
    {
      status: "M",
      old_path: "README.md",
      new_path: "README.md",
      old_mode: "100644",
      new_mode: "100644",
      old_oid: readmeOid.stdout.trim(),
      new_oid: readmeOid.stdout.trim(),
    },
  ],
  {
    base: { repo: { full_name: "sickn33/agentic-awesome-skills" } },
    head: { repo: { full_name: "community/example-fork" } },
  },
);
assert.strictEqual(safeForkPolicy.approvalSafe, true);

// Exercise actual process termination without cloning or installing dependencies.
const previewParent = fs.mkdtempSync(path.join(os.tmpdir(), "preview-lifecycle-"));
try {
  const cases = process.platform === "win32" ? ["exit"] : ["exit", "SIGTERM", "SIGINT", "SIGHUP"];
  for (const action of cases) {
    const child = spawnSync(process.execPath, ["-e", `
      const { prepareTestPreview } = require(process.argv[1]);
      const preview = prepareTestPreview(".", "a".repeat(40), () => ({ status: 0 }));
      if (!preview.root) throw new Error("Missing test preview");
      if (process.argv[2] === "exit") process.exit(17);
      setInterval(() => {}, 1000);
      process.kill(process.pid, process.argv[2]);
    `, scriptPath, action], {
      env: { ...process.env, TMPDIR: previewParent, TEMP: previewParent, TMP: previewParent },
      timeout: 10000,
      encoding: "utf8",
    });
    assert.ifError(child.error);
    if (action === "exit") assert.strictEqual(child.status, 17, child.stderr);
    else assert.strictEqual(child.signal, action, child.stderr);
    assert.deepStrictEqual(fs.readdirSync(previewParent).filter(name => name.startsWith("aas-preflight-")), []);
  }
} finally {
  fs.rmSync(previewParent, { recursive: true, force: true });
}
