const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const script = path.resolve(__dirname, '../vercel_ignore_build.cjs');

function scratch(t) {
  const cwd = mkdtempSync(path.join(tmpdir(), 'aas-vercel-ignore-'));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  return cwd;
}

function run(cwd, environment, gitMetadata = {}) {
  return spawnSync(process.execPath, [script], {
    cwd,
    env: {
      ...process.env,
      VERCEL_ENV: environment,
      VERCEL_GIT_COMMIT_SHA: '',
      VERCEL_GIT_COMMIT_MESSAGE: '',
      ...gitMetadata,
    },
    encoding: 'utf8',
  });
}

function repository(t) {
  const cwd = scratch(t);
  const git = (...args) => execFileSync('git', args, { cwd, stdio: 'pipe' });
  git('init', '-b', 'main');
  git('config', 'user.name', 'Ignored Build Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  function commit(subject, manifest = { version: '21.11.0' }) {
    writeFileSync(path.join(cwd, 'package.json'), JSON.stringify(manifest));
    git('add', 'package.json');
    git('commit', '--allow-empty', '-m', subject);
  }
  commit('Initial fixture');
  return { cwd, git, commit };
}

test('skips an ordinary production squash merge even when package metadata changes', (t) => {
  const { cwd, commit, git } = repository(t);
  git('tag', 'v21.11.0');
  commit('feat: add nine design skills (#2875)', { version: '21.11.0', description: 'Updated' });
  assert.equal(run(cwd, 'production').status, 0);
});

test('builds a production release with the normal squash-merge subject', (t) => {
  const { cwd, commit } = repository(t);
  commit('chore: release v21.12.0 (#2900)');
  assert.equal(run(cwd, 'production').status, 1);
});

test('builds a production release tagged at HEAD', (t) => {
  const { cwd, commit, git } = repository(t);
  commit('Publish release candidate');
  git('tag', '-a', 'v21.12.0-rc.1', '-m', 'Release candidate');
  assert.equal(run(cwd, 'production').status, 1);
});

test('builds a production release whose version differs from the first parent', (t) => {
  const { cwd, commit, git } = repository(t);
  git('checkout', '-b', 'release');
  commit('Update version', { version: '21.12.0' });
  git('checkout', 'main');
  git('merge', '--no-ff', 'release', '-m', 'Merge release branch');
  assert.equal(run(cwd, 'production').status, 1);
});

test('skips a production commit with a release-like subject and a non-version tag', (t) => {
  const { cwd, commit, git } = repository(t);
  commit('chore: release v21.12.0 documentation (#2901)');
  git('tag', 'vercel-preview');
  assert.equal(run(cwd, 'production').status, 0);
});

test('builds PR previews without relying on Git history', (t) => {
  const result = run(scratch(t), 'preview');
  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
});

test('continues a production build when Git metadata is unavailable', (t) => {
  const result = run(scratch(t), 'production');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /could not verify Git release metadata/);
});

test('skips an ordinary Vercel production commit with a source-only checkout', (t) => {
  const result = run(scratch(t), 'production', {
    VERCEL_GIT_COMMIT_SHA: '3f7f71161fc304ca4b3fbb33f20c7cead881cce8',
    VERCEL_GIT_COMMIT_MESSAGE: 'chore: restrict Vercel production builds to releases (#2879)\n\nRelease tooling only.',
  });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
});

test('builds a Vercel production release with a source-only checkout', (t) => {
  const result = run(scratch(t), 'production', {
    VERCEL_GIT_COMMIT_SHA: '17103eac62' + 'a'.repeat(30),
    VERCEL_GIT_COMMIT_MESSAGE: 'chore: release v21.11.0 (#2874)\n\nRelease notes.',
  });
  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
});

test('continues the build when the Vercel commit SHA is incomplete', (t) => {
  const result = run(scratch(t), 'production', {
    VERCEL_GIT_COMMIT_SHA: '3f7f711',
    VERCEL_GIT_COMMIT_MESSAGE: 'docs: ordinary change',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /could not verify Git release metadata/);
});

test('continues a production build for a shallow checkout without the first parent', (t) => {
  const { cwd, commit } = repository(t);
  commit('docs: ordinary change');
  const shallow = scratch(t);
  execFileSync('git', ['clone', '--depth=1', `file://${cwd}`, shallow], { stdio: 'pipe' });
  const result = run(shallow, 'production');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /could not verify Git release metadata/);
});
