import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ResearchReport, researchMeta } from '../src/utils/researchReport.js';

const assetPath = 'research/catalog.json';

// Fixed comparison points, every fifth major through v20. Count the unique
// IDs in each commit's skills_index.json. No tags or network needed at build time.
const checkpoints = [
  { version: '5.0.0', commit: 'cc2946b6d5ff5fcc451161762e35d472cebb1e0d', total: 714 },
  { version: '10.0.0', commit: '25bc7cfc76b7229c3f86052280b433b1fe0c9eb2', total: 1409 },
  { version: '15.0.0', commit: '16afa71355455a9fccfcc5ed285b60848223844e', total: 1968 },
  { version: '20.0.0', commit: '6d4ea18320984083107f07ff69587fa355ee94c0', total: 2750 },
];

function readLabel(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function distribution(rows, select) {
  const counts = new Map();
  for (const row of rows) {
    const label = readLabel(select(row));
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || ((a.label ?? '') < (b.label ?? '') ? -1 : 1));
}

function support({ plugin }) {
  const { codex, claude } = plugin?.targets ?? {};
  if (![codex, claude].every(target => ['supported', 'blocked'].includes(target))) return null;
  if (codex === 'supported') return claude === 'supported' ? 'both' : 'codex';
  return claude === 'supported' ? 'claude' : 'neither';
}

export function summarizeIndex(bytes, version, changelog) {
  const rows = JSON.parse(bytes);
  if (!Array.isArray(rows) || !rows.length || rows.some(row => typeof row?.id !== 'string' || !row.id.trim())
      || new Set(rows.map(row => row.id)).size !== rows.length) {
    throw new Error('Research requires a nonempty index with unique skill IDs');
  }
  const date = [...changelog.matchAll(/^## \[([^\]]+)\] - (\d{4}-\d{2}-\d{2})\b/gm)]
    .find(([, heading]) => heading === version)?.[2] ?? null;
  // A web build can refresh the catalog between package releases. Preserve
  // the existing package metadata and identify the actual index separately.
  const sourceSha256 = createHash('sha256').update(bytes).digest('hex');
  return {
    schemaVersion: 1,
    version,
    versionSource: 'package.json',
    changelogDate: date,
    datasetVersion: `sha256:${sourceSha256}`,
    source: 'skills_index.json',
    sourcePath: '../skills.json',
    sourceSha256,
    total: rows.length,
    categories: distribution(rows, row => row.category),
    risks: distribution(rows, row => row.risk),
    setup: distribution(rows, row => row.plugin?.setup?.type),
    pluginSupport: distribution(rows, support),
    criticalOnBoth: rows.filter(row => readLabel(row.risk) === 'critical' && support(row) === 'both').length,
    checkpoints: checkpoints.filter(point => Number.parseInt(point.version, 10) < Number.parseInt(version, 10)),
  };
}

function readResearch() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const read = file => readFileSync(path.join(root, file));
  return summarizeIndex(read('skills_index.json'), JSON.parse(read('package.json')).version, read('CHANGELOG.md').toString());
}

export function researchPlugin() {
  const data = readResearch();
  const source = `${JSON.stringify(data, null, 2)}\n`;
  return {
    name: 'aas-catalog-research',
    config: () => ({ define: { __AAS_RESEARCH__: JSON.stringify(data) } }),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: assetPath, source });
    },
    configureServer(server) {
      const url = `${server.config.base}${assetPath}`;
      server.middlewares.use((request, response, next) => {
        if (!['GET', 'HEAD'].includes(request.method) || request.url?.split('?')[0] !== url) return next();
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.end(request.method === 'GET' ? source : undefined);
      });
    },
  };
}

export function buildResearchRoute({ siteBaseUrl, imageUrl }, data = readResearch()) {
  const base = siteBaseUrl.replace(/\/+$/, '');
  const canonicalUrl = `${base}/research/`;
  const { title, description, jsonLd } = researchMeta(data);
  return {
    meta: { title, description, canonicalUrl, ogImage: imageUrl, jsonLd: [jsonLd(canonicalUrl)] },
    fallback: renderToStaticMarkup(createElement('main', { 'data-prerender-fallback': 'true' },
      createElement(ResearchReport, { data, base }))),
  };
}
