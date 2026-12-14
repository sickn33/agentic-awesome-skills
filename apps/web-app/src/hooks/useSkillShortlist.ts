import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { isCatalogSkillId } from '../utils/skillsIndex';

const STORAGE_KEY = 'aas_skill_shortlist';
const CHANGE_EVENT = 'aas-skill-shortlist-change';

function readStoredValue(): string | null | undefined {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return undefined;
  }
}

function parseIds(raw: string | null | undefined): string[] | null {
  if (raw === null) return [];
  if (raw === undefined) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? [...new Set(value.filter(isCatalogSkillId))] : null;
  } catch {
    return null;
  }
}

function subscribe(notify: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key == null || event.key === STORAGE_KEY) notify();
  }
  window.addEventListener(CHANGE_EVENT, notify);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, notify);
    window.removeEventListener('storage', onStorage);
  };
}

/** A browser-local working set for comparing and exporting exact skill IDs. */
export function useSkillShortlist() {
  // A primitive snapshot stays stable across renders. Receiving an update
  // from another tab or component must never trigger a write back to storage.
  const snapshot = useSyncExternalStore(subscribe, readStoredValue, () => null);
  const ids = useMemo(() => parseIds(snapshot) ?? [], [snapshot]);
  const [saveError, setSaveError] = useState('');

  const update = useCallback((change: (current: string[]) => string[]) => {
    try {
      // The storage event may not have arrived yet. Apply the edit to the
      // most recent saved IDs, not the snapshot at the last render.
      const current = parseIds(readStoredValue());
      if (current === null) {
        setSaveError('Unable to save. Your existing shortlist could not be read and was left unchanged.');
        return false;
      }
      const next = [...new Set(change(current).filter(isCatalogSkillId))];
      if (next.length !== current.length || next.some((id, i) => id !== current[i])) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event(CHANGE_EVENT));
      }
      setSaveError('');
      return true;
    } catch {
      setSaveError('Unable to save your shortlist. Check browser storage and try again.');
      return false;
    }
  }, []);

  const toggle = useCallback((id: string) => update((current) =>
    current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
  ), [update]);
  const clear = useCallback(() => update(() => []), [update]);
  const addMany = useCallback((incoming: string[]) => update((current) => [...current, ...incoming]), [update]);
  const removeMany = useCallback((outgoing: string[]) => {
    const removed = new Set(outgoing);
    return update((current) => current.filter((item) => !removed.has(item)));
  }, [update]);

  return { ids, toggle, clear, addMany, removeMany, saveError };
}
