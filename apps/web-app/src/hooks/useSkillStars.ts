import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'saved_skills';
const LEGACY_STORAGE_KEY = 'user_stars';
const CHANGE_EVENT = 'aas-saved-skills-change';

interface UserStars {
  [skillId: string]: boolean;
}

interface UseSkillStarsReturn {
  hasSaved: boolean;
  handleSaveClick: () => Promise<boolean>;
  isSaving: boolean;
  saveFailed: boolean;
}

/**
 * Safely parse localStorage data with error handling
 */
function parseStoredStars(storageKey: string): UserStars | null {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === null) return {};
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;

    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, boolean] => typeof entry[1] === 'boolean')
    );
  } catch (error) {
    console.warn(`Failed to parse ${storageKey} from localStorage:`, error);
    return null;
  }
}

function getUserStarsFromStorage(): UserStars | null {
  const legacy = parseStoredStars(LEGACY_STORAGE_KEY);
  const current = parseStoredStars(STORAGE_KEY);
  // An unreadable record is not empty storage; never persist an incomplete merge.
  if (legacy === null || current === null) return null;
  return {
    ...legacy,
    ...current,
  };
}

/**
 * Safely save to localStorage with error handling
 */
function saveUserStarsToStorage(stars: UserStars): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stars));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch (error) {
    console.warn(`Failed to save ${STORAGE_KEY} to localStorage:`, error);
    return false;
  }
}

/**
 * Hook to manage local skill saves in the browser.
 */
export function useSkillStars(skillId: string | undefined): UseSkillStarsReturn {
  const [userStars, setUserStars] = useState<UserStars>(() => getUserStarsFromStorage() ?? {});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [failedId, setFailedId] = useState<string>();
  const hasSaved = Boolean(skillId && userStars[skillId] === true);

  useEffect(() => {
    const sync = (event: Event) => {
      if (event.type === 'storage') {
        const key = (event as StorageEvent).key;
        if (key && key !== STORAGE_KEY && key !== LEGACY_STORAGE_KEY) return;
      }
      const storedStars = getUserStarsFromStorage();
      if (storedStars !== null) setUserStars(storedStars);
    };

    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  /**
   * Save a skill locally in this browser without pretending to update shared metrics.
   */
  const handleSaveClick = useCallback(async () => {
    if (!skillId || isSaving) return false;

    const storedStars = getUserStarsFromStorage();
    if (storedStars === null) {
      setFailedId(skillId);
      return false;
    }
    if (storedStars[skillId] === true) {
      setUserStars(storedStars);
      setFailedId(undefined);
      return false;
    }

    setIsSaving(true);

    try {
      const updatedStars = { ...storedStars, [skillId]: true };
      if (!saveUserStarsToStorage(updatedStars)) {
        setFailedId(skillId);
        return false;
      }
      setUserStars(updatedStars);
      setFailedId(undefined);
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [skillId, isSaving]);

  return {
    hasSaved,
    handleSaveClick,
    isSaving,
    saveFailed: Boolean(skillId && failedId === skillId && !hasSaved),
  };
}

export default useSkillStars;
