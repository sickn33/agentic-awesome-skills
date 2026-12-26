// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { skillGraph } from './skill-graph.js';
import { buildSimilarSkills } from '../src/utils/similarSkills.js';
import { SkillAnswer, SkillComparison } from '../src/utils/skillAnswers.js';

const a = { id: 'seo-audit', description: '<img src=x>', category: 'seo' };
const b = { id: 'seo-technical', description: 'Check indexing', category: 'seo' };
describe('answer and comparison evidence', () => {
  it('escapes descriptions and keeps unknown metadata explicit', () => {
    const html = renderToStaticMarkup(h(SkillAnswer, { skill: a }));
    expect(html).toContain('&lt;img src=x&gt;');
    expect(html).toContain('Unspecified');
    expect(html).not.toContain('Codex and Claude Code');
  });
  it('distinguishes manual setup and partial packaging', () => {
    const skill = { ...a, plugin: { targets: { codex: 'supported', claude: 'blocked' }, setup: { type: 'manual' } } };
    const html = renderToStaticMarkup(h(SkillAnswer, { skill }));
    expect(html).toContain('Manual setup');
    expect(html).toContain('Codex');
    expect(html).not.toContain('Claude Code');
  });
  it('excludes missing, linked and self targets from curated choices', () => {
    const find = buildSimilarSkills([a, b]);
    expect(find(a.id)).toEqual([b]);
    expect(find(a.id, new Set([b.id]))).toEqual([]);
    expect(renderToStaticMarkup(h(SkillComparison, { skill: a, alternatives: [] }))).toBe('');
  });
  it('separates similarity, guide recommendations and actual membership under a base path', () => {
    const graph = skillGraph({ skills: [a, b], comparisons: new Map([[a.id, [b]], [b.id, []]]),
      pages: [{ slug: 'search', featuredSkillIds: [a.id] }],
      bundles: [{ id: 'marketing', skills: [a, { id: 'removed' }] }], siteBaseUrl: 'https://example.org/aas/' });
    const [first, second, guide, pack] = graph['@graph'];
    expect(first.relatedLink).toEqual([{ '@id': second['@id'] }]);
    expect(first.significantLink).toEqual([{ '@id': guide['@id'] }]);
    expect(guide.mentions).toEqual(pack.hasPart);
    expect(pack.hasPart).toEqual([{ '@id': 'https://example.org/aas/skill/seo-audit/' }]);
    expect(second.significantLink).toEqual([]);
  });
});
