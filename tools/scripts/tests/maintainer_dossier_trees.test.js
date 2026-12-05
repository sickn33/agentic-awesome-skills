const assert = require('node:assert/strict');
const { collectSkillTrees, relevantSkillSubtrees } = require('../maintainer_dossier.cjs');
const oid = 'a'.repeat(40), tree = 'b'.repeat(40);
const records = [
  { status: 'R', old_path: 'skills/old/SKILL.md', new_path: 'skills/new/SKILL.md' },
  { status: 'D', old_path: 'skills/deleted/SKILL.md' },
];
const seenPathspecs = [];
function run(_command, args) {
  if (args[0] === 'rev-parse') return tree;
  const dashIndex = args.indexOf('--');
  seenPathspecs.push(args.slice(dashIndex + 1));
  const roots = args[3] === 'base' ? ['old', 'deleted'] : ['new'];
  return roots
    .flatMap((root) => ['SKILL.md', 'references/guide.md'].map((f) => `100644 blob ${oid} 4\tskills/${root}/${f}`))
    .join('\n');
}
const before = collectSkillTrees('base', records, run, () => Buffer.from('test'));
const after = collectSkillTrees('head', records, run, () => Buffer.from('test'));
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
const nestedRun = (_command, args) => {
  if (args[0] === 'rev-parse') return tree;
  nestedPathspecs = args.slice(args.indexOf('--') + 1);
  return [
    'skills/security/SKILL.md',
    'skills/security/aws-secrets-rotation/SKILL.md',
    'skills/security/aws-secrets-rotation/references/guide.md',
  ]
    .map((f) => `100644 blob ${oid} 4\t${f}`)
    .join('\n');
};
assert.deepEqual(
  collectSkillTrees('head', nestedRecords, nestedRun, () => Buffer.from('test')).map((s) => s.root),
  ['skills/security', 'skills/security/aws-secrets-rotation'],
);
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

console.log('Dossier subtree scoping for old, new, deleted, nested and negative paths passed');
