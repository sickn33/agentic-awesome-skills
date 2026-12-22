"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const core = require("../../lib/aas-v1");
const {
  execute,
  main,
  readJsonFile,
  windowsOutputDurabilityDetails,
  writeNewStackArtifactDirectory,
} = require("../../lib/aas-v1/cli/main");

const ROOT = path.resolve(__dirname, "../../..");
const { name: PACKAGE_NAME, version: PACKAGE_VERSION } = require(path.join(ROOT, "package.json"));

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-cli-"));
  const runtime = {
    package: PACKAGE_NAME,
    version: PACKAGE_VERSION,
    integrity: "sha512-VTOb3O9PSYKCDO99i3h0vOn7vHQlGtO/+jSErR80g6OGaDJoBzg3q2GE9Nu890en1/Z54hBEYiVQj/1Rl95xEg==",
    closureDigest: `sha256-${"1".repeat(64)}`,
  };
  const dependencies = {
    async resolveVerifiedRuntime({ expected }) {
      if (expected) assert.equal(core.canonicalJson(expected), core.canonicalJson(runtime));
      return { identity: runtime, sourceRoot: ROOT };
    },
  };
  return { root, runtime, dependencies };
}

function selectionEvidenceFor(catalog, manifest) {
  const manifestDigest = core.stack.validateManifest(manifest).manifestDigest;
  const fileDigest = core.sha256("package fixture");
  const selectedSkillIds = manifest.skills.map((skill) => skill.id);
  const capabilityId = "runtime-design";
  return core.createSelectionEvidence({
    catalog,
    manifest,
    project: {
      schemaVersion: 1,
      files: [{ path: "package.json", size: 15, sha256: fileDigest }],
    },
    dimensions: core.evidence.DIMENSION_IDS.map((id) => ({
      id,
      status: id === "architecture-runtime" ? "applicable" : "not-applicable",
      capabilityIds: id === "architecture-runtime" ? [capabilityId] : [],
    })),
    capabilities: [{
      id: capabilityId,
      dimensionId: "architecture-runtime",
      status: "covered",
      evidence: [{ path: "package.json", sha256: fileDigest }],
      selectedSkillIds,
    }],
    processTrace: {
      schemaVersion: 1,
      calls: [{
        sequence: 1,
        tool: "compose_stack",
        attempt: 1,
        input: { skillIds: selectedSkillIds },
        output: { ok: true, manifestDigest, selectedSkillIds },
        canonicalInputBytes: 25,
        canonicalOutputBytes: 140,
      }, {
        sequence: 2,
        tool: "inspect_stack",
        attempt: 1,
        input: { manifestDigest },
        output: { ok: true, status: "valid", manifestDigest, selectedSkillIds },
        canonicalInputBytes: 96,
        canonicalOutputBytes: 160,
      }],
    },
  });
}

test("Windows output reports certified durability without marking the preview fallback", () => {
  assert.deepEqual(
    windowsOutputDurabilityDetails({ outputDurability: "directorySynced", certificationStatus: "certifiable" }, "win32"),
    { outputDurability: "directorySynced", certificationStatus: "certifiable" },
  );
  assert.deepEqual(
    windowsOutputDurabilityDetails({ outputDurability: "fileSyncedDirectoryUnverified", certificationStatus: "notCertified" }, "win32"),
    { releaseProfile: "preview", outputDurability: "fileSyncedDirectoryUnverified", certificationStatus: "notCertified" },
  );
  assert.deepEqual(
    windowsOutputDurabilityDetails({ outputDurability: "directorySynced", certificationStatus: "certifiable" }, "linux"),
    {},
  );
});

test("planning infers a sole target, rejects ambiguity and binds the runtime catalog", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const catalog = core.loadBundledCatalog({ root: ROOT });
  const { manifest } = core.composeStack(catalog, {
    targets: [{ host: "codex", scope: "project" }],
    profile: { goals: ["test planning"], languages: [], frameworks: [], constraints: [] },
    skillIds: ["ai-agents-architect"],
  });
  const manifestPath = path.join(item.root, "manifest.json");
  const out = path.join(item.root, "plan.json");
  const argv = ["stack", "plan", "--manifest", manifestPath, "--target-root", item.root, "--out", out];
  fs.writeFileSync(manifestPath, core.canonicalJson(manifest));
  await execute(argv, item.dependencies);
  assert.equal(JSON.parse(fs.readFileSync(out)).payload.target.host, "codex");
  fs.unlinkSync(out);
  const before = fs.readdirSync(item.root).sort();
  manifest.targets.push({ host: "claude", scope: "project" });
  fs.writeFileSync(manifestPath, core.canonicalJson(manifest));
  await assert.rejects(execute(argv, item.dependencies), { code: "AAS_CLI_TARGET_REQUIRED" });
  await assert.rejects(execute([...argv, "--target", "codex:user"], item.dependencies), { code: "AAS_CLI_TARGET_NOT_IN_MANIFEST" });
  assert.deepEqual(fs.readdirSync(item.root).sort(), before);
  await assert.rejects(execute([...argv, "--target", "codex:project"], {
    resolveVerifiedRuntime: async () => ({ identity: item.runtime, sourceRoot: item.root }),
  }), { code: "AAS_PLAN_RUNTIME_CATALOG_MISMATCH" });
  assert.deepEqual(fs.readdirSync(item.root).sort(), before);
});

