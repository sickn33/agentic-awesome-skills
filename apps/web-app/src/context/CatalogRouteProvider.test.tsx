import { afterEach, expect, it } from 'vitest';
import { readDetailSnapshot } from './CatalogRouteProvider';
import { createMockSkill } from '../factories/skill';

afterEach(() => document.getElementById('aas-skill-snapshot')?.remove());

it('uses only the snapshot of this detail and rejects missing or malformed entries', () => {
  const script = document.createElement('script');
  script.id = 'aas-skill-snapshot';
  script.type = 'application/json';
  document.head.appendChild(script);
  script.textContent = '{';
  expect(readDetailSnapshot('one')).toBeUndefined();
  const entries = [createMockSkill({ id: 'one' })];
  script.textContent = JSON.stringify({ entries, alternatives: [{}] });
  expect(readDetailSnapshot('one')).toBeUndefined();
  script.textContent = JSON.stringify({ entries, alternatives: [] });
  expect(readDetailSnapshot('one')?.entries).toEqual(entries);
  expect(readDetailSnapshot('two')).toBeUndefined();
  expect(readDetailSnapshot()).toBeUndefined();
});
