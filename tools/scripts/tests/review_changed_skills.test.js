const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..', '..', '..');
const {
  buildReviewArgs,
  collectReviewTree,
  ensureRepoRelative,
  getChangedSkillDirs,
  getChangedSkillFiles,
  getUnresolvedChangedSkillFiles,
  isQuotaFailure,
  reviewFingerprint,
  reviewLabel,
  writePlan,
} = require(path.join(repoRoot, 'tools', 'scripts', 'review_changed_skills.cjs'));

const changed = getChangedSkillFiles('base', 'head', {
  git(args) {
    assert.deepStrictEqual(args, [
      'diff',
      '--name-only',
      '-z',
      '--no-renames',
      '--diff-filter=ACDMRT',
      'base',
      'head',
      '--',
    ]);
    return [
      'skills/alpha/SKILL.md',
      'README.md',
      'plugins/bundle/skills/example/SKILL.md',
      'plugins/bundle/package.json',
      'skills/beta/notes.md',
      '',
    ].join('\0');
  },
});

assert.deepStrictEqual(changed, [
  'skills/alpha/SKILL.md',
  'plugins/bundle/skills/example/SKILL.md',
  'skills/beta/notes.md',
]);

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-review-skills-'));
fs.mkdirSync(path.join(tempDir, 'skills', 'alpha'), { recursive: true });
fs.mkdirSync(path.join(tempDir, 'plugins', 'bundle', 'skills', 'example'), { recursive: true });
fs.writeFileSync(path.join(tempDir, 'skills', 'alpha', 'SKILL.md'), 'alpha');
fs.mkdirSync(path.join(tempDir, 'skills', 'alpha', 'references'));
fs.writeFileSync(path.join(tempDir, 'skills', 'alpha', 'references', 'guide.md'), 'guide');
fs.writeFileSync(path.join(tempDir, 'plugins', 'bundle', 'skills', 'example', 'SKILL.md'), 'example');

assert.deepStrictEqual(getChangedSkillDirs(changed, tempDir), [
  'plugins/bundle/skills/example',
  'skills/alpha',
]);
assert.deepStrictEqual(
  getUnresolvedChangedSkillFiles(changed, ['plugins/bundle/skills/example', 'skills/alpha']),
  ['skills/beta/notes.md'],
);

assert.throws(
  () => ensureRepoRelative('../outside/SKILL.md', tempDir),
  /Path traversal detected/,
);

assert.deepStrictEqual(
  buildReviewArgs('skills/alpha', {
    label: 'pr-123-skills-alpha',
    reviewPlugin: 'aas-reviewer',
    threshold: '85',
    workspace: 'antigravity-awesome-skills',
  }),
  [
    'review',
    'run',
    'skills/alpha',
    '--workspace',
    'antigravity-awesome-skills',
    '--json',
    '--threshold',
    '85',
    '--review-plugin',
    'aas-reviewer',
    '--label',
    'pr-123-skills-alpha',
  ],
);

assert.deepStrictEqual(
  buildReviewArgs('skills/alpha'),
  [
    'review',
    'run',
    'skills/alpha',
    '--workspace',
    'antigravity-awesome-skills',
    '--json',
    '--threshold',
    '80',
  ],
);

assert.strictEqual(reviewLabel('123', 'skills/alpha'), 'pr-123-skills-alpha');

const alphaFingerprint = reviewFingerprint(['skills/alpha'], {
  cacheVersion: '1',
  repoRoot: tempDir,
  threshold: '80',
  workspace: 'antigravity-awesome-skills',
});
assert.match(alphaFingerprint, /^[0-9a-f]{64}$/);
assert.strictEqual(
  reviewFingerprint(['skills/alpha'], {
    cacheVersion: '1',
    repoRoot: tempDir,
    threshold: '80',
    workspace: 'antigravity-awesome-skills',
  }),
  alphaFingerprint,
);
assert.notStrictEqual(
  reviewFingerprint(['skills/alpha'], {
    cacheVersion: '2',
    repoRoot: tempDir,
    threshold: '80',
    workspace: 'antigravity-awesome-skills',
  }),
  alphaFingerprint,
);

fs.writeFileSync(path.join(tempDir, 'skills', 'alpha', 'SKILL.md'), 'alpha changed');
assert.notStrictEqual(
  reviewFingerprint(['skills/alpha'], {
    cacheVersion: '1',
    repoRoot: tempDir,
    threshold: '80',
    workspace: 'antigravity-awesome-skills',
  }),
  alphaFingerprint,
);

fs.writeFileSync(path.join(tempDir, 'skills', 'alpha', 'SKILL.md'), 'alpha');
fs.writeFileSync(path.join(tempDir, 'skills', 'alpha', 'references', 'guide.md'), 'guide changed');
assert.notStrictEqual(
  reviewFingerprint(['skills/alpha'], {
    cacheVersion: '1',
    repoRoot: tempDir,
    threshold: '80',
    workspace: 'antigravity-awesome-skills',
  }),
  alphaFingerprint,
);