test("CLI stack lifecycle persists an explicit agent selection, plans it, applies it, and diagnoses it", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const manifestPath = path.join(item.root, "aas-stack.json");
  const selectionPath = path.join(item.root, "selection.json");
  fs.writeFileSync(selectionPath, `${core.canonicalJson({
    name: "cli-test",
    targets: [{ host: "codex", scope: "project" }],
    profile: {
      goals: ["build"],
      projectType: "agent application",
      languages: ["javascript"],
      frameworks: [],
      constraints: ["local-only"],
    },
    skillIds: ["ai-agents-architect"],
  })}\n`);
  const created = await execute(["stack", "create", "--selection", selectionPath, "--out", manifestPath]);
  assert.equal(created.status, "created");
  assert.equal(created.selectionSource, "agent");
  assert.deepEqual(created.selectedSkillIds, ["ai-agents-architect"]);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.schemaVersion, 2);
  assert.deepEqual(manifest.skills, [{ id: "ai-agents-architect" }]);
  assert.deepEqual(manifest.profile.goals, ["build"]);
  assert.equal(Object.hasOwn(manifest, "policy"), false);
  const planPath = path.join(item.root, "plan.json");
  const planned = await execute([
    "stack", "plan", "--manifest", manifestPath, "--target", "codex:project",
    "--target-root", item.root, "--out", planPath,
  ], item.dependencies);
  assert.equal(planned.status, "planned");
  const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
  assert.equal(plan.payload.operations[0].kind, "install");
  assert.deepEqual(plan.payload.overrides, []);
  assert.equal(fs.existsSync(path.join(item.root, ".agents")), false, "plan must not materialize the target layout");
  assert.equal(fs.existsSync(path.join(item.root, ".aas")), false, "plan must not create AAS state");
  const beforeDoctor = fs.readdirSync(item.root).sort();
  const pristineDoctor = await execute(["stack", "doctor", "--plan", planPath, "--target-root", item.root], item.dependencies);
  assert.equal(pristineDoctor.status, "healthy");
  assert.deepEqual(fs.readdirSync(item.root).sort(), beforeDoctor, "doctor must remain read-only on a fresh target");
  await assert.rejects(execute([
    "stack", "apply", "--plan", planPath, "--target-root", item.root,
    "--approve", plan.digest,
  ], item.dependencies), { code: "AAS_STACK_APPLY_EXPERIMENTAL_DISABLED" });
  await assert.rejects(execute([
    "stack", "recover", "--plan", planPath, "--target-root", item.root,
    "--id", "preview-recovery", "--action", "cleanup",
  ], item.dependencies), { code: "AAS_STACK_RECOVERY_EXPERIMENTAL_DISABLED" });
  assert.equal(fs.existsSync(path.join(item.root, ".agents")), false, "preview apply must be disabled without explicit opt-in");
  assert.equal(fs.existsSync(path.join(item.root, ".aas")), false, "preview apply guard must not create AAS state");
  await assert.rejects(execute([
    "stack", "apply", "--experimental-apply", "--plan", planPath, "--target-root", item.root,
    "--approve", `sha256-${"0".repeat(64)}`,
  ], item.dependencies), { code: "AAS_TRANSACTION_APPROVAL_MISMATCH" });
  assert.equal(fs.existsSync(path.join(item.root, ".agents")), false, "a rejected approval must not create target directories");
  const applied = await execute([
    "stack", "apply", "--experimental-apply", "--plan", planPath, "--target-root", item.root,
    "--approve", plan.digest,
  ], item.dependencies);
  assert.equal(applied.status, "applied");
  assert.equal(applied.releaseProfile, "preview");
  assert.equal(applied.certificationStatus, "experimental");
  assert.equal(fs.existsSync(path.join(item.root, ".agents", "skills", "ai-agents-architect", "SKILL.md")), true);
  const doctor = await execute(["stack", "doctor", "--plan", planPath, "--target-root", item.root], item.dependencies);
  assert.equal(doctor.status, "healthy");
  const again = await execute([
    "stack", "apply", "--experimental-apply", "--plan", planPath, "--target-root", item.root,
    "--approve", plan.digest,
  ], item.dependencies);
  assert.equal(again.status, "alreadyApplied");
});

test("CLI stack audit verifies a bound manifest, selection evidence, and immutable plan without writes", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const catalog = core.loadBundledCatalog({ root: ROOT });
  const selectionPath = path.join(item.root, "selection.json");
  const manifestPath = path.join(item.root, "aas-stack.json");
  const evidencePath = path.join(item.root, "aas-selection-evidence.json");
  const planPath = path.join(item.root, "plan.json");
  fs.writeFileSync(selectionPath, `${core.canonicalJson({
    name: "audited-stack",
    targets: [{ host: "codex", scope: "project" }],
    profile: { goals: ["audit agent artifacts"], languages: ["javascript"], frameworks: [], constraints: ["local-only"] },
    skillIds: ["ai-agents-architect"],
  })}\n`);
  await execute(["stack", "create", "--selection", selectionPath, "--out", manifestPath]);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  fs.writeFileSync(evidencePath, `${core.canonicalJson(selectionEvidenceFor(catalog, manifest))}\n`);
  await execute([
    "stack", "plan", "--manifest", manifestPath, "--target", "codex:project",
    "--target-root", item.root, "--out", planPath,
  ], item.dependencies);
  const before = fs.readdirSync(item.root).sort();

  const result = await execute([
    "stack", "audit", "--manifest", manifestPath, "--evidence", evidencePath, "--plan", planPath,
  ]);

  assert.equal(result.status, "consistent");
  assert.deepEqual(result.reasonCodes, []);
  assert.equal(result.manifestDigest, core.stack.validateManifest(manifest).manifestDigest);
  assert.equal(result.evidenceDigest, JSON.parse(fs.readFileSync(evidencePath, "utf8")).digest);
  assert.equal(result.planDigest, JSON.parse(fs.readFileSync(planPath, "utf8")).digest);
  assert.deepEqual(fs.readdirSync(item.root).sort(), before, "audit must not write files");
});

test("CLI audit preserves evidence order, compares plan membership and binds the profile", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const catalog = core.loadBundledCatalog({ root: ROOT });
  const { manifest } = core.composeStack(catalog, {
    profile: { goals: ["review"], languages: [], frameworks: [], constraints: [] },
    targets: [{ host: "codex", scope: "project" }],
    skillIds: ["python-pro", "ai-agents-architect"],
  });
  const manifestPath = path.join(item.root, "stack.json");
  const planPath = path.join(item.root, "plan.json");
  const evidencePath = path.join(item.root, "evidence.json");
  fs.writeFileSync(manifestPath, core.canonicalJson(manifest));
  await execute(["stack", "plan", "--manifest", manifestPath, "--target", "codex:project",
    "--target-root", item.root, "--out", planPath], item.dependencies);
  const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
  const evidence = selectionEvidenceFor(catalog, manifest);
  assert.deepEqual(plan.payload.desiredSkills, [...evidence.payload.selectedSkillIds].reverse());
  const audit = async (sidecar, envelope) => {
    for (const [file, value] of [[evidencePath, sidecar], [planPath, envelope]]) {
      value.digest = core.sha256(core.canonicalJson(value.payload));
      fs.writeFileSync(file, core.canonicalJson(value));
    }
    let stdout = "";
    let stderr = "";
    const exit = await main(["stack", "audit", "--manifest", manifestPath, "--evidence", evidencePath, "--plan", planPath], {
      stdout: { write: (value) => { stdout += value; } },
      stderr: { write: (value) => { stderr += value; } },
    });
    return { exit, ...JSON.parse(stdout || stderr) };
  };
  const valid = await audit(evidence, plan);
  assert.equal(valid.exit, 0);
  assert.equal(valid.status, "consistent");
  const changed = structuredClone(plan);
  changed.payload.profile.goals = ["different goal"];
  const reversed = structuredClone(evidence);
  reversed.payload.selectedSkillIds.reverse();
  for (const { input, output } of reversed.payload.processTrace.calls) {
    input.skillIds?.reverse();
    output.selectedSkillIds.reverse();
  }
  const otherCatalog = structuredClone(evidence);
  otherCatalog.payload.catalog.version = "0.0.1";
  for (const [sidecar, envelope, code] of [
    [evidence, changed, "AAS_AUDIT_PROFILE_MISMATCH"],
    [reversed, plan, "AAS_AUDIT_SKILLS_MISMATCH"],
    [otherCatalog, plan, "AAS_AUDIT_CATALOG_MISMATCH"],
  ]) {
    const result = await audit(sidecar, envelope);
    assert.equal(result.exit, 0);
    assert.equal(result.status, "inconsistent");
    assert.deepEqual(result.reasonCodes, [code]);
  }
  const unknown = structuredClone(evidence);
  unknown.payload.processTrace.calls.push({
    sequence: 3, attempt: 1, tool: "get_skill",
    input: { id: "unknown-fixture-skill", includeContent: false },
    output: { ok: true, openedSkillId: "unknown-fixture-skill" }, canonicalInputBytes: 40, canonicalOutputBytes: 40,
  });
  const invalid = await audit(unknown, plan);
  assert.equal(invalid.exit, 3);
  assert.equal(invalid.code, "AAS_SELECTION_EVIDENCE_INVALID");
});

