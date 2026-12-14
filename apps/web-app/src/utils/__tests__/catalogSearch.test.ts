// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createMockSkill } from '../../factories/skill';
import { categoryFacet, createCatalogSearch, matchCatalogSkill } from '../catalogSearch';

describe('explicit catalog search', () => {
  const skills = [
    createMockSkill({ id: 'migration', name: 'Migration', description: 'Database migration', category: 'databases', tags: [] }),
    createMockSkill({ id: 'postgres', name: 'Postgres', description: 'Postgres migration', category: 'database', tags: [] }),
    createMockSkill({ id: 'unknown', name: 'Unknown', description: '', category: 'uncategorized', risk: 'unknown', tags: [] }),
  ];
  it('narrows ambiguous queries, explains matches, and leaves the catalog order and all IDs available', () => {
    expect(skills.filter((s) => matchCatalogSkill(s, 'postgres migration', 'any').matches).map((s) => s.id)).toEqual(['migration', 'postgres']);
    expect(skills.filter((s) => matchCatalogSkill(s, 'postgres migration', 'all').matches).map((s) => s.id)).toEqual(['postgres']);
    expect(matchCatalogSkill(skills[1], 'postgres migration', 'all').explanation).toBe('Matched terms: postgres, migration');
    expect(skills.filter((s) => matchCatalogSkill(s, '', 'all').matches)).toEqual(skills);
    expect(matchCatalogSkill(skills[1], '!!!', 'all').matches).toBe(false);
    expect(matchCatalogSkill(skills[1], '', 'all', '!!!').matches).toBe(false);
  });
  it('keeps required words literal even with approximate matching and uses shared aliases', () => {
    expect(matchCatalogSkill(skills[1], 'pstgrs', 'fuzzy', 'migration').matches).toBe(true);
    expect(matchCatalogSkill(skills[1], 'pstgrs', 'fuzzy', 'mgrtn').matches).toBe(false);
    expect(matchCatalogSkill(createMockSkill({ tags: ['a11y'] }), 'accessibility', 'all').matches).toBe(true);
    expect(categoryFacet('front-end')).toBe('frontend');
    expect(categoryFacet('databases')).toBe('database');
    expect(categoryFacet('constructor')).toBe('constructor');
  });

  it('uses the original catalog order, explains only matched words and intersects all required terms', () => {
    const search = createCatalogSearch(skills);
    const result = search('postgres migration POSTGRES', 'any');
    expect(result.skills).toEqual(skills.slice(0, 2));
    expect(result.explanation(skills[0])).toBe('Matched terms: migration');
    expect(result.explanation(skills[1])).toBe('Matched terms: postgres, migration');
    expect(search('migration postgres', 'all').skills).toEqual([skills[1]]);
    expect(search('postgres migration', 'any', 'migration database').skills).toEqual(skills.slice(0, 2));
    expect(search('postgres', 'any', 'absent').skills).toEqual([]);
    expect(search('', 'all', 'migration').skills).toEqual(skills.slice(0, 2));
    expect(search('pstgrs', 'fuzzy', 'migration').skills).toEqual([skills[1]]);
    expect(search('', 'any').skills).toBe(skills);
  });

  it('builds once on demand and never reuses an older catalog based on IDs alone', () => {
    let reads = 0;
    const entry = { ...skills[2], get description() { reads++; return 'Initial content'; } };
    const search = createCatalogSearch([entry]);
    expect(search('', 'all').skills).toHaveLength(1);
    expect(reads).toBe(0);
    expect(search('initial', 'all').skills).toHaveLength(1);
    expect(search('content', 'any', 'initial').skills).toHaveLength(1);
    expect(reads).toBe(1);
    const updated = createCatalogSearch([{ ...skills[2], description: 'Replacement' }]);
    expect(updated('initial', 'all').skills).toEqual([]);
    expect(updated('replacement', 'all').skills).toHaveLength(1);
  });

  it('preserves multilingual words, accent distinctions and copied technical names', () => {
    const entries = [
      createMockSkill({ id: 'one', description: '“Accessibilità” per Ｎｏｄｅ．ｊｓ. 東京、検索。' }),
      createMockSkill({ id: 'two', description: 'Accessibilitè per Post\u200BgreSQL.' }),
    ];
    const search = createCatalogSearch(entries);
    expect(search('ACCESSIBILITA\u0300', 'all', '東京').skills).toEqual([entries[0]]);
    expect(search('検索', 'any').skills).toEqual([entries[0]]);
    expect(search('Node.js.', 'all').skills).toEqual([entries[0]]);
    expect(search('PostgreSQL', 'all').skills).toEqual([entries[1]]);
    expect(search('ＰＳＴＧＲＳ', 'fuzzy', 'accessibilitè').skills).toEqual([entries[1]]);
    expect(search('per', 'all', '未収録').skills).toEqual([]);
  });
});


it.each(['Next.js', 'Node.js', 'CI/CD', '.NET', 'C++', 'C#'])('finds literal technical name %s inside prose', (name) => {
  const skill = createMockSkill({ id: 'example', name: 'Example', description: `Build (${name}), safely.` });
  expect(matchCatalogSkill(skill, name, 'all', name).matches).toBe(true);
  expect(matchCatalogSkill(skill, name, 'any').matches).toBe(true);
  expect(matchCatalogSkill({ ...skill, description: `Use ${name}.` }, name, 'all').matches).toBe(true);
});
