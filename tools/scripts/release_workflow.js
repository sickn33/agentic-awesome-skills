#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const { validateReleaseChangelog } = require("./release_changelog.cjs");
const { findProjectRoot } = require("../lib/project-root");
const {
  extractChangelogSection,
  getManagedFiles,
  loadWorkflowContract,
} = require("../lib/workflow-contract");

function parseArgs(argv) {
  const [command, version, ...rest] = argv;
  const options = {command, version: version || null, stateDir: undefined};
  if (command === "publish") {
    if (rest.length > 1 || (rest.length === 1 && !["--skip-npm", "--publish-npm"].includes(rest[0]))) {
      throw new Error("Usage: npm run release:publish -- X.Y.Z [--publish-npm | --skip-npm]");
    }
    return { ...options, publishNpm: rest[0] === "--publish-npm" };
  }
  for(let i=0;i<rest.length;i+=2) {
    const key=rest[i],value=rest[i+1];
    if(!value || value.startsWith('--') || !['--state-dir','--candidate-dir'].includes(key)
       || (key==='--candidate-dir' && !['prepare','rehearse'].includes(command))) throw Error('Use --state-dir /absolute/private/cycle and optional --candidate-dir /absolute/private/candidate');
    const field=key==='--state-dir'?'stateDir':'candidateDir';
    if(options[field]) throw Error('Duplicate '+key);
    options[field]=value;
  }
  return options;
}

function isRegularFile(filePath) {
  try {
    const stat = fs.lstatSync(filePath);
    return stat.isFile() && !stat.isSymbolicLink();
  } catch {
    return false;
  }
}

function resolveWindowsNpmCli(runtime = {}) {
  const execPath = runtime.execPath || process.execPath;
  const env = runtime.env || process.env;
  const candidates = [
    path.join(path.dirname(execPath), "node_modules", "npm", "bin", "npm-cli.js"),
    env.npm_execpath,
  ];

  for (const candidate of candidates) {
    if (typeof candidate !== "string" || !path.isAbsolute(candidate)) continue;
    if (path.basename(candidate).toLowerCase() !== "npm-cli.js") continue;
    if (isRegularFile(candidate)) return candidate;
  }

  throw new Error(
    "Unable to resolve npm-cli.js without a command shell. Run the release through an npm script or install npm beside node.exe.",
  );
}

function resolveCommandInvocation(command, args, runtime = {}) {
  const platform = runtime.platform || process.platform;
  const execPath = runtime.execPath || process.execPath;
  if (platform === "win32" && command === "npm") {
    return {
      command: execPath,
      args: [resolveWindowsNpmCli(runtime), ...args],
    };
  }
  return { command, args: [...args] };
}

