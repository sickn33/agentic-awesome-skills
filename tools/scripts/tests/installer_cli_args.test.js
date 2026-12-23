const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const packageVersion = require('../../../package.json').version;

const installerPath = path.resolve(__dirname, '..', '..', 'bin', 'install.js');
const installer = require(installerPath);

assert.throws(() => installer.parseArgs(['--path']), /requires a value/i);
assert.throws(() => installer.parseArgs(['--path', '--codex']), /requires a value/i);
assert.throws(() => installer.parseArgs(['--unknown']), /unknown option/i);
assert.throws(() => installer.parseArgs(['status']), /unknown option or command/i);

const release = installer.parseArgs(['--release', '14.0.0']);
assert.strictEqual(release.versionArg, '14.0.0');
assert.strictEqual(release.versionInfo, false);

const exactPreview = installer.parseArgs([
  '--codex',
  '--skills',
  'frontend-design,game-development/2d-games',
  '--dry-run',
]);
assert.strictEqual(exactPreview.skillsArg, 'frontend-design,game-development/2d-games');
assert.strictEqual(exactPreview.dryRun, true);
assert.strictEqual(installer.parseArgs(['--all', '--dry-run']).installAll, true);
assert.strictEqual(installer.parseArgs(['audit', '--skills', 'frontend-design']).auditOnly, true);
assert.deepStrictEqual(
  installer.parseExactSkillArg(exactPreview.skillsArg),
  ['frontend-design', 'game-development/2d-games'],
);
assert.throws(
  () => installer.parseExactSkillArg('frontend-design,,backend-dev-guidelines'),
  /non-empty exact skill/i,
);

const version = spawnSync(process.execPath, [installerPath, '--version'], { encoding: 'utf8' });
assert.strictEqual(version.status, 0, version.stderr);

// Regression: a relative --path must resolve against the current working
// directory exactly once. It previously extracted segments from the already
// resolved path and then prefixed cwd again, doubling the install directory.
assert.strictEqual(installer.resolveDir('.agents/skills'), path.resolve('.agents/skills'));
assert.strictEqual(installer.resolveDir('project/.agents/skills'), path.resolve('project/.agents/skills'));
assert.notStrictEqual(
  installer.resolveDir('.agents/skills'),
  path.resolve(process.cwd(), process.cwd().slice(1), '.agents', 'skills'),
);
assert.strictEqual(installer.resolveDir('/tmp/aas-absolute-target'), path.resolve('/tmp/aas-absolute-target'));
const installerHome = process.env.HOME || process.env.USERPROFILE || '';
if (installerHome) {
  assert.strictEqual(installer.resolveDir('~'), path.resolve(installerHome));
  assert.strictEqual(installer.resolveDir('~/aas-tilde-target'), path.resolve(installerHome, 'aas-tilde-target'));
  if (process.platform === 'win32') {
    assert.strictEqual(installer.resolveDir('~\\aas-tilde-target'), path.resolve(installerHome, 'aas-tilde-target'));
  }
}
assert.strictEqual(installer.resolveDir('~other/skills'), path.resolve('~other/skills'));
assert.strictEqual(installer.resolveDir(null), null);
assert.strictEqual(installer.resolveDir(''), null);
// Traversal is normalized away instead of being re-joined against cwd.
assert.strictEqual(installer.resolveDir('.agents/../skills'), path.resolve('skills'));
// Segment sanitization still fails closed on characters it would strip.
assert.throws(() => installer.resolveDir('agents/ba*d'), /Unsafe path segment/i);
assert.strictEqual(version.stdout.trim(), packageVersion);
assert.doesNotMatch(version.stdout, /Cloning repository/i);

const invalid = spawnSync(process.execPath, [installerPath, '--unknown'], { encoding: 'utf8' });
assert.notStrictEqual(invalid.status, 0);
assert.match(invalid.stderr, /unknown option/i);

