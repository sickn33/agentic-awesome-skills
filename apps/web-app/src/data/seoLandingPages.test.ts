// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createMockSkill } from '../factories/skill';
import skills from '../../../../skills_index.json';
import manifest from '../../../../data/editorial-bundles.json';
import docs from './docs.json';
import { packLinks, siblingTopics, skillLinks } from '../utils/topicLinks.js';
import { getRelatedSeoLandingPagesForSkill, seoLandingPages, getCuratedSkillsForSeoLandingPage, getSeoLandingPage } from './seoLandingPages';

describe('SEO landing page skill curation', () => {
  it('keeps plural skills discovery copy in the Antigravity CLI metadata', () => {
    const page = getSeoLandingPage('antigravity-cli-skills');

    expect(page?.description).toMatch(/skills/i);
  });

  it('keeps real editorial picks first and deterministically fills with scored matches', () => {
    const page = getSeoLandingPage('antigravity-cli-skills');
    expect(page).toBeDefined();

    const skills = [
      createMockSkill({ id: 'z-workflow', name: 'Antigravity Z', category: 'workflow' }),
      createMockSkill({ id: 'antigravity-agent-manager', name: 'Editorial pick', category: 'general' }),
      createMockSkill({ id: 'a-workflow', name: 'Antigravity A', category: 'workflow' }),
      createMockSkill({ id: 'unrelated', name: 'Unrelated', description: 'No topic match', category: 'finance' }),
    ];

    const selected = getCuratedSkillsForSeoLandingPage(page!, skills, 3);

    expect(selected.map((skill) => skill.id)).toEqual([
      'antigravity-agent-manager',
      'a-workflow',
      'z-workflow',
    ]);
  });

  it('does not invent missing editorial entries', () => {
    const page = getSeoLandingPage('github-ai-skills-repository');
    const selected = getCuratedSkillsForSeoLandingPage(page!, [
      createMockSkill({ id: 'github-actions-templates', name: 'GitHub Actions Templates' }),
    ]);

    expect(selected).toHaveLength(1);
    expect(selected[0].id).toBe('github-actions-templates');
  });
});

describe('Contextual navigation', () => {
  it('does not fill slots with unrelated guides or use the repository URL', () => {
    const skill = createMockSkill({ id: 'data-scientist', name: 'Data scientist', category: 'data',
      description: 'Build a statistical model', source: 'https://github.com/sickn33/antigravity-awesome-skills' });
    expect(getRelatedSeoLandingPagesForSkill(skill)).toEqual([]);
    expect(getRelatedSeoLandingPagesForSkill({ ...skill, category: 'seo' }).map(p => p.slug)).toEqual(['seo-skills']);
    expect(getRelatedSeoLandingPagesForSkill({ ...skill, description: 'A museum of video games' })).toEqual([]);
  });

  it('checks each guide, sibling, destination and pack against the catalog', () => {
    const ids = new Set(skills.map(s => s.id));
    for (const page of seoLandingPages) {
      expect(page.featuredSkillIds?.every(id => ids.has(id)), page.slug).toBe(true);
      expect(siblingTopics(seoLandingPages, page).length).toEqual(page.relatedSlugs?.length);
      expect(packLinks(manifest.bundles, page.packIds || []).length).toBe(page.packIds?.length || 0);
      for (const link of page.links) {
        if (link.to?.startsWith('/docs/')) expect(docs.map(doc => doc.slug)).toContain(link.to.slice(6));
      }
    }
  });

  it('distinguishes the Cursor editor from a mouse cursor', () => {
    const pointer = createMockSkill({ id: 'cursor-rig', description: 'Follow the mouse cursor', category: 'animation' });
    expect(skillLinks([], pointer)).toEqual([]);
    expect(skillLinks([], { ...pointer, description: 'Use the Cursor Agent CLI' })[0].to).toBe('/docs/best-cursor-skills-github/');
  });

  it('links only actual pack members and preserves one-way language recommendations', () => {
    const skill = createMockSkill({ id: 'frontend-design', category: 'frontend' });
    expect(skillLinks(manifest.bundles, skill).map(link => link.to)).toEqual(['/plugins/?pack=web-app', '/plugins/?pack=design-studio']);
    expect(getRelatedSeoLandingPagesForSkill(createMockSkill({ id: 'antigravity-design-expert' }))
      .map(page => page.slug)).not.toContain('skills-para-antigravity');
  });
});

it('keeps category navigation alphabetical, bounded and separate from recommendations', async () => {
  const { categoryNeighbors } = await import('../utils/topicLinks.js');
  const rows = ['c', 'a', 'other', 'b'].map(id =>
    createMockSkill({ id, category: id === 'other' ? 'solo' : 'shared' }));
  const neighbors = categoryNeighbors(rows);
  expect(neighbors.get('a')).toEqual(['b']);
  expect(neighbors.get('b')).toEqual(['a', 'c']);
  expect(neighbors.get('c')).toEqual(['b']);
  expect(neighbors.get('other')).toEqual([]);
  expect(rows[0].id).toBe('c');
});
