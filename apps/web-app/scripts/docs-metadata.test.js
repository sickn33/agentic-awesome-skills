// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CANONICAL_SYNC_SUBJECT_PATTERNS,
  isCanonicalSyncSubject,
  readLastModifiedDate,
  readReproducibleLastmod,
  getDocsMetadata,
  readGuideDates,
} from './docs-metadata.js';

function git(cwd, args, env = {}) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      ...env,
    },
  });
}

function initRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-docs-metadata-'));
  git(dir, ['init', '-q']);
  return dir;
}

function commitFile(dir, relativePath, contents, subject, date) {
  const absolute = path.join(dir, relativePath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, contents);
  git(dir, ['add', relativePath]);
  return git(dir, ['commit', '-qm', subject], {
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_DATE: date,
  });
}

describe('canonical-sync version metadata', () => {
  it('keeps the source identity without borrowing stale sitemap dates when Git is absent', () => {
    const previousGitDir = process.env.GIT_DIR;
    const previousCommit = process.env.VERCEL_GIT_COMMIT_SHA;
    try {
      process.env.GIT_DIR = '/nonexistent';
      process.env.VERCEL_GIT_COMMIT_SHA = '0123456789abcdef0123456789abcdef01234567';
      const metadata = getDocsMetadata();
      expect(metadata['getting-started'].commit).toBe(process.env.VERCEL_GIT_COMMIT_SHA);
      expect(Object.values(metadata).every(entry => !Object.hasOwn(entry, 'modified'))).toBe(true);
      process.env.VERCEL_GIT_COMMIT_SHA = 'main';
      expect(() => getDocsMetadata()).toThrow(/Invalid Git commit identity/);
    } finally {
      if (previousGitDir === undefined) delete process.env.GIT_DIR;
      else process.env.GIT_DIR = previousGitDir;
      if (previousCommit === undefined) delete process.env.VERCEL_GIT_COMMIT_SHA;
      else process.env.VERCEL_GIT_COMMIT_SHA = previousCommit;
    }
  });
  it('classifies canonical-sync commit subjects', () => {
    expect(isCanonicalSyncSubject('chore: synchronize canonical repository state')).toBe(true);
    expect(isCanonicalSyncSubject('[skip pages] chore: synchronize canonical repository state')).toBe(true);
    expect(isCanonicalSyncSubject('chore: sync repo state [ci skip]')).toBe(true);
    expect(isCanonicalSyncSubject('fix: align AAS Core public narrative')).toBe(false);
    expect(isCanonicalSyncSubject('')).toBe(false);
  });

  it('does not treat a shallow boundary as the update date of every guide', () => {
    const dir = initRepo();
    const clone = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-docs-shallow-'));
    const previousGitDir = process.env.GIT_DIR;
    try {
      commitFile(dir, 'README.md', 'first\n', 'docs: first', '2026-01-01T00:00:00Z');
      commitFile(dir, 'README.md', 'second\n', 'docs: second', '2026-02-02T00:00:00Z');
      git(dir, ['clone', '-q', '--depth=1', `file://${dir}`, clone]);
      process.env.GIT_DIR = path.join(clone, '.git');
      const metadata = getDocsMetadata();
      expect(metadata['getting-started'].commit).toBe(git(clone, ['rev-parse', 'HEAD']).trim());
      expect(Object.values(metadata).every(entry => !Object.hasOwn(entry, 'modified'))).toBe(true);
    } finally {
      if (previousGitDir === undefined) delete process.env.GIT_DIR;
      else process.env.GIT_DIR = previousGitDir;
      fs.rmSync(dir, { recursive: true, force: true });
      fs.rmSync(clone, { recursive: true, force: true });
    }
  });

  it('covers the sync subjects the canonical lane emits', () => {
    expect(CANONICAL_SYNC_SUBJECT_PATTERNS).toEqual(
      expect.arrayContaining(['synchronize canonical repository state', 'sync repo state']),
    );
  });

  it('ignores the canonical-sync commit when dating a rewritten guide', () => {
    const dir = initRepo();
    try {
      commitFile(dir, 'docs/users/usage.md', 'count 1\n', 'fix: align guide', '2026-01-01T00:00:00Z');
      const authored = readLastModifiedDate('docs/users/usage.md', { cwd: dir });
      expect(authored.slice(0, 10)).toBe('2026-01-01');

      commitFile(
        dir,
        'docs/users/usage.md',
        'count 2\n',
        'chore: synchronize canonical repository state',
        '2026-03-03T00:00:00Z',
      );
      const afterSync = readLastModifiedDate('docs/users/usage.md', { cwd: dir });
      expect(afterSync.slice(0, 10)).toBe('2026-01-01');
      expect(afterSync).toBe(authored);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('falls back to any commit when every commit is a sync commit', () => {
    const dir = initRepo();
    try {
      commitFile(
        dir,
        'docs/users/usage.md',
        'count 1\n',
        'chore: synchronize canonical repository state',
        '2026-02-02T00:00:00Z',
      );
      expect(readLastModifiedDate('docs/users/usage.md', { cwd: dir }).slice(0, 10)).toBe('2026-02-02');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('derives the default lastmod from history, not the wall clock', () => {
    const dir = initRepo();
    try {
      commitFile(dir, 'README.md', 'x\n', 'docs: initial', '2026-04-04T00:00:00Z');
      expect(readReproducibleLastmod({ cwd: dir })).toBe('2026-04-04');
      commitFile(
        dir,
        'README.md',
        'y\n',
        'chore: synchronize canonical repository state',
        '2026-05-05T00:00:00Z',
      );
      expect(readReproducibleLastmod({ cwd: dir })).toBe('2026-04-04');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('batched guide history', () => {
  it('matches per-guide Git history through merges, sync-only paths and sync commit bodies', () => {
    const dir = initRepo();
    try {
      const a = 'docs/users/a.md';
      const b = 'docs/users/b.md';
      const c = 'docs/users/c.md';
      const d = 'docs/users/d.md';
      const e = 'docs/users/e.md';
      commitFile(dir, a, 'base\n', 'initial guide', '2026-01-01T00:00:00Z');
      git(dir, ['checkout', '-qb', 'side']);
      commitFile(dir, a, 'side\n', 'side guide', '2026-02-01T00:00:00Z');
      git(dir, ['checkout', '-qb', 'mainline', 'HEAD^']);
      commitFile(dir, b, 'mainline\n', 'parallel guide', '2026-03-01T00:00:00Z');
      git(dir, ['merge', '--no-ff', '-m', 'merge guides', 'side'], {
        GIT_AUTHOR_DATE: '2026-04-01T00:00:00Z', GIT_COMMITTER_DATE: '2026-04-01T00:00:00Z',
      });
      const merged = git(dir, ['rev-parse', 'HEAD']).trim();
      commitFile(dir, c, 'added\n', 'new guide', '2026-05-01T00:00:00Z');
      commitFile(dir, c, 'edited\n', 'automated refresh\n\nsync repo state', '2026-06-01T00:00:00Z');
      commitFile(dir, d, 'sync only\n', 'sync repo state', '2026-07-01T00:00:00Z');
      commitFile(dir, `${e}/nested.md`, 'historical directory\n', 'substantive guide', '2026-08-01T00:00:00Z');
      fs.rmSync(path.join(dir, e), { recursive: true });
      commitFile(dir, e, 'flat guide\n', 'sync repo state', '2026-09-01T00:00:00Z');
      const current = git(dir, ['rev-parse', 'HEAD']).trim();
      const sources = [a, b, c, d, e, 'docs/users/missing.md'];
      expect(readGuideDates([], dir, current)).toEqual(new Map());
      expect(() => readGuideDates(sources, dir, 'HEAD')).toThrow(/Invalid Git commit identity/);
      const expected = new Map(sources.map(source => [source, readLastModifiedDate(source, { cwd: dir })]));
      expect(readGuideDates(sources, dir, current)).toEqual(expected);
      expect(expected.get(a)).toMatch(/^2026-02-01/);
      expect(expected.get(c)).toMatch(/^2026-05-01/);
      expect(expected.get(d)).toMatch(/^2026-07-01/);
      expect(expected.get(e)).toMatch(/^2026-08-01/);
      expect(readGuideDates(sources, dir, merged).get(c)).toBe('');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 30_000); // Allow for the real Git subprocesses when CI runs suites concurrently.
});
