#!/usr/bin/env node

const fs = require("fs");
const { evaluateAdmission, admissionMessage, bodyDigest } = require("../lib/contribution-admission");
const { resolveLicenseContents } = require("../lib/skill-license");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { probePython, resolvePythonInterpreter } = require("./run-python.js");

const { findProjectRoot } = require("../lib/project-root");
const { resolveBlobSizes } = require("../lib/git-blob-sizes");
const { parseRawDiff } = require("../lib/git-raw-diff");
const {
  classifyChangeRecords,
  classifyPathPolicy,
} = require("../lib/workflow-contract");

const { resolveReviewedSkillRoots, resolveReviewedSupportPaths } = require("../lib/reviewed-fork-skills");

const { openStore } = require("../lib/maintenance-state");
const {failure, describeFailure, readWithRetry} = require("../lib/maintenance-failures");
const { fingerprint } = require("../lib/maintenance-review-receipt");
const crypto = require("node:crypto");
const DEFAULT_POLL_SECONDS = 20;
const REQUIRED_CHECKS = [
  ["pr-policy", { label: "pr-policy", aliases: ["pr-policy"], appId: 15368 }],
  ["pr-evidence", { label: "pr-evidence", aliases: ["pr-evidence"], appId: 15368 }],
  ["source-validation", { label: "source-validation", aliases: ["source-validation"], appId: 15368 }],
  ["artifact-preview", { label: "artifact-preview", aliases: ["artifact-preview"], appId: 15368 }],
];
const REQUIRED_PROTECTION_CHECKS = new Map(REQUIRED_CHECKS.map(([name, spec]) => [name, spec.appId]));
const GITHUB_ACTIONS_APP_ID = 15368;
const DISALLOWED_COAUTHOR_TRAILER_PATTERNS = [
  /<noreply@anthropic\.com>/i,
  /:\s*claude\b/i,
  /:\s*claude\s+sonnet\b/i,
];
const FULL_SHA_PATTERN = /^[0-9a-f]{40}$/u;
const EVIDENCE_SCHEMA_VERSION = 1;
const EVIDENCE_TIMEOUT_MS = 300_000;
const MAX_EVIDENCE_BYTES = 8 * 1024 * 1024;
const APPROVAL_WORKFLOW_PATHS = new Set([
  ".github/workflows/actionlint.yml",
  ".github/workflows/ci.yml",
  ".github/workflows/pr-metadata.yml",
  ".github/workflows/codeql.yml",
  ".github/workflows/dependency-review.yml",
  // Runs with `contents: read`, no secrets and SHA-pinned actions; it is the
  // preview lane for `apps/web-app/**` PRs and must be approvable for fork
  // web-app source contributions alongside ci.yml.
  ".github/workflows/aas-agent-first-preview.yml",
  // PR-only advisory scanner. It has no manual, push or privileged trigger,
  // declares only `contents: read` and `checks: read`, uses no secrets, and
  // pins every action to a full SHA. Its first job only waits for the
  // exact-head `pr-evidence` result, so it must be approvable for fork PRs
  // alongside the required workflows.
  ".github/workflows/skillspector-advisory.yml",
]);

function parseArgs(argv) {
  const args = {
    prs: null,
    pollSeconds: DEFAULT_POLL_SECONDS,
    dryRun: false,
    prepareOnly: false,
    approvalOnly: false,
    reviewedHeads: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--prs") {
      args.prs = argv[index + 1] || null;
      index += 1;
    } else if (arg === "--poll-seconds") {
      args.pollSeconds = Number(argv[index + 1]);
      index += 1;
    } else if (arg === "--prepare-only") {
      args.prepareOnly = true;
    } else if (arg === "--approve-only") {
      args.approvalOnly = true;
    } else if (arg === "--dry-run") {
      args.dryRun = true;
    } else if (["--state-dir", "--reviewer", "--review-evidence"].includes(arg)) {
      const key = { "--state-dir": "stateDir", "--reviewer": "reviewer", "--review-evidence": "reviewEvidence" }[arg];
      if (!argv[index + 1] || argv[index + 1].startsWith("--")) throw new Error(`${arg} requires a value`);
      args[key] = argv[++index];
    } else if (arg === "--reviewed-head") {
      const reviewedHead = String(argv[index + 1] || "");
      if (!FULL_SHA_PATTERN.test(reviewedHead)) {
        throw new Error("--reviewed-head must be an exact 40-character lowercase commit SHA.");
      }
      args.reviewedHeads.push(reviewedHead);
      index += 1;
    }
  }

  if (typeof args.pollSeconds !== "number" || Number.isNaN(args.pollSeconds) || args.pollSeconds <= 0) {
    args.pollSeconds = DEFAULT_POLL_SECONDS;
  }

  return args;
}

function assertFullSha(value, label) {
  if (!FULL_SHA_PATTERN.test(String(value || ""))) {
    throw new Error(`${label} must be an exact 40-character lowercase commit SHA.`);
  }
  return value;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function readRepositorySlug(projectRoot) {
  const packageJson = readJson(path.join(projectRoot, "package.json"));
  const repository = packageJson.repository;
  const rawUrl =
    typeof repository === "string"
      ? repository
      : repository && typeof repository.url === "string"
        ? repository.url
        : null;

  if (!rawUrl) {
    throw new Error("package.json repository.url is required to resolve the GitHub slug.");
  }

  const match = rawUrl.match(/github\.com[:/](?<slug>[^/]+\/[^/]+?)(?:\.git)?$/i);
  if (!match?.groups?.slug) {
    throw new Error(`Could not derive a GitHub repo slug from repository url: ${rawUrl}`);
  }

  return match.groups.slug;
}

function runCommand(command, args, cwd, options = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: options.timeoutMs ?? 120000,
    input: options.input,
    stdio: options.capture
      ? ["pipe", "pipe", "pipe"]
      : options.input !== undefined
        ? ["pipe", "inherit", "inherit"]
        : ["inherit", "inherit", "inherit"],
  });

  if (result.error) {
    throw result.error;
  }

  if (typeof result.status !== "number" || result.status !== 0) {
    const stderr = options.capture ? result.stderr.trim() : "";
    throw new Error(stderr || `${command} ${args.join(" ")} failed with status ${result.status}`);
  }

  return options.capture ? result.stdout.trim() : "";
}

function runCommandBuffer(command, args, cwd, options = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: null,
    timeout: options.timeoutMs ?? 120000,
    input: options.input,
    maxBuffer: options.maxBuffer || 64 * 1024 * 1024,
    stdio: ["pipe", "pipe", "pipe"],
  });

  if (result.error) {
    throw result.error;
  }
  if (typeof result.status !== "number" || result.status !== 0) {
    const stderr = Buffer.isBuffer(result.stderr) ? result.stderr.toString("utf8").trim() : "";
    throw new Error(stderr || `${command} ${args.join(" ")} failed with status ${result.status}`);
  }
  if (!Buffer.isBuffer(result.stdout)) {
    throw new Error(`${command} did not return a raw byte buffer.`);
  }
  return result.stdout;
}

function resolveMergeBase(projectRoot, baseOid, headOid, dependencies = {}) {
  const execute = dependencies.runCommand || runCommand;
  const mergeBase = execute("git", ["merge-base", baseOid, headOid], projectRoot, { capture: true });
  return assertFullSha(mergeBase, "Pull request merge-base SHA");
}

function normalizeEvidenceRecord(record) {
  return JSON.stringify({
    status: String(record?.status || ""),
    old_path: record?.old_path ?? null,
    new_path: record?.new_path ?? null,
    old_mode: String(record?.old_mode || ""),
    new_mode: String(record?.new_mode || ""),
    old_oid: String(record?.old_oid || ""),
    new_oid: String(record?.new_oid || ""),
    similarity: record?.similarity ?? null,
  });
}

function isSkillContentRecord(record) {
  // A copy leaves its origin unchanged. Only its destination belongs to the
  // content diff; renames and deletions still bind the old canonical tree.
  const changedPaths = record?.status === "C" ? [record?.new_path] : [record?.old_path, record?.new_path];
  return changedPaths
    .filter((filePath) => typeof filePath === "string" && filePath)
    .some((filePath) => (
      filePath.startsWith("skills/")
      || ["canonical_skill", "skill_support"].includes(classifyPathPolicy(filePath).kind)
    ));
}

function canUseSkillReceipt(records, reviewedHeads, headSha, prNumber) {
  // Evidence must cover a rename touching either side of skills/. A skill
  // fingerprint cannot bind the other side when it lives outside skills/.
  const crossing = records.some(record => record.status === "R"
    && isSkillContentRecord(record)
    && (!record.old_path?.startsWith("skills/") || !record.new_path?.startsWith("skills/")));
  if (crossing && !reviewedHeads.has(headSha)) {
    throw failure("REVIEW_REQUIRED", `PR #${prNumber} requires --reviewed-head ${headSha} for a cross-boundary rename.`);
  }
  return !crossing && records.length > 0 && records.every(isSkillContentRecord);
}

function reviewedSkillIds(records) {
  const paths = records.flatMap(record => record.status === "C"
    ? [record.new_path] : [record.old_path, record.new_path]).filter(Boolean);
  return [...new Set(paths.map(file => {
    const match = typeof file === "string" && /^skills\/([a-z0-9][a-z0-9_-]*)\//.exec(file);
    if (!match) throw new Error("Review receipts require canonical skill paths");
    return match[1];
  }))];
}

