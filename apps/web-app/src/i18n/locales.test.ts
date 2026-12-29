import { describe, expect, it, vi } from 'vitest';
import '../../scripts/locale-data.js';
import { alternates, dictionaries, locales, localizedPath, pageCopy, parseRoute, routes, translate } from './locales.js';
import { eligible, translationMemory } from './onDevice';
import { catalogNavigationState } from '../utils/catalogNavigation';

describe('Localized pages', () => {
  it('keeps canonical routes bounded and reversible, including trailing slashes', () => {
    const titles = new Set<string>();
    for (const locale of locales) {
      for (const route of routes) {
        const path = localizedPath(locale, route);
        expect(parseRoute(path)).toEqual({ locale, route });
        expect(parseRoute(path.slice(0, -1))).toEqual({ locale, route });
        expect(Object.fromEntries(alternates(route))).toMatchObject({ en: route, 'x-default': route, [locale]: path });
        const { title, description } = pageCopy(locale, route, 12345);
        expect(titles.has(title)).toBe(false);
        titles.add(title);
        expect(description).not.toContain('{count}');
      }
    }
    expect(localizedPath('de', '/plugins/aas-core/')).toBe('/plugins/aas-core/');
    expect(localizedPath('fr', '/')).toBe('/');
    expect(parseRoute('/de/skill/example/')).toBeNull();
    expect(localizedPath('pt-BR', '/aas-core/#connect')).toBe('/pt-br/aas-core/#connect');
    expect(catalogNavigationState({ pathname: '/es/core/', search: '?q=React', state: null }))
      .toEqual({ catalogReturnTo: '/core/?q=React' });
  });

  it.each(locales)('preserves placeholders, category labels and license names in %s', locale => {
    const messages = dictionaries[locale];
    expect(Object.keys(messages).sort()).toEqual(Object.keys(dictionaries.de).sort());
    for (const [source, target] of Object.entries(messages)) {
      expect(target.trim()).not.toBe('');
      const tokens = (s: string) => s.match(/\{\w+\}|SKILL\.md|CC BY 4\.0|MIT|Claude Code|Codex|GitHub|Cursor|Antigravity|AAS Core/g)?.sort();
      expect(tokens(target), source).toEqual(tokens(source));
    }
    expect(messages['All categories']).toBeTruthy();
    expect(Object.values(messages).some(text => text.includes('CC BY 4.0'))).toBe(true);
    expect(translate(locale, 'Unseen source')).toBe('Unseen source');
  });
});

describe('On-device prose', () => {
  it('reuses unchanged text and rejects missing terms, new numbers and markup', async () => {
    const source = 'Use Codex for testing 5 modules.';
    const run = vi.fn().mockResolvedValueOnce('Mit Codex 5 Module testen.')
      .mockResolvedValueOnce('Mit Codex 6 Module testen.')
      .mockResolvedValueOnce('Teste 5 Module.')
      .mockResolvedValueOnce('<b>Codex 5</b>')
      .mockRejectedValueOnce(new Error('Unavailable'));
    const read = translationMemory({ translate: run, destroy: vi.fn() });
    expect(await Promise.all([read(source), read(source)])).toEqual(['Mit Codex 5 Module testen.', 'Mit Codex 5 Module testen.']);
    expect(run).toHaveBeenCalledTimes(1);
    for (const suffix of [' Added.', ' New.', ' Edited.', ' Error.']) expect(await read(source + suffix)).toBe(source + suffix);
  });

  it.each(['Never upload the source.', 'Use npm install for setup.', 'Use https://aaskills.tech to get help.', 'Use `foo` for this.', '不要上传任何代码。'])('retains the original %s', text => {
    expect(eligible(text)).toBe(false);
  });
});
