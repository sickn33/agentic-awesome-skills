#!/usr/bin/env node

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { decodeGitPath, splitNulFields } = require('../lib/git-raw-diff');
const { listTree, readBlobBatch, MAX_REVIEW_BLOB } = require('./maintainer_dossier.cjs');

const DEFAULT_THRESHOLD = '80';
const DEFAULT_WORKSPACE = 'antigravity-awesome-skills';
const DEFAULT_CACHE_VERSION = '2';
const QUOTA_EXIT_CODE = 75;

function runGit(args, options = {}) {
  return execFileSync('git', args, {
    cwd: options.cwd || process.cwd(),
    input: options.input,
    timeout: 60000,
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

function getChangedSkillFiles(baseSha, headSha, options = {}) {
  if (!baseSha || !headSha || [baseSha, headSha].some(ref => ref.startsWith('-'))) {
    throw new Error('BASE_SHA and HEAD_SHA are required');
  }

  const git = options.git || runGit;
  const output = git(['diff', '--name-only', '-z', '--no-renames', '--diff-filter=ACDMRT', baseSha, headSha, '--'], { cwd: options.repoRoot });
  return splitNulFields(Buffer.from(output), { allowEmpty: true })
    .filter((filePath) => /^(?:skills\/|plugins\/.+\/skills\/)/s.test(filePath.toString('latin1')))
    .map(decodeGitPath);
}

function collectReviewTree(files, head, options = {}) {
  const subtrees = [...new Set(files.map((file) => {
    const parts = file.split('/');
    const skillIndex = parts[0] === 'skills' ? 0 : parts.indexOf('skills', 2);
    return parts.slice(0, skillIndex + 2).join('/');
  }))];
  const git = options.git || runGit;
  const run = (_command, args, settings) => git(args, settings);
  const repoRoot = path.resolve(options.repoRoot || process.cwd());
  const entries = listTree(head, subtrees, run, repoRoot).filter((entry) => entry.type !== 'tree');
  const manifests = new Set(entries.filter((entry) => entry.path.endsWith('/SKILL.md')).map((entry) => path.posix.dirname(entry.path)));
  const dirs = new Set();
  for (const file of files) {
    ensureRepoRelative(file, repoRoot);
    for (let dir = path.posix.dirname(file); dir !== '.'; dir = path.posix.dirname(dir)) {
      if (manifests.has(dir)) {
        dirs.add(dir);
        break;
      }
    }
  }
  return { entries, skillDirs: [...dirs].sort(), run, repoRoot };
}

function ensureRepoRelative(filePath, repoRoot = process.cwd()) {
  const resolved = path.resolve(repoRoot, filePath);
  const relative = path.relative(repoRoot, resolved);

  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Path traversal detected: ${filePath}`);
  }

  return resolved;
}

function getChangedSkillDirs(files, repoRoot = process.cwd()) {
  const dirs = new Set();

  for (const filePath of files) {
    let directory = path.dirname(ensureRepoRelative(filePath, repoRoot));
    while (directory !== repoRoot && directory.startsWith(`${repoRoot}${path.sep}`)) {
      if (fs.existsSync(path.join(directory, 'SKILL.md'))) {
        dirs.add(path.relative(repoRoot, directory).split(path.sep).join('/'));
        break;
      }
      directory = path.dirname(directory);
    }
  }

  return [...dirs].sort();
}

function getUnresolvedChangedSkillFiles(files, skillDirs) {
  return files.filter(
    (filePath) => !skillDirs.some((skillDir) => filePath === skillDir || filePath.startsWith(`${skillDir}/`)),
  );
}

function buildReviewArgs(skillDir, options = {}) {
  const workspace = options.workspace || DEFAULT_WORKSPACE;
  const threshold = options.threshold || DEFAULT_THRESHOLD;
  const args = ['review', 'run', skillDir, '--workspace', workspace, '--json', '--threshold', threshold];

  if (options.reviewPlugin) {
    args.push('--review-plugin', options.reviewPlugin);
  }

  if (options.label) {
    args.push('--label', options.label);
  }

  return args;
}

function reviewLabel(prNumber, skillDir) {
  if (!prNumber) {
    return undefined;
  }

  const safeSkill = skillDir.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return `pr-${prNumber}-${safeSkill}`;
}

function reviewFingerprint(skillDirs, options = {}) {
  const repoRoot = path.resolve(options.repoRoot || process.cwd());
  const hash = crypto.createHash('sha256');
  const policy = {
    cacheVersion: options.cacheVersion || DEFAULT_CACHE_VERSION,
    reviewPlugin: options.reviewPlugin || '',
    threshold: options.threshold || DEFAULT_THRESHOLD,
    workspace: options.workspace || DEFAULT_WORKSPACE,
  };

  hash.update(`${JSON.stringify(policy)}\0`);
  if (options.tree) {
    const { entries, run } = options.tree;
    const files = [...skillDirs].sort().flatMap((skillDir) => {
      const members = entries.filter((entry) => entry.path.startsWith(skillDir + '/'));
      // Match the worktree traversal order, including directory names as sort segments.
      members.sort((left, right) => {
        const a = left.path.split('/'), b = right.path.split('/');
        for (let i = 0; i < Math.min(a.length, b.length); i++) {
          const order = a[i].localeCompare(b[i]);
          if (order) return order;
        }
        return a.length - b.length;
      });
      for (const file of members) {
        if (file.type !== 'blob' || !['100644', '100755'].includes(file.mode))
          throw new Error(`Non-regular skill content is not reviewable: ${file.path}`);
      }
      return members.map((file) => ({ ...file, skillDir }));
    });
    let previousDir;
    readBlobBatch(files, (file, bytes) => {
      if (file.skillDir !== previousDir) {
        hash.update(`${file.skillDir}\0`);
        previousDir = file.skillDir;
      }
      hash.update(`${file.path}\0file\0${file.mode.slice(3)}\0`);
      hash.update(bytes);
      hash.update('\0');
    }, run, repoRoot);
    return hash.digest('hex');
  }
  for (const skillDir of [...skillDirs].sort()) {
    const skillPath = ensureRepoRelative(skillDir, repoRoot);
    for (let directory = skillPath; directory !== repoRoot; directory = path.dirname(directory)) {
      if (!fs.lstatSync(directory).isDirectory())
        throw new Error(`Non-regular skill directory is not reviewable: ${path.relative(repoRoot, directory)}`);
    }
    hash.update(`${skillDir}\0`);
    const files = [];
    function visit(directory) {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const absolute = path.join(directory, entry.name);
        const stat = fs.lstatSync(absolute);
        if (stat.isSymbolicLink()) throw new Error(`Symlink is not reviewable: ${path.relative(repoRoot, absolute)}`);
        if (entry.isDirectory()) visit(absolute);
        else if (entry.isFile() && stat.size <= MAX_REVIEW_BLOB) files.push({ absolute, stat });
        else throw new Error(`Non-regular skill content is not reviewable: ${path.relative(repoRoot, absolute)}`);
      }
    }
    visit(skillPath);
    for (const { absolute, stat } of files) {
      const relative = path.relative(repoRoot, absolute).split(path.sep).join('/');
      hash.update(`${relative}\0file\0${(stat.mode & 0o7777).toString(8)}\0`);
      hash.update(fs.readFileSync(absolute));
      hash.update('\0');
    }
  }

  return hash.digest('hex');
}

function isQuotaFailure(output) {
  const message = String(output || '');
  return (
    /\b(?:credit|credits|quota|allowance)\b[\s\S]{0,160}\b(?:depleted|exhausted|exceeded|insufficient|limit|reached|remaining|available)\b/iu.test(message) ||
    /\b(?:depleted|exhausted|exceeded|insufficient|limit|reached)\b[\s\S]{0,160}\b(?:credit|credits|quota|allowance)\b/iu.test(message)
  );
}

function appendGitHubOutput(name, value, outputPath = process.env.GITHUB_OUTPUT) {
  if (!outputPath) {
    return;
  }
  fs.appendFileSync(outputPath, `${name}=${value}\n`);
}

function writePlan(skillDirs, options = {}) {
  const hasSkills = skillDirs.length > 0;
  const unresolvedFiles = [...(options.unresolvedFiles || [])].sort();
  const requiresManual = unresolvedFiles.length > 0;
  let fingerprint = hasSkills ? reviewFingerprint(skillDirs, options) : 'none';
  if (requiresManual) {
    const hash = crypto.createHash('sha256');
    hash.update(`${fingerprint}\0`);
    for (const filePath of unresolvedFiles) hash.update(`${filePath}\0`);
    fingerprint = `manual-${hash.digest('hex')}`;
  }
  const plan = {
    fingerprint,
    hasSkills,
    requiresManual,
    skillCount: skillDirs.length,
    unresolvedFiles,
  };

  appendGitHubOutput('fingerprint', fingerprint, options.githubOutput);
  appendGitHubOutput('has-skills', String(hasSkills), options.githubOutput);
  appendGitHubOutput('requires-manual', String(requiresManual), options.githubOutput);
  appendGitHubOutput('skill-count', String(skillDirs.length), options.githubOutput);
  console.log(JSON.stringify(plan));
  return plan;
}

function runTessl(args, options = {}) {
  const result = spawnSync('tessl', args, {
    cwd: options.cwd || process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }

  if (result.error) {
    throw result.error;
  }

  if (result.signal) {
    throw new Error(`tessl ${args.join(' ')} terminated by signal ${result.signal}`);
  }

  if (result.status !== 0) {
    const error = new Error(`tessl ${args.join(' ')} failed with exit code ${result.status}`);
    error.exitCode = result.status;
    error.quotaFailure = isQuotaFailure(`${result.stdout || ''}\n${result.stderr || ''}`);
    throw error;
  }
}

function main() {
  const baseSha = process.env.BASE_SHA;
  const headSha = process.env.HEAD_SHA || 'HEAD';
  const workspace = process.env.TESSL_WORKSPACE || DEFAULT_WORKSPACE;
  const threshold = process.env.TESSL_REVIEW_THRESHOLD || DEFAULT_THRESHOLD;
  const reviewPlugin = process.env.TESSL_REVIEW_PLUGIN;
  const prNumber = process.env.PR_NUMBER;
  const planOnly = process.argv.includes('--plan');

  const files = getChangedSkillFiles(baseSha, headSha);
  const tree = collectReviewTree(files, headSha);
  const { skillDirs } = tree;
  const unresolvedFiles = getUnresolvedChangedSkillFiles(files, skillDirs);

  if (planOnly) {
    writePlan(skillDirs, {
      cacheVersion: process.env.TESSL_REVIEW_CACHE_VERSION,
      tree,
      unresolvedFiles,
      reviewPlugin,
      threshold,
      workspace,
    });
    return;
  }

  if (unresolvedFiles.length > 0) {
    throw new Error(`Changed skill content cannot be reviewed from the pull-request tree: ${unresolvedFiles.join(', ')}`);
  }

  if (skillDirs.length === 0) {
    console.log('No changed skill directories to review.');
    return;
  }

  if (reviewFingerprint(skillDirs, { tree }) !== reviewFingerprint(skillDirs)) {
    throw new Error('Checked-out skill content differs from the immutable review tree');
  }
  for (const skillDir of skillDirs) {
    const label = reviewLabel(prNumber, skillDir);
    const args = buildReviewArgs(skillDir, {
      label,
      reviewPlugin,
      threshold,
      workspace,
    });
    console.log(`Running Tessl Review for ${skillDir}`);
    runTessl(args);
  }
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = error && error.quotaFailure ? QUOTA_EXIT_CODE : 1;
  }
}

module.exports = {
  QUOTA_EXIT_CODE,
  appendGitHubOutput,
  buildReviewArgs,
  ensureRepoRelative,
  collectReviewTree,
  getChangedSkillDirs,
  getChangedSkillFiles,
  getUnresolvedChangedSkillFiles,
  isQuotaFailure,
  reviewFingerprint,
  reviewLabel,
  writePlan,
};
