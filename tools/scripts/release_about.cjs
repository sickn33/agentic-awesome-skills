'use strict';

const expected = require('../config/github-about.json');
const { failure } = require('../lib/maintenance-failures');
const REPO = 'sickn33/agentic-awesome-skills';
const ENDPOINT = 'repos/' + REPO;
const render = (count) => expected.description.replace('{total_skills_label}', count.toLocaleString('en-US') + '+');

// Only the local finalizer calls this, after all four public proofs passed.
// A prerelease or a verification of an older version must not roll back About.
function syncReleaseAbout({ release, sha, run, pending, save, env = process.env }) {
  const api = (path, ...args) => JSON.parse(run(['api', '--hostname', 'github.com', ENDPOINT + path, ...args]));
  const tag = release.tag_name;
  if (release.prerelease || tag.includes('-')) return { status: 'prerelease' };
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || !/^[0-9a-f]{40}$/.test(sha) || release.draft !== false
      || release.prerelease !== false || !release.published_at || !Number.isSafeInteger(release.id)) {
    throw Error('Expected a published stable GitHub release for About');
  }

  function isCurrentRelease() {
    const latest = api('/releases/latest');
    if (latest.tag_name !== tag) return false;
    if (latest.id !== release.id || latest.draft !== false || latest.prerelease !== false || !latest.published_at) {
      throw Error('GitHub release identity changed during About verification');
    }
    let ref = api('/git/ref/tags/' + tag).object;
    for (let depth = 0; ref?.type === 'tag' && depth < 5; depth++) {
      if (!/^[0-9a-f]{40}$/.test(ref.sha)) throw Error('Invalid annotated About tag');
      ref = api('/git/tags/' + ref.sha).object;
    }
    if (ref?.type !== 'commit' || ref.sha !== sha) throw Error('About tag differs from verified release commit');
    return true;
  }
  if (!isCurrentRelease()) return { status: 'superseded' };
  const skills = api('/contents/skills_index.json?ref=' + sha, '-H', 'Accept: application/vnd.github.raw+json');
  if (!Array.isArray(skills) || !skills.length || skills.some(row => typeof row?.id !== 'string' || !row.id.trim())
      || new Set(skills.map(row => row.id)).size !== skills.length) throw Error('Invalid release skill index for About');
  const description = render(skills.length);
  const read = () => {
    const data = api('');
    if (data.full_name !== REPO || data.default_branch !== 'main') throw Error('Unexpected About repository');
    return data;
  };
  const current = read();
  const result = {
    tag, sha, count: skills.length,
    homepageMatches: current.homepage === expected.homepage,
    topicsMatch: Array.isArray(current.topics) && [...current.topics].sort().join() === [...expected.topics].sort().join(),
  };
  if (current.description === description) return { ...result, status: 'aligned' };
  if (pending) throw failure('WRITE_UNCERTAIN', 'Check the previous GitHub About update before retrying. No write repeated.');
  const prefix = current.description?.match(/^([1-9]\d{0,2}(?:,\d{3})*)\+ /);
  if (!prefix || render(Number(prefix[1].replaceAll(',', ''))) !== current.description) {
    return { ...result, status: 'custom-description-preserved' };
  }
  if (env.CI || env.GITHUB_ACTIONS || env.VERCEL) throw Error('GitHub About updates require the local release finalizer');
  if (!isCurrentRelease()) return { status: 'superseded' };
  if (read().description !== current.description) throw Error('About changed during verification. No update sent.');
  save({ ...result, status: 'updating' });
  try {
    api('', '--method', 'PATCH', '-f', 'description=' + description);
    if (read().description !== description || !isCurrentRelease()) throw Error('GitHub About did not converge');
  } catch {
    throw failure('WRITE_UNCERTAIN', 'Verify the GitHub About count. The update will not be automatically repeated.');
  }
  return { ...result, status: 'updated' };
}

module.exports = { syncReleaseAbout };
