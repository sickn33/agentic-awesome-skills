'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { buildSquashMergeBody } = require('../merge_batch.cjs');
const { consolidate, parseArgs } = require('../consolidate_batch_pr.cjs');

const SLUG = 'example/skills';
const URL = `https://github.com/${SLUG}`;
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const args = (review = `12=${SHA_A},24=${SHA_B}`) => ['--prs', '12,24', '--reviewed-head', review];

function fixture(t, { conflict = false } = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'consolidate-test-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'source');
  const remote = path.join(temp, 'remote.git');
  fs.mkdirSync(root);

  function shell(command, argv, cwd = root, { accepted = [0], env = {} } = {}) {
    const result = spawnSync(command, argv, {
      cwd, env: { ...process.env, ...env }, encoding: 'utf8', timeout: 10_000,
    });
    assert.ifError(result.error);
    assert.ok(accepted.includes(result.status), `${command} ${argv.join(' ')}: ${result.stderr}`);
    return { status: result.status, output: result.stdout.trimEnd() };
  }
  const git = (...argv) => shell('git', argv).output;
  git('init', '-b', 'main');
  git('init', '--bare', remote);
  git('remote', 'add', 'origin', remote);
  git('config', 'user.name', 'Maintainer');
  git('config', 'user.email', 'maintainer@example.com');
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ repository: URL }));
  fs.writeFileSync(path.join(root, 'shared.txt'), 'base\n');
  git('add', '.');
  git('commit', '-m', 'Base');
  const base = git('rev-parse', 'HEAD');
  git('push', 'origin', 'main');

  function makePr(number, login, name, filename, content) {
    git('switch', '--detach', base);
    fs.writeFileSync(path.join(root, filename), content);
    git('add', filename);
    git('commit', '--author', `${name} <${login}@example.com>`, '-m', `PR ${number}`,
      '-m', 'Co-authored-by: Shared Person <shared@example.com>\nCo-authored-by: ' + name + ' Partner <' + login + '-partner@example.com>');
    const head = git('rev-parse', 'HEAD');
    git('push', 'origin', `HEAD:refs/pull/${number}/head`);
    return {
      data: {
        number, state: 'open', draft: false, user: { login },
        base: { ref: 'main', repo: { full_name: SLUG } },
        head: { sha: head, repo: { full_name: `${login}/skills` } },
      },
      head,
    };
  }
  const a = makePr(12, 'alice', 'Alice', 'shared.txt', 'Alice\n');
  const b = makePr(24, 'bob', 'Bob', conflict ? 'shared.txt' : 'bob.txt', 'Bob\n');
  git('switch', 'main');
  const options = parseArgs(args(`12=${a.head},24=${b.head}`));
  const reads = new Map();
  const writes = [];
  const events = [];
  const execute = (command, argv, cwd, commandOptions) => {
    const operation = command === 'git' ? argv[2] : argv[0];
    events.push(operation);
    if (operation === 'remote') return { status: 0, output: URL + '.git' };
    if (command === 'git' && operation === 'push') writes.push({ argv });
    if (command === 'git') return shell(command, argv, cwd, commandOptions);
    if (operation === 'pr') {
      const body = fs.readFileSync(argv[argv.indexOf('--body-file') + 1], 'utf8');
      writes.push({ argv, body });
      return { status: 0, output: URL + '/pull/44' };
    }
    assert.equal(operation, 'api');
    const number = Number(argv[1].split('/').pop());
    reads.set(number, (reads.get(number) || 0) + 1);
    const pr = number === 12 ? a : b;
    return { status: 0, output: JSON.stringify(pr.data) };
  };

  return { root, remote, git, base, a, b, options, execute, reads, writes, events };
}

test('defaults to dry-run and binds heads by PR number in input order', () => {
  const parsed = parseArgs(args(`24=${SHA_B},12=${SHA_A}`));
  assert.deepEqual(parsed, { entries: [{ number: 12, head: SHA_A }, { number: 24, head: SHA_B }], createPr: false });
});

test('rejects a missing, abbreviated, extraneous or duplicate head', () => {
  for (const argv of [
    ['--prs', '12,24'],
    args(`12=${SHA_A}`),
    args(`12=${SHA_A},24=abc1234`),
    args(`12=${SHA_A},24=${SHA_B},25=${SHA_B}`),
    args(`12=${SHA_A},12=${SHA_A}`),
  ]) {
    assert.throws(() => parseArgs(argv), /--reviewed-head/);
  }
});

test('rejects invalid PR lists and conflicting mode flags', () => {
  for (const value of ['12', '12,12', '12,abc', '12,9007199254740992']) {
    assert.throws(() => parseArgs(['--prs', value, ...args().slice(2)]), /--prs/);
  }
  assert.throws(() => parseArgs([...args(), '--create-pr', '--dry-run']), /Choose one/);
});

