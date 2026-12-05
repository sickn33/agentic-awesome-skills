'use strict';
const { execFileSync } = require('node:child_process');

const REPO = 'sickn33/agentic-awesome-skills';

function defaultRun(root) {
  return (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8', timeout: 120000 }).trim();
}

function collectVerifiedCredits(root, run = defaultRun(root), options = {}) {
  const head = options.head || 'HEAD';
  const base = options.baseTag || run('git', ['describe', '--tags', '--abbrev=0', head]);
  const subjects = run('git', ['log', `${base}..${head}`, '--first-parent', '--format=%s']);
  const ids = [...new Set([...subjects.matchAll(/\(#(\d+)\)/g)].map((m) => m[1]))];
  if (ids.length > 100) throw Error('Credit batch exceeds bounded review limit');
  const contributors = [];
  const allPulls = [];
  for (const id of ids) {
    const p = JSON.parse(run('gh', ['api', `repos/${REPO}/pulls/${id}`]));
    if (!p.merged_at || !p.user?.login) throw Error(`Missing merged PR provenance #${id}`);
    const login = p.user.login;
    const entry = {
      pr: Number(id),
      login,
      title: typeof p.title === 'string' ? p.title.trim() : '',
      url: `https://github.com/${REPO}/pull/${id}`,
      mergedAt: p.merged_at,
    };
    allPulls.push(entry);
    if (login === 'sickn33' || login.endsWith('[bot]')) continue;
    contributors.push(entry);
  }
  return { base, head, contributors, allPulls };
}

function validateCredits(root, notes, run = defaultRun(root)) {
  const { base, contributors } = collectVerifiedCredits(root, run);
  for (const { pr, login } of contributors) {
    if (
      !new RegExp(`@${login}(?![A-Za-z0-9-])`).test(notes) ||
      !new RegExp(`https://github[.]com/${REPO}/pull/${pr}(?![0-9])`).test(notes)
    ) {
      throw Error(`Release credits missing @${login} and PR link #${pr}`);
    }
  }
  return { base, contributors: contributors.map(({ pr, login }) => ({ pr, login })) };
}

module.exports = { validateCredits, collectVerifiedCredits };
