'use strict';
const { execFileSync } = require('node:child_process');
const { openStore } = require('../lib/maintenance-state');
const SOURCE = 'sickn33/agentic-awesome-skills', LEGACY = 'sickn33/sickn33.github.io';

function buildStages(version) {
  // Preserves both legacy-redirect-sync passes (second pass verifies live convergence).
  return [
    { repo: SOURCE, workflow: 'pages.yml', ref: `v${version}`, inputs: ['deployment_target=release'] },
    { repo: LEGACY, workflow: 'legacy-redirect-sync.yml', ref: 'main', inputs: ['live_mode=all'] },
    { repo: LEGACY, workflow: 'legacy-redirect-sync.yml', ref: 'main', inputs: ['live_mode=all'] },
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
    const beforeSet = new Set(Array.isArray(record.before) ? record.before : []);
    const listed = json([
      'run', 'list',
      '--repo', record.repo,
      '--workflow', record.workflow,
      '--event', 'workflow_dispatch',
      '--limit', '100',
      '--json', 'databaseId,headSha',
    ]);
    const prelim = (Array.isArray(listed) ? listed : []).filter(
      (r) => !beforeSet.has(r.databaseId) && r.headSha === record.expected,
    );
    const verifiedCandidates = [];
    for (const candidate of prelim) {
      const proof = json(['api', `repos/${record.repo}/actions/runs/${candidate.databaseId}`]);
      if (matchesExactRunIdentity(proof, record, record.expected, record.startedAt)) {
        verifiedCandidates.push({ runId: candidate.databaseId, proof });
      }
    }

    if (verifiedCandidates.length === 0) {
      return {
        reconciled: false,
        status: 'not-found',
        stageIndex,
        repo: record.repo,
        workflow: record.workflow,
        expected: record.expected,
        candidates: [],
      };
    }

    if (verifiedCandidates.length !== 1 || (listed.length >= 100 && !beforeSet.has(listed.at(-1).databaseId))) {
      throw Error('Ambiguous workflow dispatch: cannot establish a unique run from the listing');
    }
    const selected = verifiedCandidates[0];
    if (options.runId != null && Number(options.runId) !== selected.runId) {
      throw Error('Supplied --run-id does not match the unique verified run');
    }

    record.run = selected.runId;
    record.reconciledAt = new Date().toISOString();
    if (selected.proof.status === 'completed' && selected.proof.conclusion !== 'success') {
      record.status = 'failed';
      record.proof = selected.proof;
      store.writeBatch(id, state);
      return {
        reconciled: true,
        stageIndex,
        run: record.run,
        status: 'failed',
        conclusion: selected.proof.conclusion || null,
      };
    }

    // Bind as 'running' so finalize() revalidates live proof before marking passed.
    record.status = 'running';
    store.writeBatch(id, state);
    return {
      reconciled: true,
      stageIndex,
      run: record.run,
      status: 'running',
      liveStatus: selected.proof.status || null,
      conclusion: selected.proof.conclusion || null,
    };
  } finally {
    unlock();
  }
}

function finalize(root, version, directory, dependencies = {}) {
  if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(version || '')) throw Error('Valid existing published version required');
  const run = dependencies.run || defaultGhRun(root);
  const json = (args) => JSON.parse(run(args));
  const release = json(['api', `repos/${SOURCE}/releases/tags/v${version}`]);
  if (release.draft || release.tag_name !== `v${version}`) throw Error('Published release required; finalization never tags or publishes');
  const store = openStore(directory, root), unlock = store.acquireLock('finalize');
  try {
    const id = `finalize-${version}`, state = store.readBatch(id) || { version, startedAt: new Date().toISOString(), stages: [] };
    const save = () => store.writeBatch(id, state);
    state.complete = false; save();
    const previousFinal = state.stages[3];
    if (previousFinal?.status === 'passed') {
      const age = Date.now() - Date.parse(previousFinal.finishedAt);
      if (!Number.isFinite(age) || age < 0 || age > 15 * 60 * 1000) throw Error('Final live proof expired; start a fresh private finalization state for a new complete public audit');
    }
    const stages = buildStages(version);
    for (let index = 0; index < stages.length; index++) {
      const stage = stages[index]; let record = state.stages[index];
      if (record?.status === 'dispatching') throw Error('Uncertain workflow dispatch: reconcile live run identity before resuming; never repeat write');
      if (record?.status === 'failed') throw Error('Failed workflow requires diagnosis; no automatic rerun');
      if (!record) {
        const before = json(['run', 'list', '--repo', stage.repo, '--workflow', stage.workflow, '--event', 'workflow_dispatch', '--limit', '100', '--json', 'databaseId']).map((r) => r.databaseId);
        const branch = stage.ref.startsWith('v') ? `tags/${stage.ref}` : `heads/${stage.ref}`;
        let target = json(['api', `repos/${stage.repo}/git/ref/${branch}`]).object;
        for (let depth = 0; target.type === 'tag' && depth < 5; depth++) target = json(['api', `repos/${stage.repo}/git/tags/${target.sha}`]).object;
        if (target.type === 'tag' || !/^[a-f0-9]{40}$/.test(target.sha || '')) throw Error('Cannot resolve exact workflow commit');
        const expected = target.sha;
        record = { ...stage, expected, before, status: 'dispatching', startedAt: new Date().toISOString() }; state.stages.push(record); save();
        run(['workflow', 'run', stage.workflow, '--repo', stage.repo, '--ref', stage.ref, ...stage.inputs.flatMap((i) => ['-f', i])]);
        // Dispatch identity is reconciled read-only. Ambiguity is never resolved by guessing.
        const deadline = Date.now() + 60000; let matches = [];
        do { matches = json(['run', 'list', '--repo', stage.repo, '--workflow', stage.workflow, '--event', 'workflow_dispatch', '--limit', '100', '--json', 'databaseId,headSha']).filter((r) => !before.includes(r.databaseId) && r.headSha === expected); if (matches.length) break; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000); } while (Date.now() < deadline);
        if (matches.length !== 1) throw Error('Cannot uniquely bind dispatched run; reconcile before resume');
        record.run = matches[0].databaseId; record.status = 'running'; save();
      }
      // Revalidate successful records too; a rerun or changed conclusion invalidates completion.
      let proof = json(['api', `repos/${stage.repo}/actions/runs/${record.run}`]);
      if (proof.status !== 'completed') { run(['run', 'watch', String(record.run), '--repo', stage.repo, '--exit-status']); proof = json(['api', `repos/${stage.repo}/actions/runs/${record.run}`]); }
      if (!matchesExactRunIdentity(proof, stage, record.expected) || proof.conclusion !== 'success') { record.status = 'failed'; save(); throw Error('Exact dispatched workflow failed or identity changed'); }
      record.status = 'passed'; record.finishedAt ??= new Date().toISOString(); record.lastVerifiedAt = new Date().toISOString(); record.proof = proof; save();
    }
    state.complete = true; state.finishedAt = new Date().toISOString(); save(); return state;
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
      const [version, directory] = args;
      console.log(JSON.stringify(finalize(process.cwd(), version, directory), null, 2));
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
