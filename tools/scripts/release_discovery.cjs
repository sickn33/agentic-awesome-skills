'use strict';

const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const ORIGIN = 'https://aaskills.tech';
const sha256 = value => createHash('sha256').update(value).digest('hex');
const documents = ['llms.txt', 'llms-full.txt', 'robots.txt', 'api/info.json', 'research/catalog.json'];
const routes = ['/', '/core/', '/aas-core/', '/docs/', '/docs/aas-core/', '/contribute/', '/changelog/',
  '/plugins/aas-core/', '/plugins/aas-core/privacy/', '/research/',
  '/docs/choosing-agent-skills/', '/docs/marketing-skills/', '/docs/skills-vs-mcp-tools/',
  '/docs/aas-vs-skills-sh/', '/docs/faq/'];

// distribution_fetch already verified the tar digest and workflow identity.
// Only fixed filenames are read. Never extract paths from a live manifest.
function readSiteMember(archive, file) {
  return execFileSync('tar', ['-xOf', archive, './' + file], {
    encoding: 'utf8', timeout: 30000, maxBuffer: 8 * 1024 * 1024,
  });
}

function requireMatch(ok, label) {
  if (!ok) throw Error('Release discovery mismatch: ' + label);
}

async function verifyDiscovery({ version, readCandidate, fetchText, activeCatalog, selectFailure }) {
  const { fingerprint, validateManifest, contentDigest } = await import('../../apps/web-app/scripts/indexnow.js');
  const files = ['/sitemap.xml', '/indexnow-manifest.json', '/indexnow-key.txt', '/skills.json',
    ...documents.map(name => '/' + name), ...routes];
  const live = {};
  for (let i = 0; i < files.length; i += 4) {
    const batch = await Promise.allSettled(files.slice(i, i + 4).map(async file => {
      live[file] = await fetchText(ORIGIN + file);
    }));
    const errors = batch.filter(item => item.status === 'rejected').map(item => item.reason);
    if (errors.length) throw selectFailure(errors);
  }
  const manifest = JSON.parse(live['/indexnow-manifest.json']);
  const pages = validateManifest(manifest, live['/sitemap.xml']);
  requireMatch(sha256(live['/indexnow-key.txt']) === manifest.keySha256, 'IndexNow ownership key');
  const index = live['/skills.json'];
  const skills = JSON.parse(index);
  const research = JSON.parse(live['/research/catalog.json']);
  const info = JSON.parse(live['/api/info.json']);
  const label = skills.length.toLocaleString('en-US') + '+';
  requireMatch(Array.isArray(skills) && skills.length > 0 && new Set(skills.map(row => row.id)).size === skills.length
    && Object.keys(pages).filter(p => p.startsWith('/skill/')).length === skills.length
    && skills.every(row => Object.hasOwn(pages, '/skill/' + encodeURIComponent(row.id) + '/')), 'skill routes');
  requireMatch(info.version === version && info.stats?.skills === skills.length
    && info.stats.skills_label === label, 'catalog API');
  requireMatch(research.version === version && research.total === skills.length
    && research.sourceSha256 === sha256(index) && research.datasetVersion === 'sha256:' + research.sourceSha256
    && live['/research/'].includes(research.sourceSha256), 'Research dataset and source');
  requireMatch(live['/llms-full.txt'].startsWith(live['/llms.txt'].trim() + '\n')
    && live['/llms.txt'].includes('- Current release: V' + version + '.')
    && live['/llms.txt'].includes('- Skill count: ' + label + '.'), 'Markdown reader');
  for (const route of routes) {
    requireMatch(pages[route] === fingerprint(live[route], route), route);
  }

  // A separately published compatible catalog has its own verified provenance.
  // Never compare its changed pages against an older embedded runtime snapshot.
  if (activeCatalog) {
    requireMatch('sha256-' + sha256(index) === activeCatalog.descriptor.skillsIndexDigest
      && 'sha256-' + sha256(live['/sitemap.xml']) === activeCatalog.descriptor.sitemapDigest, 'independent catalog');
  } else {
    const expected = JSON.parse(readCandidate('indexnow-manifest.json'));
    validateManifest(expected, readCandidate('sitemap.xml'));
    requireMatch(contentDigest(manifest) === contentDigest(expected), 'tested route fingerprints');
    for (const file of documents) requireMatch(live['/' + file] === readCandidate(file), file);
  }
  return {
    source: activeCatalog ? 'independent-catalog' : 'release-candidate', version,
    skills: skills.length, sourceSha256: research.sourceSha256, manifest: contentDigest(manifest),
    pages: Object.keys(pages).length, checkedRoutes: routes, documents,
    datedPages: (live['/sitemap.xml'].match(/<lastmod>/g) ?? []).length,
  };
}

module.exports = { readSiteMember, verifyDiscovery };
