import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { buildLandingFallback, buildPluginsFallback, buildWorkbenchFallback, buildSkillMeta } from './prerender-routes.js';
import { buildSkillDescription, exampleForSkill } from '../src/utils/skillDescription.js';
import { skillSnippets } from '../src/data/skillSnippets.js';
import seoContent from '../../../tools/scripts/seo-content.js';

const base = 'https://example.com/catalog/';
const bundles = [{ id: 'games', name: 'Games & tools', description: 'Design <safe> games.', skills: [{ id: 'game-development/game-design' }] }];

describe('initial discovery content', () => {
  it.each(['https://aaskills.tech/', base])('identifies the project and links setup and licenses under %s without JavaScript', (siteBaseUrl) => {
    const html = `<body>${buildLandingFallback({ siteBaseUrl, catalogCount: 42 })}</body>`;
    expect(() => seoContent.assertLandingContent(html, { baseUrl: siteBaseUrl })).not.toThrow();
    const document = new JSDOM(html).window.document;
    expect(document.querySelector('nav[aria-label="Project and installation"] a').href).toBe('https://github.com/sickn33/agentic-awesome-skills');
    expect(document.body.textContent).toContain('42 reusable SKILL.md playbooks');
    expect(document.querySelector('a[href="https://bf16.ai/?ref=waktwvfb"]')?.textContent).toBe('Inference supported by bf16.ai');
    const start = document.querySelector('#get-started a');
    expect(start.textContent).toBe('Get started with AAS Core');
    expect(start.href).toBe(new URL('aas-core/', siteBaseUrl).href);
    expect(() => seoContent.assertLandingContent(html.replace('CC BY 4.0', ''), { baseUrl: siteBaseUrl })).toThrow('CC BY 4.0');
    expect(() => seoContent.assertLandingContent(html.replace('https://github.com/sickn33/agentic-awesome-skills', 'https://github.com/unrelated/repo'), { baseUrl: siteBaseUrl })).toThrow('official repository');
    expect(() => seoContent.assertLandingContent(`<main><h1>AAS</h1><script>${JSON.stringify(html)}</script></main>`, { baseUrl: siteBaseUrl })).toThrow();
  });

  it('renders every pack and links nested sources to actual catalog IDs', () => {
    const html = `<body>${buildPluginsFallback({ bundles, siteBaseUrl: base })}</body>`;
    const document = new JSDOM(html).window.document;
    expect(document.querySelector('h2').textContent).toBe('Games & tools');
    expect(document.querySelector('safe')).toBeNull();
    expect(document.querySelector('a[href$="/skill/game-design/"]').textContent).toBe('game-development/game-design');
    expect(document.querySelector('a[href$="/docs/plugins/"]').href).toBe(`${base}docs/plugins/`);
    expect(() => seoContent.assertPluginsContent(html, { pluginCount: 1, baseUrl: base })).not.toThrow();
  });

  it('explains the interactive review and its actual boundaries without JavaScript', () => {
    const html = `<body>${buildWorkbenchFallback({ siteBaseUrl: base })}</body>`;
    expect(() => seoContent.assertWorkbenchContent(html, { baseUrl: base })).not.toThrow();
    expect(new JSDOM(html).window.document.querySelector('h1').textContent).toBe('Review what your agent selected.');
    expect(() => seoContent.assertWorkbenchContent(html.replace('cannot install, apply, share, or persist', ''), { baseUrl: base })).toThrow();
  });
});