test('rejects head drift reported by GitHub before fetching or writing', t => {
  const repo = fixture(t);
  repo.b.data.head.sha = SHA_B;
  assert.throws(() => consolidate(repo.root, repo.options, repo.execute), /PR #24 head drift/);
  assert.ok(!repo.events.includes('fetch'));
  assert.deepEqual(repo.writes, []);
});

test('rejects a fetched PR ref that differs from the reviewed API head', t => {
  const repo = fixture(t);
  repo.git('push', '--force', 'origin', `${repo.a.head}:refs/pull/24/head`);
  assert.throws(() => consolidate(repo.root, repo.options, repo.execute), /PR #24 head drift during fetch/);
  assert.deepEqual(repo.writes, []);
  assert.equal(repo.git('worktree', 'list', '--porcelain').match(/^worktree /gm).length, 1);
});

test('rejects draft, closed, and wrong-base PRs', t => {
  const repo = fixture(t);
  for (const changes of [{ draft: true }, { state: 'closed' }, { base: { ref: 'other' } }]) {
    const original = repo.b.data;
    repo.b.data = { ...original, ...changes };
    assert.throws(() => consolidate(repo.root, repo.options, repo.execute), /PR #24 must be open/);
    repo.b.data = original;
  }
  assert.deepEqual(repo.writes, []);
});

test('reports the exact cumulative merge conflict and removes the scratch worktree', t => {
  const repo = fixture(t, { conflict: true });
  assert.throws(() => consolidate(repo.root, { ...repo.options, createPr: true }, repo.execute),
    /PR #24 conflicts with the cumulative batch:[\s\S]*shared\.txt/);
  assert.equal(repo.git('worktree', 'list', '--porcelain').match(/^worktree /gm).length, 1);
  assert.equal(repo.git('rev-parse', 'HEAD'), repo.base);
  assert.deepEqual(repo.writes, []);
});

test('preserves originals and unique co-author trailers across the branch and squash body', t => {
  const repo = fixture(t);
  const result = consolidate(repo.root, repo.options, repo.execute);
  assert.equal(repo.git('rev-parse', `${result.head}^2`), repo.b.head);
  assert.equal(repo.git('rev-parse', `${result.head}^1^2`), repo.a.head);
  assert.equal(repo.git('show', `${result.head}:shared.txt`), 'Alice');
  assert.equal(repo.git('show', `${result.head}:bob.txt`), 'Bob');
  assert.match(result.body, new RegExp(`#12.*by @alice, reviewed head .${repo.a.head}`));
  assert.match(result.body, new RegExp(`#24.*by @bob, reviewed head .${repo.b.head}`));
  assert.match(result.body, /supersedes that head if merged/);
  assert.equal(result.body.match(/Co-authored-by: Shared Person <shared@example.com>/g).length, 1);
  const squash = buildSquashMergeBody({ body: result.body });
  for (const identity of ['Alice <alice@example.com>', 'Alice Partner <alice-partner@example.com>',
    'Bob <bob@example.com>', 'Bob Partner <bob-partner@example.com>']) {
    assert.ok(squash.includes(`Co-authored-by: ${identity}`));
  }
  assert.match(repo.git('show', '-s', '--format=%B', result.head), /Co-authored-by: Bob Partner/);
});

test('deterministic dry-run leaves the current worktree and remote branches alone', t => {
  const repo = fixture(t);
  fs.writeFileSync(path.join(repo.root, 'local.txt'), 'unfinished work');
  const one = consolidate(repo.root, repo.options, repo.execute);
  const two = consolidate(repo.root, repo.options, repo.execute);
  assert.deepEqual(one, two);
  assert.match(one.branch, /^maintenance\/consolidated-[0-9a-f]{16}$/);
  assert.equal(repo.git('branch', '--format=%(refname:short)'), 'main');
  assert.equal(repo.git('status', '--short'), '?? local.txt');
  assert.equal(repo.git('ls-remote', '--heads', 'origin'), `${repo.base}\trefs/heads/main`);
  assert.deepEqual(repo.writes, []);
});

test('rejects base drift during preparation', t => {
  const repo = fixture(t);
  const execute = (command, argv, cwd, options) => {
    if (command === 'git' && argv[2] === 'ls-remote') {
      return { status: 0, output: `${SHA_A}\trefs/heads/main` };
    }
    return repo.execute(command, argv, cwd, options);
  };
  assert.throws(() => consolidate(repo.root, { ...repo.options, createPr: true }, execute), /origin\/main moved/);
  assert.deepEqual(repo.writes, []);
});

test('rejects API head drift after integration before pushing', t => {
  const repo = fixture(t);
  const execute = (...command) => {
    if (command[0] === 'gh' && command[1][1].endsWith('/24') && repo.reads.get(24) === 1) {
      repo.b.data.head.sha = SHA_B;
    }
    return repo.execute(...command);
  };
  assert.throws(() => consolidate(repo.root, { ...repo.options, createPr: true }, execute), /PR #24 head drift/);
  assert.deepEqual(repo.writes, []);
});

test('checks head drift again after the branch push and skips PR creation on drift', t => {
  const repo = fixture(t);
  const execute = (...command) => {
    if (command[0] === 'gh' && command[1][1].endsWith('/24') && repo.reads.get(24) === 2) {
      repo.b.data.head.sha = SHA_B;
    }
    return repo.execute(...command);
  };
  assert.throws(() => consolidate(repo.root, { ...repo.options, createPr: true }, execute), /PR #24 head drift/);
  assert.equal(repo.writes.length, 1);
  assert.ok(repo.writes[0].argv.includes('push'));
});

test('create mode pushes only the topic and opens a draft for protected review', t => {
  const repo = fixture(t);
  const result = consolidate(repo.root, { ...repo.options, createPr: true }, repo.execute);
  assert.equal(result.prUrl, URL + '/pull/44');
  const [push, create] = repo.writes;
  assert.equal(repo.writes.length, 2);
  assert.deepEqual(push.argv.slice(2), ['push', '--no-follow-tags', 'origin', `${result.head}:refs/heads/${result.branch}`]);
  assert.deepEqual(create.argv.slice(0, 10), ['pr', 'create', '--repo', SLUG, '--base', 'main', '--head', result.branch, '--draft', '--title']);
  assert.equal(create.body, result.body);
  assert.equal(repo.git('ls-remote', 'origin', 'refs/heads/main'), `${repo.base}\trefs/heads/main`);
  assert.equal(repo.git('ls-remote', 'origin', 'refs/pull/12/head'), `${repo.a.head}\trefs/pull/12/head`);
});
