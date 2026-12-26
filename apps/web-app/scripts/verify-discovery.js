import { buildSkillDescription } from '../src/utils/skillDescription.js';
import { catalogMetadata, guideTitle, informationMetadata } from '../src/utils/pageMetadata.js';
import { analyzeSitemap, assertPageTitles } from './verify-seo-assets.js';
import seoContent from '../../../tools/scripts/seo-content.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, 'dist', file), 'utf8');
const skills = JSON.parse(read('skills.json'));
const sitemap = analyzeSitemap(read('sitemap.xml'));
const data = file => JSON.parse(fs.readFileSync(path.join(root, 'src/data', file), 'utf8'));
const expectedTitles = new Map([
  ['/core/', catalogMetadata(skills.length).title],
  ['/docs/', guideTitle()],
  ...data('docs.json').map(doc => [`/docs/${doc.slug}/`, guideTitle(doc)]),
  ...data('informationPages.json').map(page => [page.path, informationMetadata(page).title]),
]);
const expectedDescriptions = new Map([
  ...skills.map(skill => [`/skill/${encodeURIComponent(skill.id)}/`, buildSkillDescription(skill)]),
  ...data('docs.json').map(doc => [`/docs/${doc.slug}/`, doc.description]),
]);
const titleCount = assertPageTitles(sitemap, path.join(root, 'dist'), expectedTitles, expectedDescriptions);
console.log(`Discovery verified: ${titleCount} distinct page titles and ${expectedTitles.size} matching app and social titles, plus ${expectedDescriptions.size} matching descriptions.`);
const sitemapSkillIds = sitemap.skillUrls.map(url => decodeURIComponent(new URL(url).pathname.split('/').at(-2)));
assert.deepEqual(sitemapSkillIds.sort(), skills.map(skill => skill.id).sort(),
  'Sitemap must list every active catalog skill exactly once and exclude retired entries');
const report = JSON.parse(read('research/catalog.json'));
assert.equal(report.total, skills.length);
assert.equal(report.sourceSha256, createHash('sha256').update(read('skills.json')).digest('hex'),
  'Research must describe the exact published skill index');
