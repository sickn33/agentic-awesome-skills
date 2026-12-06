'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFile,execFileSync} = require('node:child_process');
const {promisify} = require('node:util');
const execFileAsync = promisify(execFile);
const REPO = 'sickn33/agentic-awesome-skills';
const FILE = 'data/release-cycle.json';
const MARKER = '<!-- aas-cycle-close:';
const SHA = /^[a-f0-9]{40}$/;
function closureComment(pr, comments, owner = 'sickn33') {
  return comments.find(c => c.user?.login === owner && c.user?.type === 'User' &&
    typeof c.body === 'string' && c.body.startsWith(`${MARKER}${pr.head.sha} -->\n`) &&
    c.body.slice(`${MARKER}${pr.head.sha} -->\n`.length).trim().length >= 20 &&
    Date.parse(c.created_at) <= Date.parse(pr.closed_at) &&
    Date.parse(c.updated_at) <= Date.parse(pr.closed_at));
}
function resolvedPull(pr, comments, ancestor) {
  if (pr.base?.ref !== 'main' || pr.base?.repo?.full_name !== REPO || pr.state !== 'closed')
    throw Error(`PR #${pr.number} is still open or has invalid repository/base`);
  if (typeof pr.merged !== 'boolean' || !SHA.test(pr.head?.sha || ''))
    throw Error(`Incomplete disposition for PR #${pr.number}`);
  if (pr.merged) {
    if (!SHA.test(pr.merge_commit_sha || '')) throw Error('Missing merge SHA');
    ancestor(pr.merge_commit_sha);
  } else if (!closureComment(pr, comments)) throw Error(`PR #${pr.number} closed without an owner rationale bound to its head before closure`);
  return {number:pr.number,head:pr.head.sha,merge:pr.merged ? pr.merge_commit_sha : null,closedAt:pr.closed_at};
}
function parsePages(pages, key) {
  if (!Array.isArray(pages) || !pages.length ||
      pages.some(p => !Array.isArray(p?.[key]) || !Number.isSafeInteger(p.total_count) || p.total_count < 0))
    throw Error(`Incomplete GitHub ${key} pages`);
  const items = pages.flatMap(p => p[key]);
  if (pages.some(p => p.total_count !== items.length) ||
      items.some(item => !Number.isSafeInteger(item?.id) || item.id <= 0) ||
      new Set(items.map(item => item.id)).size !== items.length)
    throw Error(`Truncated or inconsistent GitHub ${key} pages`);
  return items;
}
function parseComments(pages, pr) {
  if (!Array.isArray(pages) || !pages.length || pages.some(page => !Array.isArray(page)) ||
      !Number.isSafeInteger(pr.comments) || pr.comments < 0)
    throw Error(`Incomplete comment pages for PR #${pr.number}`);
  const comments = pages.flat();
  if (comments.length !== pr.comments || new Set(comments.map(c => c?.id)).size !== comments.length ||
      comments.some(c => !Number.isSafeInteger(c?.id) || c.id <= 0 || typeof c.body !== 'string' ||
        !Number.isFinite(Date.parse(c.created_at)) || !Number.isFinite(Date.parse(c.updated_at))))
    throw Error(`Truncated or inconsistent comment pages for PR #${pr.number}`);
  return comments;
}
const pullArgs = n => ['api',`repos/${REPO}/pulls/${n}`];
const commentArgs = n => ['api','--paginate','--slurp',`repos/${REPO}/issues/${n}/comments?per_page=100`];
function needsComments(pr, number) {
  if (pr?.number !== number) throw Error('PR identity mismatch');
  if (pr.state !== 'closed' || typeof pr.merged !== 'boolean' || !Number.isFinite(Date.parse(pr.closed_at)))
    throw Error(`PR #${number} is still open or has an invalid disposition`);
  return !pr.merged;
}
function readDisposition(n, main, deps) {
  const pr = deps.gh(pullArgs(n));
  const comments = needsComments(pr,n) ? parseComments(deps.gh(commentArgs(n)),pr) : [];
  return resolvedPull(pr,comments,merge=>deps.ancestor(merge,main));
}
async function readDispositions(root, {prs, main}, dependencies = {}) {
  const {mapBounded,readGitHub} = require('./maintenance_cycle.cjs');
  const gh = dependencies.gh || (args => readGitHub(root,args));
  const ancestor = dependencies.ancestor || ((sha, base) =>
    execFileAsync('git',['merge-base','--is-ancestor',sha,base],runOptions(root)));
  return mapBounded(prs, async n => {
    const pr = await gh(pullArgs(n));
    const comments = needsComments(pr,n) ? parseComments(await gh(commentArgs(n)),pr) : [];
    const observed = resolvedPull(pr,comments,()=>{});
    if (observed.merge) await ancestor(observed.merge,main);
    return observed;
  });
}
function validateProof(proof, version, deps) {
  if (proof?.schemaVersion !== 1 || proof.repository !== REPO || proof.version !== version ||
      !/^[a-f0-9]{40}$/.test(proof.main || '') || !Array.isArray(proof.prs) ||
      proof.prs.some(n => !Number.isSafeInteger(n) || n <= 0) || new Set(proof.prs).size !== proof.prs.length ||
      !Number.isFinite(Date.parse(proof.completedAt)) || !Array.isArray(proof.pulls) || proof.pulls.length !== proof.prs.length) throw Error('Missing or invalid completed release cycle');
  deps.ancestor(proof.main);
  const {proofForRuns} = require('./maintenance_cycle.cjs');
  const runArgs = ['api','--paginate','--slurp',`repos/${REPO}/actions/runs?head_sha=${proof.main}&per_page=100`];
  const exactRuns = () => {
    const runs = parsePages(deps.gh(runArgs),'workflow_runs');
    if (runs.some(run=>run.head_sha!==proof.main || [run.path,run.head_branch,run.event,run.status].some(value=>typeof value!=='string')))
      throw Error('Incomplete exact-main workflow runs');
    const checked = proofForRuns(runs,proof.main);
    if (checked.some(r => !Number.isSafeInteger(r.run_attempt) || r.run_attempt <= 0)) throw Error('Missing workflow run attempt');
    return checked;
  };
  const checked = exactRuns();
  const ci = checked.find(r=>r.path === '.github/workflows/ci.yml');
  const jobs = parsePages(deps.gh(['api','--paginate','--slurp',`repos/${REPO}/actions/runs/${ci.id}/attempts/${ci.run_attempt}/jobs?per_page=100`]),'jobs');
  if (jobs.some(job => job.run_id !== ci.id || (job.run_attempt !== undefined && job.run_attempt !== ci.run_attempt) || job.head_sha !== proof.main))
    throw Error('Workflow job run, attempt or head changed during release gate');
  if (!jobs.some(j=>j.name==='main-validation-and-sync' && j.conclusion==='success' && j.steps?.some(s=>s.name==='Validate protected source diff with ephemeral snapshots' && s.conclusion==='success')))
    throw Error('Completed cycle lacks executed protected source validation');
  const observedPulls = deps.dispositions
    ? deps.dispositions({prs:proof.prs,main:proof.main})
    : proof.prs.map(n=>readDisposition(n,proof.main,deps));
  if (!Array.isArray(observedPulls) || observedPulls.length !== proof.prs.length) throw Error('Incomplete PR dispositions');
  const recordedPulls = new Map(proof.pulls.map(p=>[p?.number,p]));
  for (const [index, observed] of observedPulls.entries()) {
    const number = proof.prs[index];
    const recorded = recordedPulls.get(number);
    if (!recorded || observed?.number !== number || recorded.head!==observed.head ||
        (recorded.merge || null)!==observed.merge || recorded.closedAt!==observed.closedAt)
      throw Error('PR changed since cycle verification; verify again');
  }
  const latest = exactRuns();
  if (latest.some((r,i)=>r.id!==checked[i].id || r.run_attempt!==checked[i].run_attempt)) throw Error('Workflow changed during release gate; verify again');
  deps.assertTarget?.();
  return proof;
}
const runOptions = root => ({cwd:root,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024});
function gitAncestor(root, sha, base) {
  execFileSync('git',['merge-base','--is-ancestor',sha,base],runOptions(root));
}
function dependencies(root, target = 'HEAD') {
  const options = runOptions(root);
  const resolveTarget = () => execFileSync('git',['rev-parse','--verify',`${target}^{commit}`],options).trim();
  const targetOid = resolveTarget();
  return {
    gh:args=>JSON.parse(execFileSync('gh',args,options)),
    ancestor:(sha,base=targetOid)=>gitAncestor(root,sha,base),
    assertTarget:()=>{if(resolveTarget()!==targetOid) throw Error('Release proof target changed during verification');},
    // Keep the synchronous publication gate API while the child runs bounded
    // read-only GitHub requests. A failed or partial child result fails closed.
    dispositions:input=>input.prs.length ? JSON.parse(execFileSync(process.execPath,[__filename,'--read-dispositions'],{
      ...options,input:JSON.stringify(input),timeout:300000,
    })) : [],
  };
}
function prepareProof(root, version, directory) {
  if (!directory) throw Error('release:prepare requires --state-dir with a successful maintenance:cycle verify');
  const state=require('../lib/maintenance-state').openStore(directory,root).readBatch('cycle');
  const last=state?.attempts?.at(-1);
  if (!state?.completedAt || last?.stage !== 'verify' || last.success !== true || last.result?.main === undefined ||
      state.repository !== REPO || state.scope !== 'source-maintenance-no-release') throw Error('Maintenance cycle verification has not passed');
  const proof={schemaVersion:1,repository:REPO,version,main:last.result.main,prs:state.prs,pulls:last.result.pulls,completedAt:state.completedAt};
  const deps=dependencies(root);
  const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
  if (proof.main !== head) throw Error('Main changed since cycle verification; verify again before prepare');
  return validateProof(proof,version,deps);
}
function verifyFile(root, version, ref) {
  let proof;
  if(ref) proof=JSON.parse(execFileSync('git',['show',`${ref}:${FILE}`],{cwd:root,encoding:'utf8'}));
  else proof=JSON.parse(fs.readFileSync(path.join(root,FILE),'utf8'));
  return validateProof(proof,version,dependencies(root,ref || 'HEAD'));
}
module.exports={dependencies,FILE,MARKER,closureComment,parseComments,resolvedPull,readDispositions,validateProof,prepareProof,verifyFile};
if(require.main===module) {
  (async()=>{
    if(process.argv[2]==='--read-dispositions') {
      const input=JSON.parse(fs.readFileSync(0,'utf8'));
      console.log(JSON.stringify(await readDispositions(process.cwd(),input)));
    } else verifyFile(process.cwd(),process.argv[2],process.argv[3]);
  })().catch(e=>{console.error(e.message);process.exitCode=1;});
}