test("CLI stack audit reports a valid plan bound to another manifest with stable reason codes", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const catalog = core.loadBundledCatalog({ root: ROOT });
  const composed = core.composeStack(catalog, {
    name: "audited-stack",
    targets: [{ host: "codex", scope: "project" }],
    profile: { goals: ["audit agent artifacts"], languages: [], frameworks: [], constraints: [] },
    skillIds: ["ai-agents-architect"],
  });
  const manifestPath = path.join(item.root, "aas-stack.json");
  const evidencePath = path.join(item.root, "aas-selection-evidence.json");
  const planPath = path.join(item.root, "plan.json");
  fs.writeFileSync(manifestPath, `${core.canonicalJson(composed.manifest)}\n`);
  fs.writeFileSync(evidencePath, `${core.canonicalJson(selectionEvidenceFor(catalog, composed.manifest))}\n`);
  await execute([
    "stack", "plan", "--manifest", manifestPath, "--target", "codex:project",
    "--target-root", item.root, "--out", planPath,
  ], item.dependencies);
  const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
  plan.payload.manifestDigest = `sha256-${"f".repeat(64)}`;
  plan.digest = core.sha256(core.canonicalJson(plan.payload));
  fs.writeFileSync(planPath, `${core.canonicalJson(plan)}\n`);

  const result = await execute([
    "stack", "audit", "--manifest", manifestPath, "--evidence", evidencePath, "--plan", planPath,
  ]);

  assert.equal(result.status, "inconsistent");
  assert.deepEqual(result.reasonCodes, ["AAS_AUDIT_PLAN_MANIFEST_MISMATCH"]);
  assert.deepEqual(result.checks, {
    evidenceManifest: "match",
    planManifest: "mismatch",
    catalog: "match",
    target: "match",
    profile: "match",
    skills: "match",
  });
});

test("catalog status requires a full cache identity for integrity checks", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const command = ["catalog", "status"];
  const bundled = await execute(command);
  assert.equal(bundled.status, "complete");
  assert.equal(Object.hasOwn(bundled, "cached"), false);
  const sri = ["--integrity", item.runtime.integrity];
  await assert.rejects(execute([...command, ...sri]), {
    code: "AAS_CLI_OPTION_REQUIRED", details: { option: "cache-root" },
  });
  const cache = ["--cache-root", item.root, "--version", bundled.bundled.version, "--digest", bundled.bundled.digest];
  for (const args of [cache, [...cache, ...sri]]) {
    assert.equal((await execute([...command, ...args])).cached.status, "missing");
  }
});

test("CLI exits stably on missing approval and never prints a stack trace", async () => {
  let stdout = "";
  let stderr = "";
  const code = await main(["stack", "apply"], {
    stdout: { write: (value) => { stdout += value; } },
    stderr: { write: (value) => { stderr += value; } },
  });
  assert.equal(code, 2);
  assert.equal(stdout, "");
  const error = JSON.parse(stderr);
  assert.equal(error.code, "AAS_CLI_OPTION_REQUIRED");
  assert.equal(error.schemaVersion, 1);
  assert.equal(error.status, "error");
  assert.equal(error.protocolVersion, core.protocolVersion);
  assert.doesNotMatch(stderr, /\bat\s+\S+\.js:/);
});

test("CLI normalizes native file errors without throwing or exposing paths", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const leaf = path.join(item.root, "private-leaf");
  fs.writeFileSync(leaf, "unchanged fixture");
  for (const [manifestPath, expectedCode, expectedExit, expectedCategory] of [
    [path.join(item.root, "private-missing.json"), "AAS_CLI_PATH_NOT_FOUND", 5, "filesystem"],
    [path.join(leaf, "child.json"), "AAS_CLI_EXPECTED_DIRECTORY", 5, "filesystem"],
    [item.root, "AAS_CLI_JSON_FILE_UNSAFE", 2, "invalidInput"],
  ]) {
    let stdout = "";
    let stderr = "";
    const code = await main(["stack", "validate", "--manifest", manifestPath], {
      stdout: { write: (value) => { stdout += value; } },
      stderr: { write: (value) => { stderr += value; } },
    });
    assert.equal(code, expectedExit);
    assert.equal(stdout, "");
    const result = JSON.parse(stderr);
    assert.equal(result.code, expectedCode);
    assert.equal(result.category, expectedCategory);
    assert.deepEqual(result.details, {});
    assert.equal(stderr.includes(item.root), false);
    assert.doesNotMatch(stderr, /AAS_CLI_ERROR_SCHEMA_INVALID|ENOENT|EISDIR|\bat\s+\S+\.js:/);
    assert.deepEqual(fs.readdirSync(item.root), ["private-leaf"]);
    assert.equal(fs.readFileSync(leaf, "utf8"), "unchanged fixture");
  }
});

