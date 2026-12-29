import { useMemo } from 'react';
import { isSkillsIndex } from '../utils/skillsIndex';
import { Outlet, useMatch } from 'react-router';
import { SkillProvider } from './SkillContext';

export function readDetailSnapshot(id?: string) {
  if (!id) return;
  const raw = document.getElementById('aas-skill-snapshot')?.textContent;
  if (!raw) return;
  try {
    const { entries, alternatives } = JSON.parse(raw);
    if (isSkillsIndex(entries) && entries[0].id === id && Array.isArray(alternatives)
      && (!alternatives.length || isSkillsIndex(alternatives))) {
      return { entries, alternatives };
    }
  } catch {
    // Invalid or stale snapshots fall back to the full catalog.
  }
  return undefined;
}

export function CatalogRouteProvider(): React.ReactElement {
  const id = useMatch('/skill/:id')?.params.id;
  const snapshot = useMemo(() => readDetailSnapshot(id), [id]);
  return (
    <SkillProvider key={snapshot ? 'detail' : 'catalog'} snapshot={snapshot}>
      <Outlet />
    </SkillProvider>
  );
}

export default CatalogRouteProvider;