describe('skill snippets', () => {
  it('only links directly relevant examples and keeps the writing workflow', () => {
    expect(exampleForSkill('analytics-tracking')?.path).toBe('/docs/marketing-skills/#worked-example-with-a-workshop-signup-page');
    expect(exampleForSkill('copywriting')?.path).toBe('/docs/marketing-skills/#which-writing-skill-fits-my-draft');
    expect(exampleForSkill('test-driven-development')?.path).toBe('/docs/choosing-agent-skills/#how-do-i-compare-two-candidates');
    expect(exampleForSkill('unrelated')).toBeUndefined();
  });
  it('uses the actual description consistently in server metadata', () => {
    const skill = { name: 'seo-audit', description: 'Diagnose and audit SEO issues.', date_added: '2026-02-27', category: 'content' };
    const meta = buildSkillMeta({ skill, isPriority: true, canonicalUrl: `${base}skill/seo-audit/`, imageUrl: `${base}social-card.png` });
    expect(meta.description).toBe(skill.description);
    expect(meta.ogDescription).toBe(meta.description);
    expect(meta.jsonLd.description).toBe(meta.description);
    expect(meta.description).not.toContain('Added');
  });
  it('uses distinct editorial summaries only while their source descriptions match', () => {
    const seen = new Set();
    for (const [id, { source, snippet }] of Object.entries(skillSnippets)) {
      const skill = { id, name: id, description: source };
      const meta = buildSkillMeta({ skill, canonicalUrl: `${base}skill/${id}/`, imageUrl: `${base}social-card.png` });
      expect(meta.description).toBe(snippet);
      expect(meta.ogDescription).toBe(snippet);
      expect(meta.jsonLd.description).toBe(snippet);
      expect(Array.from(snippet).length).toBeGreaterThanOrEqual(150);
      expect(Array.from(snippet).length).toBeLessThanOrEqual(160);
      expect(seen.has(snippet)).toBe(false);
      seen.add(snippet);
      expect(buildSkillDescription({ id, description: 'Updated instructions.' })).toMatch(/^Updated instructions\./);
    }
  });
  it('gives short catalog descriptions a concrete next step without losing the source text', () => {
    const skill = { id: 'ui-a11y', description: 'Audit a component for accessibility issues' };
    const text = buildSkillDescription(skill);
    expect(text.startsWith(skill.description + '. ')).toBe(true);
    expect(text).toContain('@ui-a11y');
    expect(text.length).toBeLessThanOrEqual(160);
  });
  it('normalizes whitespace, provides a fallback and clips long descriptions at words', () => {
    expect(buildSkillDescription({ description: '  Practical\nReact\tpatterns. ' })).toBe('Practical React patterns.');
    expect(buildSkillDescription({ name: 'react', description: ' ' })).toBe('Explore react: reusable instructions for AI coding agents.');
    const value = buildSkillDescription({ description: 'Explain accessibility patterns. '.repeat(20) });
    expect(Array.from(value).length).toBeLessThanOrEqual(160);
    expect(value).toMatch(/patterns\. …$|patterns\.\u2026$|accessibility…$|Explain…$/);
    const unicode = buildSkillDescription({ description: '💡'.repeat(170) });
    expect(Array.from(unicode)).toHaveLength(160);
    expect(unicode).not.toContain('\uFFFD');
  });
});

describe('Core setup comparison', () => {
  it('distinguishes remote file access, full reads and local preview with working base paths', async () => {
    const { CoreComparison, coreQuestions } = await import('../src/utils/coreComparison.js');
    const { createElement } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const document = new JSDOM(renderToStaticMarkup(createElement(CoreComparison, { base }))).window.document;
    expect(document.querySelectorAll('tbody tr')).toHaveLength(4);
    expect(document.querySelector('a[href$="/aas-core/#remote"]').closest('tr').textContent).toContain('Streamable HTTP');
    expect(document.querySelectorAll('thead th[scope="col"]')).toHaveLength(4);
    expect(document.querySelector('a[href$="/plugins/aas-core/"]').closest('tr').textContent).toContain('reviewed bundles only');
    expect(document.querySelector('a[href$="/docs/aas-core/"]').closest('tr').textContent).toContain('local plan');
    expect(document.querySelectorAll('.core-answers details')).toHaveLength(coreQuestions.length);
    for (const route of ['plugins/aas-core/privacy/', 'docs/aas-vs-skills-sh/', 'docs/choosing-agent-skills/#how-do-i-compare-two-candidates']) {
      expect(document.querySelector(`a[href="${base}${route}"]`)).not.toBeNull();
    }
    const external = Array.from(document.links, link => link.href).filter(href => !href.startsWith(base));
    const url = 'https://aas-core.aas-core-remote.workers.dev/mcp/full';
    const [cursor, vscode, registry] = external;
    expect(external).toHaveLength(3);
    expect(cursor).toMatch(/^cursor:\/\/anysphere\.cursor-deeplink\/mcp\/install\?name=aas-core-full&config=/);
    expect(JSON.parse(atob(new URL(cursor).searchParams.get('config')))).toEqual({ url });
    expect(vscode).toMatch(/^vscode:mcp\/install\?/);
    expect(JSON.parse(decodeURIComponent(new URL(vscode).search.slice(1)))).toEqual({ name: 'aas-core-full', type: 'http', url });
    expect(registry).toBe('https://registry.modelcontextprotocol.io/?q=io.github.sickn33%2Faas-core');
    expect(Array.from(document.querySelectorAll('#remote code'), el => el.textContent)).toEqual([
      url, 'codex mcp add aas-core-full --url ' + url, 'claude mcp add --transport http --scope local aas-core-full ' + url,
    ]);
    expect(document.querySelector('#remote button')).toBeNull();
  });
});

it('describes an instruction document separately from its canonical page', () => {
  const canonicalUrl = base + 'skill/example/';
  const skill = { id: 'example', name: 'Example', category: 'testing', description: 'Test a page.', license: 'MIT' };
  const page = buildSkillMeta({ skill, canonicalUrl }).jsonLd;
  expect(page).toMatchObject({
    '@id': canonicalUrl, '@type': 'WebPage', url: canonicalUrl,
    mainEntity: {
      '@type': 'CreativeWork', '@id': canonicalUrl + '#playbook', license: 'MIT',
      mainEntityOfPage: { '@id': canonicalUrl },
    },
  });
  expect(page.mainEntity).not.toHaveProperty('offers');
  expect(page.mainEntity).not.toHaveProperty('inLanguage');
});