test("CLI JSON reads reject a file replaced between inspection and open", (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const input = path.join(item.root, "input.json");
  const replacement = path.join(item.root, "replacement.json");
  fs.writeFileSync(input, '{"value":"original"}\n');
  fs.writeFileSync(replacement, '{"value":"replacement"}\n');
  const originalLstatSync = fs.lstatSync;
  context.after(() => { fs.lstatSync = originalLstatSync; });
  let replaced = false;
  fs.lstatSync = function lstatAndReplace(candidate, ...args) {
    const stat = originalLstatSync(candidate, ...args);
    if (candidate === input && !replaced) {
      replaced = true;
      fs.renameSync(input, path.join(item.root, "inspected.json"));
      fs.renameSync(replacement, input);
    }
    return stat;
  };

  assert.throws(() => readJsonFile(input), { code: "AAS_CLI_JSON_FILE_UNSAFE" });
});

test("CLI JSON reads do not block when the inspected file becomes a FIFO", (context) => {
  if (process.platform === "win32") {
    context.skip("POSIX FIFO behavior");
    return;
  }
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const input = path.join(item.root, "input.json");
  const modulePath = path.join(ROOT, "tools/lib/aas-v1/cli/main.js");
  const probe = `
    const fs = require("node:fs");
    const { spawnSync } = require("node:child_process");
    const [input, modulePath] = process.argv.slice(1);
    const { readJsonFile } = require(modulePath);
    fs.writeFileSync(input, "{}\\n");
    const originalLstatSync = fs.lstatSync;
    let replaced = false;
    fs.lstatSync = function lstatAndReplace(candidate, ...args) {
      const stat = originalLstatSync(candidate, ...args);
      if (candidate === input && !replaced) {
        replaced = true;
        fs.renameSync(input, input + ".original");
        const result = spawnSync("mkfifo", [input], { encoding: "utf8" });
        if (result.status !== 0) throw new Error(result.stderr || "mkfifo failed");
      }
      return stat;
    };
    try {
      readJsonFile(input);
      process.exitCode = 2;
    } catch (error) {
      if (error.code !== "AAS_CLI_JSON_FILE_UNSAFE") {
        console.error(error);
        process.exitCode = 3;
      }
    }
  `;

  const result = spawnSync(process.execPath, ["-e", probe, input, modulePath], {
    encoding: "utf8",
    timeout: 2_000,
  });
  assert.notEqual(result.error?.code, "ETIMEDOUT", "opening the raced FIFO must not block");
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("CLI JSON reads enforce the byte limit when a file grows after inspection", (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const input = path.join(item.root, "input.json");
  fs.writeFileSync(input, "{}\n");
  const originalLstatSync = fs.lstatSync;
  context.after(() => { fs.lstatSync = originalLstatSync; });
  let grown = false;
  fs.lstatSync = function lstatAndGrow(candidate, ...args) {
    const stat = originalLstatSync(candidate, ...args);
    if (candidate === input && !grown) {
      grown = true;
      fs.writeFileSync(input, `${JSON.stringify({ padding: "x".repeat(4096) })}\n`);
    }
    return stat;
  };

  assert.throws(() => readJsonFile(input, 64), { code: "AAS_CLI_JSON_FILE_UNSAFE" });
});

test("stack validate distinguishes structure from pinned catalog membership on import", async (context) => {
  const { root } = fixture();
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const { manifest } = core.composeStack(core.loadBundledCatalog({ root: ROOT }), {
    profile: { goals: ["Audit keyboard navigation in a React checkout"] },
    skillIds: ["accessibility-compliance-accessibility-audit"],
  });
  const file = path.join(root, "stack.json");
  const argv = ["stack", "validate", "--manifest", file];
  async function validate(input, expectedExit, ...flags) {
    const bytes = core.canonicalJson(input);
    fs.writeFileSync(file, bytes);
    let stdout = "";
    let stderr = "";
    const exit = await main([...argv, ...flags], {
      stdout: { write: (value) => { stdout += value; } },
      stderr: { write: (value) => { stderr += value; } },
    });
    assert.equal(exit, expectedExit, stderr);
    assert.equal(exit ? stdout : stderr, "");
    assert.equal(fs.readFileSync(file, "utf8"), bytes);
    assert.deepEqual(fs.readdirSync(root), ["stack.json"]);
    return JSON.parse(stdout || stderr);
  }

  const structural = await validate(manifest, 0);
  assert.equal(structural.status, "valid");
  assert.equal(structural.validationScope, "structure");
  assert.equal(structural.catalogChecked, false);
  const checked = await validate(manifest, 0, "--catalog");
  assert.equal(checked.status, "valid");
  assert.equal(checked.validationScope, "catalog");
  assert.equal(checked.catalogChecked, true);
  assert.equal(checked.manifestDigest, structural.manifestDigest);
  assert.deepEqual(checked.manifest, manifest);

  const missing = { id: "nonexistent-keyboard-checkout-audit-20261222" };
  for (const skills of [[missing], [...manifest.skills, missing]]) {
    const imported = { ...manifest, skills };
    assert.equal((await validate(imported, 0)).catalogChecked, false);
    assert.equal((await validate(imported, 2, "--catalog")).code, "AAS_SKILL_NOT_FOUND");
  }
  for (const pin of [{ package: "other-package" }, { version: "0.0.1" }]) {
    const imported = { ...manifest, catalog: { ...manifest.catalog, ...pin } };
    assert.equal((await validate(imported, 0)).catalogChecked, false);
    assert.equal((await validate(imported, 3, "--catalog")).code, "AAS_STACK_CATALOG_MISMATCH");
  }
  const unavailable = { ...manifest, catalog: { ...manifest.catalog, integrity: "sha256-" + "0".repeat(64) } };
  assert.equal((await validate(unavailable, 0)).catalogChecked, false);
  assert.equal((await validate(unavailable, 3, "--catalog", "--cache-root", path.join(root, "empty"))).code,
    "AAS_CACHE_CATALOG_NOT_VERIFIED");
  const legacyId = { ...manifest, skills: [{ id: "legacy/id" }] };
  assert.equal((await validate(legacyId, 0)).catalogChecked, false);
  assert.equal((await validate(legacyId, 2, "--catalog")).code, "AAS_INPUT_SKILL_ID_INVALID");
  const malformed = { ...unavailable, skills: [{ id: "bad id" }] };
  for (const flags of [[], ["--catalog"]]) {
    assert.equal((await validate(malformed, 2, ...flags)).code, "AAS_STACK_MANIFEST_INVALID");
  }
});

test("strict stack commands reject unknown IDs before runtime lookup or writing artifacts", async (context) => {
  const { root } = fixture();
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const catalog = core.loadBundledCatalog({ root: ROOT });
  const selection = { profile: { goals: ["check IDs"] }, skillIds: ["python-pro"] };
  const { manifest } = core.composeStack(catalog, selection);
  const input = path.join(root, "input.json");
  const out = path.join(root, "output.json");
  const invalid = "unknown-skill-cli-fixture";
  manifest.skills.push({ id: invalid });
  selection.skillIds.push(invalid);
  const plan = ["stack", "plan", "--manifest", input, "--target-root", root, "--out", out];
  fs.writeFileSync(input, core.canonicalJson(manifest));
  await assert.rejects(execute(plan, {
    resolveVerifiedRuntime: async () => assert.fail("runtime queried before catalog validation"),
  }), { code: "AAS_SKILL_NOT_FOUND", category: "invalidInput" });
  for (const args of [
    plan,
    ["stack", "validate", "--manifest", input, "--catalog"],
    ["stack", "install-preview", "--manifest", input, "--destination", root],
    ["stack", "audit", "--manifest", input, "--evidence", out, "--plan", out],
    ["stack", "create", "--selection", input, "--out", out],
  ]) {
    fs.writeFileSync(input, core.canonicalJson(args[1] === "create" ? selection : manifest));
    let stderr = "";
    const exit = await main(args, {
      stdout: { write: () => assert.fail("invalid input must not produce a successful result") },
      stderr: { write: (value) => { stderr += value; } },
    });
    assert.equal(exit, 2, args[1]);
    assert.equal(JSON.parse(stderr).code, "AAS_SKILL_NOT_FOUND", args[1]);
    assert.deepEqual(fs.readdirSync(root), ["input.json"]);
  }
});

test("stack validate documents the default and requires explicit catalog options", async () => {
  const help = await execute(["stack", "validate", "--help"]);
  assert.ok(help.commands.some(line => line.includes("stack validate") && line.includes("structure only")
    && line.includes("--catalog") && line.includes("--cache-root")));
  const argv = ["stack", "validate"];
  await assert.rejects(execute([...argv, "--cache-root", ROOT]), { code: "AAS_CLI_OPTION_REQUIRED", details: { option: "catalog" } });
  await assert.rejects(execute([...argv, "--catalog", "--catalog"]), { code: "AAS_CLI_OPTION_DUPLICATE" });
  await assert.rejects(execute(["stack", "plan", "--catalog"]), { code: "AAS_CLI_OPTION_UNKNOWN" });
});

test("CLI reports an invalid stack manifest as invalid input", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const manifestPath = path.join(item.root, "invalid-stack.json");
  fs.writeFileSync(manifestPath, "{}\n");
  let stdout = "";
  let stderr = "";
  const code = await main(["stack", "validate", "--manifest", manifestPath], {
    stdout: { write: (value) => { stdout += value; } },
    stderr: { write: (value) => { stderr += value; } },
  });
  assert.equal(code, 2);
  assert.equal(stdout, "");
  const error = JSON.parse(stderr);
  assert.equal(error.status, "error");
  assert.equal(error.code, "AAS_STACK_MANIFEST_INVALID");
  assert.equal(error.category, "invalidInput");
  assert.ok(error.details.issues.length > 0);
});

test("CLI success is emitted through the versioned result envelope", async () => {
  let stdout = "";
  const code = await main(["help"], {
    stdout: { write: (value) => { stdout += value; } },
    stderr: { write() { throw new Error("unexpected stderr"); } },
  });
  assert.equal(code, 0);
  const result = JSON.parse(stdout);
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.protocolVersion, core.protocolVersion);
  assert.equal(result.status, "help");
  assert.deepEqual(result.reasonCodes, []);
  assert.deepEqual(result.unknown, []);
});

