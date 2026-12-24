'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { openStore } = require('../lib/maintenance-state');
const { failure, describeFailure } = require('../lib/maintenance-failures');
const { syncReleaseAbout } = require('./release_about.cjs');
const SOURCE = 'sickn33/agentic-awesome-skills', LEGACY = 'sickn33/sickn33.github.io';

function buildStages(version) {
  // Preserves both legacy-redirect-sync passes (second pass verifies live convergence).
  return [
    { repo: SOURCE, workflow: 'pages.yml', ref: `v${version}`, inputs: ['deployment_target=release'] },
    { repo: LEGACY, workflow: 'legacy-redirect-sync.yml', ref: 'main', inputs: ['live_mode=all'] },
    { repo: LEGACY, workflow: 'legacy-redirect-sync.yml', ref: 'main', inputs: ['live_mode=auto'] },
    { repo: SOURCE, workflow: 'release-final-verification.yml', ref: 'main', inputs: [`version=${version}`] },
  ];
}

function matchesExactRunIdentity(proof, stage, expectedSha, startedAt = null) {
  if (!proof || typeof proof !== 'object') return false;
  if (proof.head_sha !== expectedSha) return false;
  if (proof.repository?.full_name !== stage.repo) return false;
  if (proof.path?.split('@')[0] !== `.github/workflows/${stage.workflow}`) return false;
  if (proof.event !== 'workflow_dispatch') return false;
  if (startedAt !== null) {
    const createdMs = Date.parse(proof.created_at);
    const startedMs = Date.parse(startedAt);
    if (!Number.isFinite(createdMs) || !Number.isFinite(startedMs) || createdMs < Math.floor(startedMs / 1000) * 1000) {
      return false;
    }
  }
  return true;
}

function validateStageRecords(stages, records) {
  if (records.length > stages.length) throw failure('INVALID_RESPONSE', 'Unexpected finalization stages');
  const boundRuns = new Set();
  for (let index = 0; index < records.length; index++) {
    const stage = stages[index], record = records[index];
    if (!record) throw failure('INVALID_RESPONSE', 'Missing finalization stage');
    const key = `${record.repo}:${record.run}`;
    if (record.repo !== stage.repo || record.workflow !== stage.workflow || record.ref !== stage.ref
        || !['dispatching', 'running', 'passed', 'failed'].includes(record.status)
        || (record.run && boundRuns.has(key))) {
      throw failure('INVALID_RESPONSE', 'Finalization stage identity changed or a run was reused');
    }
    if (record.run) boundRuns.add(key);
  }
}

function findDispatch(json, record) {
  const before = new Set(record.before);
  const listed = json([
    'run', 'list', '--repo', record.repo, '--workflow', record.workflow,
    '--event', 'workflow_dispatch', '--limit', '100', '--json', 'databaseId,headSha',
  ]);
  if (!Array.isArray(listed)) throw failure('INVALID_RESPONSE', 'Invalid workflow listing');
  const candidates = listed.filter((run) => !before.has(run.databaseId) && run.headSha === record.expected)
    .map((run) => ({
      runId: run.databaseId,
      proof: json(['api', `repos/${record.repo}/actions/runs/${run.databaseId}`]),
    }));
  const verified = candidates.filter(({ runId, proof }) => proof.id === runId
    && matchesExactRunIdentity(proof, record, record.expected, record.startedAt));
  if (verified.length > 1 || (listed.length >= 100 && !before.has(listed.at(-1).databaseId))) {
    throw failure('WRITE_UNCERTAIN', 'Ambiguous workflow dispatch: cannot establish a unique run from the listing');
  }
  return verified[0];
}

function recordFailure(state, record, error) {
  const detail = {
    ...describeFailure(error),
    at: new Date().toISOString(),
    message: error.message,
    repo: record?.repo ?? null,
    workflow: record?.workflow ?? null,
    run: record?.run ?? null,
    runAttempt: record?.runAttempt ?? null,
    observedAttempt: record?.observedAttempt ?? null,
    job: error.job ?? null,
    step: error.step ?? null,
    conclusion: error.conclusion ?? null,
  };
  if (record) record.firstFailure ??= detail;
  state.firstFailure ??= detail;
}

function bindRun(record, selected) {
  record.run = selected.runId;
  // A journalled dispatch starts at attempt one. A rerun needs investigation.
  record.runAttempt = 1;
  record.status = 'running';
}

function assertAttempt(record, proof) {
  record.observedAttempt = proof?.run_attempt ?? null;
  if (!matchesExactRunIdentity(proof, record, record.expected, record.startedAt)
      || proof.id !== record.run || proof.run_attempt !== record.runAttempt) {
    throw failure('CI_FAILED', 'Exact dispatched workflow identity or run attempt changed');
  }
}