assert.throws(
  () => installer.assertExplicitInstallSelection(
    installer.parseArgs(['--all', '--skills', 'frontend-design']),
    installer.buildInstallSelectors({}),
    ['frontend-design'],
  ),
  /--all cannot be combined/i,
);
assert.throws(
  () => installer.assertExplicitInstallSelection(
    installer.parseArgs(['audit']),
    installer.buildInstallSelectors({}),
    [],
  ),
  /audit command requires --skills/i,
);

const isolatedHome = fs.mkdtempSync(path.join(os.tmpdir(), 'installer-antigravity-block-'));
try {
  for (const args of [[], ['--antigravity']]) {
    const blocked = spawnSync(process.execPath, [installerPath, ...args], {
      encoding: 'utf8',
      env: { ...process.env, HOME: isolatedHome },
    });
    assert.strictEqual(blocked.status, 1);
    assert.match(blocked.stderr, /context.*crash loop/i);
    assert.match(blocked.stderr, /AAS Core MCP/i);
    assert.match(blocked.stderr, /docs\/users\/aas-core\.md/i);
    assert.match(blocked.stderr, /--antigravity --skills skill-id-1,skill-id-2 --dry-run/i);
    assert.match(blocked.stderr, /--antigravity --all/i);
    assert.match(blocked.stderr, /windows-truncation-recovery\.md/i);
    assert.doesNotMatch(`${blocked.stdout}\n${blocked.stderr}`, /Cloning repository/i);
  }
  assert.strictEqual(fs.existsSync(path.join(isolatedHome, '.agents')), false);
} finally {
  fs.rmSync(isolatedHome, { recursive: true, force: true });
}

// A destination is never a skill selection. An empty PATH makes any attempted
// download here fail locally, even if a future regression skips the guard.
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'installer-explicit-'));
try {
  const target = path.join(home, 'target');
  const cases = [
    ...['--cursor', '--claude', '--gemini', '--codex', '--kiro', '--agy'].map((flag) => [flag]),
    ['--claude', '--codex'], ['--path', target], ['--path', target, '--migrate-clone'],
    ['--codex', '--tags', ','], ['--codex', '--category', ' , '],
    ['--codex', '--risk', 'safe,safe-'],
    ['--codex', '--risk', ',safe-'],
    ['--codex', '--category', 'front-end,frontend-'],
    ['--codex', '--tags', 'tech-blender,tech-blender-'],
  ];
  for (const args of cases) {
    for (const preview of [[], ['--dry-run']]) {
      const result = spawnSync(process.execPath, [
        installerPath, ...args, ...preview, '--tag', 'v' + packageVersion,
      ], { encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: home, PATH: home } });
      assert.strictEqual(result.status, 1, args.join(' '));
      assert.match(result.stderr, /explicit skill selection is required/i);
      assert.doesNotMatch(result.stdout, /Cloning repository/i);
    }
  }
  assert.deepStrictEqual(fs.readdirSync(home), []);
} finally {
  fs.rmSync(home, { recursive: true, force: true });
}

function checkSelection(args) {
  const opts = installer.parseArgs(args);
  installer.assertExplicitInstallSelection(opts, installer.buildInstallSelectors(opts), installer.parseExactSkillArg(opts.skillsArg));
}
for (const flag of ['--risk', '--category', '--tags', '--skills']) {
  assert.throws(() => checkSelection(['--all', flag, 'value']), /--all cannot be combined/i);
}
assert.throws(() => checkSelection(['--codex', '--skills', ' ']), /non-empty exact skill/i);
assert.throws(() => checkSelection(['--codex', '--antigravity']), /context.*crash loop/i);
for (const args of [['--all'], ['--skills', 'demo'], ['--tags', 'ui-'], ['--category', 'dev'], ['--risk', 'safe']]) {
  for (const flag of ['--codex', '--antigravity']) checkSelection([flag, ...args]);
}