function runCommand(command, args, cwd, options = {}) {
  const invocation = resolveCommandInvocation(command, args, options.runtime);
  const result = spawnSync(invocation.command, invocation.args, {
    cwd,
    encoding: "utf8",
    env: options.env || process.env,
    stdio: options.capture ? ["ignore", "pipe", "pipe"] : "inherit",
    shell: false,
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

function ensureOnMain(projectRoot) {
  const currentBranch = runCommand("git", ["rev-parse", "--abbrev-ref", "HEAD"], projectRoot, {
    capture: true,
  });
  if (currentBranch !== "main") {
    throw new Error(`Release workflow must run from main. Current branch: ${currentBranch}`);
  }
}

function ensureCleanWorkingTree(projectRoot, message, execute = runCommand) {
  const status = execute("git", ["status", "--porcelain"], projectRoot, {
    capture: true,
  });

  if (status) {
    throw new Error(message || "Working tree has changes. Commit, stash, or remove them first.");
  }
}

function ensureTagMissing(projectRoot, tagName) {
  const result = spawnSync("git", ["rev-parse", "--verify", tagName], {
    cwd: projectRoot,
    stdio: "ignore",
  });

  if (result.status === 0) {
    throw new Error(`Tag ${tagName} already exists.`);
  }
}

function githubReleaseExists(projectRoot, tagName, execute) {
  let release;
  try {
    release = JSON.parse(execute("gh", ["release", "view", tagName, "--json", "tagName,isDraft,publishedAt"],
      projectRoot, { capture: true }));
  } catch (error) {
    if (error.message === "release not found") return false;
    throw error;
  }
  if (release.tagName !== tagName || release.isDraft !== false || !release.publishedAt) {
    throw new Error(`Existing GitHub Release ${tagName} is missing published release evidence.`);
  }
  return true;
}

const NPM_PUBLICATION_WORKFLOW = ".github/workflows/publish-npm.yml";

function npmPublicationTitle(version, commit) {
  return `Publish npm v${version} at ${commit}`;
}

function npmPublicationRuns(projectRoot, version, commit, dependencies = {}) {
  const execute = dependencies.runCommand || runCommand;
  const payload = JSON.parse(execute(
    "gh",
    [
      "api",
      "--method",
      "GET",
      "repos/{owner}/{repo}/actions/workflows/publish-npm.yml/runs",
      "-f",
      "event=workflow_dispatch",
      "-f",
      "branch=main",
      "-f",
      "per_page=100",
    ],
    projectRoot,
    { capture: true },
  ));
  if (!Array.isArray(payload.workflow_runs)) {
    throw new Error("npm publication response is malformed.");
  }
  return payload.workflow_runs.filter(run => (
    run.display_title === npmPublicationTitle(version, commit)
    && run.path === NPM_PUBLICATION_WORKFLOW
    && run.event === "workflow_dispatch"
    && run.head_branch === "main"
  )).sort((left, right) => right.id - left.id);
}

function requireSuccessfulNpmPublication(projectRoot, version, commit, dependencies = {}) {
  const repository = JSON.parse((dependencies.runCommand || runCommand)(
    "gh",
    ["repo", "view", "--json", "nameWithOwner"],
    projectRoot,
    { capture: true },
  )).nameWithOwner;
  const successful = npmPublicationRuns(projectRoot, version, commit, dependencies).filter(run => (
    run.repository?.full_name === repository
    && run.head_repository?.full_name === repository
    && run.status === "completed"
    && run.conclusion === "success"
    && Number.isSafeInteger(run.id)
    && run.id > 0
  ));
  if (!successful.length) {
    throw new Error(`Refusing to create GitHub Release v${version}: npm publication has not succeeded for ${commit}.`);
  }
  return successful[0];
}

function dispatchNpmPublication(projectRoot, version, commit, dependencies = {}) {
  try {
    return requireSuccessfulNpmPublication(projectRoot, version, commit, dependencies);
  } catch (error) {
    if (!/npm publication has not succeeded/u.test(error.message)) throw error;
  }

  const execute = dependencies.runCommand || runCommand;
  const sleep = dependencies.sleep || (ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms));
  const now = dependencies.now || Date.now;
  const timeoutMs = dependencies.timeoutMs || 45 * 60 * 1000;
  const intervalMs = dependencies.intervalMs || 15_000;
  const tag = `v${version}`;
  const started = now();
  execute(
    "gh",
    ["workflow", "run", "publish-npm.yml", "--ref", "main", "-f", `tag=${tag}`, "-f", `commit=${commit}`],
    projectRoot,
  );
  while (now() - started <= timeoutMs) {
    try {
      return requireSuccessfulNpmPublication(projectRoot, version, commit, dependencies);
    } catch (error) {
      if (!/npm publication has not succeeded/u.test(error.message)) throw error;
    }
    sleep(intervalMs);
  }
  throw new Error(`Timed out waiting for npm publication of v${version} at ${commit}.`);
}

function distributionCandidateRuns(projectRoot, commit, dependencies = {}) {
  const execute = dependencies.runCommand || runCommand;
  const payload = JSON.parse(execute(
    "gh",
    [
      "api",
      "--method",
      "GET",
      "repos/{owner}/{repo}/actions/workflows/distribution-candidate.yml/runs",
      "-f",
      `head_sha=${commit}`,
      "-f",
      "per_page=100",
    ],
    projectRoot,
    { capture: true },
  ));
  if (!Array.isArray(payload.workflow_runs)) {
    throw new Error("Distribution candidate response is malformed.");
  }
  return payload.workflow_runs;
}

function requireSuccessfulDistributionCandidate(projectRoot, version, commit, dependencies = {}) {
  const tag = `v${version}`;
  const execute = dependencies.runCommand || runCommand;
  const repository = JSON.parse(execute(
    "gh",
    ["repo", "view", "--json", "nameWithOwner"],
    projectRoot,
    { capture: true },
  )).nameWithOwner;
  const successful = distributionCandidateRuns(projectRoot, commit, dependencies).filter((run) => (
    run.head_sha === commit
    && run.repository?.full_name === repository
    && run.head_repository?.full_name === repository
    && run.path === ".github/workflows/distribution-candidate.yml"
    && ["push", "workflow_dispatch"].includes(run.event)
    && run.head_branch === tag
    && run.status === "completed"
    && run.conclusion === "success"
    && Number.isSafeInteger(run.id)
    && run.id > 0
    && Number.isSafeInteger(run.run_attempt)
    && run.run_attempt > 0
  )).sort((left, right) => right.id - left.id);
  if (!successful.length) {
    throw new Error(`Refusing to create GitHub Release ${tag}: no successful immutable distribution candidate exists for ${commit}.`);
  }
  return successful[0];
}

function localTagTarget(projectRoot, tagName) {
  const result = spawnSync("git", ["rev-list", "-n", "1", tagName], {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

function remoteTagTarget(projectRoot, tagName, execute = runCommand) {
  const output = execute(
    "git",
    ["ls-remote", "--tags", "origin", `refs/tags/${tagName}`],
    projectRoot,
    { capture: true },
  );
  return output ? output.split(/\s+/u)[0] : null;
}

function selectMergedReleaseCandidate(pullRequests, version, identity = {}) {
  const branch = `release/v${version}`;
  const repoSlug = String(identity.repoSlug || "").toLowerCase();
  const ownerLogin = String(identity.ownerLogin || "").toLowerCase();
  if (!repoSlug || !ownerLogin) {
    throw new Error("Release PR repository and owner identity are required.");
  }
  const matches = pullRequests.filter((pr) => (
    pr.headRefName === branch
    && pr.baseRefName === "main"
    && String(pr.headRepository?.nameWithOwner || "").toLowerCase() === repoSlug
    && String(pr.author?.login || "").toLowerCase() === ownerLogin
    && pr.title === `chore: release v${version}`
    && /^[0-9a-f]{40}$/u.test(String(pr.mergeCommit?.oid || ""))
    && Number.isFinite(Date.parse(String(pr.mergedAt || "")))
  ));
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one owner-authored same-repository protected release PR for ${branch}; found ${matches.length}.`);
  }
  return matches[0];
}

function mergedReleaseCandidate(projectRoot, version, execute = runCommand) {
  const branch = `release/v${version}`;
  const repository = JSON.parse(execute(
    "gh",
    ["repo", "view", "--json", "nameWithOwner,owner"],
    projectRoot,
    { capture: true },
  ));
  const payload = execute(
    "gh",
    [
      "pr",
      "list",
      "--state",
      "merged",
      "--head",
      branch,
      "--limit",
      "10",
      "--json",
      "number,title,author,headRefName,headRepository,baseRefName,mergeCommit,mergedAt",
    ],
    projectRoot,
    { capture: true },
  );
  return selectMergedReleaseCandidate(JSON.parse(payload || "[]"), version, {
    repoSlug: repository.nameWithOwner,
    ownerLogin: repository.owner?.login,
  });
}

function validateReleaseSuccessors(projectRoot, releaseCommit, headCommit, dependencies = {}) {
  const ancestor = spawnSync("git", ["merge-base", "--is-ancestor", releaseCommit, headCommit], {
    cwd: projectRoot,
    stdio: "ignore",
  });
  if (ancestor.status !== 0) {
    throw new Error("The merged release candidate is not an ancestor of protected main.");
  }
  if (releaseCommit === headCommit) return true;

  const commits = runCommand("git", ["rev-list", "--reverse", `${releaseCommit}..${headCommit}`], projectRoot, {
    capture: true,
  }).split(/\r?\n/u).filter(Boolean);
  const canonicalSyncSubjects = new Set([
    "chore: synchronize canonical repository state",
    "[skip pages] chore: synchronize canonical repository state",
  ]);
  for (const commit of commits) {
    const subject = runCommand("git", ["show", "-s", "--format=%s", commit], projectRoot, { capture: true });
    if (!canonicalSyncSubjects.has(subject)) {
      throw new Error(`Unexpected commit ${commit} landed after the release candidate: ${subject}`);
    }
  }
  const validateManagedRange = dependencies.validateManagedRange || (() => {
    runCommand(
      process.execPath,
      [
        path.join(projectRoot, "tools", "scripts", "validate_canonical_sync_pr.cjs"),
        "--base",
        releaseCommit,
        "--head",
        headCommit,
      ],
      projectRoot,
    );
  });
  validateManagedRange();
  return true;
}

function readPackageVersion(projectRoot) {
  const packagePath = path.join(projectRoot, "package.json");
  const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  return packageJson.version;
}

function isPrereleaseVersion(version) {
  const match = typeof version === "string" ? version.match(
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u,
  ) : null;
  if (!match || match[0] !== version || (match[4] && match[4].split(".").some(part => /^0\d+$/u.test(part)))) {
    throw new Error(`Invalid semantic version: ${version}`);
  }
  return Boolean(match[4]);
}

function ensureChangelogSection(projectRoot, version) {
  const changelogPath = path.join(projectRoot, "CHANGELOG.md");
  const changelogContent = fs.readFileSync(changelogPath, "utf8");
  return extractChangelogSection(changelogContent, version);
}

function writeReleaseNotes(projectRoot, version, sectionContent) {
  const releaseNotesDir = path.join(projectRoot, ".tmp", "releases");
  const notesPath = path.join(releaseNotesDir, `v${version}.md`);
  fs.mkdirSync(releaseNotesDir, { recursive: true });
  fs.writeFileSync(notesPath, sectionContent, "utf8");
  return notesPath;
}

function runReleaseSuite(projectRoot) {
  for (const script of ["sync:release-state", "validate:references", "security:docs", "plugin-compat:check", "bundles:check", "check:aas-v1-catalog"])
    runCommand("npm", ["run", script], projectRoot);
}

function runPreparedReleaseTestSuite(projectRoot, options = {}) {
  const temporary = fs.mkdtempSync(path.join(require("os").tmpdir(), "aas-release-tests-"));
  try {
    (options.runReleaseSuite || runReleaseSuite)(projectRoot);
    (options.pack || require("./distribution_pack.cjs").pack)(projectRoot, temporary);
    (options.run || runCommand)(process.execPath, ["tools/scripts/release_parallel_checks.cjs"], projectRoot, {
      env: { ...(options.env || process.env), AAS_TEST_CANDIDATE_TARBALL: path.join(temporary, "package.tgz") },
    });
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

function runReleasePreflight(projectRoot, dependencies = {}) {
  ensureOnMain(projectRoot);
  ensureCleanWorkingTree(projectRoot, "release:preflight requires a clean tracked working tree.");
  const version = readPackageVersion(projectRoot);
  // Development main intentionally carries the last distribution snapshot.
  // Validate regeneration in an isolated clone; never tell the maintainer to
  // commit generated drift to source main or run the same suite before prepare.
  const prepare = dependencies.prepare || require("./pr_preflight.cjs").prepareTestPreview;
  const head = runCommand("git", ["rev-parse", "HEAD"], projectRoot, { capture: true }).trim();
  const preview = prepare(projectRoot, head, undefined, false);
  try {
    if (preview.preparation.exitCode || !preview.root) throw new Error(preview.preparation.output);
    (dependencies.suite || runReleaseSuite)(preview.root);
  } finally { preview.cleanup(); }
  ensureCleanWorkingTree(projectRoot, "Preflight unexpectedly changed the source checkout.");
  console.log(`[release] Isolated preflight passed for ${version}; generated preview discarded. No publication authorized.`);
}

function stageReleaseFiles(projectRoot, contract) {
  const filesToStage = getManagedFiles(contract, {
    includeMixed: true,
    includeReleaseManaged: true,
  });

  const claudePluginFiles = [
    ".claude-plugin/plugin.json",
    ".claude-plugin/marketplace.json",
  ].filter((filePath) => fs.existsSync(path.join(projectRoot, filePath)));

  const pluginsDir = path.join(projectRoot, "plugins");
  const codexPluginFiles = fs.existsSync(pluginsDir)
    ? fs
        .readdirSync(pluginsDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join("plugins", entry.name, ".codex-plugin", "plugin.json"))
        .filter((filePath) => fs.existsSync(path.join(projectRoot, filePath)))
    : [];

  filesToStage.push(...claudePluginFiles, ...codexPluginFiles);
  runCommand("git", ["add", ...filesToStage.filter(file => fs.existsSync(path.join(projectRoot, file)))], projectRoot);
}

// Prepare only: settle HEAD-dependent generated metadata before publishing a branch.
function convergePreparedRelease(projectRoot, contract, options = {}) {
  const run = options.runCommand || runCommand;
  // Docs lastmod comes from Git committer dates, not filesystem mtimes.
  // Freeze the candidate committer timestamp so amendments cannot move the
  // generated dates (including when preparation crosses midnight).
  const committerDate = run("git", ["show", "-s", "--format=%cI", "HEAD"], projectRoot, { capture: true });
  const amendmentEnv = { ...process.env, GIT_COMMITTER_DATE: committerDate };
  let amendments = 0;
  for (let pass = 0; pass < 3; pass += 1) {
    run("npm", ["run", "sync:release-state"], projectRoot);
    stageReleaseFiles(projectRoot, contract);
    const changed = run("git", ["diff", "--cached", "--name-only"], projectRoot, { capture: true });
    if (changed) {
      if (amendments === 2) {
        throw new Error("Prepared release has generated or unmanaged drift; refusing to push.");
      }
      run("git", ["commit", "--amend", "--no-edit"], projectRoot, { env: amendmentEnv });
      amendments += 1;
      continue;
    }
    if (amendments > 0) break;
  }
  ensureCleanWorkingTree(projectRoot, "Prepared release has generated or unmanaged drift; refusing to push.");
}

function prepareRelease(projectRoot, version, stateDir, options = {}) {
  if (options.localOnly && options.candidateDir) throw Error("Local-only rehearsal cannot promote or push a retained candidate");
  if (!version) {
    throw new Error("Usage: npm run release:prepare -- X.Y.Z");
  }
  isPrereleaseVersion(version);

  ensureOnMain(projectRoot);
  ensureCleanWorkingTree(projectRoot, "release:prepare requires a clean tracked working tree.");
  const releaseNotes = ensureChangelogSection(projectRoot, version);
  validateReleaseChangelog(releaseNotes, version);
  require("./release_resources.cjs").checkSpace();
  if (options.localOnly !== true) ensureTagMissing(projectRoot, `v${version}`);
  require("./release_credits.cjs").validateCredits(projectRoot, releaseNotes);
  const cycleGate = require('./release_cycle_gate.cjs');
  if (options.localOnly === true && runCommand("git", ["remote"], projectRoot, { capture: true }))
    throw Error("Local rehearsal must have no remote destinations");
  const cycleProof = options.localOnly === true && options.cycleProof
    ? cycleGate.validateProof(options.cycleProof, version, cycleGate.dependencies(projectRoot))
    : cycleGate.prepareProof(projectRoot, version, stateDir);
  const releaseBranch = `release/v${version}`;
  if (options.candidateDir) {
    const merger=require("./merge_batch.cjs");
    merger.ensureTrustedMain(projectRoot);
    merger.assertEffectiveMainProtection(projectRoot,"sickn33/agentic-awesome-skills");
    const source=runCommand('git',['rev-parse','HEAD'],projectRoot,{capture:true});
    const receipt=require('./release_candidate_receipt.cjs').load(projectRoot,options.candidateDir,source,version,runCommand);
    const recorded=JSON.parse(runCommand('git',['show',`${receipt.commit}:${cycleGate.FILE}`],projectRoot,{capture:true}));
    if(JSON.stringify(recorded)!==JSON.stringify(cycleProof)) throw Error('Candidate cycle proof changed; rehearse again');
    runCommand('git',['switch','-c',releaseBranch,receipt.commit],projectRoot);
    require('./distribution_snapshot.cjs').verify(projectRoot);
    ensureCleanWorkingTree(projectRoot,'Promoted candidate is not clean');
    return pushPreparedRelease(projectRoot,version,releaseBranch);
  }
  runCommand("git", ["switch", "-c", releaseBranch], projectRoot);

  fs.writeFileSync(path.join(projectRoot, cycleGate.FILE), JSON.stringify(cycleProof, null, 2) + '\n');
  const currentVersion = readPackageVersion(projectRoot);
  if (currentVersion !== version) {
    runCommand("npm", ["version", version, "--no-git-tag-version"], projectRoot);
  } else {
    console.log(`[release] package.json already set to ${version}; keeping current version.`);
  }
  const { npmPackageForVersion } = require("../lib/aas-v1/npm-package");
  const packageName = npmPackageForVersion(version);
  const packagePath = path.join(projectRoot, "package.json");
  const packageMetadata = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  if (packageMetadata.name !== packageName) {
    packageMetadata.name = packageName;
    packageMetadata.bin[packageName] = packageMetadata.bin["agentic-awesome-skills"];
    const lockPath = path.join(projectRoot, "package-lock.json");
    const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    lock.name = packageName;
    lock.packages[""].name = packageName;
    lock.packages[""].bin[packageName] = packageMetadata.bin[packageName];
    fs.writeFileSync(packagePath, JSON.stringify(packageMetadata, null, 2) + "\n");
    fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n");
  }

  runCommand(
    "npm",
    ["run", "sync:metadata", "--", "--refresh-volatile"],
    projectRoot,
  );
  for (const script of ["sync:source-credits", "sync:contributors", "sync:top-contributors"])
    runCommand("npm", ["run", script], projectRoot);
  // Volatile metadata is an input to catalog timestamps. Refresh it before the
  // canonical release sync so the tagged tree is exactly what publish CI will
  // regenerate and verify.
  const refreshedReleaseNotes = ensureChangelogSection(projectRoot, version);
  const notesPath = writeReleaseNotes(projectRoot, version, refreshedReleaseNotes);
  const contract = loadWorkflowContract(projectRoot);
  stageReleaseFiles(projectRoot, contract);

  const stagedFiles = runCommand("git", ["diff", "--cached", "--name-only"], projectRoot, {
    capture: true,
  });
  if (!stagedFiles) {
    throw new Error("release:prepare did not stage any files. Nothing to commit.");
  }

  runCommand("git", ["commit", "-m", `chore: release v${version}`], projectRoot);
  convergePreparedRelease(projectRoot, contract);
  require("./distribution_snapshot.cjs").seal(projectRoot);
  runCommand("git", ["add", "data/distribution-snapshot.json"], projectRoot);
  const sealedDate = runCommand("git", ["show", "-s", "--format=%cI", "HEAD"], projectRoot, { capture: true });
  runCommand("git", ["commit", "--amend", "--no-edit"], projectRoot, {
    env: { ...process.env, GIT_COMMITTER_DATE: sealedDate },
  });
  require("./distribution_snapshot.cjs").verify(projectRoot);
  // Test the final sealed commit, not a predecessor amended after testing.
  runPreparedReleaseTestSuite(projectRoot);
  ensureCleanWorkingTree(projectRoot, "Release tests changed the sealed candidate; refusing to push.");
  require("./distribution_snapshot.cjs").verify(projectRoot);
  if (options.localOnly === true) {
    console.log(`[release] Rehearsal passed for v${version}; no push, tag, PR or publication.`);
    return { version, commit: runCommand("git", ["rev-parse", "HEAD"], projectRoot, { capture: true }) };
  }
  return pushPreparedRelease(projectRoot,version,releaseBranch);
}
function pushPreparedRelease(projectRoot,version,releaseBranch) {
  runCommand("git", ["push", "-u", "origin", releaseBranch], projectRoot);
  runCommand(
    "gh",
    [
      "pr",
      "create",
      "--base",
      "main",
      "--head",
      releaseBranch,
      "--title",
      `chore: release v${version}`,
      "--body",
      [
        `Prepare protected release v${version}.`,
        "",
        "## Quality Bar Checklist",
        "",
        "- [x] Release suite and package dry run passed locally.",
        "- [x] Canonical release artifacts are included intentionally.",
        "- [x] Publishing remains separate until this PR is merged.",
      ].join("\n"),
    ],
    projectRoot,
  );

  console.log(`[release] Prepared v${version}.`);

  console.log(`[release] Next step: merge ${releaseBranch}, update local main, then run npm run release:publish -- ${version}`);
}

function githubReleaseTitle(tag, section) {
  const heading = section.split(/\r?\n/, 1)[0];
  const title = /^## \[[^\]]+\] - \d{4}-\d{2}-\d{2} - "([^"]+)"$/.exec(heading)?.[1];
  return title ? `${tag} "${title}"` : tag;
}

function requireProtectedSourceValidation(jobs) {
  const step = "Validate protected source diff with ephemeral snapshots";
  if (!jobs?.some(job => job.name === "main-validation-and-sync" && job.conclusion === "success"
    && job.steps?.some(item => item.name === step && item.conclusion === "success"))) {
    throw new Error(`Exact main CI did not execute ${step}`);
  }
}

function requireReleaseSourceChecks(projectRoot, commit, execute) {
  const gh = (endpoint) => JSON.parse(execute("gh", ["api", "--paginate", "--slurp", `repos/{owner}/{repo}/${endpoint}`], projectRoot, { capture: true }));
  const { proofForRuns } = require("./maintenance_cycle.cjs");
  const runs = gh(`actions/runs?head_sha=${commit}&per_page=100`).flatMap(page => page.workflow_runs);
  const [ci, codeql] = proofForRuns(runs, commit);
  if ([ci, codeql].some(run => !Number.isSafeInteger(run.id) || run.id <= 0
    || !Number.isSafeInteger(run.run_attempt) || run.run_attempt <= 0)) {
    throw new Error("Protected source checks are missing exact run or attempt identity.");
  }
  const jobs = gh(`actions/runs/${ci.id}/attempts/${ci.run_attempt}/jobs?per_page=100`).flatMap(page => page.jobs);
  requireProtectedSourceValidation(jobs);
}

function publishRelease(projectRoot, version, { publishNpm = false } = {}, dependencies = {}) {
  if (!version) {
    throw new Error("Usage: npm run release:publish -- X.Y.Z [--publish-npm]");
  }
  isPrereleaseVersion(version);

  const execute = dependencies.runCommand || runCommand;
  ensureCleanWorkingTree(projectRoot, "release:publish requires a clean tracked working tree.", execute);

  const packageVersion = readPackageVersion(projectRoot);
  if (packageVersion !== version) {
    throw new Error(`package.json version ${packageVersion} does not match requested release ${version}.`);
  }

  (dependencies.verifyCycle || require("./release_cycle_gate.cjs").verifyFile)(projectRoot, version);
  const tagName = `v${version}`;
  const candidate = mergedReleaseCandidate(projectRoot, version, execute);

  execute("git", ["fetch", "origin", "main"], projectRoot);
  const remoteMain = execute("git", ["rev-parse", "origin/main"], projectRoot, {
    capture: true,
  });
  const main = JSON.parse(execute("gh", ["api", "repos/{owner}/{repo}/branches/main"], projectRoot, { capture: true }));
  if (main.protected !== true || main.commit?.sha !== remoteMain) {
    throw new Error("Refusing to publish: fetched main does not match the live protected branch.");
  }
  const headCommit = execute("git", ["rev-parse", "HEAD"], projectRoot, {
    capture: true,
  });
  execute("git", ["merge-base", "--is-ancestor", headCommit, remoteMain], projectRoot);
  if (candidate.mergeCommit.oid !== headCommit) {
    throw new Error(`Check out immutable merged release commit ${candidate.mergeCommit.oid} before publishing; main may have advanced.`);
  }
  (dependencies.verifySnapshot || require("./distribution_snapshot.cjs").verify)(projectRoot);
  requireReleaseSourceChecks(projectRoot, headCommit, execute);

  const section = ensureChangelogSection(projectRoot, version);

  const existingLocalTarget = (dependencies.localTagTarget || localTagTarget)(projectRoot, tagName);
  if (existingLocalTarget && existingLocalTarget !== headCommit) {
    throw new Error(`Local ${tagName} points at ${existingLocalTarget}, not protected main ${headCommit}.`);
  }
  const existingRemoteTarget = remoteTagTarget(projectRoot, tagName, execute);
  if (existingRemoteTarget && existingRemoteTarget !== headCommit) {
    throw new Error(`Remote ${tagName} points at ${existingRemoteTarget}, not protected main ${headCommit}.`);
  }
  if (!existingLocalTarget) {
    execute("git", ["tag", tagName], projectRoot);
  }
  if (!existingRemoteTarget) {
    execute("git", ["push", "origin", tagName], projectRoot);
  }

  requireSuccessfulDistributionCandidate(projectRoot, version, headCommit, dependencies);
  if (publishNpm) {
    dispatchNpmPublication(projectRoot, version, headCommit, dependencies);
    requireSuccessfulNpmPublication(projectRoot, version, headCommit, dependencies);
  }
  if (githubReleaseExists(projectRoot, tagName, execute)) {
    console.log(`[release] ${tagName} already has a GitHub Release.`);
    return;
  }
  const notesPath = writeReleaseNotes(projectRoot, version, section);
  const releaseArgs = ["release", "create", tagName, "--verify-tag", "--title", githubReleaseTitle(tagName, section), "--notes-file", notesPath];
  if (isPrereleaseVersion(version)) releaseArgs.push("--prerelease");
  execute("gh", releaseArgs, projectRoot);

  console.log(`[release] Published GitHub Release ${tagName}.`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const projectRoot = findProjectRoot(__dirname);

  if (args.command === "preflight") {
    runReleasePreflight(projectRoot);
    return;
  }

  if (args.command === "rehearse") {
    require("./release_rehearsal.cjs").rehearse(projectRoot, args.version, args.stateDir, {candidateDir: args.candidateDir});
    return;
  }

  if (args.command === "prepare") {
    prepareRelease(projectRoot, args.version, args.stateDir, {candidateDir: args.candidateDir});
    return;
  }

  if (args.command === "publish") {
    publishRelease(projectRoot, args.version, args);
    return;
  }

  throw new Error(
    "Usage: node tools/scripts/release_workflow.js <preflight|rehearse|prepare|publish> [X.Y.Z]",
  );
}


module.exports = {
  parseArgs,
  githubReleaseTitle,
  publishRelease,
  prepareRelease,
  runReleasePreflight,
  runPreparedReleaseTestSuite,
  convergePreparedRelease,
  localTagTarget,
  remoteTagTarget,
  isPrereleaseVersion,
  dispatchNpmPublication,
  npmPublicationRuns,
  npmPublicationTitle,
  requireSuccessfulNpmPublication,
  requireSuccessfulDistributionCandidate,
  requireProtectedSourceValidation,
  resolveCommandInvocation,
  runCommand,
  selectMergedReleaseCandidate,
  validateReleaseSuccessors,
};

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`[release] ${error.message}`);
    process.exit(1);
  }
}