assert.ok(read('research/index.html').includes(report.sourceSha256));
const graph = JSON.parse(read('research/skill-graph.jsonld'))['@graph'];
const ids = new Set(graph.map(node => node['@id']));
assert.equal(ids.size, graph.length, 'Duplicate catalog graph nodes');
const skillNodes = new Map(graph.filter(node => node.identifier).map(node => [node.identifier, node]));
assert.equal(skillNodes.size, skills.length);
for (const node of graph) {
  for (const field of ['relatedLink', 'significantLink', 'mentions', 'hasPart']) {
    for (const target of node[field] || []) {
      assert.ok(ids.has(target['@id']) && target['@id'] !== node['@id'], 'Invalid graph edge from ' + node['@id']);
    }
  }
}
assert.ok(read('research/index.html').includes('/research/skill-graph.jsonld'));
const directory = read('directory/index.html');
const catalog = read('core/index.html');
assert.match(catalog, /href="[^"]*\/directory\/"/, 'Catalog must link to the complete directory');
const linkedIds = new Set([...directory.matchAll(/href="[^"]*\/skill\/([^/"?#]+)\/"/g)].map((match) => decodeURIComponent(match[1])));
assert.equal(linkedIds.size, skills.length, 'Directory must link to every catalog skill');
for (const skill of skills) {
  assert.ok(linkedIds.has(skill.id), `Missing directory link: ${skill.id}`);
  const html = read(`skill/${encodeURIComponent(skill.id)}/index.html`);
  const node = skillNodes.get(skill.id);
  assert.match(html, /<section class="skill-answer"[^>]*>.*?What does this skill do\?/s);
  const comparison = html.split('<section class="skill-detail__related skill-comparison"')[1] || '';
  const compared = [...comparison.split('</section>')[0].matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(compared, node.relatedLink.map(entry => entry['@id']), 'Comparison differs from graph for ' + skill.id);
  assert.equal((html.match(/<h1(?:\s|>)/gi) || []).length, 1, `Expected one page heading: ${skill.id}`);
  assert.match(html, /<article class="markdown-body">[\s\S]+<\/article>/, `Missing initial instructions: ${skill.id}`);
}
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const schema = [...catalog.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((match) => JSON.parse(match[1]));
const faq = schema.find((entry) => entry['@type'] === 'FAQPage');
assert.ok(faq?.mainEntity.length, 'Catalog questions must have matching structured data');
for (const question of faq.mainEntity) {
  assert.ok(catalog.includes(`<h2>${escape(question.name)}</h2>`), `Missing visible question: ${question.name}`);
  assert.ok(catalog.includes(`<p>${escape(question.acceptedAnswer.text)}</p>`), `Missing visible answer: ${question.name}`);
}
assert.match(read('404.html'), /name="robots" content="noindex, follow"/);
assert.match(read('404.html'), /<h1>Page not found<\/h1>/);
assert.match(read('share/index.html'), /name="robots" content="noindex, follow"/, 'Shared selections must retain a non-indexable static entry route');
console.log(`Discovery verified: ${skills.length} linked skills with initial HTML, visible FAQ answers and 404 document.`);

const bundles = JSON.parse(fs.readFileSync(path.resolve(root, '../../data/editorial-bundles.json'), 'utf8')).bundles;
const plugins = read('plugins/index.html');
const canonicalRoot = new URL('..', plugins.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)[1]).href;
seoContent.assertLandingContent(read('index.html'), { baseUrl: canonicalRoot });
seoContent.assertPageContent(read('index.html'), 'Homepage guides', {
  baseUrl: canonicalRoot, linkPaths: ['/docs/codex-cli-skills/', '/docs/plugins/', '/docs/ai-agent-skills/', '/docs/aas-vs-skills-sh/'],
});
for (const [slug, example, links] of [
  ['codex-cli-skills', '.agents/skills/concise-planning/SKILL.md', ['/plugins/aas-core/', '/docs/plugins/']],
  ['plugins', 'aasb-essentials', ['/plugins/aas-core/', '/docs/codex-cli-skills/']],
  ['ai-agent-skills', 'check-csv-import', ['/docs/codex-cli-skills/', '/docs/plugins/']],
]) {
  seoContent.assertPageContent(read(`docs/${slug}/index.html`), slug, {
    baseUrl: canonicalRoot, requiredText: [example], linkPaths: links,
  });
}
seoContent.assertCorePluginContent(read('plugins/aas-core/index.html'), { baseUrl: canonicalRoot });
// A revision of the endpoint notice requires reviewing the hosted summary too.
// Read the source as text because the Worker imports a Cloudflare text asset.
const endpointPages = fs.readFileSync(path.resolve(root, '../core-remote/public-pages.mjs'), 'utf8');
const privacyRevision = endpointPages.match(/"\/privacy":\s*`[^`]*?Updated (\d{1,2} [A-Za-z]+ \d{4})\./)?.[1];
assert.ok(privacyRevision, 'Cannot determine the remote Core privacy revision');
seoContent.assertPageContent(read('plugins/aas-core/privacy/index.html'), 'Remote Core privacy', {
  baseUrl: canonicalRoot,
  requiredText: [`Remote service privacy notice of ${privacyRevision}`, 'SQLite', 'Neon Postgres', '20 minutes', '30 days'],
  linkPaths: ['https://aas-core.aas-core-remote.workers.dev/privacy', 'https://neon.com/privacy-policy'],
});
seoContent.assertPluginsContent(plugins, { pluginCount: bundles.length, baseUrl: canonicalRoot });
seoContent.assertWorkbenchContent(read('workbench/index.html'), { baseUrl: canonicalRoot });
const pluginSkillIds = [...plugins.matchAll(/href="[^"]*\/skill\/([^/"?#]+)\/"/g)].map((match) => decodeURIComponent(match[1]));
for (const id of pluginSkillIds) assert.ok(linkedIds.has(id), `Pack links to missing catalog skill: ${id}`);
console.log(`Discovery verified: ${bundles.length} packs with valid skill links and initial Workbench content.`);

const comparison = read('aas-core/index.html');
assert.match(comparison, /<table>[\s\S]*reviewed bundles only[\s\S]*local plan[\s\S]*<\/table>/);
for (const [source, destinations] of [
  ['aas-core', ['/plugins/aas-core/privacy/', '/docs/choosing-agent-skills/', '/docs/aas-vs-skills-sh/']],
  ['trust', ['/plugins/aas-core/privacy/', '/research/']],
  ['docs/aas-vs-skills-sh', ['https://aaskills.tech/research/', 'https://aaskills.tech/research/catalog.json']],
]) {
  seoContent.assertPageContent(read(`${source}/index.html`), source, { baseUrl: canonicalRoot, linkPaths: destinations });
}
const reader = read('llms-full.txt');
assert.ok(reader.startsWith(read('llms.txt').trim()));
for (const slug of ['choosing-agent-skills', 'marketing-skills', 'skills-vs-mcp-tools', 'aas-vs-skills-sh']) {
  assert.ok(reader.includes('Source: ' + new URL('docs/' + slug + '/', canonicalRoot).href), 'Missing guide in the Markdown reader: ' + slug);
}
assert.doesNotMatch(reader, /\]\((?!https:\/\/)[^)]+\)/, 'The Markdown reader must use absolute guide links');