function inspectJobs(json, record, proof) {
  const endpoint = `repos/${record.repo}/actions/runs/${record.run}/attempts/${record.runAttempt}/jobs?per_page=100`;
  const jobs = json(['api', '--paginate', '--slurp', endpoint]).flatMap((page) => page.jobs);
  const executed = jobs.filter((job) => job.conclusion !== 'skipped'
    && !(job.conclusion === 'cancelled' && !job.started_at));
  const first = executed.reduce((earliest, job) => {
    return Number.isFinite(Date.parse(job.started_at))
      && (!earliest || Date.parse(job.started_at) < Date.parse(earliest.started_at)) ? job : earliest;
  }, null);
  const stops = executed.map((job) => Date.parse(job.completed_at));
  record.firstExecutedJobAt = first?.started_at ?? null;
  record.completedAt = stops.length && stops.every(Number.isFinite) ? new Date(Math.max(...stops)).toISOString() : null;
  record.proof = proof;
  if (proof.conclusion !== 'success') {
    const unsuccessful = executed.filter((job) => job.conclusion === 'failure' || job.conclusion === 'timed_out')
      .sort((a, b) => Date.parse(a.completed_at) - Date.parse(b.completed_at))[0];
    const step = unsuccessful?.steps?.find((item) => item.conclusion === 'failure' || item.conclusion === 'timed_out');
    throw Object.assign(failure('CI_FAILED', 'Exact dispatched workflow failed'), {
      job: unsuccessful?.name,
      step: step?.name,
      conclusion: proof.conclusion,
    });
  }
  if (!first || !record.completedAt || !executed.some((job) => job.conclusion === 'success')
      || jobs.some((job) => (job.run_attempt != null && job.run_attempt !== record.runAttempt)
        || (job.run_id != null && job.run_id !== record.run) || (job.head_sha != null && job.head_sha !== record.expected))
      || executed.some((job) => job.status !== 'completed' || !Number.isFinite(Date.parse(job.started_at))
        || Date.parse(job.started_at) < Date.parse(proof.created_at) || Date.parse(job.completed_at) < Date.parse(job.started_at))) {
    throw failure('CI_FAILED', 'Exact dispatched workflow has missing or skipped execution proof');
  }
  return executed;
}

function verifyLegacySteps(record, jobs, requireNoDrift) {
  const sync = jobs.find((job) => job.name === 'sync' && job.conclusion === 'success');
  const step = (name) => sync?.steps?.find((item) => item.name === name)?.conclusion ?? null;
  const checks = {
    drift: step('Detect managed drift'),
    replace: step('Replace only the managed deployment surface'),
    syncPr: step('Create or update the protected sync PR'),
    live: step('Verify protected files and live redirect surfaces'),
  };
  record.legacyChecks = checks;
  if (checks.live !== 'success') throw failure('CI_FAILED', 'Legacy sync skipped exact live verification');
  // Detect managed drift uses continue-on-error. The repair steps must also
  // have been skipped to establish that the second pass found no drift.
  if (requireNoDrift && (checks.drift !== 'success' || checks.replace !== 'skipped' || checks.syncPr !== 'skipped')) {
    throw failure('CI_FAILED', 'Second legacy sync did not establish no drift');
  }
}

function assertFreshProof(timestamp) {
  const age = Date.now() - Date.parse(timestamp);
  if (!Number.isFinite(age) || age < 0 || age > 15 * 60 * 1000) {
    throw failure('CI_WAIT_TIMEOUT', 'Final live proof expired; start a fresh private finalization state for a new complete public audit');
  }
}

function defaultGhRun(root) {
  return (args) => execFileSync('gh', args, { cwd: root, encoding: 'utf8', timeout: 3600000, maxBuffer: 16 * 1024 ** 2 }).trim();
}