test("CLI rejects unknown flags and extra positional arguments fail-closed", async () => {
  await assert.rejects(
    execute(["stack", "validate", "extra", "--manifest", "/tmp/unused", "--source-root", "/tmp", "--runtime-identity", "/tmp/fake"]),
    { code: "AAS_CLI_COMMAND_UNKNOWN" },
  );
  await assert.rejects(
    execute(["stack", "validate", "--manifest", "/tmp/unused", "--source-root", "/tmp"]),
    { code: "AAS_CLI_OPTION_UNKNOWN" },
  );
});

test("CLI stack create reads the agent's explicit selection and persists it atomically", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const selection = {
    name: "qa-stack",
    targets: [{ host: "codex", scope: "project" }],
    profile: {
      goals: ["unit-testing"],
      languages: ["javascript"],
      frameworks: [],
      constraints: [],
    },
    skillIds: ["playwright-skill"],
  };
  const selectionPath = path.join(item.root, "selection.json");
  const manifestPath = path.join(item.root, "selected-stack.json");
  fs.writeFileSync(selectionPath, `${core.canonicalJson(selection)}\n`);
  const result = await execute(["stack", "create", "--selection", selectionPath, "--out", manifestPath]);
  assert.equal(result.status, "created");
  assert.deepEqual(result.selectedSkillIds, selection.skillIds);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.deepEqual(manifest.skills, [{ id: "playwright-skill" }]);
  await assert.rejects(
    execute(["stack", "create", "--selection", selectionPath, "--out", manifestPath]),
    { code: "AAS_CLI_OUTPUT_EXISTS" },
  );
});

test("CLI publishes stack and selection evidence together as a durable artifact directory", (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const artifactDirectory = path.join(item.root, "audit-artifact");
  const manifest = {
    schemaVersion: 2,
    profile: { goals: ["first", "second"] },
    skills: [{ id: "playwright-skill" }, { id: "ai-agents-architect" }],
  };
  const evidence = { schemaVersion: 1, manifestDigest: `sha256-${"1".repeat(64)}` };

  const written = writeNewStackArtifactDirectory(artifactDirectory, { manifest, evidence });

  assert.deepEqual(written, { outputDurability: "directorySynced", certificationStatus: "certifiable" });
  assert.equal(fs.statSync(artifactDirectory).mode & 0o777, 0o700);
  const manifestPath = path.join(artifactDirectory, "aas-stack.json");
  const evidencePath = path.join(artifactDirectory, "aas-selection-evidence.json");
  assert.equal(fs.statSync(manifestPath).mode & 0o777, 0o600);
  assert.equal(fs.statSync(evidencePath).mode & 0o777, 0o600);
  assert.equal(fs.readFileSync(manifestPath, "utf8"), `${core.canonicalJson(manifest)}\n`);
  assert.equal(fs.readFileSync(evidencePath, "utf8"), `${core.canonicalJson(evidence)}\n`);
  assert.deepEqual(JSON.parse(fs.readFileSync(manifestPath, "utf8")).skills, manifest.skills);
  assert.deepEqual(JSON.parse(fs.readFileSync(manifestPath, "utf8")).profile.goals, manifest.profile.goals);
});

