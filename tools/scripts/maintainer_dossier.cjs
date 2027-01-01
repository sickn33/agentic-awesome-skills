#!/usr/bin/env node
// Builds review material only; never edits the protected exception ledger or approves runs.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { startChecks, chainguard } = require("../lib/chainguard-dossier");
const { startSnapshot, codeRabbit } = require("../lib/coderabbit-dossier");
const { startSkillSpector, skillSpector } = require("../lib/skillspector-dossier");
const { promisify } = require("node:util");
const { spawnSync, execFile } = require("node:child_process");
const { decodeGitPath, parseRawDiff, splitNulFields } = require("../lib/git-raw-diff");
const { resolveBlobSizes } = require("../lib/git-blob-sizes");
const { resolveLicenseContents } = require("../lib/skill-license");
const { classifyChangeRecords } = require("../lib/workflow-contract");
const execAsync = promisify(execFile);
const ROOT = path.resolve(__dirname, "../..");
function execute(command, args, options = {}) {
  const r = spawnSync(command, args, {
    cwd: options.cwd || ROOT,
    encoding: options.binary ? null : "utf8",
    input: options.input,
    timeout: 60000,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (r.error || r.status !== 0) throw new Error(r.stderr || String(r.error));
  return r.stdout;
}
function relevantSkillPaths(records) {
  return [
    ...new Set(
      (records || [])
        .flatMap((record) =>
          record.status === "C"
            ? [record.new_path]
            : [record.old_path, record.new_path],
        )
        .filter(
          (file) =>
            typeof file === "string" &&
            /^skills\/[^/]+\//.test(file) &&
            !file.split("/").some((segment) => segment === "." || segment === ".."),
        ),
    ),
  ];
}

function relevantSkillSubtrees(records) {
  return [
    ...new Set(
      relevantSkillPaths(records).map((file) =>
        file.split("/").slice(0, 2).join("/"),
      ),
    ),
  ].sort();
}

const MAX_REVIEW_BLOB = 1024 * 1024;

function listTree(ref, subtrees, run = execute, cwd = ROOT) {
  if (!subtrees.length) return [];
  const output = run("git", ["--literal-pathspecs", "ls-tree", "-r", "-t", "-l", "-z", ref, "--", ...subtrees], { binary: true, cwd });
  return splitNulFields(Buffer.from(output), { allowEmpty: true }).map((entry) => {
    const tab = entry.indexOf(9);
    const match = tab < 0 ? null : entry.subarray(0, tab).toString("latin1").match(
      /^([0-7]{6}) (blob|tree|commit) ([a-f0-9]{40}|[a-f0-9]{64}) +([0-9]+|-)$/,
    );
    if (!match) throw new Error("Malformed Git tree");
    return {
      mode: match[1],
      type: match[2],
      oid: match[3],
      size: match[4] === "-" ? null : Number(match[4]),
      path: decodeGitPath(entry.subarray(tab + 1)),
    };
  });
}

function readBlobBatch(files, consume, run = execute, cwd = ROOT) {
  const maxBatchBytes = 8 * 1024 * 1024;
  for (let start = 0; start < files.length;) {
    let end = start, expectedBytes = 0;
    while (end < files.length) {
      const { oid, size } = files[end];
      if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(oid) || !Number.isSafeInteger(size) || size < 0 || size > MAX_REVIEW_BLOB)
        throw new Error("Invalid or oversized immutable review blob");
      if (expectedBytes + size + 96 > maxBatchBytes) break;
      expectedBytes += size + 96;
      end++;
    }
    const batch = files.slice(start, end);
    const input = batch.map(({ oid }) => oid + "\n").join("");
    const output = run("git", ["cat-file", "--batch"], { binary: true, input, cwd });
    let cursor = 0;
    for (const file of batch) {
      const newline = output.indexOf(10, cursor);
      const header = newline < 0 ? "" : output.subarray(cursor, newline).toString("latin1");
      const finish = newline + 1 + file.size;
      if (header !== `${file.oid} blob ${file.size}` || output[finish] !== 10)
        throw new Error(`Cannot read immutable review blob ${file.oid}: missing or malformed Git object`);
      consume(file, output.subarray(newline + 1, finish));
      cursor = finish + 1;
    }
    if (cursor !== output.length) throw new Error("Unexpected trailing Git blob output");
    start = end;
  }
}

function collectSkillTrees(ref, records, run = execute) {
  const changedPaths = relevantSkillPaths(records);
  const entries = listTree(ref, relevantSkillSubtrees(records), run);
  const trees = new Map(entries.filter((entry) => entry.type === "tree").map((entry) => [entry.path, entry.oid]));
  const files = entries.filter((entry) => entry.type !== "tree");
  const manifests = new Set(files.filter((file) => file.path.endsWith("/SKILL.md")).map((file) => file.path));
  const roots = new Set();
  for (const file of changedPaths) {
    for (let root = path.posix.dirname(file); root.startsWith("skills/"); root = path.posix.dirname(root)) {
      if (manifests.has(root + "/SKILL.md")) roots.add(root);
    }
  }
  const collected = [...roots].sort().map((root) => {
    if (!trees.has(root)) throw new Error(`Cannot resolve immutable skill tree ${root}`);
    return { root, tree: trees.get(root), files: files.filter((file) => file.path.startsWith(root + "/")) };
  });
  const readable = new Map();
  for (const { files: members } of collected) {
    for (const file of members) {
      if (file.type === "blob" && file.mode === "100644" && file.size <= MAX_REVIEW_BLOB) readable.set(file.oid, file);
    }
  }
  const hashes = new Map();
  readBlobBatch([...readable.values()], (file, bytes) => {
    hashes.set(file.oid, crypto.createHash("sha256").update(bytes).digest("hex"));
  }, run);
  for (const record of collected) {
    record.files = record.files.map((file) => file.type === "blob" && file.mode === "100644" && file.size <= MAX_REVIEW_BLOB && hashes.has(file.oid)
      ? { ...file, sha256: hashes.get(file.oid) }
      : { ...file, readable: false });
  }
  return collected;
}

// Keep GitHub reads asynchronous so the optional batch can finish while the
// existing PR identity checks run. Git object inspection remains sequential.
function runDossierCommand(command, args, options) {
  if (command !== "gh" && !(command === "git" && args[0] === "fetch")) return execute(command, args, options);
  return execAsync(command, args, {
    cwd: ROOT, timeout: 60000, maxBuffer: 32 * 1024 * 1024,
  }).then(({ stdout }) => stdout);
}

function buildDossier(
  prs,
  repo = "sickn33/agentic-awesome-skills",
  run = runDossierCommand,
  start = startSnapshot,
  scanner = startSkillSpector,
) {
  if (
    !Array.isArray(prs) ||
    !prs.length ||
    prs.length > 20 ||
    prs.some((n) => !Number.isSafeInteger(n) || n < 1)
  )
    throw new Error("Select 1–20 exact PR numbers");
  return collectDossier(prs, repo, run, start, scanner);
}

async function collectDossier(prs, repo, run, start, scanner) {
  const finish = start(repo, prs);
  const rows = [];
  const finishScanner = scanner(repo, prs);
  const scopes = new Map();
  const checks = startChecks(run === runDossierCommand ? repo : "");
  let snapshot, scans, guard;
  try {
    for (const number of prs) {
      const readPull = async () => JSON.parse(await run("gh", ["api", `repos/${repo}/pulls/${number}`]));
      const pr = await readPull();
      const head = pr.head.sha,
        base = pr.base.sha;
      if (
        !/^[0-9a-f]{40}$/u.test(head) ||
        !/^[0-9a-f]{40}$/u.test(base) ||
        pr.base.ref !== "main"
      )
        throw new Error("Invalid immutable PR identity");
      // Fetch the observed commits without writing the checkout's shared FETCH_HEAD.
      checks.read(head);
      await run("git", ["fetch", "--no-tags", "--no-write-fetch-head", "origin", head, base]);
      const mergeBase = run("git", ["merge-base", base, head]).trim();
      const records = parseRawDiff(
        Buffer.from(
          run("git", [
            "diff",
            "--raw",
            "--no-abbrev",
            "-z",
            "-M",
            mergeBase,
            head,
            "--",
          ], { binary: true }),
        ),
        { allowEmpty: true },
      );
      const policy = classifyChangeRecords(records, {
        blobSizes: records.length ? resolveBlobSizes(ROOT, records) : new Map(),
        licenseContents: resolveLicenseContents(ROOT, records),
      });
      const skills = collectSkillTrees(head, records, run);
      const previousSkills = collectSkillTrees(mergeBase, records, run);
      const current = await readPull();
      if (current.head.sha !== head || current.base.sha !== base ||
          current.head.ref !== pr.head.ref || current.head.repo?.full_name !== pr.head.repo?.full_name ||
          current.base.ref !== "main" || current.number !== pr.number ||
          (pr.number !== undefined && pr.number !== number) ||
          (pr.base.repo && pr.base.repo.full_name !== repo))
        throw new Error("PR changed while collecting dossier");
      scopes.set(number, {
        branch: pr.head.ref,
        roots: relevantSkillSubtrees(records),
        workflowChanged: records.some(r => [r.old_path, r.new_path].includes(".github/workflows/skillspector-advisory.yml")),
      });
      rows.push({
        number,
        head,
        base,
        headRepository: pr.head.repo.full_name,
        skills,
        previousSkills,
        mergeBase,
        policy,
        reviewed: false,
      });
    }
  } finally {
    guard = checks.finish();
    scans = finishScanner();
    snapshot = finish();
  }
  const { readReports, advisory, relatedGuides } = require("../lib/maintenance-evidence");
  const reports = repo === "sickn33/agentic-awesome-skills" ? readReports() : [];
  return {
    schemaVersion: 1,
    repository: repo,
    reviewed: false,
    authority:
      "Review material only; exact-head semantic review and protected gates still required",
    prs: rows.map(row => ({
      relatedGuides: repo === "sickn33/agentic-awesome-skills" ? relatedGuides([...row.skills, ...row.previousSkills]) : [],
      monitorEvidence: advisory(reports, [...row.skills, ...row.previousSkills]),
      ...row, chainguard: chainguard(row, guard), codeRabbit: codeRabbit(row, snapshot),
      skillSpector: skillSpector(row, scans.get(row.number), scopes.get(row.number)),
    })),
  };
}
async function main() {
  try {
    const args = process.argv.slice(2);
    const at = args.indexOf("--prs");
    const prs = (args[at + 1] || "").split(",").map(Number);
    if (at < 0) throw new Error("Expected --prs");
    const report = await buildDossier(prs);
    if (!process.env.CI) {
      function scannerRevision(base, file) {
        try { return execute("git", ["rev-parse", "--verify", base + ":" + file]).trim(); }
        catch { return base; }
      }
      require("../lib/review-memory").remember(report.prs, row => ({
        chainguard: scannerRevision(row.base, "tools/scripts/check_skill_pr.py"),
        skillSpector: scannerRevision(row.base, ".github/workflows/skillspector-advisory.yml"),
        codeRabbit: "coderabbitai-v1",
      }));
    }
    const output = JSON.stringify(report, null, 2) + "\n";
    const out = args.indexOf("--output");
    if (out >= 0) fs.writeFileSync(args[out + 1], output, { mode: 0o600 });
    else process.stdout.write(output);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
if (require.main === module) main();
module.exports = { buildDossier, collectSkillTrees, relevantSkillSubtrees, listTree, readBlobBatch, MAX_REVIEW_BLOB };
