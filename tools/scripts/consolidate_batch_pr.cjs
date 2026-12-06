#!/usr/bin/env node
'use strict';

const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readRepositorySlug } = require('./merge_batch.cjs');

const SHA = /^[a-f0-9]{40}$/;
const USAGE = [
  'Usage: node tools/scripts/consolidate_batch_pr.cjs --prs 123,124 --reviewed-head 123=SHA,124=SHA [--dry-run | --create-pr]',
  'Dry-run previews the batch without publishing. Create mode opens a draft for protected review.',
].join('\n');

function parseArgs(argv) {
  const values = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!['--prs', '--reviewed-head', '--dry-run', '--create-pr'].includes(flag) || values.has(flag)) {
      throw new Error(`Unknown or duplicate argument: ${flag}`);
    }
    const takesValue = flag === '--prs' || flag === '--reviewed-head';
    const value = takesValue ? argv[++index] : true;
    if (!value || (takesValue && value.startsWith('--'))) throw new Error(`Missing value for ${flag}`);
    values.set(flag, value);
  }

  if (values.has('--dry-run') && values.has('--create-pr')) {
    throw new Error('Choose one of --dry-run or --create-pr.');
  }
  const numbers = (values.get('--prs') || '').split(',').map(value => value.trim());
  if (numbers.length < 2 || numbers.some(value => !/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value)))
      || new Set(numbers).size !== numbers.length) {
    throw new Error('--prs requires at least two distinct positive PR numbers.');
  }

  const reviewed = new Map();
  for (const entry of (values.get('--reviewed-head') || '').split(',')) {
    const match = /^([1-9][0-9]*)=([a-f0-9]{40})$/.exec(entry.trim());
    if (!match || !numbers.includes(match[1]) || reviewed.has(match[1])) {
      throw new Error('--reviewed-head requires exactly one full 40-character SHA per PR.');
    }
    reviewed.set(match[1], match[2]);
  }
  if (reviewed.size !== numbers.length) {
    throw new Error('--reviewed-head is missing an exact head for an included PR.');
  }

  return {
    entries: numbers.map(number => ({ number: Number(number), head: reviewed.get(number) })),
    createPr: values.has('--create-pr'),
  };
}

function run(command, args, cwd, { accepted = [0], env = {} } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    encoding: 'utf8',
    timeout: 120_000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (!accepted.includes(result.status)) {
    throw new Error(`${command} ${args[0]} exited with status ${result.status}: ${result.stderr.trim()}`);
  }
  return { status: result.status, output: result.stdout.trimEnd() };
}

function gitHubSlug(remoteUrl) {
  return /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?$/i
    .exec(remoteUrl)?.[1]?.toLowerCase();
}

function loadPr(execute, root, slug, entry) {
  const data = JSON.parse(execute('gh', ['api', `repos/${slug}/pulls/${entry.number}`], root).output);
  const label = `PR #${entry.number}`;
  if (data.number !== entry.number || data.head?.sha !== entry.head) {
    throw new Error(`${label} head drift: reviewed ${entry.head}, observed ${data.head?.sha || 'unknown'}.`);
  }
  if (data.state !== 'open' || data.draft !== false || data.base?.ref !== 'main'
      || data.base.repo?.full_name?.toLowerCase() !== slug || !data.head.repo
      || !/^[a-z0-9][a-z0-9-]*(?:\[bot\])?$/i.test(data.user?.login || '')) {
    throw new Error(`${label} must be open, ready for review, and target ${slug}:main with a known source and author.`);
  }
  return { ...entry, author: data.user.login };
}

function collectAttribution(git, base, head) {
  const format = '%an <%ae>%x00%(trailers:key=Co-authored-by,valueonly,unfold,separator=%x0A)';
  const log = git(['log', '-z', `--format=${format}`, `${base}..${head}`]).output;
  return log.split('\0')
    .flatMap(field => field.split('\n'))
    .map(line => line.trim())
    .filter(Boolean)
    .map(identity => {
      if (!/^[^<>\x00-\x1f]+ <[^<>\s]+@[^<>\s]+>$/.test(identity)) {
        throw new Error(`Invalid author or co-author identity in reviewed history at ${head}.`);
      }
      return `Co-authored-by: ${identity}`;
    });
}

function formatBody(slug, base, prs, trailers) {
  const rows = prs.map(pr => `- [#${pr.number}](https://github.com/${slug}/pull/${pr.number}) by @${pr.author}, reviewed head \`${pr.head}\`. This batch supersedes that head if merged.`);
  return [
    `Consolidates ${prs.length} reviewed pull request heads on \`${base}\`.`,
    '',
    ...rows,
    '',
    ...trailers,
    '',
    '## Summary',
    '',
    'The batch integrates the reviewed contributions listed above.',
    '',
    '## Change Classification',
    '',
    'See the original pull requests for each change classification.',
    '',
    '## Change evidence',
    '',
    'Each linked pull request supplies its original scope and provenance. The integration branch retains the original commits.',
    '',
    '## Validation evidence',
    '',
    'All listed heads integrated cleanly in order in a disposable worktree from the stated base. Protected checks and review of the assembled head are pending.',
    '',
    '## Source and operational boundaries',
    '',
    'The original pull requests remain open for their documented disposition. Merge through the protected maintainer workflow.',
    '',
    '## Quality Bar Checklist',
    '',
    '- [ ] I read the quality bar and security guardrails and reviewed the complete changed skill bundle.',
    '- [ ] I ran the contribution preflight on the committed source head, or explained the exact blocker above.',
    '- [ ] I provided accurate change and validation evidence, including untested behavior.',
    '- [ ] I preserved source attribution and required license notices, and disclosed affiliation where applicable.',
    '- [ ] I kept generated artifacts and plugin mirrors out of this source PR.',
    '- [x] I enabled maintainer edits where GitHub supports them.',
    '',
  ].join('\n');
}

