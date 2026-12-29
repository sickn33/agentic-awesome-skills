const assert = require('node:assert/strict');
const { buildDossier, collectSkillTrees, relevantSkillSubtrees } = require('../maintainer_dossier.cjs');
const oid = 'a'.repeat(40), tree = 'b'.repeat(40);
const records = [
  { status: 'R', old_path: 'skills/old/SKILL.md', new_path: 'skills/new/SKILL.md' },
  { status: 'D', old_path: 'skills/deleted/SKILL.md' },
];
const seenPathspecs = [];
const treeEntry = (root) => `040000 tree ${tree} -\t${root}\0`;
const blobEntry = (file, mode = '100644', size = 4) => `${mode} blob ${oid} ${size}\t${file}\0`;
function readBatch(args, options) {
  assert.deepEqual(args, ['cat-file', '--batch']);
  return Buffer.from(options.input.trimEnd().split('\n').map((id) => `${id} blob 4\ntest\n`).join(''));
}
let blobCalls = 0;
function run(_command, args, options) {
  if (args[0] === 'cat-file') {
    blobCalls++;
    return readBatch(args, options);
  }
  const dashIndex = args.indexOf('--');
  seenPathspecs.push(args.slice(dashIndex + 1));
  assert.deepEqual(args.slice(0, 6), ['--literal-pathspecs', 'ls-tree', '-r', '-t', '-l', '-z']);
  const roots = args[dashIndex - 1] === 'base' ? ['skills/old', 'skills/deleted'] : ['skills/new'];
  return roots.map((root) => treeEntry(root) + blobEntry(root + '/SKILL.md') + blobEntry(root + '/references/guide.md')).join('');
}
const before = collectSkillTrees('base', records, run);
const after = collectSkillTrees('head', records, run);
assert.equal(blobCalls, 2, 'one batch per ref including shared blobs');
assert.deepEqual(before.map((s) => s.root), ['skills/deleted', 'skills/old']);
assert.deepEqual(after.map((s) => s.root), ['skills/new']);
assert.equal(before[0].files.length, 2, 'deleted skill review retains its complete previous tree');
assert.match(before[0].files[1].sha256, /^[a-f0-9]{64}$/);
assert.deepEqual(
  seenPathspecs[0],
  ['skills/deleted', 'skills/new', 'skills/old'],
  'ls-tree must scope to relevant old/new subtrees instead of full skills/',
);
assert(!seenPathspecs[0].includes('skills'), 'must not scan entire skills/ tree');

// Nested skill + parent skill subtree
const nestedRecords = [
  { status: 'M', old_path: 'skills/security/aws-secrets-rotation/references/guide.md', new_path: 'skills/security/aws-secrets-rotation/references/guide.md' },
];
let nestedPathspecs = null;
const nestedRun = (_command, args, options) => {
  if (args[0] === 'cat-file') return readBatch(args, options);
  nestedPathspecs = args.slice(args.indexOf('--') + 1);
  return treeEntry('skills/security') + treeEntry('skills/security/aws-secrets-rotation') + [
    'skills/security/SKILL.md',
    'skills/security/aws-secrets-rotation/SKILL.md',
    'skills/security/aws-secrets-rotation/references/guide.md',
    'skills/security/aws-secrets-rotation/references/a b\n.md',
  ].map((file) => blobEntry(file)).join('')
    + blobEntry('skills/security/link', '120000')
    + blobEntry('skills/security/executable', '100755')
    + blobEntry('skills/security/oversized', '100644', 1024 * 1024 + 1);
};
const nested = collectSkillTrees('head', nestedRecords, nestedRun);
assert.deepEqual(nested.map((s) => s.root), ['skills/security', 'skills/security/aws-secrets-rotation']);
assert.deepEqual(nested[0].files.slice(-3).map((file) => file.readable), [false, false, false]);
assert(nested[1].files.some((file) => file.path.endsWith('a b\n.md') && file.sha256));
assert.throws(() => collectSkillTrees('head', nestedRecords, (command, args, options) =>
  args[0] === 'cat-file' ? Buffer.from(`${oid} missing\n`) : nestedRun(command, args, options)), /missing or malformed/);
assert.throws(() => collectSkillTrees('head', nestedRecords, () =>
  Buffer.concat([Buffer.from(blobEntry('skills/security/').slice(0, -1)), Buffer.from([255, 0])])), /canonical UTF-8/);
assert.deepEqual(nestedPathspecs, ['skills/security']);

// Copy only scopes destination, not untouched source
assert.deepEqual(
  relevantSkillSubtrees([{ status: 'C', old_path: 'skills/origin/SKILL.md', new_path: 'skills/dest/SKILL.md' }]),
  ['skills/dest'],
);

// Negative: non-skill records and path traversal make 0 ls-tree calls
let nonSkillCalls = 0;
const noCallRun = () => {
  nonSkillCalls += 1;
  return '';
};
assert.deepEqual(collectSkillTrees('head', [{ status: 'M', old_path: 'README.md', new_path: 'README.md' }], noCallRun), []);
assert.deepEqual(collectSkillTrees('head', [{ status: 'M', old_path: 'skills/../etc/passwd', new_path: 'skills/../etc/passwd' }], noCallRun), []);
assert.equal(nonSkillCalls, 0);

const baseSha = 'c'.repeat(40);
const headSha = 'd'.repeat(40);
const pull = {
  head: { sha: headSha, repo: { full_name: 'example/fork' } },
  base: { sha: baseSha, ref: 'main' },
};
let pullReads = 0;
const readDossier = (drift) => buildDossier([123], 'example/repo', (command, args) => {
  if (command === 'gh') {
    assert.deepEqual(args, ['api', 'repos/example/repo/pulls/123']);
    pullReads += 1;
    return JSON.stringify(pullReads === 2 && drift ? { ...pull, head: { ...pull.head, sha: oid } } : pull);
  }
  switch (args[0]) {
    case 'fetch':
      assert.deepEqual(args, ['fetch', '--no-tags', '--no-write-fetch-head', 'origin', headSha, baseSha]);
      return '';
    case 'merge-base':
      assert.deepEqual(args, ['merge-base', baseSha, headSha]);
      return baseSha;
    case 'diff':
      return Buffer.alloc(0);
    default:
      assert.fail(`Unexpected Git command: ${args[0]}`);
  }
}, () => () => undefined);
async function testIdentity() {
  const report = await readDossier(false);
  assert.equal(report.prs[0].head, headSha);
  assert.equal(report.prs[0].codeRabbit.status, 'unavailable');
  assert.equal(pullReads, 2);
  pullReads = 0;
  await assert.rejects(readDossier(true), /PR changed while collecting dossier/);
}

testIdentity().then(() => console.log('Dossier subtree scoping and identity tests passed'));
