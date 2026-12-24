const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');

const scriptPath = path.resolve(__dirname, '..', 'generate-pages-updates.js');
const root = path.resolve(__dirname, '..', '..', '..');
const {
  OUTPUT_FILE,
  buildLatestUpdate,
  editorialFor,
  isPrereleaseVersion,
  isStableVersion,
  readSkillCount,
  releaseUrl,
  resolveEditorial,
  writeLatestUpdate,
} = require(scriptPath);

const repositoryUrl = 'https://github.com/sickn33/agentic-awesome-skills/releases/tag';

function fixture(skills = ['alpha', 'beta']) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-latest-update-'));
  fs.writeFileSync(path.join(directory, 'skills.json'), `${JSON.stringify(skills.map((id) => ({ id })))}\n`);
  return directory;
}

function cleanup(directory) {
  fs.rmSync(directory, { recursive: true, force: true });
}

test('builds the exact stable update record', () => {
  const record = buildLatestUpdate({ version: '23.2.0', skillCount: 3925 });
  assert.deepEqual(record, {
    version: '23.2.0',
    skillCount: 3925,
    level: 'ordinary',
    highlights: [],
    url: `${repositoryUrl}/v23.2.0`,
  });
  assert.deepEqual(Object.keys(record), ['version', 'skillCount', 'level', 'highlights', 'url']);
  assert.equal(JSON.stringify(record).includes('generated'), false);
});

test('carries optional editorial level and highlights verbatim', () => {
  const record = buildLatestUpdate({
    version: '23.2.0',
    skillCount: 3925,
    level: 'critical',
    highlights: ['  Fixes the update check.  ', 'Adds two new skills.'],
  });
  assert.equal(record.level, 'critical');
  assert.deepEqual(record.highlights, ['Fixes the update check.', 'Adds two new skills.']);
});

test('rejects unsupported versions, levels, counts and highlights', () => {
  assert.equal(isStableVersion('23.2.0'), true);
  assert.equal(isPrereleaseVersion('23.2.0-rc.1'), true);
  assert.equal(isStableVersion('23.2.0-rc.1'), false);
  assert.equal(releaseUrl('23.2.0'), `${repositoryUrl}/v23.2.0`);
  assert.throws(() => releaseUrl('23.2.0-rc.1'), /stable X\.Y\.Z/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0-rc.1', skillCount: 1 }), /stable releases/);
  assert.throws(() => buildLatestUpdate({ version: '23.2', skillCount: 1 }), /stable releases/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0', skillCount: 0 }), /positive integer/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0', skillCount: 1.5 }), /positive integer/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0', skillCount: 1, level: 'urgent' }), /level must be/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0', skillCount: 1, highlights: 'one' }), /array/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0', skillCount: 1, highlights: [''] }), /not be empty/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0', skillCount: 1, highlights: ['two\nlines'] }), /single line/);
  assert.throws(() => buildLatestUpdate({ version: '23.2.0', skillCount: 1, highlights: ['x'.repeat(141)] }), /at most 120/);
});

test('writes deterministic JSON with the exact keys and a trailing newline', () => {
  const directory = fixture();
  try {
    const first = writeLatestUpdate(directory, { version: '23.2.0', skillCount: 2, level: 'recommended', highlights: ['Small fix.'] });
    const target = path.join(directory, OUTPUT_FILE);
    const bytes = fs.readFileSync(target, 'utf8');
    assert.equal(first.written, true);
    assert.equal(bytes.endsWith('}\n'), true);
    assert.equal(bytes, `${JSON.stringify(first.record, null, 2)}\n`);
    assert.deepEqual(JSON.parse(bytes), {
      version: '23.2.0',
      skillCount: 2,
      level: 'recommended',
      highlights: ['Small fix.'],
      url: `${repositoryUrl}/v23.2.0`,
    });
    writeLatestUpdate(directory, { version: '23.2.0', skillCount: 2, level: 'recommended', highlights: ['Small fix.'] });
    assert.equal(fs.readFileSync(target, 'utf8'), bytes, 'identical inputs must produce identical bytes');
  } finally {
    cleanup(directory);
  }
});

