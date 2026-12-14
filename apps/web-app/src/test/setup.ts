import { vi } from 'vitest';

if (typeof window !== 'undefined') {
  await import('@testing-library/jest-dom/vitest');

  // jsdom exposes scrollTo but has no layout or scrolling implementation.
  window.scrollTo = vi.fn();

  // Preserve empty strings and keys that also exist on Object.prototype.
  const localStorageMock = (() => {
    const store = new Map<string, string>();

    return {
      getItem: vi.fn((key: string) => store.get(String(key)) ?? null),
      setItem: vi.fn((key: string, value: string) => {
        store.set(String(key), String(value));
      }),
      removeItem: vi.fn((key: string) => {
        store.delete(String(key));
      }),
      clear: vi.fn(() => {
        store.clear();
      }),
    };
  })();

  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
  });

  // Mock matchMedia
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  // Mock navigator.clipboard
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: vi.fn().mockResolvedValue(undefined),
    },
  });
}

// Mock fetch
global.fetch = vi.fn();
