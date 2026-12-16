const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { assertLiveSeoDocuments, assertLiveDiscoveryPages, readExpectedState, fetchDocument } = require('../check-live-seo-geo');

const expected = { countLabel: '1,987+', releaseLabel: 'V15.3.0', pluginCount: 21 };
const description = 'Browse the catalog of 1,987+ reusable skills for Codex, Claude Code, Cursor and Gemini CLI. AAS Core previews a plan from a GitHub release checkout.';
const page = (content) => `<html><body><main><h1>Page</h1>${content}</main></body></html>`;
const packBody = (count) => page(`Install related skills as one pack. Included skills. Using your pack.
  <a href="/docs/plugins/">Install</a><a href="/core/">Catalog</a><a href="/plugins/aas-core/">Core plugin</a><a href="/skill/example/">Example</a>
  ${Array.from({length: count}, (_, i) => `<section data-plugin-pack="pack-${i}">Pack ${i}</section>`).join('')}`);
const documents = {
  home: `Agentic Awesome Skills | AI Skills &amp; AAS Core <meta name="description" content="${description}"> SoftwareSourceCode FAQ specialized plugin${page('<a href="/core/">Catalog</a><a href="/plugins/aas-core/">Core plugin</a>')}`,
  plugins: 'AAS Specialized Plugins | 21 AI coding workflow packs specialized plugin packs numberOfItems' + packBody(21),
  sitemap: '<loc>https://aaskills.tech/plugins/aas-core/</loc>',
  llms: 'https://aaskills.tech/plugins Current release: V15.3.0. 1,987+',
  robots: 'User-agent: GPTBot User-agent: OAI-SearchBot User-agent: ClaudeBot User-agent: PerplexityBot',
};

assert.doesNotThrow(() => assertLiveSeoDocuments(documents, expected));
assert.throws(
  () => assertLiveSeoDocuments({
    ...documents,
    home: 'Agentic Awesome Skills GitHub | 1,987+ AI coding skills SoftwareSourceCode FAQ specialized plugin',
  }, expected),
  /home title/,
);
assert.throws(
  () => assertLiveSeoDocuments({
    ...documents,
    home: documents.home.replace(description, `${description} Add more words beyond the supported meta description length.`),
  }, expected),
  /no more than 160/,
);
assert.throws(
  () => assertLiveSeoDocuments({ ...documents, home: `${documents.home} prompt templates` }, expected),
  /stale snippet/,
);

