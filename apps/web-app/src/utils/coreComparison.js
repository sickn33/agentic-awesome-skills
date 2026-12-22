import { createElement as h } from 'react';

// Shared by the browser and the initial HTML so the access limits cannot drift.
const paths = [
  ['/core/', 'Web catalog', 'Browse and read a skill yourself', 'Public skill pages and source links', 'Open a setup guide'],
  ['/plugins/aas-core/', 'Codex and ChatGPT plugin', 'Ask your agent to compare candidates', 'Search all IDs. Read files from reviewed bundles only', 'Check the proposed selection in chat'],
  ['/plugins/aas-core/#section-2', 'Remote MCP for other clients', 'Read full catalog files over Streamable HTTP', 'Public files across the catalog, with session and usage limits', 'Connect to the separate full-catalog endpoint'],
  ['/docs/aas-core/', 'Local MCP and CLI', 'Review a stack for your project', 'Full release catalog and supported bundle files', 'Validate the manifest and preview a local plan'],
];
export const coreQuestions = [
  ['What is AAS Core?', 'AAS Core lets an agent search Agentic Awesome Skills and check a proposed set of skill IDs. Your agent compares candidates and makes the choice. Core verifies the selection against the catalog.'],
  ['Can ChatGPT find a skill for me?', 'Yes. Connect the AAS Core plugin and try “Compare two skills for testing a React form. Show the IDs, requirements and source links.” If a result is available for discovery only, open its source to inspect the files.'],
  ['Can the plugin read my project?', 'The remote service receives what your client sends. It cannot open files on your computer. Leave secrets and private code out of queries. Your coding agent may have separate access to the project.'],
  ['How do I choose between two similar skills?', 'If a form saves the wrong value, ask your agent to trace the write. If you already know how to reproduce the bug, ask for a regression test that fails before the fix.', '/docs/choosing-agent-skills/#how-do-i-compare-two-candidates', 'Compare two skills on the same bug'],
  ['Can I use AAS Core alongside skills.sh?', 'Yes. The skills CLI can restore a project’s installed skills from its lockfile. Core checks a proposed stack against the AAS catalog. Check the source and revision before assuming two entries match.', '/docs/aas-vs-skills-sh/', 'Compare the two workflows'],
  ['Does a preview install anything?', 'No. The local CLI can save a plan for review. Check the target paths, files and permissions before you start a separate installation. The plugin cannot install skills or run their scripts.'],
  ['Is AAS Core free?', 'Yes. The hosted preview has usage limits and sessions last up to 20 minutes. Your AI client and third-party services used by individual skills may charge separately.'],
];

export function CoreComparison({ base }) {
  const root = base.replace(/\/+$/, '');
  return h('section', { className: 'core-compare brand-wrap', id: 'compare', 'aria-labelledby': 'compare-title' },
    h('h2', { id: 'compare-title' }, 'Which setup fits your task?'),
    h('div', { className: 'core-compare-table', tabIndex: 0, role: 'region', 'aria-label': 'Compare catalog and Core access' },
      h('table', null,
        h('thead', null, h('tr', null, ...['Start here', 'Use it to', 'What you can read', 'Next step'].map(label => h('th', { scope: 'col', key: label }, label)))),
        h('tbody', null, ...paths.map(([url, name, ...cells]) =>
          h('tr', { key: url }, h('th', { scope: 'row' }, h('a', { href: root + url }, name)),
            ...cells.map(text => h('td', { key: text }, text))))))),
    h('a', { className: 'core-registry-badge', href: 'https://registry.modelcontextprotocol.io/?q=io.github.sickn33%2Faas-core' },
      'Official MCP Registry ', h('span', null, 'AAS Core'), h('span', { 'aria-hidden': true }, '↗')),
    h('p', null, 'The remote services are free within usage limits. Sessions last up to 20 minutes. Your AI client may charge separately. ',
      h('a', { href: root + '/plugins/aas-core/privacy/' }, 'See what remote Core stores and for how long'), '.'),
    h('div', { className: 'core-answers' },
      h('h2', null, 'Before you connect'),
      h('div', null, ...coreQuestions.map(([question, answer, path, label]) =>
        h('details', { key: question }, h('summary', null, question),
          h('p', null, answer, path && ' ', path && h('a', { href: root + path }, label)))))));
}
