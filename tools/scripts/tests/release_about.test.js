'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { syncReleaseAbout } = require('../release_about.cjs');
const about = require('../../config/github-about.json');
const sha = 'a'.repeat(40);
const release = { id: 8, draft: false, prerelease: false, published_at: '2026-12-01', tag_name: 'v22.1.0' };
const repo = 'sickn33/agentic-awesome-skills';
const description = count => about.description.replace('{total_skills_label}', count + '+');

function fixture() {
  const state = {
    metadata: { full_name: repo, default_branch: 'main', description: description('999'),
      homepage: 'https://example.com/custom', topics: ['other'] },
    latest: release, ref: { type: 'commit', sha }, records: [], writes: [], reads: 0,
    skills: Array.from({ length: 1001 }, (_, id) => ({ id: 'skill-' + id })),
  };
  function run(args) {
    assert.deepEqual(args.slice(0, 3), ['api', '--hostname', 'github.com']);
    const [, , , endpoint, ...flags] = args;
    assert(endpoint.startsWith('repos/' + repo));
    const route = endpoint.slice(('repos/' + repo).length);
    if (route === '/releases/latest') return JSON.stringify(state.latest);
    if (route === '/git/ref/tags/v22.1.0') return JSON.stringify({ object: state.ref });
    if (route === '/git/tags/' + 'b'.repeat(40)) return JSON.stringify({ object: { type: 'commit', sha } });
    if (route === '/contents/skills_index.json?ref=' + sha) {
      assert.deepEqual(flags, ['-H', 'Accept: application/vnd.github.raw+json']);
      return JSON.stringify(state.skills);
    }
    assert.equal(route, '');
    if (flags.length) {
      assert.equal(state.records.at(-1)?.status, 'updating');
      assert.deepEqual(flags, ['--method', 'PATCH', '-f', 'description=' + description('1,001')]);
      state.writes.push(flags);
      if (state.reject) throw Error('Disconnected');
      state.metadata.description = flags[3].slice('description='.length);
      if (state.lostResponse) throw Error('No response');
    } else state.onRead?.(++state.reads);
    return JSON.stringify(state.metadata);
  }
  state.sync = (options = {}) => syncReleaseAbout({ release, sha, run, env: {},
    save: step => state.records.push(step), ...options });
  return state;
}

test('updates the count from the verified release once and preserves custom homepage and topics', () => {
  const f = fixture();
  f.ref = { type: 'tag', sha: 'b'.repeat(40) };
  assert.deepEqual(f.sync(), { tag: release.tag_name, sha, count: 1001, status: 'updated',
    homepageMatches: false, topicsMatch: false });
  assert.equal(f.sync().status, 'aligned');
  assert.equal(f.writes.length, 1);
});

test('older releases, prereleases and custom copy never overwrite public settings', () => {
  const f = fixture();
  assert.equal(f.sync({ release: { ...release, prerelease: true }, run: () => assert.fail() }).status, 'prerelease');
  f.latest = { ...release, tag_name: 'v22.2.0' };
  assert.equal(f.sync().status, 'superseded');
  f.latest = release;
  f.metadata.description += ' New editorial copy';
  assert.equal(f.sync().status, 'custom-description-preserved');
  assert.equal(f.writes.length, 0);
});

test('rejects identity drift, invalid release input and CI writes', () => {
  const f = fixture();
  assert.throws(() => f.sync({ env: { GITHUB_ACTIONS: 'true' } }), /local release/);
  assert.throws(() => f.sync({ sha: 'c'.repeat(40) }), /tag differs/);
  assert.throws(() => f.sync({ release: { ...release, id: 77 } }), /identity changed/);
  f.skills.push(f.skills[0]);
  assert.throws(() => f.sync(), /Invalid release skill/);
  f.skills.pop();
  f.onRead = n => { if (n === 2) f.metadata.description = 'Custom edit'; };
  assert.throws(() => f.sync(), /changed during verification/);
  assert.equal(f.writes.length, 0);
});

test('reconciles an uncertain write by reading, never replaying it', () => {
  for (const failed of [true, false]) {
    const f = fixture();
    f.reject = failed;
    f.lostResponse = !failed;
    assert.throws(() => f.sync(), { failureCode: 'WRITE_UNCERTAIN' });
    if (failed) assert.throws(() => f.sync({ pending: true }), { failureCode: 'WRITE_UNCERTAIN' });
    else assert.equal(f.sync({ pending: true }).status, 'aligned');
    assert.equal(f.writes.length, 1);
  }
});