// The live probe must track the landing copy that ships from seo.ts, so a copy
// edit cannot silently desync the source of truth from the homepage check.
const seoSource = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'apps', 'web-app', 'src', 'utils', 'seo.ts'), 'utf8');
const landingSource = seoSource.slice(seoSource.indexOf('export function buildLandingMeta'));
const landingTemplate = landingSource.match(/const description = `([^`]+)`;/)?.[1];
assert.ok(landingTemplate, 'buildLandingMeta must declare an extractable description template');
assert.match(landingTemplate, /\$\{countLabel\}/, 'landing description must interpolate the catalog count label');
const landingDescription = landingTemplate.replace(/\$\{countLabel\}/g, expected.countLabel);
const homeWith = (value) => documents.home.replace(description, value);
assert.doesNotThrow(
  () => assertLiveSeoDocuments({ ...documents, home: homeWith(landingDescription) }, expected),
  'the current seo.ts landing description must satisfy the live homepage check',
);
// Stale pre-AAS-Core copy must fail at any catalog size.
for (const stale of [
  landingDescription.replace('1,987+', '1,986+'),
  'Explore 1,987+ reusable skills for Claude Code, Codex and Cursor. AAS Core records your agent’s catalog selection and previews a plan locally.',
  'Explore 3,434+ reusable skills',
]) {
  assert.throws(
    () => assertLiveSeoDocuments({ ...documents, home: homeWith(stale) }, expected),
    /home description/,
  );
}

assert.throws(() => assertLiveSeoDocuments({ ...documents, plugins: documents.plugins.replace('21 AI', '15 AI') }, expected), /21 AI coding workflow packs/);
assert.doesNotThrow(() => assertLiveSeoDocuments({ ...documents, plugins: documents.plugins.replace('21 AI', '22 AI').replace(packBody(21), packBody(22)) }, { ...expected, pluginCount: 22 }));

// The public offer includes all active editorial packs, not only the candidate shortlist.
const editorial = require('../../../data/editorial-bundles.json');
const candidates = require('../../../data/specialized-plugin-candidates.json');
assert.strictEqual(readExpectedState().pluginCount, editorial.bundles.length);
assert.notStrictEqual(readExpectedState().pluginCount, candidates.candidates.length);

assert.throws(() => assertLiveSeoDocuments({ ...documents, plugins: documents.plugins.replace(packBody(21), '') }, expected), /initial main content/);
assert.throws(() => assertLiveSeoDocuments({ ...documents, plugins: documents.plugins.replace(packBody(21), `<body><script>${packBody(21)}</script><!--${packBody(21)}--></body>`) }, expected), /initial main content/);
assert.throws(() => assertLiveSeoDocuments({ ...documents, plugins: documents.plugins.replace(packBody(21), packBody(20)) }, expected), /every pack/);
assert.throws(() => assertLiveSeoDocuments({ ...documents, plugins: documents.plugins.replace('<main>', '<main hidden>') }, expected), /initial main content/);
assert.throws(() => assertLiveSeoDocuments({ ...documents, plugins: documents.plugins.replace('href="/docs/plugins/"', 'data-href="/docs/plugins/"') }, expected), /must link to/);
const good = (body) => ({ status: 200, body, url: 'https://aaskills.tech/' });
const missing = { status: 404, body: '<meta name="robots" content="noindex, follow">' + page('Page not found'), url: 'https://aaskills.tech/missing/' };
const discovery = {
  workbench: good(page('aas-stack.json aas-selection-evidence.json Imports stay in memory; cannot install, apply, share, or persist <a href="/core/">Catalog</a><a href="/docs/aas-core/">Guide</a>')),
  core: good(page('<a href="/directory/">Directory</a>')),
  directory: good(page('<a href="/skill/example/">Example</a>')),
  skill: good(page('<article class="markdown-body">Actual skill instructions</article>')),
  codex: good(page('<a href="/plugins/aas-core/">AAS Core plugin</a>')),
  corePlugin: good('<title>AAS Core for Codex and ChatGPT | Agentic Awesome Skills</title>' +
    '<link rel="canonical" href="https://aaskills.tech/plugins/aas-core/">' +
    page('AAS Core plugin. Some entries are available for discovery only. <a href="https://chatgpt.com/plugins/plugin_asdk_app_6ae34d602f74819183e75f3190913fd3">Install</a>')),
  docs: good(page('Configuration guide')), topic: good(page('Plugin selection guide')), missing, missingSkill: missing,
};
assert.doesNotThrow(() => assertLiveDiscoveryPages(discovery, { countLabel: '1+' }));
for (const [key, before, after, reason] of [
  ['codex', '<a ', '<a hidden ', /must link to/],
  ['corePlugin', '/plugins/aas-core/', '/plugins/', /canonical/],
  ['corePlugin', '<title>', '<meta name="robots" content="noindex"><title>', /allow indexing/],
  ['corePlugin', 'plugin_asdk_app_', 'wrong_', /official listing/],
  ['corePlugin', 'Codex and ChatGPT', 'Codex', /both clients/],
]) {
  const body = discovery[key].body.replace(before, after);
  assert.throws(() => assertLiveDiscoveryPages({ ...discovery, [key]: good(body) }, { countLabel: '1+' }), reason);
}
assert.throws(() => assertLiveSeoDocuments({ ...documents, sitemap: '<loc>https://aaskills.tech/plugins/</loc>' }, expected), /sitemap/);
assert.throws(() => assertLiveDiscoveryPages({ ...discovery, missing: { ...missing, status: 200 } }, { countLabel: '1+' }), /expected 404/);
assert.throws(() => assertLiveDiscoveryPages({ ...discovery, missing: { ...missing, body: page('Page not found') } }, { countLabel: '1+' }), /noindex/);
assert.throws(() => assertLiveDiscoveryPages(discovery, { countLabel: '2+' }), /Directory links/);
assert.throws(() => assertLiveDiscoveryPages({ ...discovery, skill: good(page('Loading…')) }, { countLabel: '1+' }), /initial instructions/);
assert.throws(() => assertLiveDiscoveryPages({ ...discovery, workbench: good(page('Loading…')) }, { countLabel: '1+' }), /aas-stack.json/);
assert.throws(() => assertLiveDiscoveryPages({}, { countLabel: '1+' }), /Missing discovery response/);

// Exercise real HTTP statuses and bounded redirects locally, without an external service.
(async () => {
  const http = require('node:http');
  const server = http.createServer((request, response) => {
    if (request.url === '/redirect') { response.writeHead(302, { location: '/missing' }); response.end(); }
    else if (request.url === '/loop') { response.writeHead(302, { location: '/loop' }); response.end(); }
    else { response.writeHead(404); response.end('Missing page'); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    const result = await fetchDocument(`${origin}/redirect`);
    assert.equal(result.status, 404);
    assert.equal(result.body, 'Missing page');
    await assert.rejects(fetchDocument(`${origin}/loop`, 1), /redirect limit/);
    console.log('live SEO/GEO contract tests passed');
  } finally { await new Promise((resolve) => server.close(resolve)); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