function assertValidSnapshot(snapshot, label) {
  if (!snapshot || typeof snapshot !== "object") {
    throw new Error(`${label} snapshot is missing.`);
  }
  const counts = snapshot?.audit?.counts;
  for (const severity of ["error", "warning", "info"]) {
    if (!Number.isInteger(counts?.[severity]) || counts[severity] < 0) {
      throw new Error(`${label} audit count ${severity} is missing or invalid.`);
    }
  }
}

function validateChangedSkillEvidence(report, expected) {
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    throw new Error("Changed-skill evidence must be a JSON object.");
  }
  if (report.schema_version !== EVIDENCE_SCHEMA_VERSION) {
    throw new Error(`Changed-skill evidence schema must be ${EVIDENCE_SCHEMA_VERSION}.`);
  }
  for (const [field, value] of [
    ["base_oid", expected.mergeBaseOid],
    ["head_oid", expected.headOid],
    ["base_ref", expected.mergeBaseOid],
    ["head_ref", expected.headOid],
  ]) {
    if (report[field] !== value) {
      throw new Error(`Changed-skill evidence ${field} does not match the validated tuple.`);
    }
  }
  if (typeof report.blocking !== "boolean") {
    throw new Error("Changed-skill evidence blocking must be boolean.");
  }
  if (!Array.isArray(report.reasons) || report.reasons.some((reason) => typeof reason !== "string")) {
    throw new Error("Changed-skill evidence reasons must be an array of strings.");
  }
  if (!Array.isArray(report.changes)) {
    throw new Error("Changed-skill evidence changes must be an array.");
  }

  const evidenceRecords = [];
  for (const [index, change] of report.changes.entries()) {
    if (!change || typeof change !== "object" || !Array.isArray(change.records) || !change.records.length) {
      throw new Error(`Changed-skill evidence change ${index} has no covered Git records.`);
    }
    const type = String(change.change_type || "");
    if (type === "modified" || type === "renamed") {
      assertValidSnapshot(change.before, `change ${index} before`);
      assertValidSnapshot(change.after, `change ${index} after`);
    } else if (type === "added" || type === "copied") {
      assertValidSnapshot(change.after, `change ${index} after`);
    } else if (type === "deleted") {
      assertValidSnapshot(change.before, `change ${index} before`);
      if (change.after !== null) {
        throw new Error(`Changed-skill evidence deletion ${index} must not contain an after snapshot.`);
      }
    } else {
      throw new Error(`Changed-skill evidence change ${index} has unknown type ${type || "<missing>"}.`);
    }
    evidenceRecords.push(...change.records.map(normalizeEvidenceRecord));
  }

  const deletedAliases = report.deleted_aliases ?? [];
  if (!Array.isArray(deletedAliases)) throw new Error("Deleted alias evidence must be an array.");
  for (const alias of deletedAliases) {
    const record = alias?.record;
    const target = alias?.target_skill_id;
    if (typeof target !== "string" || !/^[a-z0-9-]+$/.test(target)
        || record?.status !== "D" || record.old_mode !== "120000"
        || record.new_mode !== "000000" || record.new_path !== null
        || !/^skills\/[a-z0-9-]+$/.test(record.old_path || "")
        || !/^0{40}$|^0{64}$/.test(record.new_oid || "")
        || !report.changes.some(change => change.change_type === "deleted"
          && change.old_skill_id === target && change.new_skill_id === null
          && change.records.some(item => item.status === "D"
            && item.old_path === `skills/${target}/SKILL.md`))) {
      throw new Error("Invalid deleted canonical-target alias evidence.");
    }
    const bytes = Buffer.from(target, "utf8");
    const algorithm = record.old_oid?.length === 64 ? "sha256" : "sha1";
    const blobOid = require("node:crypto").createHash(algorithm)
      .update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest("hex");
    if (record.old_oid !== blobOid) throw new Error("Deleted alias target does not match its Git blob.");
    evidenceRecords.push(normalizeEvidenceRecord(record));
  }

  const rawRecords = expected.rawRecords.filter(isSkillContentRecord).map(normalizeEvidenceRecord).sort();
  evidenceRecords.sort();
  if (new Set(evidenceRecords).size !== evidenceRecords.length) {
    throw new Error("Changed-skill evidence contains duplicate Git records.");
  }
  if (rawRecords.length !== evidenceRecords.length || rawRecords.some((record, index) => record !== evidenceRecords[index])) {
    throw new Error("Changed-skill evidence does not cover the exact skill-content Git diff.");
  }
  if (report.blocking !== (report.reasons.length > 0)) {
    throw new Error("Changed-skill evidence blocking flag disagrees with its reasons.");
  }
  return report;
}

function resolveIsolatedPython() {
  // Trusted evidence must ignore interpreter overrides and user site-packages.
  const environment = { PATH: process.env.PATH || "", SYSTEMROOT: process.env.SYSTEMROOT || "" };
  const interpreter = resolvePythonInterpreter(environment, (candidate, env) => {
    const probe = probePython([...candidate, "-I"], env, true);
    return probe?.hasYaml ? probe : null;
  });
  if (!interpreter) {
    throw new Error("Unable to find an isolated Python 3 interpreter with PyYAML for trusted evidence.");
  }
  return [interpreter.command, ...interpreter.baseArgs];
}

function createTrustedEvaluatorCache() {
  let entry = null;
  const stats = { hits: 0, misses: 0, invalidations: 0 };

  function cleanup() {
    if (entry?.evaluatorDir) {
      fs.rmSync(entry.evaluatorDir, { recursive: true, force: true });
    }
    entry = null;
  }

  function materialize(projectRoot, evaluatorOid, dependencies = {}) {
    assertFullSha(evaluatorOid, "Trusted evaluator SHA");
    if (
      entry &&
      entry.projectRoot === projectRoot &&
      entry.evaluatorOid === evaluatorOid &&
      fs.existsSync(entry.scriptPath)
    ) {
      stats.hits += 1;
      return {
        evaluatorDir: entry.evaluatorDir,
        scriptsDir: entry.scriptsDir,
        scriptPath: entry.scriptPath,
        pythonCommand: dependencies.pythonCommand || entry.pythonCommand,
        reused: true,
      };
    }

    if (entry) {
      stats.invalidations += 1;
      cleanup();
    }
    stats.misses += 1;

    const executeBuffer = dependencies.runCommandBuffer || runCommandBuffer;
    const spawn = dependencies.spawnSync || spawnSync;
    const evaluatorDir = fs.mkdtempSync(path.join(os.tmpdir(), "aas-trusted-evaluator-"));
    try {
      // security_scanner.py reads this policy at import time. Pin it to the
      // evaluator commit alongside the scripts, independent of the PR checkout.
      const archive = executeBuffer(
        "git",
        ["archive", "--format=tar", evaluatorOid, "--", "tools/scripts", "tools/config/security-scan.json"],
        projectRoot,
        { maxBuffer: 64 * 1024 * 1024 },
      );
      const extract = spawn("tar", ["-xf", "-", "-C", evaluatorDir], {
        input: archive,
        encoding: "utf8",
        shell: false,
        timeout: 30_000,
        maxBuffer: 1024 * 1024,
      });
      if (extract.error || extract.status !== 0) {
        throw new Error(`Could not materialize trusted evaluator: ${extract.error?.message || extract.stderr || "tar failed"}`);
      }
      const scriptsDir = path.join(evaluatorDir, "tools", "scripts");
      const scriptPath = path.join(scriptsDir, "changed_skill_evidence.py");
      const pythonCommand = dependencies.pythonCommand || resolveIsolatedPython();
      entry = { projectRoot, evaluatorOid, evaluatorDir, scriptsDir, scriptPath, pythonCommand };
      return {
        evaluatorDir,
        scriptsDir,
        scriptPath,
        pythonCommand,
        reused: false,
      };
    } catch (error) {
      fs.rmSync(evaluatorDir, { recursive: true, force: true });
      throw error;
    }
  }

  return {
    materialize,
    cleanup,
    stats: () => ({ ...stats }),
    currentOid: () => entry?.evaluatorOid || null,
  };
}

