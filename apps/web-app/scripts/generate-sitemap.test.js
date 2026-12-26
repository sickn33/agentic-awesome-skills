// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSitemap, generateSitemapXml, getSeoLandingPaths, readSkillDates, releaseSitemap, selectTopSkillEntries } from './generate-sitemap.js';
import distribution from '../../../tools/scripts/distribution_snapshot.cjs';
import { getDocsMetadata } from './docs-metadata.js';

describe('sitemap generation script helpers', () => {
  it('reuses dates only from an exact sealed shallow release with unchanged routes', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-sealed-dates-'));
    const repo = path.join(root, 'release');
    const shallow = path.join(root, 'shallow');
    const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: 'pipe' }).trim();
    const inputs = { baseUrl: 'https://aaskills.tech', paths: ['/', '/docs/example/'] };
    const plain = generateSitemapXml(inputs);
    const dated = generateSitemapXml({ ...inputs, modifiedByPath: { '/docs/example/': '2026-03-01' } });
    try {
      fs.mkdirSync(path.join(repo, 'apps/web-app/public'), { recursive: true });
      fs.mkdirSync(path.join(repo, 'data'));
      fs.writeFileSync(path.join(repo, 'package.json'), '{"version":"1.0.0"}');
      fs.writeFileSync(path.join(repo, 'apps/web-app/public/sitemap.xml'), dated);
      git('init', '-q');
      git('add', '.');
      distribution.seal(repo);
      git('add', '.');
      git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'release');
      git('clone', '--depth=1', pathToFileURL(repo).href, shallow);
      const env = {
        VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main',
        VERCEL_GIT_REPO_OWNER: 'sickn33', VERCEL_GIT_REPO_SLUG: 'agentic-awesome-skills',
        VERCEL_GIT_COMMIT_SHA: git('rev-parse', 'HEAD'),
      };
      expect(releaseSitemap(plain, shallow, env)).toBe(dated);
      expect(releaseSitemap(plain, repo, env)).toBe(plain);
      expect(releaseSitemap(plain, shallow, { ...env, VERCEL_ENV: 'preview' })).toBe(plain);
      expect(releaseSitemap(plain, shallow, { ...env, VERCEL_GIT_COMMIT_SHA: 'b'.repeat(40) })).toBe(plain);
      const moved = plain.replace('/example/', '/renamed/');
      expect(releaseSitemap(moved, shallow, env)).toBe(moved);
      fs.appendFileSync(path.join(shallow, 'package.json'), '\n');
      expect(releaseSitemap(plain, shallow, env)).toBe(plain);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('does not advertise a build or repository date as every page last modification', () => {
    const xml = generateSitemapXml({ baseUrl: 'https://example.com', paths: ['/', '/core/', '/skill/example/'] });
    expect(xml).not.toContain('<lastmod>');
    expect(xml.match(/<loc>/g)).toHaveLength(3);
    const built = buildSitemap([{ id: 'example', stars: 1 }], 1);
    const skill = built.match(/<url>\s*<loc>https:\/\/aaskills\.tech\/skill\/example\/<\/loc>[\s\S]*?<\/url>/)?.[0];
    expect(skill).toBeDefined();
    expect(skill).not.toContain('<lastmod>');
  });

  it('omits an explicitly unavailable guide date instead of substituting the build date', () => {
    const xml = generateSitemapXml({ baseUrl: 'https://example.com', paths: ['/docs/guide/', '/'], lastmod: '2099-01-01', modifiedByPath: { '/docs/guide/': null } });
    const entries = xml.match(/<url>[\s\S]*?<\/url>/g);
    expect(entries[0]).not.toContain('<lastmod>');
    expect(entries[1]).toContain('<lastmod>2099-01-01</lastmod>');
  });
  it('uses available guide history without inventing an update date', () => {
    const metadata = getDocsMetadata();
    expect(metadata['getting-started'].commit).toMatch(/^[a-f0-9]{40}$/);
    const xml = buildSitemap([], 0);
    const guide = xml.match(/<url>\s*<loc>https:\/\/aaskills\.tech\/docs\/getting-started\/<\/loc>[\s\S]*?<\/url>/)[0];
    if (metadata['getting-started'].modified) {
      expect(guide).toContain(`<lastmod>${metadata['getting-started'].modified.slice(0, 10)}</lastmod>`);
    } else {
      expect(guide).not.toContain('<lastmod>');
    }
    const fixture = generateSitemapXml({ baseUrl: 'https://example.com', paths: ['/docs/guide/'], lastmod: '2099-01-01', modifiedByPath: { '/docs/guide/': '2020-02-03' } });
    expect(fixture).toContain('<lastmod>2020-02-03</lastmod>');
    expect(fixture).not.toContain('2099-01-01');
  }, 20_000);
  it('uses the custom AAS domain as the default sitemap origin', () => {
    expect(buildSitemap([], 0)).toContain('https://aaskills.tech/</loc>');
  });

  it('builds top skill entries sorted by stars/date/name without duplicates', () => {
    const catalog = [
      { id: 'alpha', stars: 5, date_added: '2026-01-01' },
      { id: 'beta', stars: 4, date_added: '2026-01-02' },
      { id: 'alpha', stars: 3, date_added: '2026-01-03' },
    ];

    const topEntries = selectTopSkillEntries(catalog, 5);

    expect(topEntries).toEqual(['/skill/alpha', '/skill/beta']);
  });

  it('builds sitemap XML with homepage and selected skill paths', () => {
    const catalog = [
      { id: 'gamma', stars: 2 },
      { id: 'delta', stars: 1 },
    ];

    const xml = buildSitemap(catalog, 1, 'https://example.com');

    expect(xml).toContain('https://example.com/</loc>');
    expect(xml).toContain('https://example.com/core/</loc>');
    expect(xml).toContain('https://example.com/teams/</loc>');
    expect(xml).toContain('https://example.com/research/</loc>');
    expect(xml).toContain('https://example.com/directory/</loc>');
    expect(xml).toContain('https://example.com/aas-core/</loc>');
    expect(xml).toContain('https://example.com/trust/</loc>');
    expect(xml).toContain('https://example.com/docs/</loc>');
    expect(xml).toContain('https://example.com/docs/getting-started/</loc>');
    expect(xml).toContain('https://example.com/docs/aas-core/</loc>');
    expect(xml).toContain('https://example.com/workbench/</loc>');
    expect(xml).toContain('https://example.com/topics/antigravity-cli-skills/</loc>');
    expect(xml).toContain('https://example.com/skill/gamma/</loc>');
    expect(xml).not.toContain('/skill/delta');
  });

  it('escapes XML reserved characters in generated sitemap URLs', () => {
    const catalog = [{ id: 'safe&id', stars: 10 }];

    const xml = buildSitemap(catalog, 1, 'https://example.com/search?q=ai&lang=en');

    expect(xml).toContain('https://example.com/search?q=ai&amp;lang=en/</loc>');
    expect(xml).toContain('/safe%26id/</loc>');
  });

  it('returns homepage, workbench, and topic routes when top skill limit is zero', () => {
    const catalog = [
      { id: 'gamma', stars: 2 },
      { id: 'delta', stars: 1 },
    ];

    const xml = buildSitemap(catalog, 0, 'https://example.com');

    expect(xml).toContain('https://example.com/</loc>');
    expect(xml).toContain('https://example.com/core/</loc>');
    expect(xml).toContain('https://example.com/teams/</loc>');
    expect(xml).toContain('https://example.com/aas-core/</loc>');
    expect(xml).toContain('https://example.com/trust/</loc>');
    expect(xml).toContain('https://example.com/workbench/</loc>');
    expect(xml).toContain('https://example.com/topics/github-ai-skills-repository/</loc>');
    expect(xml).not.toContain('https://example.com/skill');
  });

  it('loads stable SEO landing paths from shared catalog data', () => {
    expect(getSeoLandingPaths()).toEqual(
      expect.arrayContaining([
        '/topics/antigravity-cli-skills/',
        '/topics/github-ai-skills-repository/',
        '/topics/antigravity-plugins/',
        '/topics/skills-para-antigravity/',
        '/topics/frontend-design-skills/',
        '/topics/seo-skills/',
        '/topics/superpowers-antigravity/',
        '/topics/scientific-research-skills/',
      ]),
    );
  });

  it('includes every active skill by default, including entries beyond the old cutoff', () => {
    const catalog = Array.from({ length: 301 }, (_, index) => ({ id: `skill-${index}` }));
    const xml = buildSitemap(catalog, undefined, 'https://example.com');
    const ids = [...xml.matchAll(/<loc>https:\/\/example\.com\/skill\/([^/]+)\/<\/loc>/g)].map(match => match[1]);
    expect(ids.sort()).toEqual(catalog.map(skill => skill.id).sort());
  });
});

