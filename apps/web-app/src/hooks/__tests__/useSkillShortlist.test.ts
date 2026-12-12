import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSkillShortlist } from '../useSkillShortlist';

const STORAGE_KEY = 'aas_skill_shortlist';

describe('useSkillShortlist', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('starts empty when nothing is stored', () => {
      const { result } = renderHook(() => useSkillShortlist());
      expect(result.current.ids).toEqual([]);
    });

    it('reads an existing shortlist from localStorage', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(['skill-1', 'skill-2']));
      const { result } = renderHook(() => useSkillShortlist());
      expect(result.current.ids).toEqual(['skill-1', 'skill-2']);
    });

    it('falls back to an empty list for corrupted storage', () => {
      localStorage.setItem(STORAGE_KEY, 'not-json{');
      const { result } = renderHook(() => useSkillShortlist());
      expect(result.current.ids).toEqual([]);
    });

    it.each(['', '{"ids":["old"]}', '["old"'])('does not overwrite unreadable storage %j', (raw) => {
      localStorage.setItem(STORAGE_KEY, raw);
      const { result } = renderHook(() => useSkillShortlist());
      act(() => { expect(result.current.addMany(['new'])).toBe(false); });
      expect(result.current.saveError).toContain('left unchanged');
      expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
      localStorage.setItem(STORAGE_KEY, '["old"]');
      act(() => { expect(result.current.addMany(['new'])).toBe(true); });
      expect(result.current.ids).toEqual(['old', 'new']);
      expect(result.current.saveError).toBe('');
    });

    it('drops non-string entries from stored JSON', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(['skill-1', 42, null, 'skill-2']));
      const { result } = renderHook(() => useSkillShortlist());
      expect(result.current.ids).toEqual(['skill-1', 'skill-2']);
    });

    it('keeps unique catalog IDs in order without rewriting stored data on mount', () => {
      const raw = JSON.stringify(['a.b', 'a', 'a.b', 'two words', 'a', '../file', '_bad', 'x'.repeat(201), 'old-name']);
      localStorage.setItem(STORAGE_KEY, raw);
      const { result } = renderHook(() => useSkillShortlist());
      expect(result.current.ids).toEqual(['a.b', 'a', 'old-name']);
      expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
    });

    it('stays usable when the browser rejects storage reads', () => {
      vi.mocked(localStorage.getItem).withImplementation(() => {
        throw new DOMException('Storage access denied', 'SecurityError');
      }, () => {
        const { result } = renderHook(() => useSkillShortlist());
        act(() => result.current.addMany(['new']));
        expect(result.current.ids).toEqual([]);
        expect(result.current.saveError).toContain('Unable to save');
        expect(localStorage.setItem).not.toHaveBeenCalled();
      });
    });
  });

  describe('toggle', () => {
    it('adds a skill that was not selected', () => {
      const { result } = renderHook(() => useSkillShortlist());
      act(() => result.current.toggle('react'));
      expect(result.current.ids).toEqual(['react']);
    });

    it('removes a skill that was already selected', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(['react', 'sql']));
      const { result } = renderHook(() => useSkillShortlist());
      act(() => result.current.toggle('react'));
      expect(result.current.ids).toEqual(['sql']);
    });

    it('persists additions to localStorage', () => {
      const { result } = renderHook(() => useSkillShortlist());
      act(() => result.current.toggle('react'));
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')).toEqual(['react']);
    });

    it('does not report a skill as shortlisted when persistence fails', () => {
      const { result } = renderHook(() => useSkillShortlist());
      vi.spyOn(localStorage, 'setItem').mockImplementationOnce(() => {
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      });

      act(() => result.current.toggle('react'));

      expect(result.current.ids).toEqual([]);
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')).toEqual([]);
      expect(result.current.saveError).toContain('Unable to save');
      act(() => result.current.toggle('react'));
      expect(result.current.ids).toEqual(['react']);
      expect(result.current.saveError).toBe('');
    });

    it('stays referentially stable across renders (memo-friendly)', () => {
      const { result, rerender } = renderHook(() => useSkillShortlist());
      const toggle = result.current.toggle;
      rerender();
      expect(result.current.toggle).toBe(toggle);
    });
  });

  describe('clear', () => {
    it('empties the selected ids and storage', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(['a', 'b']));
      const { result } = renderHook(() => useSkillShortlist());
      act(() => result.current.clear());
      expect(result.current.ids).toEqual([]);
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')).toEqual([]);
    });
  });

  describe('Cross-tab / cross-hook sync', () => {
    it('applies edits to the latest saved selection before the storage event arrives', () => {
      const { result } = renderHook(() => useSkillShortlist());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(['other-tab']));
      act(() => result.current.addMany(['new', 'new', 'invalid id']));
      expect(result.current.ids).toEqual(['other-tab', 'new']);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(['other-tab', 'new', 'later']));
      act(() => result.current.removeMany(['other-tab', 'already-removed']));
      expect(result.current.ids).toEqual(['new', 'later']);
    });

    it('does not re-create cleared storage or echo same-tab changes', () => {
      const first = renderHook(() => useSkillShortlist());
      const second = renderHook(() => useSkillShortlist());
      const write = vi.mocked(localStorage.setItem);
      write.mockClear();
      act(() => first.result.current.addMany(['shared']));
      act(() => second.result.current.addMany(['shared']));
      expect(write).toHaveBeenCalledTimes(1);
      act(() => {
        localStorage.removeItem(STORAGE_KEY);
        window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
      });
      expect(first.result.current.ids).toEqual([]);
      expect(second.result.current.ids).toEqual([]);
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(write).toHaveBeenCalledTimes(1);
    });

    it('syncs when another tab writes via the storage event', async () => {
      const { result } = renderHook(() => useSkillShortlist());
      act(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(['external-skill']));
        window.dispatchEvent(new Event('storage'));
      });
      await waitFor(() => expect(result.current.ids).toEqual(['external-skill']));
    });

    it('syncs a second hook when the first toggles a skill', async () => {
      const first = renderHook(() => useSkillShortlist());
      const second = renderHook(() => useSkillShortlist());

      act(() => first.result.current.toggle('shared-skill'));

      await waitFor(() => expect(second.result.current.ids).toEqual(['shared-skill']));
    });
  });
});
