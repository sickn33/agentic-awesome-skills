'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const yaml = require('yaml');
const workflow = yaml.parse(fs.readFileSync('.github/workflows/skillspector-advisory.yml', 'utf8'));
const script = workflow.jobs['evidence-ready'].steps.find(s => s.run).run;
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-evidence-selection-'));
const sha = 'a'.repeat(40);
const run = { id: 10, run_attempt: 1, event: 'pull_request', path: '.github/workflows/ci.yml', head_sha: sha, head_repository: { full_name: 'fork/repo' }, head_branch: 'feature', repository: { full_name: 'owner/repo' } };
const job = { id: 20, name: 'pr-evidence', run_id: 10, run_attempt: 1, head_sha: sha, status: 'completed', conclusion: 'success' };
const check = { ...job, app: { id: 15368 } };
const pr = { number: 1, state: 'open', head: { sha, repo: { full_name: 'fork/repo' }, ref: 'feature' }, base: { repo: { full_name: 'owner/repo' } } };
try {
  fs.writeFileSync(path.join(root, 'gh'), `#!${process.execPath}
const fs = require('fs');
const fixture = JSON.parse(fs.readFileSync(process.env.FIXTURE));
const call = fs.readFileSync(process.env.CALL_COUNT).length;
fs.appendFileSync(process.env.CALL_COUNT, 'x');
const failure = fixture.failures?.[call];
if (failure) {
  process.stderr.write('gh: GitHub API error (HTTP ' + failure + ')');
  process.exit(1);
}
const endpoint = process.argv.find(arg => arg.startsWith('repos/'));
let result;
if (endpoint.includes('/actions/runs?')) result = call > 1 && fixture.newest || fixture.runs;
else if (endpoint.includes('/attempts/')) result = fixture.jobs;
else if (endpoint.includes('/check-runs/')) result = fixture.check;
else if (endpoint.includes('/pulls/')) result = fixture.pr;
else result = fixture.latest;
process.stdout.write(JSON.stringify(result));
`, { mode: 0o755 });
  fs.writeFileSync(path.join(root, 'sleep'), '#!/bin/sh\ncase "$1" in 1|3) exit 0;; *) exit 91;; esac\n', { mode: 0o755 });
  function invoke(patch = {}) {
    const fixture = { runs: [{ workflow_runs: [{ ...run, id: 99, path: '.github/workflows/pr-metadata.yml' }] }, { workflow_runs: [run] }], jobs: [{ jobs: [] }, { jobs: [job] }], check, pr, latest: run, ...patch };
    const file = path.join(root, 'fixture.json'); fs.writeFileSync(file, JSON.stringify(fixture));
    const count = path.join(root, 'call-count'); fs.writeFileSync(count, '');
    const result = spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { ...process.env, PATH: root + path.delimiter + process.env.PATH, FIXTURE: file, CALL_COUNT: count, GITHUB_REPOSITORY: 'owner/repo', PR_HEAD: sha, PR_NUMBER: '1', PR_HEAD_REPO: 'fork/repo', PR_HEAD_BRANCH: 'feature', GITHUB_STEP_SUMMARY: path.join(root, 'summary') } });
    return { ...result, calls: fs.readFileSync(count).length };
  }
  const success = invoke(); assert.equal(success.status, 0, success.stdout + success.stderr);
  const recovered = invoke({ failures: [502, 503] });
  assert.equal(recovered.status, 0, recovered.stdout + recovered.stderr);
  assert.equal(recovered.calls, success.calls + 2);
  const exhausted = invoke({ failures: [502, 503, 504] });
  assert.notEqual(exhausted.status, 0);
  assert.equal(exhausted.calls, 3);
  const forbidden = invoke({ failures: [403] });
  assert.notEqual(forbidden.status, 0);
  assert.equal(forbidden.calls, 1);
  for (const patch of [
    { check: { ...check, app: { id: 1 } } }, { check: { ...check, head_sha: 'b'.repeat(40) } },
    { jobs: [{ jobs: [job, job] }] }, { jobs: [{ jobs: [{ ...job, run_attempt: 2 }] }] },
    { jobs: [{ jobs: [{ ...job, conclusion: 'failure' }] }] }, { jobs: [{ jobs: [{ ...job, status: 'in_progress', conclusion: null }] }] },
    { newest: [{ workflow_runs: [{ ...run, run_attempt: 2 }] }] },
    { latest: { ...run, run_attempt: 2 } }, { pr: { ...pr, state: 'closed' } },
    { pr: { ...pr, head: { ...pr.head, sha: 'b'.repeat(40) } } },
    ...['event', 'path', 'head_sha', 'head_branch'].map(key => ({ runs: [{ workflow_runs: [{ ...run, [key]: 'wrong' }] }] })),
    { runs: [{ workflow_runs: [{ ...run, head_repository: { full_name: 'wrong' } }] }] },
  ]) assert.notEqual(invoke(patch).status, 0, JSON.stringify(patch));
  assert(script.includes('--paginate --slurp'));
  console.log('Executed workflow: metadata-name collision, pagination, fork provenance, failed/pending evidence, reruns and PR drift checked.');
} finally { fs.rmSync(root, { recursive: true, force: true }); }