test("CLI artifact directory publication refuses overwrite without changing existing state", (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const artifactDirectory = path.join(item.root, "audit-artifact");
  fs.mkdirSync(artifactDirectory);
  fs.writeFileSync(path.join(artifactDirectory, "keep.txt"), "unchanged\n");

  assert.throws(
    () => writeNewStackArtifactDirectory(artifactDirectory, {
      manifest: { schemaVersion: 2 },
      evidence: { schemaVersion: 1 },
    }),
    { code: "AAS_CLI_OUTPUT_EXISTS" },
  );
  assert.deepEqual(fs.readdirSync(artifactDirectory), ["keep.txt"]);
  assert.equal(fs.readFileSync(path.join(artifactDirectory, "keep.txt"), "utf8"), "unchanged\n");
});

test("CLI artifact directory rechecks the destination immediately before publication", (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const artifactDirectory = path.join(item.root, "audit-artifact");
  let destinationChecks = 0;
  const racingFilesystem = new Proxy(fs, {
    get(target, property) {
      if (property === "lstatSync") {
        return (candidate) => {
          if (candidate === artifactDirectory) {
            destinationChecks += 1;
            if (destinationChecks === 2) target.mkdirSync(artifactDirectory);
          }
          return target.lstatSync(candidate);
        };
      }
      return Reflect.get(target, property);
    },
  });

  assert.throws(
    () => writeNewStackArtifactDirectory(artifactDirectory, {
      manifest: { schemaVersion: 2 },
      evidence: { schemaVersion: 1 },
    }, { filesystem: racingFilesystem }),
    { code: "AAS_CLI_OUTPUT_EXISTS" },
  );
  assert.equal(destinationChecks, 2);
  assert.deepEqual(fs.readdirSync(artifactDirectory), []);
  assert.deepEqual(fs.readdirSync(item.root), ["audit-artifact"]);
});

test("CLI artifact directory rolls back staging when the second durable file write fails", (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const artifactDirectory = path.join(item.root, "audit-artifact");
  let fileSyncs = 0;
  const faultingFilesystem = new Proxy(fs, {
    get(target, property) {
      if (property === "fsyncSync") {
        return (descriptor) => {
          fileSyncs += 1;
          if (fileSyncs === 2) throw Object.assign(new Error("fault after second file write"), { code: "EIO" });
          return target.fsyncSync(descriptor);
        };
      }
      return Reflect.get(target, property);
    },
  });

  assert.throws(
    () => writeNewStackArtifactDirectory(artifactDirectory, {
      manifest: { schemaVersion: 2 },
      evidence: { schemaVersion: 1 },
    }, { filesystem: faultingFilesystem }),
    /fault after second file write/,
  );
  assert.equal(fs.existsSync(artifactDirectory), false);
  assert.deepEqual(fs.readdirSync(item.root), []);
});

test("CLI artifact directory removes the complete pair when final directory sync fails", (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const artifactDirectory = path.join(item.root, "audit-artifact");
  let directorySyncs = 0;

  assert.throws(
    () => writeNewStackArtifactDirectory(artifactDirectory, {
      manifest: { schemaVersion: 2 },
      evidence: { schemaVersion: 1 },
    }, {
      syncDirectory(directory) {
        directorySyncs += 1;
        if (directorySyncs === 2) throw Object.assign(new Error(`fault syncing ${path.basename(directory)}`), { code: "EIO" });
      },
    }),
    /fault syncing/,
  );
  assert.equal(fs.existsSync(artifactDirectory), false);
  assert.deepEqual(fs.readdirSync(item.root), []);
});

test("CLI audit create preserves the agent selection and publishes the validated sidecar", async (context) => {
  const item = fixture();
  const originalValidator = core.validateSelectionEvidence;
  context.after(() => {
    if (originalValidator === undefined) delete core.validateSelectionEvidence;
    else core.validateSelectionEvidence = originalValidator;
    fs.rmSync(item.root, { recursive: true, force: true });
  });
  const selection = {
    name: "audited-stack",
    targets: [{ host: "claude", scope: "project" }, { host: "codex", scope: "project" }],
    profile: {
      goals: ["second", "first"],
      languages: ["typescript", "javascript"],
      frameworks: ["vite", "react"],
      constraints: ["local-only", "read-only"],
    },
    skillIds: ["playwright-skill", "ai-agents-architect"],
  };
  const evidence = { schemaVersion: 1, trace: { source: "mcp-session" } };
  const evidenceDigest = `sha256-${"2".repeat(64)}`;
  core.validateSelectionEvidence = (received, { manifest }) => {
    assert.deepEqual(received, evidence);
    assert.deepEqual(manifest.skills.map(({ id }) => id), selection.skillIds);
    return { ok: true, status: "valid", evidenceDigest };
  };
  const selectionPath = path.join(item.root, "selection.json");
  const evidencePath = path.join(item.root, "evidence.json");
  const artifactDirectory = path.join(item.root, "audit-artifact");
  fs.writeFileSync(selectionPath, `${core.canonicalJson(selection)}\n`);
  fs.writeFileSync(evidencePath, `${core.canonicalJson(evidence)}\n`);

  const result = await execute([
    "stack", "create", "--selection", selectionPath, "--evidence", evidencePath,
    "--artifact-dir", artifactDirectory, "--require-evidence",
  ]);

  assert.equal(result.evidenceDigest, evidenceDigest);
  assert.equal(result.artifactDirectory, artifactDirectory);
  assert.equal(result.path, path.join(artifactDirectory, "aas-stack.json"));
  assert.equal(result.evidencePath, path.join(artifactDirectory, "aas-selection-evidence.json"));
  assert.deepEqual(result.selectedSkillIds, selection.skillIds);
  const persistedManifest = JSON.parse(fs.readFileSync(result.path, "utf8"));
  assert.deepEqual(persistedManifest.targets, selection.targets);
  assert.deepEqual(persistedManifest.profile, selection.profile);
  assert.deepEqual(persistedManifest.skills.map(({ id }) => id), selection.skillIds);
  assert.deepEqual(JSON.parse(fs.readFileSync(result.evidencePath, "utf8")), evidence);
});

