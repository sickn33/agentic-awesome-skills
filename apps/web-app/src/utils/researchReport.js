// Shared by React and the Node prerenderer. Catalog labels are always text nodes.
import { createElement as h } from 'react';

const repo = 'https://github.com/sickn33/agentic-awesome-skills';
const datasetLicense = 'https://creativecommons.org/licenses/by/4.0/';
const number = value => value.toLocaleString('en-US');
const percent = (count, total) => (count / total).toLocaleString('en-US', { style: 'percent', minimumFractionDigits: 1 });
const countOf = (rows, label) => rows.find(row => row.label === label)?.count ?? 0;
const link = (href, text) => h('a', { href }, text);
const hostNames = new Map([
  ['both', 'Codex and Claude Code'], ['codex', 'Codex only'],
  ['claude', 'Claude Code only'], ['neither', 'Neither host'],
]);

export function researchMeta(data) {
  const name = 'Agentic Awesome Skills catalog statistics';
  const description = `Explore ${number(data.total)} AI agent skills in the AAS web catalog by category, risk label and plugin support. Download the data and compare historical releases.`;
  return {
    title: 'AI agent skills by category, risk and host | AAS Research',
    canonicalPath: '/research/',
    description,
    jsonLd: url => ({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name, url, description,
      mainEntity: {
        '@type': 'Dataset',
        license: datasetLicense,
        name, url, description, version: data.datasetVersion,
        creator: { '@type': 'Organization', '@id': `${repo}#organization`, name: 'Agentic Awesome Skills', url: repo },
        isBasedOn: new URL(data.sourcePath, url).href,
        distribution: { '@type': 'DataDownload', contentUrl: new URL('catalog.json', url).href, encodingFormat: 'application/json' },
      },
    }),
  };
}

function history(data, base) {
  const points = [...data.checkpoints, { total: data.total }];
  const maximum = Math.max(...points.map(point => point.total));
  return h('figure', { className: 'research-history' },
    h('figcaption', null, 'Skill counts across releases and the web catalog'),
    h('ol', null, points.map(({ version, total, commit }) =>
      h('li', { key: commit ?? 'current' },
        h('a', { href: commit ? `${repo}/blob/${commit}/skills_index.json` : `${base}/skills.json` },
          h('strong', null, number(total)), ' ',
          h('span', { 'aria-hidden': true, style: { height: `${(total / maximum * 68).toFixed(2)}%` } }),
          h('small', null, commit ? `v${version}` : 'Web'))))),
    h('p', null, 'The last bar shows the current web index. Each bar links to the data behind its count.'));
}

function table(title, column, rows, total, names) {
  return h('table', null,
    h('caption', null, title),
    h('thead', null, h('tr', null,
      h('th', { scope: 'col' }, column), h('th', { scope: 'col' }, 'Skills'), h('th', { scope: 'col' }, 'Share'))),
    h('tbody', null, rows.map(({ label, count }) =>
      h('tr', { key: JSON.stringify(label) },
        h('th', { scope: 'row' }, names?.get(label) ?? label ?? 'Unspecified'),
        h('td', null, number(count)),
        h('td', null, percent(count, total))))));
}

function section(id, heading, body, evidence) {
  return h('section', { id, 'aria-labelledby': `${id}-heading` },
    h('div', null, h('h2', { id: `${id}-heading` }, heading), ...body),
    h('div', null, ...evidence));
}