it('preserves input order for equally ranked case and accent variants', () => {
  const skills = ['zulu', 'Écho', 'echo', 'ECHO', 'alpha'].map((id) => ({ id }));
  const expected = ['alpha', 'Écho', 'echo', 'ECHO', 'zulu'].map((id) => `/skill/${encodeURIComponent(id)}`);
  expect(selectTopSkillEntries(skills)).toEqual(expected);
  expect(selectTopSkillEntries(skills, 3)).toEqual(expected.slice(0, 3));
});

it('dates unmodified skill introductions from Git and omits uncertain source dates', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-sitemap-'));
  const checkout = path.join(root, 'full');
  const shallow = path.join(root, 'shallow');
  const skills = [
    { id: 'one', path: 'skills/group/one', date_added: '2010-03-01' },
    { id: 'two', path: 'skills/two' },
    { id: 'uncommitted', path: 'skills/uncommitted' },
  ];
  try {
    fs.mkdirSync(checkout);
    const git = (...args) => execFileSync('git', args, {
      cwd: checkout, env: {
        ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
        GIT_COMMITTER_DATE: '2026-03-09T14:00:00Z',
      },
    });
    const files = skills.map(skill => path.join(checkout, skill.path, 'SKILL.md'));
    expect(readSkillDates(skills, checkout)).toEqual({});
    git('init', '-q');
    for (const file of files.slice(0, 2)) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, '# Example');
    }
    git('add', '.');
    git('commit', '-qm', 'feat: add skills');
    fs.writeFileSync(files[1], '---\nlicense: MIT\n---\n# Example');
    git('commit', '-qam', 'fix: license metadata');
    git('clone', '-q', '--depth=1', pathToFileURL(checkout).href, shallow);
    expect(readSkillDates(skills, checkout)).toEqual({ '/skill/one/': '2026-03-09' });
    expect(readSkillDates(skills, shallow)).toEqual({});
    fs.appendFileSync(files[0], '\nLocal changes');
    expect(readSkillDates(skills, checkout)).toEqual({});
    git('restore', 'skills/group/one/SKILL.md');
    git('mv', 'skills/group/one', 'skills/one');
    git('commit', '-qm', 'move the same page');
    expect(readSkillDates([{ id: 'one', path: 'skills/one' }], checkout)).toEqual({});
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}, 20_000);