function reconcile(root, version, directory, dependencies = {}, options = {}) {
  if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(version || '')) throw Error('Valid existing published version required');
  const run = dependencies.run || defaultGhRun(root);
  const readOnlyRun = (args) => {
    if (args[0] === 'workflow' && args[1] === 'run') {
      throw Error('Reconciliation is strictly read-only and must never dispatch workflows');
    }
    return run(args);
  };
  const json = (args) => JSON.parse(readOnlyRun(args));
  const store = openStore(directory, root), unlock = store.acquireLock('finalize');
  try {
    const id = `finalize-${version}`;
    const state = store.readBatch(id);
    if (!state || !Array.isArray(state.stages)) throw Error(`No finalization state found for ${version}`);
    const stageIndex = state.stages.findIndex((record) => record?.status === 'dispatching');
    if (stageIndex === -1) {
      return { reconciled: false, status: 'none-dispatching', stageIndex: null, version };
    }
    const record = state.stages[stageIndex];
    const previous = state.stages[stageIndex - 1];
    try {
      validateStageRecords(buildStages(version), state.stages);
      if (stageIndex && previous?.status !== 'passed') throw failure('INVALID_RESPONSE', 'Prior finalization stage did not pass');
      const selected = findDispatch(json, record);
      if (!selected) {
        return { reconciled: false, status: 'not-found', stageIndex, repo: record.repo,
          workflow: record.workflow, expected: record.expected, candidates: [] };
      }
      if (options.runId != null && Number(options.runId) !== selected.runId) {
        throw failure('WRITE_UNCERTAIN', 'Supplied --run-id does not match the unique verified run');
      }

      bindRun(record, selected);
      assertAttempt(record, selected.proof);
      record.reconciledAt = new Date().toISOString();
      if (selected.proof.status === 'completed' && selected.proof.conclusion !== 'success') {
        record.status = 'failed';
        try { inspectJobs(json, record, selected.proof); }
        catch (error) { recordFailure(state, record, error); }
        store.writeBatch(id, state);
        return { reconciled: true, stageIndex, run: record.run, runAttempt: record.runAttempt,
          status: 'failed', conclusion: selected.proof.conclusion || null };
      }

      // Finalize revalidates live proof before marking the record passed.
      store.writeBatch(id, state);
      return { reconciled: true, stageIndex, run: record.run, runAttempt: record.runAttempt,
        status: 'running', liveStatus: selected.proof.status || null, conclusion: selected.proof.conclusion || null };
    } catch (error) {
      if (record.status === 'running' && error.failureCode === 'CI_FAILED') record.status = 'failed';
      recordFailure(state, record, error);
      store.writeBatch(id, state);
      throw error;
    }
  } finally {
    unlock();
  }
}

function verifyNpmTarget(root, version) {
  const report = execFileSync(process.execPath, [
    path.join(__dirname, 'release_inspect.cjs'), 'verify', '--version', version, '--target', 'npm',
  ], { cwd: root, encoding: 'utf8', timeout: 3600000, maxBuffer: 16 * 1024 ** 2 });
  return JSON.parse(report);
}