function recomputeChangedSkillEvidence(
  projectRoot,
  { evaluatorOid, mergeBaseOid, headOid, rawRecords },
  dependencies = {},
) {
  assertFullSha(evaluatorOid, "Trusted evaluator SHA");
  assertFullSha(mergeBaseOid, "Evidence merge-base SHA");
  assertFullSha(headOid, "Evidence head SHA");
  const spawn = dependencies.spawnSync || spawnSync;
  const ownCache = !dependencies.evaluatorCache;
  const evaluatorCache = dependencies.evaluatorCache || createTrustedEvaluatorCache();
  // Per-PR isolated directory: output, HOME, TMPDIR never shared across PRs.
  const prTemporary = fs.mkdtempSync(path.join(os.tmpdir(), "aas-trusted-evidence-pr-"));
  try {
    const materialized = evaluatorCache.materialize(projectRoot, evaluatorOid, dependencies);
    const { scriptsDir, scriptPath, pythonCommand } = materialized;
    const outputPath = path.join(prTemporary, "changed-skills.json");
    const [python, ...pythonBaseArgs] = pythonCommand;
    const bootstrap = [
      "import runpy,sys",
      "scripts=sys.argv[1]",
      "script=sys.argv[2]",
      "sys.path.insert(0,scripts)",
      "sys.argv=[script,*sys.argv[3:]]",
      "runpy.run_path(script,run_name='__main__')",
    ].join(";");
    const environment = {
      PATH: process.env.PATH || "",
      SYSTEMROOT: process.env.SYSTEMROOT || "",
      TMPDIR: prTemporary,
      TEMP: prTemporary,
      TMP: prTemporary,
      HOME: prTemporary,
      LANG: "C.UTF-8",
      LC_ALL: "C.UTF-8",
      PYTHONDONTWRITEBYTECODE: "1",
      PYTHONHASHSEED: "0",
    };
    const result = spawn(
      python,
      [
        ...pythonBaseArgs,
        "-I",
        "-c",
        bootstrap,
        scriptsDir,
        scriptPath,
        "--repo",
        projectRoot,
        "--base",
        mergeBaseOid,
        "--head",
        headOid,
        "--policy-ref",
        evaluatorOid,
        "--output",
        outputPath,
      ],
      {
        cwd: projectRoot,
        encoding: "utf8",
        shell: false,
        timeout: EVIDENCE_TIMEOUT_MS,
        maxBuffer: 2 * 1024 * 1024,
        env: environment,
      },
    );
    if (result.error) {
      throw new Error(`Trusted changed-skill evaluator failed: ${result.error.message}`);
    }
    if (![0, 1].includes(result.status)) {
      throw new Error(`Trusted changed-skill evaluator exited unexpectedly (${result.status ?? result.signal ?? "unknown"}).`);
    }
    const stat = fs.statSync(outputPath);
    if (!stat.isFile() || stat.size <= 0 || stat.size > MAX_EVIDENCE_BYTES) {
      throw new Error("Trusted changed-skill evidence output is missing, empty, or oversized.");
    }
    const report = validateChangedSkillEvidence(readJson(outputPath), {
      mergeBaseOid,
      headOid,
      rawRecords,
    });
    if ((result.status === 1) !== report.blocking) {
      throw new Error("Trusted changed-skill evaluator exit status disagrees with evidence blocking state.");
    }
    return report;
  } finally {
    fs.rmSync(prTemporary, { recursive: true, force: true });
    if (ownCache) evaluatorCache.cleanup();
  }
}

function fetchPullRequestObjects(projectRoot, baseOid, headOid, dependencies = {}) {
  const execute = dependencies.runCommand || runCommand;
  assertFullSha(baseOid, "Pull request base SHA");
  assertFullSha(headOid, "Pull request head SHA");
  execute(
    "git",
    ["fetch", "--no-tags", "--no-write-fetch-head", "origin", baseOid, headOid],
    projectRoot,
  );
  execute("git", ["cat-file", "-e", `${baseOid}^{commit}`], projectRoot);
  execute("git", ["cat-file", "-e", `${headOid}^{commit}`], projectRoot);
}

function readRawChangeRecords(projectRoot, baseOid, headOid, dependencies = {}) {
  const executeBuffer = dependencies.runCommandBuffer || runCommandBuffer;
  assertFullSha(baseOid, "Pull request base SHA");
  assertFullSha(headOid, "Pull request head SHA");
  const raw = executeBuffer(
    "git",
    ["diff", "--raw", "--no-abbrev", "-z", "-M", "--find-copies-harder", baseOid, headOid, "--"],
    projectRoot,
  );
  return parseRawDiff(raw, { allowEmpty: true });
}

function emptyChangePolicy() {
  return {
    safe: true,
    sensitive: false,
    approvalSafe: true,
    reasons: [],
    paths: [],
    requiresHumanReview: false,
    canonicalSkillChanges: [],
    skillContentChanges: [],
  };
}

function runGhJson(projectRoot, args, options = {}) {
  if(args[0]!=="pr" || args[1]!=="view" || options.input!==undefined) throw new Error("Read-only PR helper cannot perform writes");
  const stdout = readWithRetry(() => runCommand(
    "gh",
    [...args, "--json", options.jsonFields || ""].filter(Boolean),
    projectRoot,
    { capture: true, input: options.input },
  ));
  return JSON.parse(stdout || "null");
}

function runGhApiJson(projectRoot, args, options = {}) {
  const ghArgs = ["api", ...args];
  if (options.paginate) {
    ghArgs.push("--paginate");
  }
  if (options.slurp) {
    ghArgs.push("--slurp");
  }
  // This helper is read-only; mutation endpoints use the explicit one-shot path.
  if (args.some(arg => ["-X", "--method", "-f", "-F", "--field", "--raw-field", "--input"].includes(arg)) || options.input !== undefined) throw new Error("Read-only API helper cannot perform writes");
  const stdout = readWithRetry(() => runCommand("gh", ghArgs, projectRoot, { capture: true }));
  return JSON.parse(stdout || "null");
}

function flattenGhSlurpPayload(payload) {
  if (!Array.isArray(payload)) {
    return [];
  }

  const flattened = [];
  for (const page of payload) {
    if (Array.isArray(page)) {
      flattened.push(...page);
    } else if (page && typeof page === "object") {
      flattened.push(page);
    }
  }
  return flattened;
}

function ensureOnMainAndClean(projectRoot) {
  const branch = runCommand("git", ["rev-parse", "--abbrev-ref", "HEAD"], projectRoot, {
    capture: true,
  });
  if (branch !== "main") {
    throw new Error(`merge-batch must run from main. Current branch: ${branch}`);
  }

  const status = runCommand(
    "git",
    ["status", "--porcelain", "--untracked-files=no"],
    projectRoot,
    { capture: true },
  );
  if (status) {
    throw new Error("merge-batch requires a clean tracked working tree before starting.");
  }
}

function ensureTrustedMain(projectRoot, dependencies = {}) {
  const execute = dependencies.runCommand || runCommand;
  ensureOnMainAndClean(projectRoot);
  execute("git", ["fetch", "--no-tags", "origin", "main"], projectRoot);
  const localHead = assertFullSha(
    execute("git", ["rev-parse", "HEAD"], projectRoot, { capture: true }),
    "Local main SHA",
  );
  const remoteHead = assertFullSha(
    execute("git", ["rev-parse", "origin/main"], projectRoot, { capture: true }),
    "origin/main SHA",
  );
  if (localHead !== remoteHead) {
    throw new Error(`merge-batch requires local main to equal origin/main (${localHead} != ${remoteHead}).`);
  }
  return localHead;
}

function parsePrList(prs) {
  if (!prs) {
    throw new Error("Usage: merge_batch.cjs --prs 450,449,446,451");
  }

  const tokens = String(prs).trim().split(/[\s,]+/);
  if (!tokens.length || tokens.some(value => !/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value)))) {
    throw new Error("PR numbers must be complete positive safe integers; no partial or invalid IDs.");
  }
  const parsed = tokens.map(Number);

  return [...new Set(parsed)];
}

