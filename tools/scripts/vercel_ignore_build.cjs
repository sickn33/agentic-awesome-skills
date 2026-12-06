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

function isReleaseSubject(subject) {
  const tag = subject.match(releaseSubject)?.[1];
  return Boolean(tag && releaseTag.test(tag));
}

function ignoreBuild() {
  if (process.env.VERCEL_ENV !== 'production') return 1;

  try {
    const subject = git('show', '-s', '--format=%s', 'HEAD');
    if (isReleaseSubject(subject) || git('tag', '--points-at', 'HEAD').split('\n').some(name => releaseTag.test(name))) {
      return 1;
    }

    // Compare with the first parent so release squash and merge commits behave alike.
    return packageVersion('HEAD') === packageVersion('HEAD^1') ? 0 : 1;
  } catch {
    // The Git integration exposes the exact commit subject even in a source-only build context.
    const { VERCEL_GIT_COMMIT_SHA: sha, VERCEL_GIT_COMMIT_MESSAGE: message } = process.env;
    const subject = message?.split(/\r?\n/, 1)[0].trim();
    if (sha && /^[0-9a-f]{40}$/i.test(sha) && subject) {
      return isReleaseSubject(subject) ? 1 : 0;
    }

    console.warn('Vercel ignored build step could not verify Git release metadata. Continuing the build.');
    return 1;
  }
}

process.exitCode = ignoreBuild();
