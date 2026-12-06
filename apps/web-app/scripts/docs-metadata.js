import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// The canonical-sync lane rewrites the user guides when generated counts change,
// so its own commit becomes the newest commit for those files and for the repo.
// Deriving sitemap dates from that commit makes every canonical-sync PR
// unreproducible: the committed sitemap is dated by the pre-sync history, while a
// regenerated one is dated by the sync commit itself. Ignore sync-lane subjects
// so these dates describe the last substantive change and stay byte-stable on
// both sides of the sync commit.
export const CANONICAL_SYNC_SUBJECT_PATTERNS = [
  'synchronize canonical repository state',
  'sync repo state',
];

export function isCanonicalSyncSubject(subject) {
  const value = String(subject || '');
  return CANONICAL_SYNC_SUBJECT_PATTERNS.some((pattern) => value.includes(pattern));
}

function syncExclusionArgs() {
  return CANONICAL_SYNC_SUBJECT_PATTERNS.flatMap((pattern) => ['--invert-grep', `--grep=${pattern}`]);
}

function readLog(args, options) {
  return execFileSync('git', args, { ...options, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

export function readLastModifiedDate(sourcePath, options = {}) {
  return readGuideDate(sourcePath, options.cwd || root);
}

function readGuideDate(sourcePath, cwd, commit) {
  const gitOptions = { cwd, encoding: 'utf8' };
  const revision = commit ? [commit] : [];
  const filtered = readLog(
    ['log', '-1', ...syncExclusionArgs(), '--format=%cI', ...revision, '--', sourcePath],
    gitOptions,
  );
  if (filtered) {
    return filtered;
  }
  return readLog(['log', '-1', '--format=%cI', ...revision, '--', sourcePath], gitOptions);
}

export function readReproducibleLastmod(options = {}) {
  const cwd = options.cwd || root;
  const fallback = options.fallback || new Date().toISOString().slice(0, 10);
  const gitOptions = { cwd, encoding: 'utf8' };
  try {
    const filtered = readLog(['log', '-1', ...syncExclusionArgs(), '--format=%cs'], gitOptions);
    if (filtered) {
      return filtered;
    }
    const unfiltered = readLog(['log', '-1', '--format=%cs'], gitOptions);
    if (unfiltered) {
      return unfiltered;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function readGuideDates(sourcePaths, cwd, commit) {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Invalid Git commit identity for Docs metadata');
  if (sourcePaths.length === 0) return new Map();
  const options = { cwd, encoding: 'utf8' };
  const chain = readLog(['rev-list', '--first-parent', '--parents', '-512', commit], options);
  let boundary;
  for (const line of chain.split('\n')) {
    const [sha, ...parents] = line.split(' ');
    if (parents.length > 1) {
      boundary = sha;
      break;
    }
    boundary = parents[0];
  }

  const dates = new Map();
  if (boundary !== commit) {
    // All commits in this prefix have at most one parent. Path history
    // simplification therefore retains exactly the commits changing each path.
    // Once there is a merge, Git may follow a different parent for each guide.
    const history = readLog([
      'log', ...syncExclusionArgs(), '--format=%x00%cI', '-z', '--name-only', '--no-renames',
      commit, ...(boundary ? [`^${boundary}`] : []), '--', ...sourcePaths,
    ], options).split('\0');
    let modified;
    for (let i = 0; i < history.length; i++) {
      const field = history[i];
      if (!field) {
        modified = history[++i];
      } else {
        const filename = field.replace(/^\n/, '');
        // Git's pathspec also matches descendants if a historical guide path
        // was a directory.
        for (const source of sourcePaths) {
          if (!dates.has(source) && (filename === source || filename.startsWith(`${source}/`))) {
            dates.set(source, modified);
          }
        }
      }
    }
  }
  return new Map(sourcePaths.map(source => [
    source, dates.get(source) || readGuideDate(source, cwd, commit),
  ]));
}

export function getDocsMetadata() {
  const docs = JSON.parse(fs.readFileSync(path.join(root, 'apps/web-app/src/data/docs.json'), 'utf8'));
  let commit = process.env.VERCEL_GIT_COMMIT_SHA || process.env.AAS_SOURCE_COMMIT;
  let completeHistory = false;
  try {
    commit = readLog(['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' });
    completeHistory = readLog(['rev-parse', '--is-shallow-repository'], { cwd: root, encoding: 'utf8' }) === 'false';
  } catch {
    if (!commit) throw new Error('Missing Git commit identity for Docs metadata');
  }
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Invalid Git commit identity for Docs metadata');
  const sources = docs.map(doc => `docs/users/${doc.slug}.md`);
  const dates = completeHistory ? readGuideDates(sources, root, commit) : new Map();
  return Object.fromEntries(docs.map((doc, index) => {
    const sourcePath = sources[index];
    // A release-owned sitemap can predate this guide. Without complete history,
    // retain the immutable source identity and omit the unverified update date.
    const modified = dates.get(sourcePath);
    if (completeHistory && (!modified || Number.isNaN(Date.parse(modified)))) {
      throw new Error(`Missing Git history for ${sourcePath}`);
    }
    return [doc.slug, { commit, ...(modified ? { modified } : {}), sourcePath }];
  }));
}