function finalize(root, version, directory, dependencies = {}, { target = 'github-site' } = {}) {
  if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(version || '')) throw Error('Valid existing published version required');
  if (!['github-site', 'npm'].includes(target)) throw Error('Unknown publication target');
  const run = dependencies.run || defaultGhRun(root);
  const json = (args) => JSON.parse(run(args));
  const release = json(['api', `repos/${SOURCE}/releases/tags/v${version}`]);
  if (release.draft || !release.published_at || release.tag_name !== `v${version}`) throw Error('Published release required; finalization never tags or publishes');
  const store = openStore(directory, root), unlock = store.acquireLock('finalize');
  try {
    const id = `finalize-${version}`, state = store.readBatch(id) || { version, startedAt: new Date().toISOString(), stages: [] };
    const save = () => store.writeBatch(id, state);
    Object.assign(state, {
      publicationTarget: target,
      complete: false,
      releaseComplete: false,
      publicSurfaceAligned: false,
      fullDistributionComplete: false,
      npm: target === 'npm' ? 'pending' : 'not-requested',
      localMcpHosts: target === 'npm' ? 'pending' : 'not-requested',
    });
    save();
    let record;
    try {
      const stages = buildStages(version);
      validateStageRecords(stages, state.stages);
      record = state.stages[3];
      if (record?.status === 'passed') assertFreshProof(record.completedAt ?? record.finishedAt);
      for (const [index, stage] of stages.entries()) {
        record = state.stages[index];
        if (record?.status === 'dispatching') throw failure('WRITE_UNCERTAIN', 'Uncertain workflow dispatch: reconcile live run identity before resuming; never repeat write');
        if (record?.status === 'failed') throw failure('CI_FAILED', 'Failed workflow requires diagnosis; no automatic rerun');
        if (!record) {
          const before = json(['run', 'list', '--repo', stage.repo, '--workflow', stage.workflow, '--event', 'workflow_dispatch', '--limit', '100', '--json', 'databaseId']).map((r) => r.databaseId);
          const branch = stage.ref.startsWith('v') ? `tags/${stage.ref}` : `heads/${stage.ref}`;
          let target = json(['api', `repos/${stage.repo}/git/ref/${branch}`]).object;
          for (let depth = 0; target.type === 'tag' && depth < 5; depth++) target = json(['api', `repos/${stage.repo}/git/tags/${target.sha}`]).object;
          if (target.type === 'tag' || !/^[a-f0-9]{40}$/.test(target.sha || '')) throw failure('INVALID_RESPONSE', 'Cannot resolve exact workflow commit');
          record = { ...stage, expected: target.sha, before, status: 'dispatching', startedAt: new Date().toISOString() };
          state.stages.push(record);
          save();
          try {
            run(['workflow', 'run', stage.workflow, '--repo', stage.repo, '--ref', stage.ref, ...stage.inputs.flatMap((i) => ['-f', i])]);
          } catch (error) {
            throw failure('WRITE_UNCERTAIN', error.message);
          }
          const deadline = Date.now() + 60000;
          let selected = findDispatch(json, record);
          while (!selected && Date.now() < deadline) {
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
            selected = findDispatch(json, record);
          }
          if (!selected) throw failure('WRITE_UNCERTAIN', 'Cannot uniquely bind dispatched run; reconcile before resume');
          bindRun(record, selected);
          save();
        }
        record.runAttempt ??= record.proof?.run_attempt ?? 1;
        save();
        const read = () => json(['api', `repos/${stage.repo}/actions/runs/${record.run}`]);
        let proof = read();
        assertAttempt(record, proof);
        if (proof.status !== 'completed') {
          run(['run', 'watch', String(record.run), '--repo', stage.repo]);
          proof = read();
          assertAttempt(record, proof);
        }
        if (proof.status !== 'completed') throw failure('CI_WAIT_TIMEOUT', 'Dispatched workflow is still incomplete');
        const jobs = inspectJobs(json, record, proof);
        if (record.repo === LEGACY) verifyLegacySteps(record, jobs, index === 2);
        if (index === stages.length - 1) assertFreshProof(record.completedAt);
        const previous = state.stages[index - 1];
        if (previous && Date.parse(proof.created_at) < Date.parse(previous.completedAt)) {
          throw failure('CI_FAILED', 'Workflow ran before the previous finalization stage completed');
        }
        record.status = 'passed';
        record.finishedAt ??= new Date().toISOString();
        record.lastVerifiedAt = new Date().toISOString();
        save();
      }

      for (record of state.stages) {
        const proof = json(['api', `repos/${record.repo}/actions/runs/${record.run}`]);
        assertAttempt(record, proof);
        if (proof.status !== 'completed' || proof.conclusion !== 'success') {
          throw failure('CI_FAILED', 'Finalization workflow no longer has successful proof');
        }
      }
      assertFreshProof(record.completedAt);
      if (target === 'npm') {
        record = undefined;
        const report = (dependencies.verifyNpmTarget || verifyNpmTarget)(root, version);
        const npm = report.checks.find(check => check.component === 'npm');
        if (report.version !== version || report.sha !== state.stages[0].expected || report.publicationTarget !== target
            || !report.fullDistributionComplete || npm?.status !== 'passed') {
          throw failure('CI_FAILED', 'Explicit npm target lacks successful registry and public verification');
        }
        state.npm = npm.status;
        state.localMcpHosts = report.checks.find(check => check.component === 'local-mcp-hosts')?.status ?? 'not-requested';
        state.fullDistributionComplete = true;
      } else {
        record = undefined;
        state.githubAbout = syncReleaseAbout({
          release, sha: state.stages[0].expected, run,
          pending: state.githubAbout?.status === 'updating',
          save: (step) => { state.githubAbout = step; save(); },
        });
        save();
        assertFreshProof(state.stages[3].completedAt);
      }
      state.complete = true;
      state.releaseComplete = true;
      state.publicSurfaceAligned = true;
      state.finishedAt = new Date().toISOString();
      save();
      return state;
    } catch (error) {
      if (state.npm === 'pending') state.npm = 'blocked';
      if (record && error.failureCode === 'CI_FAILED' && record.status !== 'dispatching') record.status = 'failed';
      recordFailure(state, record, error);
      save();
      throw error;
    }
  } finally { unlock(); }
}

module.exports = { finalize, reconcile, buildStages };
if (require.main === module) {
  const args = process.argv.slice(2);
  try {
    if (args[0] === 'reconcile') {
      const [, version, directory, ...rest] = args;
      let runId = null;
      for (let i = 0; i < rest.length; i += 2) {
        if (rest[i] === '--run-id' && rest[i + 1]) runId = Number(rest[i + 1]);
        else throw Error('Usage: release_finalize.cjs reconcile <version> <directory> [--run-id ID]');
      }
      console.log(JSON.stringify(reconcile(process.cwd(), version, directory, {}, { runId }), null, 2));
    } else {
      const [version, directory, ...rest] = args;
      if (rest.length && (rest.length !== 2 || rest[0] !== '--target' || !rest[1])) {
        throw Error('Usage: release_finalize.cjs <version> <directory> [--target github-site|npm]');
      }
      console.log(JSON.stringify(finalize(process.cwd(), version, directory, {}, { target: rest[1] }), null, 2));
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
