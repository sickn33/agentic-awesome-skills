'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { finalize, reconcile, buildStages } = require('../release_finalize.cjs');
const directory = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'aas-finalize-test-')); fs.chmodSync(directory, 0o700);
let count = 0, dispatch = 0, supersededRun = null, skippedRun = null, driftRun = null;
const dispatchedWorkflows = new Map();
const dispatchedLiveModes = [];
const sha = 'a'.repeat(40);
const time = () => new Date(Math.floor(Date.now() / 1000) * 1000).toISOString();
const workflows = buildStages('1.2.3').map((stage) => stage.workflow);
function proof(id, repo, workflow, conclusion = 'success') {
  return { id, run_attempt: id === supersededRun ? 2 : 1, status: 'completed', conclusion,
    created_at: time(), head_sha: sha, event: 'workflow_dispatch', repository: { full_name: repo },
    path: '.github/workflows/' + workflow };
}
function run(a) {
  if (a[0] === 'api' && a[1] === '--hostname') {
    assert.equal(a[2], 'github.com');
    assert(!a.includes('PATCH'), 'Already aligned releases do not write');
    if (a[3].endsWith('/latest')) return run(['api', 'repos/sickn33/agentic-awesome-skills/releases/tags/v1.2.3']);
    if (a[3].endsWith('/git/ref/tags/v1.2.3')) return JSON.stringify({ object: { type: 'commit', sha } });
    if (a[3].endsWith('/contents/skills_index.json?ref=' + sha)) return '[{"id":"one"}]';
    assert.equal(a[3], 'repos/sickn33/agentic-awesome-skills');
    const about = require('../../config/github-about.json');
    return JSON.stringify({ ...about, full_name: 'sickn33/agentic-awesome-skills', default_branch: 'main',
      description: about.description.replace('{total_skills_label}', '1+') });
  }
  if (a[0] === 'api' && a.includes('--paginate')) {
    const n = Number(a.at(-1).match(/runs\/(\d+)\/attempts\/1\/jobs/)[1]);
    return JSON.stringify([{ jobs: [
      { status: 'completed', conclusion: 'skipped', started_at: '2000-01-01T00:00:00Z' },
      { name: 'sync', status: 'completed', conclusion: 'success', started_at: time(), completed_at: time(), steps: [
        { name: 'Detect managed drift', conclusion: 'success' },
        { name: 'Replace only the managed deployment surface', conclusion: n === driftRun ? 'success' : 'skipped' },
        { name: 'Create or update the protected sync PR', conclusion: n === driftRun ? 'success' : 'skipped' },
        { name: 'Verify protected files and live redirect surfaces', conclusion: n === skippedRun ? 'skipped' : 'success' },
      ] },
    ] }]);
  }
  if (a[0] === 'api' && a[1].includes('/actions/runs/')) {
    const repo = a[1].split('/').slice(1, 3).join('/');
    const n = Number(a[1].split('/').at(-1));
    return JSON.stringify(proof(n, repo, dispatchedWorkflows.get(n)));
  }
  if (a[0] === 'api') return JSON.stringify(a[1].includes('/releases/') ? {
    draft: false, prerelease: false, id: 1, tag_name: 'v1.2.3', published_at: '2026-11-01T00:00:00Z',
  } : { object: { sha } });
  if (a[0] === 'workflow') {
    dispatch++; count++; dispatchedWorkflows.set(count, a[2]);
    if (a[2] === 'legacy-redirect-sync.yml') dispatchedLiveModes.push(a.slice(7));
    return '';
  }
  if (a[1] === 'list') return JSON.stringify(count ? [{ databaseId: count, headSha: sha }] : []);
  throw Error('Unexpected invocation ' + JSON.stringify(a));
}

