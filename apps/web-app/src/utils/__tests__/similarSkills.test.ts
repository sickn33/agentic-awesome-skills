import { describe, expect, it } from 'vitest';
import { createMockSkill } from '../../factories/skill';
import { buildSimilarSkills, relatedTask } from '../similarSkills.js';

describe('catalog suggestions', () => {
  const skill = (id: string, description = '') => createMockSkill({ id, description, category: 'uncategorized' });
  const a = skill('react-hooks', 'Review React components and hooks');
  const b = skill('react-component-testing', 'Test React components');
  const c = skill('3d-science-shorts', 'Animate a short illustration');

  it('uses shared subjects, ignoring current, linked, unrelated and category-only matches', () => {
    const similar = buildSimilarSkills([c, b, a]);
    expect(similar(a.id)).toEqual([b]);
    expect(similar(a.id, new Set([b.id]))).toEqual([]);
    expect(similar(c.id)).toEqual([]);
    expect(similar('missing')).toEqual([]);
  });

  it('separates projection mapping from event projections and design token mapping', () => {
    const projector = { ...skill('mapshroom', 'Preview a shader over a photo for projection mapping'), tags: ['projection-mapping', 'glsl'] };
    const shader = skill('shader-glsl', 'Write a GLSL shader');
    const events = skill('projection-patterns', 'Build read models from event streams');
    const tokens = skill('design-token-mapping', 'Check mapping for design tokens');
    const find = buildSimilarSkills([projector, shader, events, tokens]);
    expect(find(projector.id)).toEqual([shader]);
    expect(find(events.id)).not.toContain(projector);
    expect(find(tokens.id)).not.toContain(projector);
  });

  it('keeps an explicit shared subject even if other terms differ', () => {
    const deploy = skill('vercel-preview', 'Create Vercel deployments');
    const logs = skill('vercel-logs', 'Inspect Vercel traces');
    expect(buildSimilarSkills([deploy, logs, c])(deploy.id)).toEqual([logs]);
  });

  it('does not turn a common boilerplate sentence into a relationship', () => {
    const skills = ['aa-test', 'bb-store', 'cc-mail'].map(id => skill(id, 'Use when the project requires an update'));
    expect(buildSimilarSkills(skills)('aa-test')).toEqual([]);
  });

  it('preserves explicit editorial labels and requires a real catalog destination', () => {
    expect(relatedTask('avoid-ai-writing', new Set())).toBeUndefined();
    expect(relatedTask('avoid-ai-writing', new Set(['de-ai-writer']))?.label).toMatch(/Chinese/);
    expect(relatedTask('expo-deployment', new Set(['eas-app-stores']))?.label).toMatch(/signing/);
    expect(relatedTask('devcontainer-setup', new Set(['devcontainers-nix']))?.id).toBe('devcontainers-nix');
    const matches = buildSimilarSkills([skill('avoid-ai-writing'), skill('de-ai-writer'), c]);
    expect(matches('avoid-ai-writing')).toEqual([]);
  });
});