function consolidate(root, options, execute = run) {
  const gitAt = (cwd, args, commandOptions) =>
    execute('git', ['-c', 'core.hooksPath=/dev/null', ...args], cwd, commandOptions);
  const sourceGit = (args, commandOptions) => gitAt(root, args, commandOptions);
  const slug = readRepositorySlug(root).toLowerCase();
  for (const flags of [[], ['--push', '--all']]) {
    const urls = sourceGit(['remote', 'get-url', ...flags, 'origin']).output.split('\n');
    if (urls.length !== 1 || gitHubSlug(urls[0]) !== slug) {
      throw new Error(`origin must resolve to one matching GitHub repository (${slug}).`);
    }
  }

  const readPrs = () => options.entries.map(entry => loadPr(execute, root, slug, entry));
  const prs = readPrs();
  sourceGit(['fetch', '--no-tags', 'origin', 'refs/heads/main:refs/remotes/origin/main']);
  const base = sourceGit(['rev-parse', 'refs/remotes/origin/main^{commit}']).output;
  if (!SHA.test(base)) throw new Error('origin/main did not resolve to a full commit SHA.');

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-consolidate-'));
  const checkout = path.join(directory, 'worktree');
  const git = (args, commandOptions) => gitAt(checkout, args, commandOptions);
  let attached = false;
  try {
    sourceGit(['worktree', 'add', '--detach', checkout, base]);
    attached = true;
    let head = base;
    let tree = git(['rev-parse', `${base}^{tree}`]).output;
    const trailers = new Set();

    for (const pr of prs) {
      git(['fetch', '--no-tags', 'origin', `refs/pull/${pr.number}/head`]);
      const fetched = git(['rev-parse', 'FETCH_HEAD^{commit}']).output;
      if (fetched !== pr.head) {
        throw new Error(`PR #${pr.number} head drift during fetch: reviewed ${pr.head}, fetched ${fetched}.`);
      }
      const merged = git(['merge-tree', '--write-tree', head, pr.head], { accepted: [0, 1] });
      if (merged.status !== 0) {
        throw new Error(`PR #${pr.number} conflicts with the cumulative batch:\n${merged.output}`);
      }
      const nextTree = merged.output.split('\n')[0];
      if (!SHA.test(nextTree) || nextTree === tree) {
        throw new Error(`PR #${pr.number} contributes no new tree change to the batch.`);
      }
      const attribution = collectAttribution(git, base, pr.head);
      for (const trailer of attribution) trailers.add(trailer);
      const message = [`Integrate reviewed PR #${pr.number}`, '', ...attribution].join('\n');
      const date = git(['show', '-s', '--format=%cI', pr.head]).output;
      head = git(['commit-tree', nextTree, '-p', head, '-p', pr.head, '-m', message], {
        env: { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
      }).output;
      tree = nextTree;
    }

    const fingerprint = createHash('sha256')
      .update([base, ...prs.map(pr => `${pr.number}=${pr.head}`)].join('\n'))
      .digest('hex').slice(0, 16);
    const branch = `maintenance/consolidated-${fingerprint}`;
    const body = formatBody(slug, base, prs, [...trailers]);
    if (Buffer.byteLength(body, 'utf8') > 65_536) throw new Error('Consolidated PR body exceeds GitHub’s size limit.');

    const verifySnapshot = () => {
      const currentBase = git(['ls-remote', '--exit-code', 'origin', 'refs/heads/main']).output.split('\t')[0];
      if (base !== currentBase) throw new Error(`origin/main moved: planned ${base}, observed ${currentBase}.`);
      const current = readPrs();
      if (current.some((pr, index) => pr.author !== prs[index].author)) {
        throw new Error('An included PR author changed during consolidation.');
      }
    };
    verifySnapshot();
    if (!options.createPr) return { branch, base, head, tree, body };

    const bodyFile = path.join(directory, 'body.md');
    fs.writeFileSync(bodyFile, body, { mode: 0o600 });
    try {
      git(['push', '--no-follow-tags', 'origin', `${head}:refs/heads/${branch}`]);
      verifySnapshot();
      const prUrl = execute('gh', [
        'pr', 'create', '--repo', slug, '--base', 'main', '--head', branch, '--draft',
        '--title', `Consolidate ${prs.length} reviewed pull requests`,
        '--body-file', bodyFile,
      ], checkout).output;
      if (!prUrl.startsWith(`https://github.com/${slug}/pull/`)) {
        throw new Error('GitHub did not return the consolidated PR URL.');
      }
      return { branch, base, head, tree, body, prUrl };
    } catch (error) {
      throw new Error(`${error.message} Check the remote state of ${branch} at ${head} before retrying.`, { cause: error });
    }
  } finally {
    if (attached) sourceGit(['worktree', 'remove', '--force', checkout]);
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

if (require.main === module) {
  try {
    if (process.argv.length === 3 && process.argv[2] === '--help') {
      console.log(USAGE);
    } else {
      const options = parseArgs(process.argv.slice(2));
      const root = path.resolve(__dirname, '../..');
      const result = consolidate(root, options);
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { consolidate, parseArgs };