function extractSummaryBlock(body) {
  const text = String(body || "").replace(/\r\n/g, "\n").trim();
  if (!text) {
    return "";
  }

  const sectionMatch = text.match(/^\s*##\s+/m);
  if (!sectionMatch) {
    return text;
  }

  const prefix = text.slice(0, sectionMatch.index).trimEnd();
  return prefix;
}

function stripDisallowedCoauthorTrailers(body) {
  return String(body || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => {
      if (!/^\s*co-authored-by:/i.test(line)) {
        return true;
      }
      return !DISALLOWED_COAUTHOR_TRAILER_PATTERNS.some((pattern) => pattern.test(line));
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildSquashMergeSubject(prDetails) {
  return `${String(prDetails.title || `PR #${prDetails.number}`).trim()} (#${prDetails.number})`;
}

function readCoauthorTrailers(projectRoot, base, head) {
  // Both objects have been fetched and reviewed. Never consult a moving branch or a paginated PR list.
  const range = `${assertFullSha(base, "PR base")}..${assertFullSha(head, "PR head")}`;
  return runCommand("git", [
    "log", "--no-show-signature", "--no-notes",
    "--format=%(trailers:key=Co-authored-by,valueonly,unfold,separator=%x0A)", range, "--",
  ], projectRoot, { capture: true });
}

function buildSquashMergeBody(prDetails, coauthors = "") {
  const summary = stripDisallowedCoauthorTrailers(extractSummaryBlock(prDetails.body));
  if (!coauthors) return summary;
  // A trailer block must be separated from free text by a blank line.
  const lines = summary.split("\n");
  const seen = new Set();
  let start = lines.length;
  while (start > 0) {
    if (!/^[a-z0-9-]+[ \t]*:/i.test(lines[start - 1])) break;
    const match = /^Co-authored-by:[^<>]*<([^<>\s]+)>[ \t]*$/i.exec(lines[start - 1]);
    if (match) seen.add(match[1].toLowerCase());
    start--;
  }
  const additions = [];
  for (const line of coauthors.split("\n")) {
    const identity = line.trim();
    if (!identity) continue;
    const match = /^[^<>\x00-\x1f]+ <([^<>\s@]+@[^<>\s@]+)>$/.exec(identity);
    if (!match) throw new Error("Invalid Co-authored-by trailer in reviewed commits.");
    const email = match[1].toLowerCase();
    const trailer = stripDisallowedCoauthorTrailers(`Co-authored-by: ${identity}`);
    if (!trailer || seen.has(email)) continue;
    seen.add(email);
    additions.push(trailer);
  }
  const intro = lines.slice(0, start).join("\n").trimEnd();
  const credits = [...lines.slice(start), ...additions].join("\n");
  const result = [intro, credits].filter(Boolean).join("\n\n");
  // close-consolidated authenticates the exact PR prefix against the squash.
  // Never land a batch whose subsequent closure would fail that check.
  if (/^Consolidates [1-9][0-9]* reviewed pull request heads on `[a-f0-9]{40}`\./.test(summary)
      && result !== summary) {
    throw new Error("Include all reviewed coauthor trailers in the consolidated PR prefix before merging.");
  }
  return result;
}

function loadPullRequestDetails(projectRoot, repoSlug, prNumber) {
  const details = runGhJson(projectRoot, ["pr", "view", String(prNumber)], {
    jsonFields: [
      "body",
      "isDraft",
      "state",
      "mergeCommit",
      "autoMergeRequest",
      "author",
      "baseRefName",
      "baseRefOid",
      "mergeStateStatus",
      "mergeable",
      "number",
      "title",
      "headRefOid",
      "headRefName",
      "headRepository",
      "url",
    ].join(","),
  });
  return details;
}

function pullRequestTuple(prDetails) {
  const number = Number(prDetails?.number);
  if (prDetails?.autoMergeRequest) {
    throw new Error(`PR #${number || "<unknown>"} already has deferred auto-merge enabled.`);
  }
  if (prDetails?.baseRefName !== "main") {
    throw new Error(`PR #${number || "<unknown>"} must target main.`);
  }
  return {
    bodyDigest: bodyDigest(prDetails?.body),
    draft: Boolean(prDetails?.isDraft),
    baseOid: assertFullSha(prDetails?.baseRefOid, `PR #${number} base SHA`),
    headOid: assertFullSha(prDetails?.headRefOid, `PR #${number} head SHA`),
  };
}

function globMatchesRef(pattern, refName) {
  if (pattern === "~ALL" || pattern === "~DEFAULT_BRANCH") {
    return true;
  }
  if (/[\[\]\\]/u.test(String(pattern || ""))) {
    return null;
  }
  const escaped = String(pattern || "")
    .replace(/[.+^${}()|[\]\\]/gu, "\\$&")
    .replace(/\*\*/gu, "\u0000")
    .replace(/\*/gu, "[^/]*")
    .replace(/\?/gu, "[^/]")
    .replace(/\u0000/gu, ".*");
  return new RegExp(`^${escaped}$`, "u").test(refName);
}

function rulesetAppliesToMain(ruleset) {
  if (String(ruleset?.enforcement || "").toLowerCase() !== "active" || ruleset?.target !== "branch") {
    return false;
  }
  const refCondition = ruleset?.conditions?.ref_name;
  if (!refCondition) {
    return true;
  }
  const refName = "refs/heads/main";
  const excludeMatches = Array.isArray(refCondition.exclude)
    ? refCondition.exclude.map((pattern) => globMatchesRef(pattern, refName))
    : [];
  if (excludeMatches.includes(null)) {
    return true;
  }
  const excluded = excludeMatches.includes(true);
  if (excluded) {
    return false;
  }
  const includes = Array.isArray(refCondition.include) ? refCondition.include : [];
  const includeMatches = includes.map((pattern) => globMatchesRef(pattern, refName));
  return includes.length === 0 || includeMatches.includes(null) || includeMatches.includes(true);
}

function assertUnchangedTuple(prDetails, expected, phase, prNumber) {
  const actual = pullRequestTuple(prDetails);
  if (actual.baseOid !== expected.baseOid || actual.headOid !== expected.headOid) {
    throw failure("PR_CHANGED",
      `PR #${prNumber} base/head changed ${phase}: expected ${expected.baseOid}/${expected.headOid}, ` +
      `received ${actual.baseOid}/${actual.headOid}. Rerun merge:batch.`,
    );
  }
  if ((expected.bodyDigest !== undefined && actual.bodyDigest !== expected.bodyDigest)
      || (expected.draft !== undefined && actual.draft !== expected.draft)) {
    throw failure("PR_CHANGED", `PR #${prNumber} description or draft state changed ${phase}; refresh admission before merging.`);
  }
  return actual;
}

function assertNotDraft(details) {
  if (details.isDraft) throw failure("DRAFT_PR", "Draft PRs cannot merge. Preserve draft status and continue independent work.");
}

function assertSubmissionReady(records, details) {
  assertNotDraft(details);
  const admission = evaluateAdmission(records, details.body);
  if (admission.blocking) throw failure("SUBMISSION_INCOMPLETE", admissionMessage(admission));
  return admission;
}

function validateEffectiveMainProtection(protection, rulesets = []) {
  const required = protection?.required_status_checks;
  const checks = Array.isArray(required?.checks) ? required.checks : [];
  const configured = new Map(checks.map((check) => [String(check?.context || ""), Number(check?.app_id)]));
  const invalidChecks = [...REQUIRED_PROTECTION_CHECKS].filter(
    ([context, appId]) => configured.get(context) !== appId,
  );
  if (required?.strict !== true || invalidChecks.length > 0) {
    throw new Error(
      "main protection must require the exact app-bound strict checks: " +
      [...REQUIRED_PROTECTION_CHECKS.keys()].join(", "),
    );
  }
  if (protection?.enforce_admins?.enabled !== true) {
    throw new Error("main protection must apply to administrators.");
  }
  if (!protection?.required_pull_request_reviews) {
    throw new Error("main protection must require changes through pull requests.");
  }
  if (Number(protection.required_pull_request_reviews.required_approving_review_count) !== 0) {
    throw new Error("main protection must not require routine approving reviews.");
  }
  const bypassAllowances = protection.required_pull_request_reviews.bypass_pull_request_allowances || {};
  if (["users", "teams", "apps"].some((key) => Array.isArray(bypassAllowances[key]) && bypassAllowances[key].length > 0)) {
    throw new Error("main pull-request protection must not have bypass allowances.");
  }
  if (protection?.allow_force_pushes?.enabled !== false || protection?.allow_deletions?.enabled !== false) {
    throw new Error("main protection must disable force pushes and branch deletion.");
  }
  const applicableRulesets = rulesets.filter(rulesetAppliesToMain);
  const bypassing = applicableRulesets.filter((ruleset) =>
    Array.isArray(ruleset?.bypass_actors) && ruleset.bypass_actors.length > 0,
  );
  if (bypassing.length) {
    throw new Error(`Cannot prove latest-base enforcement because rulesets have bypass actors: ${bypassing.map((item) => item.id).join(", ")}.`);
  }
  const mergeQueues = applicableRulesets.filter((ruleset) =>
    Array.isArray(ruleset?.rules) && ruleset.rules.some((rule) => rule?.type === "merge_queue"),
  );
  if (mergeQueues.length) {
    throw new Error(`merge-batch does not support deferred merge queues: ${mergeQueues.map((item) => item.id).join(", ")}.`);
  }
  return true;
}

function loadEffectiveMainProtection(projectRoot, repoSlug, dependencies = {}) {
  const api = dependencies.runGhApiJson || runGhApiJson;
  const protection = api(projectRoot, [`repos/${repoSlug}/branches/main/protection`]);
  const pages = api(
    projectRoot,
    [`repos/${repoSlug}/rulesets?includes_parents=true&per_page=100`],
    { paginate: true, slurp: true },
  );
  const summaries = flattenGhSlurpPayload(pages);
  const rulesets = summaries
    .filter((ruleset) => Number.isInteger(Number(ruleset?.id)))
    .map((ruleset) => api(projectRoot, [`repos/${repoSlug}/rulesets/${Number(ruleset.id)}`]));
  return { protection, rulesets };
}

function assertEffectiveMainProtection(projectRoot, repoSlug, dependencies = {}) {
  const load = dependencies.loadEffectiveMainProtection || loadEffectiveMainProtection;
  let state;
  try {
    state = load(projectRoot, repoSlug, dependencies);
  } catch (error) {
    throw new Error(`Cannot prove effective main protection: ${error.message}`);
  }
  validateEffectiveMainProtection(state?.protection, state?.rulesets);
}

function getRequiredCheckAliases(prDetails = {}, reviewedHeads) {
  // Check runs cannot establish semantic approval, even for skill-only PRs.
  if (prDetails.hasSkillChanges &&
      (!FULL_SHA_PATTERN.test(prDetails.headRefOid) || !reviewedHeads?.has(prDetails.headRefOid))) {
    throw failure("REVIEW_REQUIRED", `Skill changes require --reviewed-head ${prDetails.headRefOid} before merge.`);
  }
  return REQUIRED_CHECKS.map(([, value]) => value);
}

function mergeableIsConflict(prDetails) {
  const mergeable = String(prDetails.mergeable || "").toUpperCase();
  const mergeState = String(prDetails.mergeStateStatus || "").toUpperCase();
  return mergeable === "CONFLICTING" || mergeState === "DIRTY";
}

function selectLatestCheckRuns(checkRuns) {
  const byName = new Map();

  for (const run of checkRuns) {
    const name = String(run?.name || "");
    if (!name) {
      continue;
    }

    const previous = byName.get(name);
    if (!previous) {
      byName.set(name, run);
      continue;
    }

    // Completion time is not creation order: an older failed run may finish
    // after a newly-created pending run for the same head SHA.
    const currentKey = run.created_at || run.started_at || run.completed_at || "";
    const previousKey = previous.created_at || previous.started_at || previous.completed_at || "";

    if (currentKey > previousKey || (currentKey === previousKey && Number(run.id || 0) > Number(previous.id || 0))) {
      byName.set(name, run);
    }
  }

  return byName;
}

function checkRunMatchesAliases(checkRun, aliases, appId) {
  const name = String(checkRun?.name || "");
  return Number(checkRun?.app?.id) === Number(appId) && aliases.some((alias) => name === alias);
}

function normalizeRequiredCheckSpec(requiredCheck) {
  if (Array.isArray(requiredCheck)) {
    return {
      label: requiredCheck[0],
      aliases: requiredCheck,
      acceptedConclusions: ["success"],
      alternatives: [],
      blockingAliases: [],
      appId: GITHUB_ACTIONS_APP_ID,
    };
  }
  if (!requiredCheck || typeof requiredCheck !== "object" || !Array.isArray(requiredCheck.aliases)) {
    throw new Error("Required check specification is malformed.");
  }
  return {
    label: String(requiredCheck.label || requiredCheck.aliases[0] || "check"),
    aliases: requiredCheck.aliases,
    acceptedConclusions: requiredCheck.acceptedConclusions || ["success"],
    alternatives: Array.isArray(requiredCheck.alternatives) ? requiredCheck.alternatives : [],
    blockingAliases: Array.isArray(requiredCheck.blockingAliases) ? requiredCheck.blockingAliases : [],
    appId: Number(requiredCheck.appId || GITHUB_ACTIONS_APP_ID),
  };
}

function summarizeCheckCandidate(latestRuns, aliases, acceptedConclusions, appId = GITHUB_ACTIONS_APP_ID) {
  const candidates = latestRuns.filter((run) => checkRunMatchesAliases(run, aliases, appId));
  if (!candidates.length) {
    return { state: "missing", conclusion: null, run: null };
  }

  // Aliases identify one logical check. An older success never overrides a
  // newer failure/pending run, even when the workflow renamed the job.
  const run = candidates.reduce((previous, current) => {
    const key = item => item.created_at || item.started_at || item.completed_at || "";
    return key(current) > key(previous) || (key(current) === key(previous) && Number(current.id || 0) > Number(previous.id || 0)) ? current : previous;
  });
  const conclusion = String(run.conclusion || "").toLowerCase();
  if (String(run.status || "").toLowerCase() !== "completed") return {state:"pending", conclusion, run};
  if (acceptedConclusions.includes(conclusion)) return {state:"success", conclusion, run};
  if (conclusion === "skipped") return {state:"missing", conclusion, run};
  return {state:"failed", conclusion:conclusion || "unknown", run};
}

function summarizeRequiredCheckRuns(checkRuns, requiredAliases) {
  const summaries = [];
  // Filter by app before selecting the newest alias, so another app cannot
  // shadow the genuine check with a same-name run.
  const latestRuns = checkRuns;
  for (const requiredCheck of requiredAliases) {
    const spec = normalizeRequiredCheckSpec(requiredCheck);
    const blocker = summarizeCheckCandidate(latestRuns, spec.blockingAliases, [], spec.appId);
    if (blocker.state === "failed" || blocker.state === "pending") {
      summaries.push({ label: spec.label, ...blocker });
      continue;
    }
    const primary = summarizeCheckCandidate(latestRuns, spec.aliases, spec.acceptedConclusions, spec.appId);
    if (primary.state === "success" || primary.state === "failed" || primary.state === "pending") {
      summaries.push({ label: spec.label, ...primary });
      continue;
    }

    let alternativeSummary = null;
    for (const alternative of spec.alternatives) {
      const candidate = summarizeCheckCandidate(
        latestRuns,
        alternative.aliases || [],
        alternative.acceptedConclusions || ["success"],
        Number(alternative.appId || spec.appId),
      );
      if (candidate.state === "success") {
        alternativeSummary = candidate;
        break;
      }
      if (!alternativeSummary || candidate.state === "pending" || candidate.state === "failed") {
        alternativeSummary = candidate;
      }
    }
    if (!spec.alternatives.length && primary.conclusion === "skipped") {
      summaries.push({ label: spec.label, ...primary, state: "failed" });
    } else {
      summaries.push({ label: spec.label, ...(alternativeSummary || primary) });
    }
  }

  return summaries;
}

function formatCheckSummary(summaries) {
  return summaries
    .map((summary) => {
      if (summary.state === "success") {
        return `${summary.label}: ${summary.conclusion || "success"}`;
      }
      if (summary.state === "pending") {
        return `${summary.label}: pending (${summary.conclusion || "in progress"})`;
      }
      if (summary.state === "failed") {
        return `${summary.label}: failed (${summary.conclusion || "unknown"})`;
      }
      return `${summary.label}: missing`;
    })
    .join(", ");
}

function listActionRequiredRuns(projectRoot, repoSlug, headSha) {
  const payload = runGhApiJson(projectRoot, [
    `repos/${repoSlug}/actions/runs?head_sha=${headSha}&status=action_required&per_page=100`,
  ]);

  const runs = (Array.isArray(payload?.workflow_runs) ? payload.workflow_runs : [])
    .filter((run) => Number.isInteger(Number(run?.id)));
  const seen = new Set();
  return runs.filter((run) => {
    const id = Number(run.id);
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
}

function listWorkflowDefinitions(projectRoot, repoSlug) {
  const payload = runGhApiJson(projectRoot, [
    `repos/${repoSlug}/actions/workflows?per_page=100`,
  ]);
  return Array.isArray(payload?.workflows) ? payload.workflows : [];
}

function validateActionRequiredRuns(
  runs,
  workflows,
  prNumber,
  headSha,
  allowedWorkflowPaths = APPROVAL_WORKFLOW_PATHS,
  prIdentity = null,
) {
  const workflowById = new Map(
    workflows
      .filter((workflow) => Number.isInteger(Number(workflow?.id)))
      .map((workflow) => [Number(workflow.id), workflow]),
  );
  const validated = [];

  for (const run of runs) {
    const runId = Number(run?.id);
    const workflowId = Number(run?.workflow_id);
    const runPath = typeof run?.path === "string" ? run.path : "";
    const workflow = workflowById.get(workflowId);
    const prNumbers = Array.isArray(run?.pull_requests)
      ? run.pull_requests.map((entry) => Number(entry?.number)).filter(Number.isInteger)
      : [];
    const reasons = [];

    if (!Number.isInteger(runId) || runId <= 0) {
      reasons.push("missing run ID");
    }
    if (!workflow || !Number.isInteger(workflowId)) {
      reasons.push("workflow ID is not present in the trusted workflow inventory");
    }
    if (!allowedWorkflowPaths.has(runPath)) {
      reasons.push(`workflow path ${runPath || "<missing>"} is not allowlisted`);
    }
    if (workflow && (workflow.path !== runPath || !allowedWorkflowPaths.has(workflow.path))) {
      reasons.push("workflow ID/path mapping does not match the allowlist");
    }
    if (workflow && workflow.state !== "active") {
      reasons.push(`workflow is not active (${workflow.state || "missing state"})`);
    }
    if (run?.event !== "pull_request") {
      reasons.push(`event is ${run?.event || "missing"}, not pull_request`);
    }
    if (run?.head_sha !== headSha) {
      reasons.push("head SHA does not match the captured pull request head");
    }
    if (!prNumbers.includes(prNumber)) {
      const identityValues = [
        run?.head_branch,
        run?.head_repository?.full_name,
        run?.repository?.full_name,
        prIdentity?.headRefName,
        prIdentity?.headRepository,
        prIdentity?.baseRepository,
      ];
      const canBindEmptyMetadata = Array.isArray(run?.pull_requests)
        && run.pull_requests.length === 0
        && identityValues.every((value) => typeof value === "string" && value.length > 0)
        && run?.head_branch === prIdentity.headRefName
        && run?.head_repository?.full_name === prIdentity.headRepository
        && run?.repository?.full_name === prIdentity.baseRepository;
      if (!canBindEmptyMetadata) {
        reasons.push(`pull request metadata does not contain #${prNumber} and the exact fork identity does not match`);
      }
    }
    if (reasons.length) {
      throw new Error(`Refusing workflow run ${runId || "<unknown>"}: ${reasons.join("; ")}.`);
    }
    validated.push(run);
  }

  return validated;
}

function approveWorkflowRun(projectRoot, repoSlug, run) {
  runCommand(
    "gh",
    ["api", "-X", "POST", `repos/${repoSlug}/actions/runs/${run.id}/approve`],
    projectRoot,
  );
}

function isSameRepositoryPullRequest(repoSlug, prDetails) {
  const headRepository = prDetails?.headRepository?.nameWithOwner;
  return typeof headRepository === "string"
    && headRepository.toLowerCase() === String(repoSlug || "").toLowerCase();
}

function approveActionRequiredRuns(projectRoot, repoSlug, prDetails, options = {}) {
  const prNumber = Number(prDetails?.number);
  const tuple = pullRequestTuple(prDetails);
  const { baseOid, headOid } = tuple;
  const dependencies = options.dependencies || {};
  const fetchObjects = dependencies.fetchPullRequestObjects || fetchPullRequestObjects;
  const getMergeBase = dependencies.resolveMergeBase || resolveMergeBase;
  const readRecords = dependencies.readRawChangeRecords || readRawChangeRecords;
  const getSizes = dependencies.resolveBlobSizes || resolveBlobSizes;
  const classifyRecords = dependencies.classifyChangeRecords || classifyChangeRecords;
  const recomputeEvidence = dependencies.recomputeChangedSkillEvidence || recomputeChangedSkillEvidence;
  const getCurrentDetails = dependencies.loadPullRequestDetails || loadPullRequestDetails;
  const getRuns = dependencies.listActionRequiredRuns || listActionRequiredRuns;
  const getWorkflows = dependencies.listWorkflowDefinitions || listWorkflowDefinitions;
  const approveRun = dependencies.approveWorkflowRun || approveWorkflowRun;

  if (!Number.isInteger(prNumber) || prNumber <= 0) {
    throw new Error("Pull request number is required for workflow approval.");
  }

  fetchObjects(projectRoot, baseOid, headOid, dependencies);
  const mergeBaseOid = getMergeBase(projectRoot, baseOid, headOid, dependencies);
  const records = readRecords(projectRoot, mergeBaseOid, headOid, dependencies);
  if (options.requireSubmission) assertSubmissionReady(records, prDetails);
  const sameRepository = isSameRepositoryPullRequest(repoSlug, prDetails);
  const reviewedHeads = new Set(options.reviewedHeads || []);
  const repositoryOwner = String(repoSlug || "").split("/")[0].toLowerCase();
  const ownerIdentity = sameRepository && String(prDetails?.author?.login || "").toLowerCase() === repositoryOwner;
  const ownerAuthorizedSensitiveChange = ownerIdentity && reviewedHeads.has(headOid);
  const reviewedIdentity = {
    pr: prNumber, baseRepository: repoSlug,
    headRepository: prDetails?.headRepository?.nameWithOwner, head: headOid,
  };
  const reviewedSkillRoots = resolveReviewedSkillRoots(projectRoot, reviewedIdentity);
  const reviewedSupportPaths = resolveReviewedSupportPaths(projectRoot, reviewedIdentity);
  const policyOptions = { reviewedSkillRoots, reviewedSupportPaths };
  const preliminaryPolicy = records.length === 0
    ? emptyChangePolicy()
    : classifyRecords(records, { requireBlobSizes: false, ...policyOptions });
  if (!preliminaryPolicy?.approvalSafe && !ownerAuthorizedSensitiveChange) {
    const reasons = Array.isArray(preliminaryPolicy?.reasons) && preliminaryPolicy.reasons.length
      ? preliminaryPolicy.reasons.slice(0, 12).join(", ")
      : "unclassified local diff";
    throw failure(ownerIdentity ? "REVIEW_REQUIRED" : "POLICY_BLOCKED", `PR #${prNumber} local base-to-head diff is not fork-approval-safe: ${reasons}.` +
      (ownerIdentity ? ` Owner review of --reviewed-head ${headOid} is required before this sensitive change can proceed.` : ""));
  }
  const blobSizes = records.length === 0 ? new Map() : getSizes(projectRoot, records, dependencies);
  const policy = records.length === 0 ? emptyChangePolicy() : classifyRecords(records, { blobSizes, licenseContents: (dependencies.resolveLicenseContents || resolveLicenseContents)(projectRoot, records), ...policyOptions });
  if (!policy?.approvalSafe && !ownerAuthorizedSensitiveChange) {
    const reasons = Array.isArray(policy?.reasons) && policy.reasons.length
      ? policy.reasons.slice(0, 12).join(", ")
      : "unclassified local diff";
    throw failure(ownerIdentity ? "REVIEW_REQUIRED" : "POLICY_BLOCKED", `PR #${prNumber} local base-to-head diff is not fork-approval-safe: ${reasons}.` +
      (ownerIdentity ? ` Owner review of --reviewed-head ${headOid} is required before this sensitive change can proceed.` : ""));
  }

  const evaluatorOid = assertFullSha(
    options.evaluatorOid || dependencies.getEvaluatorOid?.(projectRoot),
    "Trusted evaluator SHA",
  );
  const evidenceInput = { evaluatorOid, mergeBaseOid, headOid, rawRecords: records };
  const evidenceKey = crypto.createHash("sha256").update(JSON.stringify({ repoSlug, ...evidenceInput })).digest("hex");
  let evidence = options.stateStore?.readEvidence(evidenceKey);
  if (!evidence) {
    evidence = recomputeEvidence(projectRoot, evidenceInput, {
      ...dependencies,
      evaluatorCache: options.evaluatorCache || dependencies.evaluatorCache,
    });
    options.stateStore?.writeEvidence(evidenceKey, evidence);
  }
  if (evidence.blocking) {
    const reasons = evidence.reasons.slice(0, 12).join(", ") || "unspecified regression";
    throw new Error(`PR #${prNumber} trusted changed-skill evidence is blocking: ${reasons}.`);
  }

  // Safe analysis may start before semantic review. Sensitive owner changes
  // still require the explicit attestation above; this does not authorize merge.
  if (policy.requiresHumanReview && !reviewedHeads.has(headOid) && !policy.approvalSafe) {
    throw failure("REVIEW_REQUIRED",
      `PR #${prNumber} changes canonical skill content. Re-run with --reviewed-head ${headOid} after reviewing that exact full SHA.`,
    );
  }

  const workflows = getWorkflows(projectRoot, repoSlug);
  const excludedRunIds = new Set((options.excludedRunIds || []).map(Number));
  const runs = getRuns(projectRoot, repoSlug, headOid)
    .filter((run) => !excludedRunIds.has(Number(run?.id)));
  const validatedRuns = validateActionRequiredRuns(
    runs,
    workflows,
    prNumber,
    headOid,
    options.allowedWorkflowPaths || APPROVAL_WORKFLOW_PATHS,
    {
      headRefName: prDetails.headRefName,
      headRepository: prDetails.headRepository?.nameWithOwner,
      baseRepository: repoSlug,
    },
  );

  assertUnchangedTuple(
    getCurrentDetails(projectRoot, repoSlug, prNumber),
    tuple,
    "before approvals",
    prNumber,
  );
  const assertApprovalCurrent = () => {
    const current = getCurrentDetails(projectRoot, repoSlug, prNumber);
    if (current.number !== prNumber || typeof current.body !== "string" || typeof current.isDraft !== "boolean")
      throw failure("PR_CHANGED", "Workflow approval PR identity changed or is incomplete");
    assertPendingPullRequest(current, tuple, prNumber);
  };
  if (!options.dryRun) {
    if (validatedRuns.length) options.beforeApproval?.();
    for (const run of validatedRuns) {
      if (options.beforeApproval) assertApprovalCurrent();
      try {
        approveRun(projectRoot, repoSlug, run);
      } catch (error) {
        throw failure("WRITE_UNCERTAIN",
          `PR #${prNumber} workflow run ${run.id} approval response unavailable: ${error.message}. Read back the run before resuming.`);
      }
    }
  }
  if (options.beforeApproval && validatedRuns.length) {
    options.beforeApproval();
    assertApprovalCurrent();
  }
  assertUnchangedTuple(
    getCurrentDetails(projectRoot, repoSlug, prNumber),
    tuple,
    "after approvals",
    prNumber,
  );

  return {
    tuple,
    evaluatorOid,
    mergeBaseOid,
    evidence,
    records,
    policy,
    sameRepository,
    runs: validatedRuns,
    approvedRuns: options.dryRun ? [] : validatedRuns,
  };
}

function listCheckRuns(projectRoot, repoSlug, headSha, dependencies = {}) {
  const pages = (dependencies.runGhApiJson || runGhApiJson)(projectRoot, [
    `repos/${repoSlug}/commits/${headSha}/check-runs?per_page=100`,
  ], {paginate:true, slurp:true});
  if (!Array.isArray(pages) || !pages.length || pages.some(page => !Array.isArray(page?.check_runs))) {
    throw failure("INVALID_RESPONSE", "Invalid check-runs response; stop and fetch fresh evidence, never assume an empty CI queue.");
  }
  return pages.flatMap(page => page.check_runs);
}

async function waitForRequiredChecks(
  projectRoot,
  repoSlug,
  headSha,
  requiredAliases,
  pollSeconds,
  maxAttempts = 180,
  onPending = null,
  dependencies = {},
) {
  const startedAt = new Date().toISOString();
  const startMs = Date.now();
  let attempts = 0;
  let sleepMs = 0;
  let scheduledSleepMs = 0;
  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      attempts = attempt;
      const checkRuns = (dependencies.listCheckRuns || listCheckRuns)(projectRoot, repoSlug, headSha);
      const summaries = summarizeRequiredCheckRuns(checkRuns, requiredAliases);
      const pending = summaries.filter((summary) => summary.state === "pending" || summary.state === "missing");
      const failed = summaries.filter((summary) => summary.state === "failed");

      console.log(`[merge-batch] Checks for ${headSha}: ${formatCheckSummary(summaries)}`);

      if (failed.length) {
        throw failure("CI_FAILED",
          `Required checks failed for ${headSha}: ${failed.map((item) => `${item.label} (${item.conclusion || "failed"})`).join(", ")}`,
        );
      }

      if (!pending.length) {
        return summaries;
      }

      if (onPending) await onPending();
      if (attempt < maxAttempts) {
        const sleepStart = Date.now();
        scheduledSleepMs += pollSeconds * 1000;
        await (dependencies.sleep || (ms => new Promise(resolve => setTimeout(resolve, ms))))(pollSeconds * 1000);
        sleepMs += Math.max(0, Date.now() - sleepStart);
      }
    }

    throw failure("CI_WAIT_TIMEOUT", `Timed out waiting for required checks on ${headSha}.`);
  } finally {
    if (typeof dependencies.onWaitMetrics === "function") {
      dependencies.onWaitMetrics({
        headSha,
        startedAt,
        completedAt: new Date().toISOString(),
        elapsedMs: Math.max(0, Date.now() - startMs),
        sleepMs,
        scheduledSleepMs,
        attempts,
        pollSeconds,
      });
    }
  }
}

function assertPendingPullRequest(current, expected, prNumber) {
  assertUnchangedTuple(current, expected, "while waiting for checks", prNumber);
  if (current.state !== "OPEN") throw new Error(`PR #${prNumber} is no longer open; refresh its state before resuming.`);
  if (mergeableIsConflict(current)) throw new Error(`PR #${prNumber} has conflicts while waiting; repair before resuming.`);
  if (String(current.mergeStateStatus).toUpperCase() === "BEHIND")
    throw new Error(`PR #${prNumber} is BEHIND main while waiting; align the observed head before resuming.`);
}

function mergePullRequestImmediately(projectRoot, repoSlug, prDetails, dependencies = {}) {
  const execute = dependencies.runCommand || runCommand;
  const headOid = assertFullSha(prDetails?.headRefOid, `PR #${prDetails?.number} head SHA`);
  const payload = JSON.stringify({
    merge_method: "squash",
    sha: headOid,
    commit_title: buildSquashMergeSubject(prDetails),
    commit_message: buildSquashMergeBody(prDetails, dependencies.coauthors),
  });
  let stdout;
  try {
    stdout = execute(
      "gh",
      ["api", `repos/${repoSlug}/pulls/${prDetails.number}/merge`, "-X", "PUT", "--input", "-"],
      projectRoot,
      { capture: true, input: payload },
    );
  } catch (error) {
    throw failure("WRITE_UNCERTAIN", `PR #${prDetails.number} merge response unavailable: ${error.message}. Read back the PR before resuming; the request is never retried automatically.`);
  }
  let response;
  try {
    response = JSON.parse(stdout || "null");
  } catch (error) {
    throw failure("WRITE_UNCERTAIN", `PR #${prDetails.number} merge endpoint returned invalid JSON: ${error.message}`);
  }
  if (response?.merged !== true || !FULL_SHA_PATTERN.test(String(response?.sha || ""))) {
    if(response?.merged !== false) throw failure("WRITE_UNCERTAIN", `PR #${prDetails.number} merge endpoint returned incomplete evidence; read current PR state before resuming.`);
    throw new Error(
      `PR #${prDetails.number} was not merged immediately: ${response?.message || "merge endpoint returned merged=false"}.`,
    );
  }
  return response;
}

function gitCheckoutMain(projectRoot) {
  runCommand("git", ["checkout", "main"], projectRoot);
}

function gitPullMain(projectRoot) {
  runCommand("git", ["pull", "--ff-only", "origin", "main"], projectRoot);
}

async function mergePullRequest(projectRoot, repoSlug, prNumber, options) {
  const prDetails = loadPullRequestDetails(projectRoot, repoSlug, prNumber);

  console.log(`[merge-batch] PR #${prNumber}: ${prDetails.title}`);

  assertNotDraft(prDetails);
  if (mergeableIsConflict(prDetails)) {
    throw new Error(`PR #${prNumber} is in conflict state; resolve conflicts on the PR branch before merging.`);
  }

  if (String(prDetails.mergeStateStatus).toUpperCase() === "BEHIND")
    throw new Error(`PR #${prNumber} is BEHIND main; explicitly align its observed head before waiting for checks.`);

  const approval = approveActionRequiredRuns(projectRoot, repoSlug, prDetails, {
    dryRun: options.dryRun,
    stateStore: options.stateStore,
    evaluatorOid: options.evaluatorOid,
    evaluatorCache: options.evaluatorCache,
    reviewedHeads: options.reviewedHeads,
    excludedRunIds: [],
    dependencies: options.approvalDependencies,
  });
  assertSubmissionReady(approval.records, prDetails);
  const headSha = prDetails.headRefOid;
  const currentReviewedHeads = new Set(options.reviewedHeads || []);
  const receiptEligible = canUseSkillReceipt(approval.records, currentReviewedHeads, headSha, prNumber);
  if (options.stateStore && receiptEligible) {
    const skillIds = reviewedSkillIds(approval.records);
    const content = fingerprint(projectRoot, headSha, options.evaluatorOid, skillIds);
    if (currentReviewedHeads.has(headSha) && options.reviewer && options.reviewEvidence) {
      options.stateStore.saveReview({ fingerprint: content, reviewedHead: headSha, outcome: "approved",
        reviewer: options.reviewer, evidence: options.reviewEvidence });
    } else {
      const reused = options.stateStore.reuseReview(content, headSha);
      if (reused) {
        currentReviewedHeads.add(reused.reviewedHead);
        console.log(`[merge-batch] PR #${prNumber}: authenticated bundle review reused from ${reused.reusedFrom}.`);
      }
    }
  }
  if (approval.policy.requiresHumanReview && !receiptEligible
      && !currentReviewedHeads.has(headSha)) {
    throw failure("REVIEW_REQUIRED", `PR #${prNumber} requires --reviewed-head ${headSha} before merge.`);
  }
  const approvedRuns = approval.approvedRuns;
  const approvedRunIds = new Set(approvedRuns.map(run => run.id));
  prDetails.hasSkillChanges = approval.records.some(isSkillContentRecord);
  if (approvedRuns.length) {
    console.log(
      `[merge-batch] PR #${prNumber}: approved ${approvedRuns.length} fork run(s) waiting on action_required.`,
    );
  }

  const requiredCheckAliases = getRequiredCheckAliases(prDetails, currentReviewedHeads);
  let waitMetrics = null;
  if (!options.dryRun) {
    await waitForRequiredChecks(projectRoot, repoSlug, headSha, requiredCheckAliases, options.pollSeconds, 180, () => {
      const current = loadPullRequestDetails(projectRoot, repoSlug, prNumber);
      assertPendingPullRequest(current, approval.tuple, prNumber);
      if (!listActionRequiredRuns(projectRoot, repoSlug, headSha).length) return;
      const additional = approveActionRequiredRuns(projectRoot, repoSlug, loadPullRequestDetails(projectRoot, repoSlug, prNumber), {
        evaluatorOid: options.evaluatorOid, evaluatorCache: options.evaluatorCache, reviewedHeads: options.reviewedHeads, stateStore: options.stateStore,
        dependencies: options.approvalDependencies, excludedRunIds: [...approvedRunIds],
      });
      for (const run of additional.approvedRuns) approvedRunIds.add(run.id);
    }, { onWaitMetrics: (metrics) => { waitMetrics = metrics; } });
  }

  if (options.dryRun) {
    console.log(`[merge-batch] PR #${prNumber}: dry run complete, skipping merge and post-merge sync.`);
    return {
      prNumber,
      merged: false,
      approvedRuns: [],
      followUp: { changed: false },
    };
  }

  const coauthors = readCoauthorTrailers(projectRoot, approval.tuple.baseOid, headSha);
  if (options.beforeMerge) options.beforeMerge();
  assertUnchangedTuple(
    loadPullRequestDetails(projectRoot, repoSlug, prNumber),
    approval.tuple,
    "immediately before merge",
    prNumber,
  );
  assertEffectiveMainProtection(
    projectRoot,
    repoSlug,
    options.protectionDependencies,
  );
  mergePullRequestImmediately(projectRoot, repoSlug, prDetails, { ...options.mergeDependencies, coauthors });
  const merged = true;

  console.log(`[merge-batch] PR #${prNumber}: merged.`);

  gitCheckoutMain(projectRoot);
  gitPullMain(projectRoot);
  const followUp = { changed: false, distributionSnapshotDeferred: true };
  console.log(`[merge-batch] PR #${prNumber}: distribution snapshots will be refreshed by the next protected release PR.`);

  return {
    prNumber,
    merged,
    approvedRuns: approvedRuns.map((run) => run.id),
    followUp,
    waitMetrics,
  };
}

function continueForkApproval(projectRoot, repoSlug, prNumber, details, options) {
  const tuple = pullRequestTuple(details);
  if (details.number !== prNumber || typeof details.isDraft !== "boolean" ||
      typeof details.body !== "string" || tuple.baseOid !== options.evaluatorOid)
    throw failure("PR_CHANGED", `PR #${prNumber} no longer matches the protected main approval context`);
  assertPendingPullRequest(details, options.expectedApproval || tuple, prNumber);
  assertNotDraft(details);

  const approval = approveActionRequiredRuns(projectRoot, repoSlug, details, {
    ...options,
    dependencies: options.approvalDependencies,
    beforeApproval: options.assertApprovalMain,
    requireSubmission: true,
  });
  return {
    prNumber, headSha: tuple.headOid, prepared: true, merged: false, status: "pending",
    reviewAttested: (options.reviewedHeads || []).includes(tuple.headOid),
    approvedRuns: approval.approvedRuns.map(run => run.id),
  };
}

function prepareBatch(projectRoot, repoSlug, prNumbers, options, dependencies = {}) {
  const load = dependencies.load || loadPullRequestDetails;
  const approve = dependencies.approve || approveActionRequiredRuns;
  const ownCache = !options.evaluatorCache;
  const evaluatorCache = options.evaluatorCache || createTrustedEvaluatorCache();
  try {
    return prNumbers.map((prNumber) => {
      let details;
      try {
      details = load(projectRoot, repoSlug, prNumber);
      if(details.state!=="OPEN") throw failure("PR_NOT_OPEN", `PR #${prNumber} is ${details.state || "unknown"}; intake requires an OPEN PR before analysis or review.`);
      assertNotDraft(details);
      if (mergeableIsConflict(details)) throw new Error(`PR #${prNumber} has conflicts`);
      if (String(details.mergeStateStatus).toUpperCase() === "BEHIND") throw new Error(`PR #${prNumber} is BEHIND main; align the observed head once before checks`);
      const approval = approve(projectRoot, repoSlug, details, {
        dryRun: options.dryRun, evaluatorOid: options.evaluatorOid,
        evaluatorCache,
        reviewedHeads: options.reviewedHeads, dependencies: options.approvalDependencies,
      });
      assertSubmissionReady(approval.records, details);
      return { prNumber, merged: false, approvedRuns: approval.approvedRuns.map((run) => run.id),
        headSha: details.headRefOid, prepared: true, reviewAttested: (options.reviewedHeads || []).includes(details.headRefOid) };
      } catch (error) {
        return { prNumber, headSha: details?.headRefOid, merged: false, status: "blocked", reason: error.message, ...describeFailure(error) };
      }
    });
  } finally {
    if (ownCache) evaluatorCache.cleanup();
  }
}
function assertEvaluatorCompatible(projectRoot, loadedOid, currentOid, execute = runCommand) {
  if (loadedOid === currentOid) return;
  const paths = execute("git", ["diff", "--name-only", loadedOid, currentOid, "--"], projectRoot, {capture:true}).trim().split("\n");
  if (paths.some(file => /^(?:tools\/|\.github\/|AGENTS\.md$|package(?:-lock)?\.json$|skills\/antigravity-maintainer-batch-release\/)/.test(file)))
    throw new Error("Trusted evaluator contract changed during the batch; restart from refreshed protected main");
}
async function runBatch(projectRoot, prNumbers, options = {}) {
  const release = options.stateDir ? openStore(options.stateDir, projectRoot).acquireLock('merge') : () => {};
  try { return await runBatchUnlocked(projectRoot, prNumbers, options); }
  finally { release(); }
}

async function runBatchUnlocked(projectRoot, prNumbers, options = {}) {
  if (options.approvalOnly && (options.prepareOnly || options.dryRun || prNumbers.length !== 1))
    throw new Error("--approve-only requires one PR and cannot be combined with --prepare-only or --dry-run");
  // Programmatic callers bypass parseArgs; retain the same bounded polling cadence.
  options = { ...options, pollSeconds: Number.isFinite(options.pollSeconds) && options.pollSeconds > 0
    ? options.pollSeconds : DEFAULT_POLL_SECONDS };
  const dependencies = options.batchDependencies || {};
  const readRepo = dependencies.readRepositorySlug || readRepositorySlug;
  const trustedMain = dependencies.ensureTrustedMain || ensureTrustedMain;
  const protection = dependencies.assertEffectiveMainProtection || assertEffectiveMainProtection;
  const compatibleEvaluator = dependencies.assertEvaluatorCompatible || assertEvaluatorCompatible;
  const loadPr = dependencies.loadPullRequestDetails || loadPullRequestDetails;
  const mergePr = dependencies.mergePullRequest || mergePullRequest;
  const execute = dependencies.runCommand || runCommand;
  const repoSlug = readRepo(projectRoot);
  const results = [];

  const evaluatorOid = trustedMain(projectRoot, options.mainDependencies);
  if (!options.dryRun) {
    protection(projectRoot, repoSlug, options.protectionDependencies);
  }

  if (options.prepareOnly || options.dryRun) {
    return prepareBatch(projectRoot, repoSlug, prNumbers, { ...options, evaluatorOid });
  }
  const stateStore = options.stateDir ? openStore(options.stateDir, projectRoot) : null;
  const batchId = crypto.createHash("sha256").update(JSON.stringify({ repoSlug, prs: [...prNumbers].sort((a,b) => a-b) })).digest("hex");
  const prior = stateStore?.readBatch(batchId);
  const state = { schemaVersion: 1, repoSlug, prs: prNumbers,
    startedAt: prior?.startedAt || new Date().toISOString(), attempts: [...(prior?.attempts || []).slice(-99)], results: [] };
  const attempt = { startedAt: new Date().toISOString(), evaluatorOid, results: [] };
  state.attempts.push(attempt);
  const save = () => stateStore?.writeBatch(batchId, state);
  save();
  const coordination = options.coordination;
  const lease = coordination && prNumbers.length > 1 ? coordination.beginBatch(repoSlug, evaluatorOid, prNumbers) : null;
  const ownCache = !options.evaluatorCache;
  const evaluatorCache = options.evaluatorCache || createTrustedEvaluatorCache();
  let success = false;
  try {
    for (const prNumber of prNumbers) {
      // Re-fetch even when the journal says merged: persisted state never grants
      // authority. A crash after GitHub accepted a merge is safe to resume.
      if (lease) coordination.assertBatch(repoSlug, lease);
      const currentEvaluator = trustedMain(projectRoot, options.mainDependencies);
      compatibleEvaluator(projectRoot, evaluatorOid, currentEvaluator);
      let result;
      let details;
      try {
        details = loadPr(projectRoot, repoSlug, prNumber);
        if (details.baseRefName !== "main") throw new Error(`PR #${prNumber} must target main`);
        if (details.state === "MERGED") {
          const mergeSha = assertFullSha(details.mergeCommit?.oid, "Merged PR commit");
          execute("git", ["merge-base", "--is-ancestor", mergeSha, currentEvaluator], projectRoot);
          result = { prNumber, merged: true, status: "already-merged", mergeSha };
        } else {
          if (details.state !== "OPEN") throw new Error(`PR #${prNumber} is not open`);
          const gateOptions = {
            ...options, stateStore, evaluatorOid: currentEvaluator, evaluatorCache,
            beforeMerge: lease ? () => coordination.assertBatch(repoSlug, lease) : undefined,
          };
          if (options.approvalOnly) {
            result = continueForkApproval(projectRoot, repoSlug, prNumber, details, {
              ...gateOptions,
              assertApprovalMain: () => {
                if (trustedMain(projectRoot, options.mainDependencies) !== currentEvaluator)
                  throw failure("PR_CHANGED", "Protected main changed during workflow approval");
                protection(projectRoot, repoSlug, options.protectionDependencies);
              },
            });
          } else {
            result = await mergePr(projectRoot, repoSlug, prNumber, gateOptions);
            result.status = "merged";
          }
        }
      } catch (error) {
        result = { prNumber, headSha: details?.headRefOid, merged: false, status: "blocked", reason: error.message, ...describeFailure(error) };
        console.error(`[merge-batch] PR #${prNumber}: ${error.message}; continuing independent PRs.`);
      }
      results.push(result);
      attempt.results.push({ ...result, completedAt: new Date().toISOString() });
      state.results = results;
      save();
    }
    success = results.every(result => result.merged);
    return results;
  } finally {
    if (ownCache) evaluatorCache.cleanup();
    attempt.completedAt = new Date().toISOString();
    attempt.success = success;
    save();
    if (lease) coordination.finishBatch(repoSlug, lease, success);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const projectRoot = findProjectRoot(__dirname);
  const prNumbers = parsePrList(args.prs);

  if (args.dryRun) {
    console.log(`[merge-batch] Dry run for PRs: ${prNumbers.join(", ")}`);
  }

  const results = await runBatch(projectRoot, prNumbers, {
    dryRun: args.dryRun,
    prepareOnly: args.prepareOnly,
    approvalOnly: args.approvalOnly,
    pollSeconds: args.pollSeconds,
    reviewedHeads: args.reviewedHeads,
    stateDir: args.stateDir, reviewer: args.reviewer, reviewEvidence: args.reviewEvidence,
  });

  if (results.some(result => result.status === "blocked")) process.exitCode = 1;
  console.log(
    `[merge-batch] Processed ${results.length} PR(s): ${results.map((result) => `#${result.prNumber}`).join(", ")}`,
  );
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`[merge-batch] ${error.message}`);
    process.exit(1);
  });
}

module.exports = {
  EVIDENCE_TIMEOUT_MS,
  approvalWorkflowPaths: APPROVAL_WORKFLOW_PATHS,
  approveActionRequiredRuns,
  approveWorkflowRun,
  assertEffectiveMainProtection,
  assertFullSha,
  assertUnchangedTuple,
  assertSubmissionReady,
  assertPendingPullRequest,
  buildSquashMergeBody,
  buildSquashMergeSubject,
  readCoauthorTrailers,
  checkRunMatchesAliases,
  ensureOnMainAndClean,
  ensureTrustedMain,
  extractSummaryBlock,
  formatCheckSummary,
  fetchPullRequestObjects,
  getRequiredCheckAliases,
  isSkillContentRecord,
  reviewedSkillIds,
  canUseSkillReceipt,
  gitCheckoutMain,
  gitPullMain,
  listActionRequiredRuns,
  listCheckRuns,
  listWorkflowDefinitions,
  loadEffectiveMainProtection,
  loadPullRequestDetails,
  mergePullRequest,
  mergePullRequestImmediately,
  mergeableIsConflict,
  parseArgs,
  parsePrList,
  parseRawDiff,
  pullRequestTuple,
  readRawChangeRecords,
  readRepositorySlug,
  recomputeChangedSkillEvidence,
  createTrustedEvaluatorCache,
  resolveMergeBase,
  rulesetAppliesToMain,
  runCommand,
  runCommandBuffer,
  assertEvaluatorCompatible,
  prepareBatch,
  runBatch,
  selectLatestCheckRuns,
  stripDisallowedCoauthorTrailers,
  summarizeRequiredCheckRuns,
  validateActionRequiredRuns,
  validateChangedSkillEvidence,
  validateEffectiveMainProtection,
  waitForRequiredChecks,
  resolveBlobSizes,
};
