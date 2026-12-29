import { createElement as h, useState } from 'react';

// Shared by the browser and the initial HTML so the access limits cannot drift.
const paths = [
  ['/core/', 'Web catalog', 'Browse and read a skill yourself', 'Public skill pages and source links', 'Open a setup guide'],
  ['/plugins/aas-core/', 'Codex and ChatGPT plugin', 'Ask your agent to compare candidates', 'Search all IDs. Read files from reviewed bundles only', 'Check the proposed selection in chat'],
  ['/aas-core/#remote', 'Remote MCP for other clients', 'Read full catalog files over Streamable HTTP', 'Public files across the catalog, with session and usage limits', 'Add the full-catalog server to your client'],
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

const endpoint = 'https://aas-core.aas-core-remote.workers.dev/mcp/full';
const name = 'aas-core-full';
const cursor = 'cursor://anysphere.cursor-deeplink/mcp/install?name=' + name +
  '&config=' + encodeURIComponent(btoa(JSON.stringify({ url: endpoint })));
const vscode = 'vscode:mcp/install?' + encodeURIComponent(JSON.stringify({ name, type: 'http', url: endpoint }));

function RemoteSetup({ interactive, t }) {
  const [message, setMessage] = useState('');
  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(endpoint);
      setMessage('URL copied');
    } catch {
      setMessage('Select the URL and copy it manually.');
    }
  }
  return h('section', { id: 'remote', className: 'core-mcp', 'aria-labelledby': 'remote-title' },
    h('div', null,
      h('h3', { id: 'remote-title' }, t('Connect the full catalog')),
      h('p', null, t('Read public skill files over Streamable HTTP. No API key required. Review the server in your editor before adding it.')),
      h('div', { className: 'core-mcp-editors' },
        h('a', { href: cursor }, t('Add to Cursor')),
        h('a', { href: vscode }, t('Add to VS Code')))),
    h('div', null,
      h('div', { className: 'core-mcp-url' },
        h('code', null, endpoint),
        interactive && h('button', { type: 'button', onClick: copyUrl }, t('Copy URL'))),
      h('span', { role: 'status' }, message),
      h('details', null,
        h('summary', null, t('Codex CLI and Claude Code')),
        h('p', null, t('Use one command. Skip this step if you already connected the full server.')),
        h('h4', null, t('Codex CLI · user settings')),
        h('code', null, 'codex mcp add ' + name + ' --url ' + endpoint),
        h('h4', null, t('Claude Code · private to this project')),
        h('code', null, 'claude mcp add --transport http --scope local ' + name + ' ' + endpoint),
        h('p', null, t('Start a new session and check /mcp. Keep private code and secrets out of requests.')))));
}

const identity = value => value;
export function CoreComparison({ base, interactive = false, t = identity, link = identity }) {
  const root = base.replace(/\/+$/, '');
  return h('section', { className: 'core-compare brand-wrap', id: 'compare', 'aria-labelledby': 'compare-title' },
    h('h2', { id: 'compare-title' }, t('Which setup fits your task?')),
    h('div', { className: 'core-compare-table', tabIndex: 0, role: 'region', 'aria-label': 'Compare catalog and Core access' },
      h('table', null,
        h('thead', null, h('tr', null, ...['Start here', 'Use it to', 'What you can read', 'Next step'].map(label => h('th', { scope: 'col', key: label }, t(label))))),
        h('tbody', null, ...paths.map(([url, name, ...cells]) =>
          h('tr', { key: url }, h('th', { scope: 'row' }, h('a', { href: root + link(url) }, t(name))),
            ...cells.map(text => h('td', { key: text }, t(text)))))))),
    h(RemoteSetup, { interactive, t }),
    h('a', { className: 'core-registry-badge', href: 'https://registry.modelcontextprotocol.io/?q=io.github.sickn33%2Faas-core' },
      t('Official MCP Registry') + ' ', h('span', null, 'AAS Core'), h('span', { 'aria-hidden': true }, '↗')),
    h('p', null, t('The remote services are free within usage limits. Sessions last up to 20 minutes. Your AI client may charge separately.') + ' ',
      h('a', { href: root + '/plugins/aas-core/privacy/' }, t('See what remote Core stores and for how long')), '.'),
    h('div', { className: 'core-answers' },
      h('h2', null, t('Before you connect')),
      h('div', null, ...coreQuestions.map(([question, answer, path, label]) =>
        h('details', { key: question }, h('summary', null, t(question)),
          h('p', null, t(answer), path && ' ', path && h('a', { href: root + path }, t(label))))))));
}