test("CLI audit create leaves no artifact when evidence validation fails", async (context) => {
  const item = fixture();
  const originalValidator = core.validateSelectionEvidence;
  context.after(() => {
    if (originalValidator === undefined) delete core.validateSelectionEvidence;
    else core.validateSelectionEvidence = originalValidator;
    fs.rmSync(item.root, { recursive: true, force: true });
  });
  core.validateSelectionEvidence = () => ({
    ok: false,
    status: "invalid",
    code: "AAS_SELECTION_EVIDENCE_MANIFEST_MISMATCH",
    category: "integrity",
    details: { field: "manifestDigest" },
  });
  const selectionPath = path.join(item.root, "selection.json");
  const evidencePath = path.join(item.root, "evidence.json");
  const artifactDirectory = path.join(item.root, "audit-artifact");
  fs.writeFileSync(selectionPath, `${core.canonicalJson({
    profile: { goals: ["audit"], languages: [], frameworks: [], constraints: [] },
    skillIds: ["playwright-skill"],
  })}\n`);
  fs.writeFileSync(evidencePath, "{}\n");

  await assert.rejects(execute([
    "stack", "create", "--selection", selectionPath, "--evidence", evidencePath,
    "--artifact-dir", artifactDirectory, "--require-evidence",
  ]), { code: "AAS_SELECTION_EVIDENCE_MANIFEST_MISMATCH" });
  assert.equal(fs.existsSync(artifactDirectory), false);
});

test("CLI require-evidence fails closed before writing when the sidecar is absent", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const selectionPath = path.join(item.root, "selection.json");
  const artifactDirectory = path.join(item.root, "audit-artifact");
  fs.writeFileSync(selectionPath, `${core.canonicalJson({
    profile: { goals: ["audit"], languages: [], frameworks: [], constraints: [] },
    skillIds: ["playwright-skill"],
  })}\n`);

  await assert.rejects(execute([
    "stack", "create", "--selection", selectionPath,
    "--artifact-dir", artifactDirectory, "--require-evidence",
  ]), { code: "AAS_CLI_EVIDENCE_REQUIRED" });
  assert.equal(fs.existsSync(artifactDirectory), false);
});

test("production CLI approves a local runtime offline and resolves and re-verifies its cache", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const cacheRoot = path.join(item.root, "cache");
  const targetRoot = path.join(item.root, "project");
  fs.mkdirSync(targetRoot, { mode: 0o700 });
  const sourceRoot = path.join(item.root, "checkout");
  const packageJson = {
    name: PACKAGE_NAME,
    version: item.runtime.version,
    bin: { "aas-mcp": "tools/bin/aas-mcp.js" },
    bundledDependencies: ["ajv", "sanitize-filename", "yaml"],
  };
  const entries = [
    ["package/package.json", `${JSON.stringify(packageJson)}\n`],
    ["package/tools/bin/aas-mcp.js", "#!/usr/bin/env node\n"],
    ["package/tools/lib/aas-v1/index.js", "module.exports = {};\n"],
    ["package/data/plugin-compatibility.json", '{"skills":[]}\n'],
    ["package/node_modules/ajv/package.json", '{"name":"ajv","version":"8.20.0"}\n'],
    ["package/node_modules/sanitize-filename/package.json", '{"name":"sanitize-filename","version":"1.6.4"}\n'],
    ["package/node_modules/yaml/package.json", '{"name":"yaml","version":"2.9.0"}\n'],
    ["package/skills_index.json", `${JSON.stringify([{ id: "ai-agents-architect", path: "skills/ai-agents-architect" }])}\n`],
    ["package/skills/ai-agents-architect/SKILL.md", fs.readFileSync(path.join(ROOT, "skills/ai-agents-architect/SKILL.md"))],
  ].map(([entryPath, bytes]) => ({ path: entryPath, bytes: Buffer.from(bytes) }));
  const offlineManifest = "data/aas-v1/catalog-manifest.v1.json";
  const offline = JSON.parse(fs.readFileSync(path.join(ROOT, offlineManifest)));
  for (const file of [offlineManifest, ...offline.assets.map(asset => asset.path)]) {
    const entry = { path: `package/${file}`, bytes: fs.readFileSync(path.join(ROOT, file)) };
    const existing = entries.findIndex(candidate => candidate.path === entry.path);
    if (existing === -1) entries.push(entry); else entries[existing] = entry;
  }
  for (const entry of entries) {
    const file = path.join(sourceRoot, entry.path.slice("package/".length));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, entry.bytes);
  }
  const blocker = path.join(item.root, "block-network.cjs");
  fs.writeFileSync(blocker, 'require("node:net").Socket.prototype.connect = global.fetch = () => { throw new Error("network disabled by test"); };\n');
  const cli = (args) => spawnSync(process.execPath, ["--require", blocker, path.join(ROOT, "tools/bin/aas.js"), ...args], {
    cwd: targetRoot, encoding: "utf8", timeout: 60000,
  });
  const config = path.join(targetRoot, ".mcp.json");
  const backups = path.join(item.root, "backups");
  const originalConfig = '{"mcpServers":{}}\n';
  fs.writeFileSync(config, originalConfig, { mode: 0o600 });
  const configure = ["mcp", "configure", "--host", "claude", "--scope", "project", "--config", config,
    "--cache-root", cacheRoot, "--backup-dir", backups];
  const relative = cli([...configure, "--source-root", "checkout"]);
  assert.notEqual(relative.status, 0);
  assert.equal(JSON.parse(relative.stderr).code, "AAS_CLI_ABSOLUTE_PATH_REQUIRED");
  configure.push("--source-root", sourceRoot);
  const previewResult = cli(configure);
  assert.equal(previewResult.status, 0, previewResult.stderr);
  const preview = JSON.parse(previewResult.stdout);
  assert.equal(preview.status, "approvalRequired");
  assert.equal(fs.existsSync(cacheRoot), false);
  assert.equal(fs.existsSync(backups), false);
  const entrypoint = path.join(sourceRoot, "tools/bin/aas-mcp.js");
  const originalEntrypoint = fs.readFileSync(entrypoint);
  fs.appendFileSync(entrypoint, "// changed since preview\n");
  const stale = cli([...configure, "--approve", preview.approvalDigest]);
  assert.notEqual(stale.status, 0);
  assert.equal(JSON.parse(stale.stderr).code, "AAS_ADAPTER_APPROVAL_MISMATCH");
  assert.equal(fs.readFileSync(config, "utf8"), originalConfig);
  assert.equal(fs.existsSync(cacheRoot), false);
  assert.equal(fs.existsSync(backups), false);
  fs.writeFileSync(entrypoint, originalEntrypoint);
  const approved = cli([...configure, "--approve", preview.approvalDigest]);
  assert.equal(approved.status, 0, approved.stderr);
  const configured = JSON.parse(approved.stdout);
  assert.equal(configured.status, "configured");
  assert.equal(configured.runtimeCacheStatus, "promoted");
  assert.equal(configured.config.backupCreated, true);
  assert.deepEqual(configured.runtime, preview.runtime);
  const { integrity, closureDigest, version } = configured.runtime;
  const promoted = await core.cache.runtimeStatus({ cacheRoot, packageVersion: version, integrity, closureDigest });
  assert.equal(promoted.status, "verified");
  assert.equal(promoted.identity.provenance.source, "local-checkout");
  assert.equal(JSON.parse(fs.readFileSync(config)).mcpServers.aas.args[0],
    core.cache.runtimeMcpPath({ cacheRoot, packageVersion: version, integrity }));

  const manifestPath = path.join(item.root, "production-stack.json");
  const initialized = cli(["stack", "init", "--goal", "build", "--out", manifestPath]);
  assert.equal(initialized.status, 0, initialized.stderr);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  manifest.skills = [{ id: "ai-agents-architect" }];
  fs.writeFileSync(manifestPath, `${core.canonicalJson(manifest)}\n`);

  const planPath = path.join(item.root, "production-plan.json");
  const validated = cli(["stack", "validate", "--manifest", manifestPath]);
  assert.equal(validated.status, 0, validated.stderr);
  const planned = cli([
    "stack", "plan",
    "--manifest", manifestPath, "--target", "codex:project", "--target-root", targetRoot,
    "--cache-root", cacheRoot,
    "--out", planPath,
  ]);
  assert.equal(planned.status, 0, planned.stderr);
  const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
  assert.equal(plan.payload.runtime.version, manifest.catalog.version);
  assert.equal(plan.payload.runtime.closureDigest, promoted.runtimeIdentity.closureDigest);
  assert.equal(fs.existsSync(path.join(targetRoot, ".aas")), false);

  const mismatchedPlanPath = path.join(item.root, "mismatched-plan.json");
  const mismatched = spawnSync(process.execPath, [
    path.join(ROOT, "tools/bin/aas.js"), "stack", "plan",
    "--manifest", manifestPath, "--target", "codex:project", "--target-root", targetRoot,
    "--cache-root", cacheRoot, "--runtime-version", "99.0.0", "--runtime-integrity", integrity,
    "--out", mismatchedPlanPath,
  ], { cwd: targetRoot, encoding: "utf8" });
  assert.equal(mismatched.status, 3, mismatched.stderr);
  assert.equal(JSON.parse(mismatched.stderr).code, "AAS_PLAN_RUNTIME_CATALOG_MISMATCH");
  assert.equal(fs.existsSync(mismatchedPlanPath), false);

  fs.writeFileSync(path.join(promoted.targetPath, "package", "skills", "ai-agents-architect", "SKILL.md"), "tampered\n");
  const rejected = spawnSync(process.execPath, [
    path.join(ROOT, "tools/bin/aas.js"), "stack", "doctor", "--plan", planPath,
    "--target-root", targetRoot, "--cache-root", cacheRoot,
  ], { cwd: targetRoot, encoding: "utf8" });
  assert.equal(rejected.status, 3, rejected.stderr);
  assert.equal(JSON.parse(rejected.stderr).code, "AAS_RUNTIME_NOT_VERIFIED");
  assert.equal(fs.existsSync(path.join(targetRoot, ".aas")), false);
});

