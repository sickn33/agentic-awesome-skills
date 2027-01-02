const assert = require('node:assert/strict');
const { schedule } = require('../maintenance_schedule.cjs');
const { doctor } = require('../maintenance_doctor.cjs');
const state = { prs: [1, 2], attempts: [] };
const p = (n, s, extra = {}) => ({ number: n, state: 'open', head: { sha: String(n).repeat(40) }, mergeable_state: s, ...extra });
assert.equal(schedule(state, [{ ...p(1, 'clean'), draft: true }, p(2, 'clean')]).next.pr, 2);
assert.equal(schedule(state, [p(1, 'dirty'), p(2, 'behind')]).next.pr, 2);
assert.equal(schedule(state, []).next.action, 'verify');
state.attempts = [{ results: [{ pr: 1, headSha: 'x', reviewAttested: true }] }];
assert.equal(schedule(state, [p(1, 'clean')]).next.action, 'intake', 'stale review cannot schedule merge');
const { prepareBatch } = require('../merge_batch.cjs');
const draftPlan = schedule(state, [p(1, 'dirty', { draft: true })]);
assert.equal(draftPlan.next.action, 'defer');
assert.match(draftPlan.next.reason, /Leave the draft untouched/);
assert.equal(draftPlan.continueIndependentWork, false);
let approvalAttempted = false;
const [draft] = prepareBatch('/fixture', 'sickn33/agentic-awesome-skills', [1], {}, {
  load: () => ({ state: 'OPEN', isDraft: true, headRefOid: '1'.repeat(40) }),
  approve: () => { approvalAttempted = true; throw Error('policy blocked'); },
});
assert.equal(draft.failureCode, 'DRAFT_PR');
assert.equal(approvalAttempted, false);
const blocked = prepareBatch('/fixture', 'sickn33/agentic-awesome-skills', [1], {}, {
  load: () => ({ state: 'OPEN', headRefOid: '1'.repeat(40) }),
  approve: () => { throw Error('content repair needed'); },
});
state.attempts = [{ results: blocked }];
assert.equal(schedule(state, [p(1, 'clean'), p(2, 'clean')]).next.pr, 2, 'real bound blocked results must not starve independent PRs');
assert.equal(schedule(state, [p(1, 'behind')]).next.action, 'align', 'base drift needs deliberate alignment, not repeated content repair');

// Advisory dependency ordering: PR #1 depends on open PR #2 -> #2 scheduled before #1
const depState = { prs: [1, 2], attempts: [] };
const depPlan = schedule(depState, [
  p(1, 'clean', { body: 'Depends on #2 before merge' }),
  p(2, 'clean'),
]);
assert.equal(depPlan.advisory, true);
assert.equal(depPlan.next.pr, 2, 'dependency #2 must be scheduled before dependent #1');
assert.deepEqual(depPlan.pending[1].waitingOnDependencies, [2]);
assert.deepEqual(depPlan.dependencyCycles, []);

// Advisory path overlap ordering: non-overlapping PR #3 scheduled before overlapping #1 and #2
const overlapState = { prs: [1, 2, 3], attempts: [] };
const overlapPlan = schedule(
  overlapState,
  [p(1, 'clean'), p(2, 'clean'), p(3, 'clean')],
  {
    changedFilesByPr: {
      1: ['README.md', 'skills/a/SKILL.md'],
      2: ['README.md', 'skills/b/SKILL.md'],
      3: ['skills/c/SKILL.md'],
    },
  },
);
assert.equal(overlapPlan.next.pr, 3, 'independent non-overlapping PR should be scheduled before overlapping pair');
assert.equal(overlapPlan.overlaps.length, 1);
assert.deepEqual(overlapPlan.overlaps[0], { prs: [1, 2], sharedPaths: ['README.md'] });

// Negative: circular dependencies are detected without crashing
const cyclePlan = schedule(
  { prs: [1, 2], attempts: [] },
  [p(1, 'clean', { body: 'Requires #2' }), p(2, 'clean', { body: 'Blocked by #1' })],
);
assert.equal(cyclePlan.dependencyCycles.length, 1);
assert.equal(cyclePlan.continueIndependentWork, false);

assert.throws(() => doctor('/fixture', { run: (cmd, args) => { if (args.includes('--is-shallow-repository')) return 'true'; return 'ok'; } }), /Full history required/);
assert.throws(() => doctor('/fixture', { run: (cmd, args) => { if (args.includes('import yaml; print(yaml.__version__)')) throw Error('No yaml'); if (args.includes('--is-shallow-repository')) return 'false'; return 'ok'; } }), /No yaml/);
console.log('Maintenance scheduling (including dependency/overlap ordering) and environment fail-fast regressions passed');
