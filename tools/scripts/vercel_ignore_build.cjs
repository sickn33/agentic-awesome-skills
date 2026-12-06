'use strict';

const { execFileSync } = require('node:child_process');

const releaseTag = /^v\d+\.\d+\.\d+(?:-[\w.-]+)?$/;
const releaseSubject = /^chore: release (v\S+?)(?: \(#\d+\))?$/;

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function packageVersion(revision) {
  const { version } = JSON.parse(git('show', `${revision}:package.json`));
  if (!releaseTag.test(`v${version}`)) {
    throw new Error(`Invalid package version at ${revision}`);
  }
  return version;
}

function ignoreBuild() {
  if (process.env.VERCEL_ENV !== 'production') return 1;

  try {
    const subject = git('show', '-s', '--format=%s', 'HEAD');
    const tag = subject.match(releaseSubject)?.[1];
    if (releaseTag.test(tag) || git('tag', '--points-at', 'HEAD').split('\n').some(name => releaseTag.test(name))) {
      return 1;
    }

    // Compare with the first parent so release squash and merge commits behave alike.
    return packageVersion('HEAD') === packageVersion('HEAD^1') ? 0 : 1;
  } catch {
    console.warn('Vercel ignored build step could not verify Git release metadata. Continuing the build.');
    return 1;
  }
}

process.exitCode = ignoreBuild();