test("installation handoff preserves the agent selection and only prepares a quoted dry run", async (context) => {
  const item = fixture();
  context.after(() => fs.rmSync(item.root, { recursive: true, force: true }));
  const catalog = core.loadBundledCatalog({ root: ROOT });
  const { manifest } = core.composeStack(catalog, {
    targets: [{ host: "codex", scope: "project" }],
    profile: { goals: ["agent decision"], languages: [], frameworks: [], constraints: [] },
    skillIds: ["debugging-strategies", "ai-agents-architect"],
  });
  const file = path.join(item.root, "manifest.json");
  fs.writeFileSync(file, core.canonicalJson(manifest));
  const destination = path.join(item.root, "Nicco's $(touch unexpected) `oops`");
  const argv = ["stack", "install-preview", "--manifest", file, "--destination", destination];
  const result = await execute(argv);
  assert.equal(result.selectionSource, "agent");
  assert.deepEqual(result.selectedSkillIds, manifest.skills.map((skill) => skill.id));
  assert.equal(result.executes, false);
  assert.equal(result.appliesCorePlan, false);
  assert.equal(result.preview.args.at(-1), "--dry-run");
  assert.deepEqual(result.preview.args.slice(1, 3), ["--tag", `v${catalog.version}`]);
  // Replace Node with a shell function that prints argv to verify quoting.
  const parsed = spawnSync("/bin/sh", ["-c", `node() { printf '%s\\n' "$@"; }; ${result.preview.command}`], { encoding: "utf8", cwd: item.root });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.deepEqual(parsed.stdout.trimEnd().split("\n"), result.preview.args);
  assert.deepEqual(fs.readdirSync(item.root), ["manifest.json"]);
  await assert.rejects(execute([...argv, "--shell", "powershell"]), { code: "AAS_CLI_INSTALL_DESTINATION_INVALID" });
  await assert.rejects(execute([...argv, "--shell", "fish"]), { code: "AAS_CLI_SHELL_INVALID" });
  const powershell = await execute(["stack", "install-preview", "--manifest", file, "--destination", "C:\\Users\\Nicco's Skills", "--shell", "powershell"]);
  assert.match(powershell.preview.command, /Nicco''s Skills/);
  assert.equal(powershell.preview.executable, "node");
  for (const invalid of ["bad?directory", "bad|directory", "CON", "trailing."]) {
    await assert.rejects(execute(["stack", "install-preview", "--manifest", file, "--destination", path.join(item.root, invalid)]), { code: "AAS_CLI_INSTALL_DESTINATION_INVALID" });
    const rejected = spawnSync(process.execPath, [path.join(ROOT, "tools/bin/install.js"), "--path", path.join(item.root, invalid), "--skills", "debugging-strategies", "--dry-run"], { encoding: "utf8" });
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /^Error: Unsafe path segment:/);
    assert.doesNotMatch(rejected.stderr, /\n\s+at /);
  }
  manifest.skills = [];
  fs.writeFileSync(file, core.canonicalJson(manifest));
  await assert.rejects(execute(argv), { code: "AAS_CLI_SELECTION_EMPTY" });
  manifest.skills = [{ id: "not-a-real-canonical-skill" }];
  fs.writeFileSync(file, core.canonicalJson(manifest));
  await assert.rejects(execute(argv));
});

test("CLI actionable errors keep private native paths out of the result", async () => {
  let output = "";
  const code = await main(["stack", "validate", "--manifest", "/nonexistent/private-project/secret.json"], {
    stderr: { write: (value) => { output += value; } },
  });
  assert.notEqual(code, 0);
  const result = JSON.parse(output);
  assert.equal(result.code, "AAS_CLI_PATH_NOT_FOUND");
  assert.equal(result.remediation[0].action, "review-input");
  assert.ok(!output.includes("private-project"));
});