export function ResearchReport({ data, base }) {
  const { total, categories, risks, pluginSupport, setup, version } = data;
  const guide = `${repo}/blob/v${version}/docs/research/README.md`;
  const leading = categories.slice(0, 10);
  const topCount = leading.reduce((sum, row) => sum + row.count, 0);
  const singletons = categories.filter(row => row.count === 1).length;
  const both = countOf(pluginSupport, 'both');
  const critical = countOf(risks, 'critical');
  const manual = countOf(setup, 'manual');
  return h('article', { className: 'research-page brand-wrap' },
    h('header', null,
      h('div', null,
        h('p', { className: 'research-edition' }, 'AAS Research · Web catalog'),
        h('h1', null, 'Inside the agent skills catalog'),
        h('p', null, `The Agentic Awesome Skills web catalog lists ${number(total)} skills across ${number(categories.length)} category labels. The ${leading.length} largest groups account for ${percent(topCount, total)} of the catalog.`),
        h('div', { className: 'action-row' },
          h('a', { className: 'brand-button', href: `${base}/research/catalog.json`, download: `aas-research-${data.sourceSha256.slice(0, 12)}.json` }, 'Download data (JSON)'),
          link(`${base}/research/#methods`, 'How we counted'))),
      history(data, base)),

    section('categories', 'Which categories have the most skills?', [
      h('p', null, 'The largest group is ', h('strong', null, categories[0].label ?? 'Unspecified'),
        ` with ${number(categories[0].count)} entries.`,
        singletons === 1 ? ' One category contains a single skill.'
          : singletons > 1 ? ` ${number(singletons)} categories contain one skill each.` : ''),
      h('p', null, 'Each skill counts once under its primary category in the index. A skill can also match several technologies without increasing these totals.'),
      link(`${base}/core/`, 'Browse the catalog'),
    ], [
      table(`Top ${leading.length} categories`, 'Category', leading, total),
      categories.length > leading.length && h('details', null,
        h('summary', null, `${categories.length - leading.length} more categories`),
        table('Remaining categories', 'Category', categories.slice(leading.length), total)),
    ]),

    section('risk', 'What do risk labels tell us?', [
      h('p', null, `${number(critical)} skills (${percent(critical, total)}) carry the “critical” label. That label flags potentially high-impact work, such as running code or deploying changes. It does not report a vulnerability.`),
      h('p', null, 'Even a skill labeled “safe” can require access to your files or accounts. Inspect its instructions, bundled files and permissions before running it.'),
      link(`${base}/docs/security-and-antivirus/`, 'Review a skill before use'),
    ], [table('Declared risk', 'Label', risks, total)]),

    section('plugins', 'Does plugin support imply safety?', [
      h('p', null, `No. The index lists ${number(both)} skills as supported on both Codex and Claude Code. Of those, ${number(data.criticalOnBoth)} also carry the “critical” label. Packaging checks and risk labels answer different questions.`),
      h('p', null, `The setup field marks ${number(manual)} skills as “manual”. Check the individual instructions for any credentials, external services or costs. The setup field does not list every dependency.`),
      link(`${base}/docs/plugins/`, 'Read the plugin packaging rules'),
    ], [
      table('Supported plugin targets', 'Host', pluginSupport, total, hostNames),
      table('Plugin setup metadata', 'Setup type', setup, total),
    ]),

    section('methods', 'How to reproduce the counts', [
      h('p', null, 'Count each unique ', h('code', null, 'id'), ' once in ', link(`${base}/skills.json`, 'the source index'),
        '. Exclude plugin copies. Trim the labels and group the records by category, risk and plugin setup type. Divide each count by the full catalog size and round to one decimal place.'),
      h('p', null, 'For plugin support, compare the Codex and Claude target fields. Both must say “supported” to qualify for the joint count. Missing labels and unrecognized target combinations appear as “Unspecified”.'),
      h('p', null, 'The chart samples every fifth major release up to v20 and adds the current index. Renames, removals and changes in coverage can affect totals. Counts describe AAS alone and cannot measure adoption or task success.'),
    ], [
      h('h3', { id: 'skill-graph' }, 'Which skills are connected?'),
      h('p', null, link(`${base}/research/skill-graph.jsonld`, 'Download the skill graph (JSON-LD)'),
        ' to trace a skill to similar tasks, topic guides and packs. Each page uses its public URL as its identifier.'),
      h('p', null, 'For example, find seo-audit by identifier. Follow relatedLink for editorial or text-based suggestions and significantLink for guides. A guide lists examples under mentions. A pack lists its members under hasPart. Similarity does not establish a dependency or compatibility.'),
      h('h3', null, 'Cite this snapshot'),
      h('p', null, 'The web catalog can change between releases. Save the report and ',
        h('a', { href: `${base}/skills.json`, download: `aas-index-${data.sourceSha256.slice(0, 12)}.json` }, 'download the source index'),
        '. Cite Agentic Awesome Skills contributors, the date you accessed the catalog and the checksum below.'),
      h('p', null, 'The aggregate statistics are available under ', link(datasetLicense, 'CC BY 4.0'),
        '. Credit the original skill authors and check their licenses.'),
      h('p', { className: 'research-hash' }, 'Source index · SHA-256', h('code', null, data.sourceSha256)),
      h('p', null, 'For a study of the packaged release, use the ',
        link(`${repo}/blob/v${version}/skills_index.json`, `v${version} release index`), '.',
        data.changelogDate && h('span', null, ' Its changelog entry is dated ',
          h('time', { dateTime: data.changelogDate }, data.changelogDate), '.')),
      h('p', null,
        link(`${guide}#how-to-cite`, 'Citation guide'), ' · ', link(`${guide}#academic-references`, 'Academic references')),
    ]));
}