test('reads the published skill count from the built catalog', () => {
  const directory = fixture(['alpha', 'beta', 'gamma']);
  try {
    assert.equal(readSkillCount(directory), 3);
    const result = writeLatestUpdate(directory, { version: '23.2.0' });
    assert.equal(result.record.skillCount, 3);
  } finally {
    cleanup(directory);
  }
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-latest-update-'));
  try {
    fs.writeFileSync(path.join(empty, 'skills.json'), '[]\n');
    assert.throws(() => readSkillCount(empty), /non-empty array/);
  } finally {
    cleanup(empty);
  }
});

test('a prerelease never writes or overwrites the stable feed', () => {
  const directory = fixture();
  try {
    const target = path.join(directory, OUTPUT_FILE);
    const result = writeLatestUpdate(directory, { version: '23.3.0-rc.1', skillCount: 2 });
    assert.deepEqual(result, { written: false, reason: 'prerelease' });
    assert.equal(fs.existsSync(target), false);

    writeLatestUpdate(directory, { version: '23.2.0', skillCount: 2 });
    const stable = fs.readFileSync(target);
    assert.deepEqual(writeLatestUpdate(directory, { version: '23.2.1-beta.2', skillCount: 2 }), { written: false, reason: 'prerelease' });
    assert.deepEqual(fs.readFileSync(target), stable);
  } finally {
    cleanup(directory);
  }
});

test('editorial copy applies only to its exact release', () => {
  assert.deepEqual(editorialFor(undefined, '23.2.0'), {});
  assert.deepEqual(
    editorialFor({ version: '23.2.0', level: 'critical', highlights: ['Fix.'] }, '23.2.0'),
    { level: 'critical', highlights: ['Fix.'] },
  );
  assert.deepEqual(editorialFor({ version: '23.1.0', level: 'critical', highlights: ['Old.'] }, '23.2.0'), {});
  assert.throws(() => editorialFor([], '23.2.0'), /JSON object/);
  assert.throws(() => editorialFor({ level: 'ordinary' }, '23.2.0'), /declare the release version/);
  assert.throws(
    () => buildLatestUpdate({
      version: '23.2.0',
      skillCount: 1,
      ...editorialFor({ version: '23.2.0', level: 'urgent' }, '23.2.0'),
    }),
    /level must be/,
  );
});

test('resolves an optional editorial file and ignores a stale one', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-latest-editorial-'));
  try {
    const file = path.join(directory, 'editorial.json');
    assert.deepEqual(resolveEditorial(path.join(directory, 'missing.json'), '23.2.0'), {});
    fs.writeFileSync(file, `${JSON.stringify({ version: '23.2.0', level: 'recommended', highlights: ['Try it.'] })}\n`);
    assert.deepEqual(resolveEditorial(file, '23.2.0'), { level: 'recommended', highlights: ['Try it.'] });
    assert.deepEqual(resolveEditorial(file, '23.3.0'), {});
  } finally {
    cleanup(directory);
  }
});

test('cli writes the feed for the checked-out stable version', () => {
  const directory = fixture(['alpha', 'beta', 'gamma', 'delta']);
  try {
    const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
    const result = spawnSync(process.execPath, [scriptPath, directory, '--editorial', path.join(directory, 'absent.json')], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    if (isPrereleaseVersion(version)) {
      assert.equal(fs.existsSync(path.join(directory, OUTPUT_FILE)), false);
      return;
    }
    assert.match(result.stdout, /Wrote updates\/latest\.json/);
    const record = JSON.parse(fs.readFileSync(path.join(directory, OUTPUT_FILE), 'utf8'));
    assert.deepEqual(record, {
      version,
      skillCount: 4,
      level: 'ordinary',
      highlights: [],
      url: `${repositoryUrl}/v${version}`,
    });
  } finally {
    cleanup(directory);
  }
});