const githubOutput = path.join(tempDir, 'github-output.txt');
const plan = writePlan(['skills/alpha'], {
  cacheVersion: '1',
  githubOutput,
  repoRoot: tempDir,
  threshold: '80',
  workspace: 'antigravity-awesome-skills',
});
assert.strictEqual(plan.hasSkills, true);
assert.strictEqual(plan.skillCount, 1);
assert.match(fs.readFileSync(githubOutput, 'utf8'), /has-skills=true/);
assert.match(fs.readFileSync(githubOutput, 'utf8'), /skill-count=1/);
assert.match(fs.readFileSync(githubOutput, 'utf8'), /fingerprint=[0-9a-f]{64}/);

const deletedOutput = path.join(tempDir, 'deleted-output.txt');
const deletedPlan = writePlan([], {
  githubOutput: deletedOutput,
  unresolvedFiles: ['skills/deleted/SKILL.md', 'skills/deleted/examples/demo.md'],
});
assert.strictEqual(deletedPlan.hasSkills, false);
assert.strictEqual(deletedPlan.requiresManual, true);
assert.deepStrictEqual(deletedPlan.unresolvedFiles, [
  'skills/deleted/SKILL.md',
  'skills/deleted/examples/demo.md',
]);
assert.match(deletedPlan.fingerprint, /^manual-[0-9a-f]{64}$/);
assert.match(fs.readFileSync(deletedOutput, 'utf8'), /requires-manual=true/);

assert.strictEqual(isQuotaFailure('Credit quota exceeded for this workspace'), true);
assert.strictEqual(isQuotaFailure('Insufficient credits remaining'), true);
assert.strictEqual(isQuotaFailure('Monthly credit allowance has been reached'), true);
assert.strictEqual(isQuotaFailure('Network request failed'), false);

const { execFileSync } = require('node:child_process');
const git = (args, options = {}) => execFileSync('git', args, { cwd: tempDir, input: options.input, stdio: ['pipe', 'pipe', 'pipe'] });
try {
  git(['init', '-q']);
  git(['add', 'skills', 'plugins']);
  git(['-c', 'user.name=Review Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixture']);
  const base = git(['rev-parse', 'HEAD']).toString().trim();
  const nested = path.join(tempDir, 'skills/alpha/nested skill');
  fs.mkdirSync(nested);
  fs.writeFileSync(path.join(nested, 'SKILL.md'), 'nested');
  fs.writeFileSync(path.join(nested, 'guide with spaces\nand newline.md'), 'nested guide');
  fs.writeFileSync(path.join(tempDir, 'skills/alpha/another guide.md'), 'outer guide');
  git(['add', 'skills']);
  git(['-c', 'user.name=Review Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'nested']);
  let batchCalls = 0;
  const options = { repoRoot: tempDir, git(args, settings) {
    if (args[0] === 'cat-file') batchCalls++;
    return git(args, settings);
  } };
  const files = getChangedSkillFiles(base, 'HEAD', options);
  assert(files.includes('skills/alpha/nested skill/guide with spaces\nand newline.md'));
  const tree = collectReviewTree(files, 'HEAD', options);
  assert.deepStrictEqual(tree.skillDirs, ['skills/alpha', 'skills/alpha/nested skill']);
  const fingerprint = reviewFingerprint(tree.skillDirs, { repoRoot: tempDir, tree });
  assert.equal(batchCalls, 1, 'batch all affected review trees');
  assert.equal(fingerprint, reviewFingerprint(tree.skillDirs, { repoRoot: tempDir }));
  fs.writeFileSync(path.join(nested, 'SKILL.md'), 'working tree only');
  assert.equal(fingerprint, reviewFingerprint(tree.skillDirs, { repoRoot: tempDir, tree }));
  assert.notEqual(fingerprint, reviewFingerprint(tree.skillDirs, { repoRoot: tempDir }));
  assert.throws(() => getChangedSkillFiles(base, 'HEAD', { git: () =>
    Buffer.concat([Buffer.from('skills/alpha/'), Buffer.from([255, 0])]) }), /canonical UTF-8/);
  const known = tree.entries.find((entry) => entry.path === 'skills/alpha/SKILL.md');
  for (const [changes, error] of [[{ mode: '120000' }, /Non-regular/], [{ size: 1024 * 1024 + 1 }, /oversized/]]) {
    const invalid = { ...tree, entries: [{ ...known, ...changes }] };
    assert.throws(() => reviewFingerprint(['skills/alpha'], { repoRoot: tempDir, tree: invalid }), error);
  }
  fs.symlinkSync(nested, path.join(tempDir, 'skills/alias'));
  assert.throws(() => reviewFingerprint(['skills/alias'], { repoRoot: tempDir }), /Non-regular skill directory/);
  const missing = { ...tree, run: () => Buffer.from(`${known.oid} missing\n`) };
  assert.throws(() => reviewFingerprint(['skills/alpha'], { repoRoot: tempDir, tree: missing }), /missing or malformed/);
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
