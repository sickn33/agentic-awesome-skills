import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { buildResearchRoute, researchPlugin, summarizeIndex } from './research.js';

const route = { siteBaseUrl: 'https://example.com/nested/', imageUrl: 'https://example.com/card.png' };
const fixture = [
  { id: 'one', risk: 'critical', category: '<img src=x onerror=alert(1)>', description: 'private example text',
    plugin: { targets: { codex: 'supported', claude: 'supported' }, setup: { type: 'manual' } } },
  { id: 'two', category: '__proto__', plugin: { targets: { codex: 'supported', claude: 'blocked' } } },
  { id: 'three', category: '__proto__', risk: 'safe' },
];

describe('AAS catalog research', () => {
  it('keeps missing values separate and never interpolates untrusted labels as markup', () => {
    const data = summarizeIndex(JSON.stringify(fixture), '1.2.3', '## [1.2.3] - 2026-03-01 - "Example"');
    expect(data.changelogDate).toBe('2026-03-01');
    expect(data.checkpoints).toEqual([]);
    expect(summarizeIndex(JSON.stringify(fixture), '20.0.0', '').checkpoints.map(p => p.version))
      .toEqual(['5.0.0', '10.0.0', '15.0.0']);
    expect(data.categories[0]).toEqual({ label: '__proto__', count: 2 });
    expect(data.pluginSupport).toContainEqual({ label: null, count: 1 });
    expect(data.pluginSupport).toContainEqual({ label: 'codex', count: 1 });
    expect(data.criticalOnBoth).toBe(1);
    expect(JSON.stringify(data)).not.toContain('private example text');
    const { meta, fallback } = buildResearchRoute(route, data);
    const root = document.createElement('div');
    root.innerHTML = fallback;
    expect(root.querySelector('img,script')).toBeNull();
    expect(root.textContent).toContain(fixture[0].category);
    expect(root.textContent).toContain('Unspecified');
    expect(root.querySelector('a[download]').href).toBe('https://example.com/nested/research/catalog.json');
    expect(meta.canonicalUrl).toBe('https://example.com/nested/research/');
    expect(meta.jsonLd[0].mainEntity.creator['@id']).toBe('https://github.com/sickn33/agentic-awesome-skills#organization');
    expect(meta.jsonLd[0].mainEntity.distribution.contentUrl).toBe(root.querySelector('a[download]').href);
    expect(meta.jsonLd[0].mainEntity.isBasedOn).toBe('https://example.com/nested/skills.json');
  });

  it('distinguishes web indexes built with the same package version', () => {
    const data = summarizeIndex(JSON.stringify(fixture), '22.1.0', '## [22.1.0] - 2026-03-01');
    const changed = summarizeIndex(JSON.stringify(fixture.slice(1)), data.version, '');
    expect(changed.version).toBe(data.version);
    expect(changed.datasetVersion).not.toBe(data.datasetVersion);
    expect(data.versionSource).toBe('package.json');
    expect(data.datasetVersion).toBe(`sha256:${data.sourceSha256}`);
    const { meta, fallback } = buildResearchRoute(route, data);
    const root = document.createElement('div');
    root.innerHTML = fallback;
    expect(meta.jsonLd[0].mainEntity.version).toBe(data.datasetVersion);
    expect(meta.description).toContain('3 AI agent skills in the AAS web catalog');
    expect(root.querySelector('header').textContent).not.toContain('22.1.0');
    expect(root.querySelector('figure li:last-child small').textContent).toBe('Web');
    expect(root.querySelector('figure li:last-child a').href).toBe(new URL(data.sourcePath, meta.canonicalUrl).href);
    expect(root.querySelector('#methods a[download]').href).toBe(meta.jsonLd[0].mainEntity.isBasedOn);
    expect(root.querySelector('#methods time').dateTime).toBe('2026-03-01');
    expect(root.querySelector('#methods a[href$="v22.1.0/skills_index.json"]').textContent).toBe('v22.1.0 release index');
    expect(root.querySelector('header a[download]').download).toBe(`aas-research-${data.sourceSha256.slice(0, 12)}.json`);
  });

  it('rejects duplicate or absent IDs before presenting counts', () => {
    for (const bad of [[], {}, [{ id: ' ' }], [null], [fixture[1], fixture[1]]]) {
      expect(() => summarizeIndex(JSON.stringify(bad), '1', '')).toThrow('unique skill IDs');
    }
  });

  it('emits the exact dataset used by the app and accounts for every source record', () => {
    const plugin = researchPlugin();
    const emitFile = vi.fn();
    plugin.generateBundle.call({ emitFile });
    const asset = emitFile.mock.calls[0][0];
    expect(asset.fileName).toBe('research/catalog.json');
    const data = JSON.parse(asset.source);
    expect(data).toEqual(JSON.parse(plugin.config().define.__AAS_RESEARCH__));
    const bytes = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../skills_index.json'));
    const rows = JSON.parse(bytes);
    expect(data.sourceSha256).toBe(createHash('sha256').update(bytes).digest('hex'));
    expect(data.total).toBe(rows.length);
    for (const group of [data.categories, data.risks, data.pluginSupport, data.setup]) {
      expect(group.reduce((sum, point) => sum + point.count, 0)).toBe(rows.length);
    }
    const { fallback } = buildResearchRoute(route);
    const root = document.createElement('div');
    root.innerHTML = fallback;
    expect(root.textContent).toContain(data.sourceSha256);
    expect(root.querySelectorAll('#categories tbody tr')).toHaveLength(data.categories.length);
    expect(root.querySelectorAll('figure li')).toHaveLength(data.checkpoints.length + 1);
    expect(root.querySelector('figure li:last-child strong').textContent).toBe(rows.length.toLocaleString('en-US'));
  });

  it('serves the same JSON in development under the configured base only', () => {
    const plugin = researchPlugin();
    const use = vi.fn();
    plugin.configureServer({ config: { base: '/nested/' }, middlewares: { use } });
    const handle = use.mock.calls[0][0];
    const response = { setHeader: vi.fn(), end: vi.fn() };
    const next = vi.fn();
    handle({ method: 'GET', url: '/research/catalog.json' }, response, next);
    handle({ method: 'POST', url: '/nested/research/catalog.json' }, response, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(response.end).not.toHaveBeenCalled();
    handle({ method: 'GET', url: '/nested/research/catalog.json?test' }, response, next);
    expect(response.setHeader).toHaveBeenCalledWith('Content-Type', 'application/json; charset=utf-8');
    expect(JSON.parse(response.end.mock.calls[0][0])).toEqual(JSON.parse(plugin.config().define.__AAS_RESEARCH__));
    handle({ method: 'HEAD', url: '/nested/research/catalog.json' }, response, next);
    expect(response.end).toHaveBeenLastCalledWith(undefined);
  });
});
