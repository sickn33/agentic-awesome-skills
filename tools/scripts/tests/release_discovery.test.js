'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createHash } = require('node:crypto');
const { verifyDiscovery } = require('../release_discovery.cjs');

const sha = text => createHash('sha256').update(text).digest('hex');
const base = 'https://aaskills.tech';
async function fixture() {
  const { fingerprint } = await import('../../../apps/web-app/scripts/indexnow.js');
  const index = '[{"id":"one"}]\n';
  const routes = ['/', '/core/', '/aas-core/', '/docs/', '/docs/aas-core/', '/contribute/', '/changelog/',
    '/plugins/aas-core/', '/plugins/aas-core/privacy/', '/research/',
    '/docs/choosing-agent-skills/', '/docs/marketing-skills/', '/docs/skills-vs-mcp-tools/',
    '/docs/aas-vs-skills-sh/', '/docs/faq/', '/skill/one/'];
  const sitemap = '<urlset>' + routes.map(route => '<url><loc>' + base + route + '</loc></url>').join('') + '</urlset>';
  const llms = '- Current release: V1.1.0.\n- Skill count: 1+.\n';
  const sourceSha256 = sha(index);
  const documents = {
    '/skills.json': index, '/sitemap.xml': sitemap, '/indexnow-key.txt': 'example-key', '/robots.txt': 'User-agent: *',
    '/llms.txt': llms, '/llms-full.txt': llms + '\nGuide',
    '/api/info.json': JSON.stringify({ version: '1.1.0', stats: { skills: 1, skills_label: '1+' } }),
    '/research/catalog.json': JSON.stringify({ version: '1.1.0', total: 1, sourceSha256, datasetVersion: 'sha256:' + sourceSha256 }),
  };
  const manifest = { version: 1, sitemapSha256: sha(sitemap), keySha256: sha(documents['/indexnow-key.txt']), pages: {} };
  for (const route of routes) {
    documents[route] = '<title>Page</title><meta name="description" content="Test"/><link rel="canonical" href="'
      + base + route + '"/><main><h1>Page</h1>' + (route === '/research/' ? sourceSha256 : route) + '</main>';
    manifest.pages[route] = fingerprint(documents[route], route);
  }
  documents['/indexnow-manifest.json'] = JSON.stringify(manifest);
  const live = { ...documents };
  const verify = (options = {}) => verifyDiscovery({
    version: '1.1.0', readCandidate: file => documents['/' + file], selectFailure: errors => errors[0],
    fetchText: async url => {
      const parsed = new URL(url);
      assert.equal(parsed.origin, base);
      if (!Object.hasOwn(live, parsed.pathname)) throw Error('Missing ' + parsed.pathname);
      return live[parsed.pathname];
    }, ...options,
  });
  return { live, manifest, verify };
}

test('proves all route fingerprints and exact reader, API and Research documents', async () => {
  const { live, manifest, verify } = await fixture();
  live['/sitemap.xml'] = live['/sitemap.xml'].replace('</url>', '<lastmod>2026-01-02</lastmod></url>');
  live['/indexnow-manifest.json'] = JSON.stringify({ ...manifest, sitemapSha256: sha(live['/sitemap.xml']) });
  const result = await verify();
  assert.equal(result.skills, 1);
  assert.equal(result.pages, 16);
  assert.equal(result.datedPages, 1);
  assert.equal(result.checkedRoutes.length, 15);
  assert.equal(result.documents.length, 5);
  delete live['/llms-full.txt'];
  await assert.rejects(verify, /Missing .*llms-full/);
});

test('rejects stale bytes, even when the originally checked homepage still passes', async () => {
  const { verify, live, manifest } = await fixture();
  for (const [file, value] of [
    ['/research/catalog.json', live['/research/catalog.json'].replace('1.1.0', '1.0.0')],
    ['/api/info.json', live['/api/info.json'].replace('1+', '2+')],
    ['/skills.json', live['/skills.json'].trim()],
    ['/plugins/aas-core/privacy/', live['/plugins/aas-core/privacy/'].replace('Page</h1>', 'Old</h1>')],
    ...['/core/', '/aas-core/', '/docs/', '/docs/aas-core/', '/changelog/', '/contribute/'].map(route =>
      [route, live[route].replace('<title>Page</title>', '<title>Stale title</title>')]),
    ['/llms-full.txt', live['/llms-full.txt'] + 'Stale content'],
    ['/robots.txt', 'Disallow: /'],
    ['/indexnow-key.txt', 'unexpected'],
  ]) {
    const original = live[file];
    live[file] = value;
    await assert.rejects(verify, /Release discovery mismatch/);
    live[file] = original;
  }
  manifest.pages['/skill/one/'] = sha('drift');
  live['/indexnow-manifest.json'] = JSON.stringify(manifest);
  await assert.rejects(verify, /tested route fingerprints/);
});

test('binds independent catalog data to its own descriptor', async () => {
  const { verify, live } = await fixture();
  const descriptor = { skillsIndexDigest: 'sha256-' + sha(live['/skills.json']), sitemapDigest: 'sha256-' + sha(live['/sitemap.xml']) };
  const options = { activeCatalog: { descriptor }, readCandidate: () => assert.fail('Embedded catalog used') };
  assert.equal((await verify(options)).source, 'independent-catalog');
  descriptor.sitemapDigest = 'sha256-' + sha('stale');
  await assert.rejects(verify(options), /independent catalog/);
});