try {
  // Preserve both legacy-redirect-sync passes (4 stages total)
  const stages = buildStages('1.2.3');
  assert.equal(stages.length, 4);
  assert.equal(stages[1].workflow, 'legacy-redirect-sync.yml');
  assert.equal(stages[2].workflow, 'legacy-redirect-sync.yml');

  const original = finalize(process.cwd(), '1.2.3', directory, {
    run, verifyNpmTarget: () => assert.fail('default finalization invoked the npm verifier'),
  });
  assert.equal(original.complete, true);
  assert.equal(original.publicationTarget, 'github-site');
  assert.equal(original.releaseComplete, true);
  assert.equal(original.publicSurfaceAligned, true);
  assert.equal(original.githubAbout.status, 'aligned');
  assert.equal(original.githubAbout.count, 1);
  assert.equal(original.npm, 'not-requested');
  assert.equal(original.localMcpHosts, 'not-requested');
  assert.equal(original.fullDistributionComplete, false);
  assert.equal(dispatch, 4);
  assert.deepEqual(dispatchedLiveModes, [['-f', 'live_mode=all'], ['-f', 'live_mode=auto']]);
  for (const [index, stage] of original.stages.entries()) {
    assert.equal(stage.run, index + 1);
    assert.equal(stage.runAttempt, 1);
    assert.equal(stage.workflow, workflows[index]);
    assert(stage.startedAt && stage.completedAt);
    assert.equal(stage.firstExecutedJobAt, stage.completedAt);
  }
  const resumed = finalize(process.cwd(), '1.2.3', directory, { run }); assert.equal(resumed.complete, true); assert.equal(dispatch, 4, 'resume must not dispatch again');
  assert.deepEqual(resumed.stages.map((s) => s.finishedAt), original.stages.map((s) => s.finishedAt), 'resume must preserve measured completion timestamps');
  const npmOptions = { target: 'npm' };
  const npmReport = {
    version: '1.2.3', sha, publicationTarget: 'npm', fullDistributionComplete: true,
    checks: [
      { component: 'npm', status: 'passed' },
      { component: 'local-mcp-hosts', status: 'blocked' },
    ],
  };
  assert.throws(() => finalize(process.cwd(), '1.2.3', directory, {
    run, verifyNpmTarget: () => ({ ...npmReport, fullDistributionComplete: false }),
  }, npmOptions), /lacks successful registry and public verification/);
  const npm = finalize(process.cwd(), '1.2.3', directory, {
    run, verifyNpmTarget: (root, version) => {
      assert.equal(root, process.cwd());
      assert.equal(version, '1.2.3');
      return npmReport;
    },
  }, npmOptions);
  assert.equal(npm.releaseComplete, true);
  assert.equal(npm.fullDistributionComplete, true);
  assert.equal(npm.npm, 'passed');
  assert.equal(npm.localMcpHosts, 'blocked');
  assert.equal(dispatch, 4, 'explicit npm verification reuses the hosted public stages');
  require('../../lib/maintenance-state').openStore(directory, process.cwd()).writeBatch('finalize-1.2.3', original);
  const unlock = require('../../lib/maintenance-state').openStore(directory, process.cwd()).acquireLock('finalize');
  try { assert.throws(() => finalize(process.cwd(), '1.2.3', directory, { run }), /locked/i); } finally { unlock(); }
  const { record } = require('../maintenance_activity.cjs'); record(process.cwd(), directory, 'start', 'review');
  assert.throws(() => record(process.cwd(), directory, 'start', 'review'), /Unpaired/); record(process.cwd(), directory, 'end', 'review');
  const stored = require('../../lib/maintenance-state').openStore(directory, process.cwd()); const stale = stored.readBatch('finalize-1.2.3'); stale.stages[3].completedAt = '2000-01-01T00:00:00Z'; stored.writeBatch('finalize-1.2.3', stale);
  assert.throws(() => finalize(process.cwd(), '1.2.3', directory, { run }), /expired/); assert.equal(dispatch, 4); assert.equal(stored.readBatch('finalize-1.2.3').complete, false);
  assert.equal(stored.readBatch('finalize-1.2.3').firstFailure.runAttempt, 1);
  stored.writeBatch('finalize-1.2.3', original);
  supersededRun = 2;
  assert.throws(() => finalize(process.cwd(), '1.2.3', directory, { run }), /attempt changed/);
  const superseded = stored.readBatch('finalize-1.2.3');
  assert.equal(superseded.firstFailure.runAttempt, 1);
  assert.equal(superseded.firstFailure.observedAttempt, 2);
  assert.equal(dispatch, 4);
  supersededRun = null;

  const skippedDir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'aas-finalize-skipped-'));
  try {
    skippedRun = 7;
    assert.throws(() => finalize(process.cwd(), '1.2.3', skippedDir, { run }), /skipped exact live verification/);
    const skipped = require('../../lib/maintenance-state').openStore(skippedDir, process.cwd()).readBatch('finalize-1.2.3');
    assert.deepEqual(skipped.stages.map((s) => s.status), ['passed', 'passed', 'failed']);
    assert.equal(skipped.releaseComplete, false);
    assert.equal(skipped.publicSurfaceAligned, false);
    assert.equal(skipped.npm, 'not-requested');
    assert.equal(skipped.firstFailure.run, 7);
    assert.equal(dispatch, 7, 'a skipped second sync prevents dispatching the final audit');
    assert.deepEqual(dispatchedLiveModes.at(-1), ['-f', 'live_mode=auto']);
  } finally {
    fs.rmSync(skippedDir, { recursive: true, force: true });
    skippedRun = null;
  }

  const driftDir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'aas-finalize-drift-'));
  try {
    driftRun = dispatch + 3;
    assert.throws(() => finalize(process.cwd(), '1.2.3', driftDir, { run }), /did not establish no drift/);
    assert.equal(dispatch, driftRun);
    assert.deepEqual(dispatchedLiveModes.at(-1), ['-f', 'live_mode=auto']);
  } finally {
    fs.rmSync(driftDir, { recursive: true, force: true });
    driftRun = null;
  }

  // Uncertain dispatch + read-only reconciliation (exact identity, zero repeated writes, negative tests)
  const other = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'aas-finalize-uncertain-')); fs.chmodSync(other, 0o700);
  try {
    const uncertain = (a) => a[0] === 'workflow' ? (() => { throw Error('transport unknown'); })() : run(a);
    assert.throws(() => finalize(process.cwd(), '1.2.3', other, { run: uncertain }), /transport/);
    assert.throws(() => finalize(process.cwd(), '1.2.3', other, { run }), /Uncertain/);

    // Negative: zero matching runs leaves stage in 'dispatching' without dispatching
    let writeCalls = 0;
    const zeroMatchRun = (a) => {
      if (a[0] === 'workflow') { writeCalls++; throw Error('must not write'); }
      if (a[1] === 'list') return JSON.stringify([]);
      throw Error('Unexpected ' + JSON.stringify(a));
    };
    const notFound = reconcile(process.cwd(), '1.2.3', other, { run: zeroMatchRun });
    assert.equal(notFound.reconciled, false);
    assert.equal(notFound.status, 'not-found');
    assert.equal(writeCalls, 0);

    // Negative: multiple exact-identity candidates fail closed (ambiguous) even with an explicit run ID
    const twoMatchRun = (a) => {
      if (a[0] === 'workflow') { writeCalls++; throw Error('must not write'); }
      if (a[1] === 'list') return JSON.stringify([{ databaseId: 101, headSha: sha }, { databaseId: 102, headSha: sha }]);
      if (a[0] === 'api' && a[1].includes('/actions/runs/')) {
        return JSON.stringify(proof(Number(a[1].split('/').at(-1)), 'sickn33/agentic-awesome-skills', 'pages.yml'));
      }
      throw Error('Unexpected ' + JSON.stringify(a));
    };
    assert.throws(() => reconcile(process.cwd(), '1.2.3', other, { run: twoMatchRun }), /Ambiguous/);
    assert.throws(() => reconcile(process.cwd(), '1.2.3', other, { run: twoMatchRun }, { runId: 101 }), /Ambiguous/);
    assert.equal(writeCalls, 0);

    // Positive: single exact-identity candidate binds read-only as 'running' (never synthetic 'passed')
    const singleMatchRun = (a) => {
      if (a[0] === 'workflow') { writeCalls++; throw Error('must not write'); }
      if (a[1] === 'list') return JSON.stringify([{ databaseId: 501, headSha: sha }]);
      if (a[0] === 'api' && a[1].includes('/actions/runs/501')) {
        return JSON.stringify(proof(Number(a[1].split('/').at(-1)), 'sickn33/agentic-awesome-skills', 'pages.yml'));
      }
      throw Error('Unexpected ' + JSON.stringify(a));
    };
    const journal = require('../../lib/maintenance-state').openStore(other, process.cwd());
    const pending = journal.readBatch('finalize-1.2.3');
    const history = Array.from({length: 100}, (_, index) => 500 - index);
    pending.stages[0].before = history;
    journal.writeBatch('finalize-1.2.3', pending);
    const fullPageRun = args => args[1] === 'list'
      ? JSON.stringify([501, ...history.slice(0, 99)].map(databaseId => ({databaseId, headSha:sha})))
      : singleMatchRun(args);
    const bound = reconcile(process.cwd(), '1.2.3', other, { run: fullPageRun });
    assert.equal(bound.reconciled, true);
    assert.equal(bound.run, 501);
    assert.equal(bound.status, 'running');
    assert.equal(writeCalls, 0);

    // Negative: failed reconciled run is marked 'failed' so finalize refuses automatic rerun
    const failedDir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'aas-finalize-failed-')); fs.chmodSync(failedDir, 0o700);
    try {
      assert.throws(() => finalize(process.cwd(), '1.2.3', failedDir, { run: uncertain }), /transport/);
      const failedMatchRun = (a) => {
        if (a[0] === 'workflow') throw Error('must not write');
        if (a[1] === 'list') return JSON.stringify([{ databaseId: 601, headSha: sha }]);
        if (a.includes('--paginate')) return run(a);
        if (a[0] === 'api' && a[1].includes('/actions/runs/601')) {
          return JSON.stringify(proof(601, 'sickn33/agentic-awesome-skills', 'pages.yml', 'failure'));
        }
        throw Error('Unexpected ' + JSON.stringify(a));
      };
      const failedBound = reconcile(process.cwd(), '1.2.3', failedDir, { run: failedMatchRun });
      assert.equal(failedBound.reconciled, true);
      assert.equal(failedBound.status, 'failed');
      assert.throws(() => finalize(process.cwd(), '1.2.3', failedDir, { run }), /Failed workflow/);
    } finally {
      fs.rmSync(failedDir, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(other, { recursive: true, force: true });
  }
} finally {
  fs.rmSync(directory, { recursive: true, force: true });
}
console.log('Exact-run continuation, idempotence, activity pairing, read-only reconciliation and second legacy pass passed');
