// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { buildSitemap, generateSitemapXml, getSeoLandingPaths, selectTopSkillEntries } from './generate-sitemap.js';
import { getDocsMetadata } from './docs-metadata.js';

describe('sitemap generation script helpers', () => {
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
