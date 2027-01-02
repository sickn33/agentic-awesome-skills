# Floor guard: reference implementation

Use this as a review aid in a trusted, isolated POSIX checkout with Git and Node.js. The detector flags policy edits in either direction, test deletions and selected single-line changes. It does not scan for secrets or prove compliance.

## Contract

- Compare the working tree, including staged and untracked non-ignored files, to the merge base. Run at the repository root.
- Exit 0 means no matching patterns, 1 means review the flagged changes, and 2 means the input could not be evaluated. Block automatic acceptance on 1 or 2.
- Print only rule names and escaped paths. Keep filenames free of confidential information.

## Reference

```js
#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { lstatSync } from 'node:fs';
const fail = () => { console.error('floor-guard: incomplete input'); process.exit(2); };
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--base')) fail();
const base = args[1] ?? 'origin/main';
if (!base || base.startsWith('-')) fail();
function git(args, noIndex = false) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    if (noIndex && error.status === 1 && typeof error.stdout === 'string') return error.stdout;
    fail();
  }
}
if (git(['rev-parse', '--show-prefix']) !== '\n') fail();
const mergeBase = git(['merge-base', base, 'HEAD']).trim();
if (!/^[0-9a-f]{40,64}$/.test(mergeBase)) fail();
const paths = (list) => list.split('\0').filter(Boolean);
const tracked = paths(git(['diff','--no-renames','--name-only','-z',mergeBase,'--']));
const untracked = paths(git(['ls-files','-z','--others','--exclude-standard']));
const added = [], removed = [], deleted = [], findings = [];
const flag = (rule, file) => findings.push({ rule, file });
function inspect(file, isNew) {
  if (file.includes('\uFFFD')) fail();
  if (file === 'CONSTRAINTS.md') flag('review-policy-change', file);
  const flags = ['--no-ext-diff','--no-textconv','--no-renames','--unified=0'];
  const patch = isNew
    ? git(['diff','--no-index',...flags,'--','/dev/null',file], true)
    : git(['--literal-pathspecs','diff',...flags,mergeBase,'--',file]);
  if (!patch || /^(Binary files |Unmerged path |diff --cc |diff --combined )/m.test(patch)) fail();
  if (/^deleted file mode /m.test(patch)) deleted.push(file);
  let inHunk = false;
  for (const line of patch.split('\n')) {
    if (line.startsWith('@@ ')) inHunk = true;
    if (!inHunk) continue;
    if (line.startsWith('+')) added.push({file, text: line.slice(1)});
    if (line.startsWith('-')) removed.push({file, text: line.slice(1)});
  }
}
for (const file of tracked) inspect(file, false);
for (const file of untracked) {
  try { if (!lstatSync(file).isFile()) fail(); } catch { fail(); }
  inspect(file, true);
}
// 1. Silenced checker — extend this list for your ecosystem.
const SUPPRESSIONS = /@ts-ignore|@ts-nocheck|eslint-disable|biome-ignore|# *noqa|# *type: *ignore|istanbul ignore|nosemgrep|gitleaks:allow|Stryker disable/;
// 4. Unfinished work.
const STUBS = /throw new (Error|NotImplemented).*[Nn]ot implemented|catch\s*\(\w*\)\s*\{\s*\}|catch\s*\{\s*\}|\bTODO\b|\bpass\s*# *stub/;
// 2. A test made easier (added skips or focused tests).
const CODE = '\\.(?:[cm]?[jt]sx?|py|rb|go|rs|java|kt|scala|php|cs|swift|dart|exs?|c|cc|cpp|sh|bats)$';
const TEST_FILE = new RegExp([
  '\\.(?:test|spec)\\.', '_test\\.', '(?:^|/)test_', '-test' + CODE, '[-_]spec' + CODE,
  '(?:Test|Tests|Spec)' + CODE, '(?:^|/)(?:tests?|__tests__|spec)/.*' + CODE,
].join('|'));
const FOCUS = /\b(?:it|test|describe|context|suite)(?:\.\w+)*\.only\b|(?<![.\w])f(?:it|describe|context)\s*\(?\s*['"`]/;
const SKIPS = /\.(skip|todo)\b|\bxit\(|\bxdescribe\(|@pytest\.mark\.skip|t\.Skip\(/;

for (const { file, text } of added) {
  if (SUPPRESSIONS.test(text)) flag('silenced-checker', file);
  if (STUBS.test(text)) flag('unfinished-work', file);
  if (SKIPS.test(text) || FOCUS.test(text)) flag('test-made-easier', file);
  if (/CONSTRAINTS\.md$/.test(file) && /^\| *(W|E)\d+ *\|/.test(text)) flag('new-exception', file);
}

// 2b. Assertion removed from a test file that still exists.
for (const { file, text } of removed) {
  if (TEST_FILE.test(file) && /\b(expect|assert\w*|should)\b/.test(text)) {
    flag('assertion-removed', file);
  }
}

for (const file of deleted) if (TEST_FILE.test(file)) flag('deleted-test', file);
if (!findings.length) { console.log('floor-guard: no matching patterns'); process.exit(0); }
for (const f of findings) console.error(JSON.stringify(f));
process.exit(1);
```

## Evidence limits and adaptation

Test the design with a controlled fixture before adoption. Include staged and untracked changes, a removed test file, an added suppression, a renamed policy file, paths with spaces or newlines, a binary change and an unavailable base. Verify that reports contain no source text. An unsupported input requires review even if the command stops before listing other findings.

Manual review is still required for multi-line edits, moved assertions, new test frameworks, exception approval, submodules, links and changes to other policy files. A lower maximum latency is stricter while a lower minimum coverage is weaker. Have the owner review policy edits in either direction. Report false positives from legitimate rewrites or comments without suppressing a required check.
