#!/usr/bin/env node
"use strict";
// Scheduling and measurement only. merge_batch remains the sole merge authority.
const fs = require('node:fs');
const path = require('node:path');
const {execFile,execFileSync} = require('node:child_process');
const {promisify} = require('node:util');
const batch = require('./merge_batch.cjs');
const {openStore} = require('../lib/maintenance-state');
const {failure,describeFailure,readWithRetry} = require('../lib/maintenance-failures');
const {bodyDigest} = require('../lib/contribution-admission');
const ROOT = path.resolve(__dirname, '../..');
const REPO = 'sickn33/agentic-awesome-skills';
const READ_CONCURRENCY = 6;
const execFileAsync = promisify(execFile);
async function readGitHub(root, args) {
  const {stdout} = await execFileAsync('gh', args, {cwd:root, encoding:'utf8', timeout:120000, maxBuffer:16*1024*1024});
  try {return JSON.parse(stdout);}
  catch {throw failure('INVALID_RESPONSE', 'GitHub returned invalid JSON');}
}
async function mapBounded(items, read) {
  const results = [];
  for (let index = 0; index < items.length; index += READ_CONCURRENCY) {
    const chunk = await Promise.allSettled(items.slice(index, index + READ_CONCURRENCY).map(async item => read(item)));
    for (const result of chunk) {
      if (result.status === 'rejected') throw result.reason;
      results.push(result.value);
    }
  }
  return results;
}
async function readSchedulingPulls(numbers, read) {
  return mapBounded(numbers, async number => {
    const pr = await read(['api', `repos/${REPO}/pulls/${number}`]);
    if (pr?.number !== number || !['open','closed'].includes(pr.state) ||
        typeof pr.draft !== 'boolean' || !(pr.body === null || typeof pr.body === 'string') ||
        typeof pr.mergeable_state !== 'string' || typeof pr.base?.ref !== 'string' ||
        ![pr.base?.sha,pr.head?.sha].every(oid => /^[a-f0-9]{40}$/.test(oid || ''))) {
      throw failure('INVALID_RESPONSE', `Incomplete GitHub scheduling response for PR #${number}`);
    }
    return pr;
  });
}
function moduleRun(command, args) { return execFileSync(command, args, {cwd:ROOT, encoding:'utf8', timeout:120000, maxBuffer:16*1024*1024}).trim(); }
function parse(argv) {
  const command=argv.shift(), options={command, reviewedHeads:[]};
  if(!['start','intake','merge','align','verify','status','hosts','close','close-consolidated','next','run'].includes(command)) throw Error('Use start, intake, merge, align, verify, status, hosts, close, close-consolidated, next or run');
  if(command==='close-consolidated') {
    for(let i=0;i<argv.length;i++) {
      const flag=argv[i];
      if(!['--state-dir','--batch-pr','--dry-run'].includes(flag) || Object.hasOwn(options,flag.slice(2))) throw Error('Unknown or duplicate option: '+flag);
      if(flag==='--dry-run') options['dry-run']=true;
      else {
        const value=argv[++i];
        if(!value || value.startsWith('--')) throw Error('Missing value for '+flag);
        options[flag.slice(2)]=value;
      }
    }
    if(!options['state-dir']) throw Error('A private external --state-dir is required');
    const number=options['batch-pr'];
    if(!/^[1-9][0-9]*$/.test(number || '') || !Number.isSafeInteger(Number(number))) throw Error('--batch-pr requires one positive PR number');
    options['batch-pr']=Number(number);
    return options;
  }
  for(let i=0;i<argv.length;i+=2) {
    if(command==='verify' && argv[i]==='--wait-seconds') {
      const value=argv[i+1];
      if(options.waitSeconds!==undefined || !/^(0|[1-9][0-9]*)$/.test(value) || Number(value)>3600) throw Error('Invalid --wait-seconds');
      options.waitSeconds=Number(value);
      continue;
    }
    if(!['--state-dir','--prs','--reviewed-head','--reviewer','--review-evidence','--version','--config','--expected-head','--reason','--max-steps','--seconds','--allow-align'].includes(argv[i]) || !argv[i+1] || argv[i+1].startsWith('--')) throw Error('Unknown or incomplete option: '+argv[i]);
    if(argv[i]==='--reviewed-head') options.reviewedHeads.push(batch.assertFullSha(argv[i+1], 'Reviewed head'));
    else options[argv[i].slice(2)]=argv[i+1];
  }
  if(!options['state-dir']) throw Error('A private external --state-dir is required');
  for(const [key, fallback, maximum] of [['max-steps','40',200],['seconds','300',3600]]) {
    options[key] ??= fallback;
    if(!/^[1-9][0-9]*$/.test(options[key]) || Number(options[key])>maximum) throw Error('Invalid '+key);
  }
  if(options['allow-align'] && !['true','false'].includes(options['allow-align'])) throw Error('allow-align must be true or false');
  return options;
}
function nextAction(result) {
  if(result.nextAction && result.failureCode!=='UNKNOWN_STOP') return result.nextAction;
  if(result.merged) return 'Verify protected-main ancestry and exact-main CI.';
  if(result.status==='pending') return 'Continue independent work while required checks run, then refresh merge admission.';
  if(result.prepared && result.reviewAttested) return 'Proceed to merge with the existing exact-head attestation; required checks and protection are still enforced. Re-review only if content/context changes.';
  if(!result.reason) return 'Review the complete immutable skill tree once; then merge with exact-head attestation.';
  if(/BEHIND|behind|base.*drift/i.test(result.reason)) return 'Use align once with the observed --expected-head, then re-intake; never loop or bypass strict protection.';
  if(/provenance|unapproved_path|approval-safe/.test(result.reason)) return 'Record this blocker once. A reviewed protected-base policy PR or source repair is required; continue other PRs.';
  if(/conflict/i.test(result.reason)) return 'Resolve the source branch conflict and review the resulting diff.';
  return 'Inspect the exact failure once; repair its cause before repeating this stage.';
}
// Use trusted main's vocabulary and interpreter for fetched PR blobs. Never run PR code.
function categoryPlan(head, run = moduleRun, base) {
  batch.assertFullSha(head, 'Category inventory');
  if (base !== undefined) batch.assertFullSha(base, 'Category diff base');
  const report = JSON.parse(run(process.execPath, [
    'tools/scripts/run-python.js', 'tools/scripts/auto_categorize_skills.py', '--head', head,
    ...(base ? ['--base',base] : []),
  ]));
  if (!Number.isSafeInteger(report?.count) || report.count < 1 ||
      !report.new || typeof report.new !== 'object' || Array.isArray(report.new) ||
      !Array.isArray(report.removed)) throw Error('Invalid category inventory');
  return report;
}

function withCategories(result, read) {
  if (!result.prepared || result.status === 'blocked') return result;
  try {
    const categories = read(result.headSha);
    if (!Object.keys(categories.new).length && !categories.removed.length && !categories.editorialChanges?.length) return result;
    const action = categories.editorialChanges?.length
      ? 'Check the proposed editorial changes against the guides and run npm run maintenance:categories -- --check on the reviewed branch.'
      : 'Review placements and run npm run maintenance:categories -- --write in the owner source batch. Keep shared metadata out of forks.';
    return {...result, categories, nextAction: result.nextAction + ' ' + action};
  } catch (error) {
    return {...result, prepared:false, status:'blocked', reason:error.message,
      nextAction:'Inspect the new skill metadata and repeat intake for this exact head.'};
  }
}
function proofForRuns(runs, sha, waiting=false) {
  const workflows=['.github/workflows/ci.yml','.github/workflows/codeql.yml'];
  const latestRuns = workflows.map(workflow=>{
    const candidates=runs.filter(r=>r.head_sha===sha && r.head_branch==='main' && r.event==='push' && r.path===workflow).sort((a,b)=>b.id-a.id);
    return candidates[0];
  });
  // During polling a pending CI must not hide a terminal CodeQL failure.
  const failed=waiting ? latestRuns.findIndex(run=>run?.status==='completed' && run.conclusion!=='success') : -1;
  const index=failed>=0 ? failed : latestRuns.findIndex(run=>run?.status!=='completed' || run.conclusion!=='success');
  if(index>=0) throw failure(latestRuns[index]?.status==='completed'?'CI_FAILED':'CI_WAIT_TIMEOUT',
    workflows[index]+': missing, pending or failed on exact main '+sha);
  return latestRuns;
}

async function waitForRuns(read, sha, seconds=0, {now=()=>performance.now(), sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}) {
  const deadline=now()+seconds*1000;
  for(;;) {
    const runs=read();
    try {return proofForRuns(runs,sha,seconds>0);}
    catch(error) {
      const remaining=deadline-now();
      if(error.failureCode!=='CI_WAIT_TIMEOUT' || remaining<=0) throw error;
      await sleep(Math.min(5000,remaining));
    }
  }
}

function parseConsolidatedHeads(body) {
  const [header, rows, trailers, ...extra] = batch.extractSummaryBlock(body).split('\n\n');
  const count = /^Consolidates ([1-9][0-9]*) reviewed pull request heads on `[a-f0-9]{40}`\.$/.exec(header);
  const provenance = rows?.split('\n') || [];
  const row = /^- \[#([1-9][0-9]*)\]\(https:\/\/github\.com\/sickn33\/agentic-awesome-skills\/pull\/\1\) by @[a-z0-9][a-z0-9-]*(?:\[bot\])?, reviewed head `([a-f0-9]{40})`\. This batch supersedes that head if merged\.$/i;
  if(!count || provenance.length!==Number(count[1]) || extra.length ||
     (trailers && trailers.split('\n').some(line=>!line.startsWith('Co-authored-by: ')))) {
    throw Error('Malformed consolidated PR provenance');
  }
  const entries = new Map();
  for(const line of provenance) {
    const match = row.exec(line);
    const number = Number(match?.[1]);
    if(!match || !Number.isSafeInteger(number) || entries.has(number) || !/^[a-f0-9]{40}$/.test(match[2])) {
      throw Error('Malformed or duplicate consolidated PR provenance entry');
    }
    entries.set(number,match[2]);
  }
  return entries;
}

async function closeConsolidated({number, scope, dryRun, results, gh, protection}) {
  const {MARKER, closureComment, parseComments} = require('./release_cycle_gate.cjs');
  const pull = n => gh(['api',`repos/${REPO}/pulls/${n}`]);
  const targetsMain = pr => pr?.base?.ref==='main' && pr.base.repo?.full_name===REPO;
  const replacement = await pull(number);
  if(replacement?.number!==number || replacement.state!=='closed' || replacement.merged!==true ||
     replacement.draft!==false || !targetsMain(replacement) || !Number.isFinite(Date.parse(replacement.merged_at))) {
    throw Error(`Batch PR #${number} must be merged, ready and target ${REPO}:main`);
  }
  const merge = batch.assertFullSha(replacement.merge_commit_sha,'Consolidated merge SHA');
  const entries = parseConsolidatedHeads(replacement.body);
  if(entries.has(number)) throw Error('Consolidated PR provenance lists the batch PR itself');
  protection();
  const ancestry = await gh(['api',`repos/${REPO}/compare/${merge}...main?per_page=1`]);
  if(!['ahead','identical'].includes(ancestry?.status) || ancestry.merge_base_commit?.sha!==merge ||
     ancestry.base_commit?.sha!==merge) {
    throw Error(`Batch PR #${number} merge is not reachable from protected main`);
  }
  const message = ancestry.base_commit.commit?.message;
  const summaryStart = typeof message==='string' ? message.indexOf('\n\n') : -1;
  if(summaryStart<0 || message.slice(summaryStart+2).trim()!==batch.buildSquashMergeBody(replacement)) {
    throw Error(`Batch PR #${number} provenance differs from its protected squash commit`);
  }
  const targets = [...entries].filter(([n])=>scope.includes(n));
  if(!targets.length) throw Error('No consolidated PRs are in the recorded cycle');
  const owner = 'sickn33';
  if(!dryRun && (await gh(['api','user']))?.login!==owner) throw Error('Only the repository owner may resolve a batch PR without merge');

  async function readOriginal(n, head) {
    const pr = await pull(n);
    if(pr?.number!==n || pr.head?.sha!==head || !targetsMain(pr) || pr.merged!==false ||
       !['open','closed'].includes(pr.state)) {
      throw failure('PR_CHANGED',`PR #${n} head or disposition changed; expected unmerged main PR at ${head}`);
    }
    return pr;
  }

  async function prepareOriginal(n, head) {
    const pr = await readOriginal(n,head);
    const body = `${MARKER}${head} -->\nConsolidated and merged into main via #${number} (exact head ${head}; Co-authored-by attribution preserved).`;
    const comments = parseComments(await gh(['api','--paginate','--slurp',`repos/${REPO}/issues/${n}/comments?per_page=100`]),pr);
    const proof = closureComment(pr.state==='open' ? {...pr,closed_at:new Date().toISOString()} : pr,
      comments.filter(comment=>comment.body===body && Date.parse(comment.created_at)>=Date.parse(replacement.merged_at)),owner);
    if(pr.state==='closed' && !proof) throw Error(`PR #${n} is closed without exact-head owner attribution for batch #${number} before closure`);
    return {pr,body,proof};
  }

  // Validate the full in-scope set before writing, then refresh each PR as its turn comes up.
  // Keep tiny batches serial. Drain in-flight operations before releasing the cycle lock.
  const width = targets.length<=2 ? 1 : 4;
  async function processTargets(work, output) {
    let stopped;
    const ordered=[];
    let next=0;
    async function worker() {
      while(!stopped && next<targets.length) {
        const index=next++;
        try {ordered[index]=await work(...targets[index],index,()=>Boolean(stopped));}
        catch(error) {
          if(!stopped || error.failureCode==='WRITE_UNCERTAIN') stopped=error;
        }
      }
    }
    await Promise.all(Array.from({length:width},worker));
    output.push(...ordered.filter(Boolean));
    if(stopped) throw stopped;
  }
  const plans=[];
  await processTargets(prepareOriginal,plans);
  await processTargets(async (n,head,index,stopped)=>{
    const {pr,body,proof} = dryRun ? plans[index] : await prepareOriginal(n,head);
    if(stopped()) return;
    if(pr.state==='closed' || dryRun) {
      return {number:n,head,status:pr.state==='closed'?'already-closed':'would-close'};
    }
    let comment = proof;
    if(!comment) {
      comment = await gh(['api','--method','POST',`repos/${REPO}/issues/${n}/comments`,'-f',`body=${body}`]);
      if(!Number.isSafeInteger(comment?.id) || comment.id<=0 || comment.body!==body ||
         comment.user?.login!==owner || comment.user?.type!=='User' ||
         !Number.isFinite(Date.parse(comment.created_at)) || !Number.isFinite(Date.parse(comment.updated_at))) {
        throw failure('WRITE_UNCERTAIN',`Comment for PR #${n} was not confirmed; inspect before resuming`);
      }
    }
    if((await readOriginal(n,head)).state!=='open') throw failure('PR_CHANGED',`PR #${n} closed before the closure write; inspect before resuming`);
    if(stopped()) return;
    const closed = await gh(['api','--method','PATCH',`repos/${REPO}/pulls/${n}`,'-f','state=closed']);
    if(closed?.number!==n || closed.state!=='closed' || closed.merged!==false || closed.head?.sha!==head ||
       !targetsMain(closed) || !closureComment(closed,[comment],owner)) {
      throw failure('WRITE_UNCERTAIN',`Exact-head closure for PR #${n} was not confirmed; inspect before resuming`);
    }
    return {number:n,head,status:'closed',commentId:comment.id};
  },results);
}

async function main(argv, dependencies = {}) {
  const options=parse([...argv]);
  const store=(dependencies.openStore || openStore)(options['state-dir'], ROOT);
  const release=options.command==='status' ? () => {} : store.acquireLock?.('cycle') || (() => {});
  try {return await mainUnlocked([...argv], {...dependencies,openStore:()=>store});}
  finally {release();}
}
async function mainUnlocked(argv, dependencies = {}) {
  const batch = dependencies.batch || require('./merge_batch.cjs');
  const run = dependencies.run || ((...args) => moduleRun(...args));
  const rawGh = dependencies.gh || (args => JSON.parse(run('gh', args)));
  const gh = args => {
    if(args.includes('--method') || args.includes('-X')) {
      try{return rawGh(args);} catch(error) {throw failure('WRITE_UNCERTAIN', 'Write response unavailable; read current PR state before resuming: '+error.message);}
    }
    return readWithRetry(()=>rawGh(args),dependencies);
  };
  const readVersion = dependencies.readVersion || (() => JSON.parse(fs.readFileSync(path.join(ROOT,'package.json'))).version);
  const o=parse(argv), store=(dependencies.openStore || openStore)(o['state-dir'], ROOT);
  let state=store.readBatch('cycle');
  if(o.command==='start') {
    if(state) throw Error('Cycle already exists; use status/resume, never reset its timer');
    const prs=o.prs==='none' ? [] : batch.parsePrList(o.prs);
    if(!prs.length && gh(['api',`repos/${REPO}/pulls?state=open&per_page=1`]).length) throw Error('Empty cycle forbidden while open PRs exist; inventory the authorized batch');
    const startedAt=new Date().toISOString();
    if(batch.readRepositorySlug(ROOT)!==REPO) throw Error('Repository mismatch');
    const baselineMain=batch.ensureTrustedMain(ROOT);
    state={schemaVersion:1,repository:REPO,scope:'source-maintenance-no-release',startedAt,prs,attempts:[],baselineMain,baselineVersion:readVersion()};
    if(require.main===module) state.monitorRefresh=require('../lib/maintenance-evidence').refresh(ROOT);
    store.writeBatch('cycle', state);
  } else if(!state) throw Error('Run start before analysis/review to include their elapsed time');
  if(o.prs && o.command!=='start' && batch.parsePrList(o.prs).some(n=>!state.prs.includes(n))) throw Error('PR outside the recorded cycle');
  if(state.repository!==REPO) throw Error('Repository mismatch');
  if(o.command==='status' || o.command==='start') { console.log(JSON.stringify(state,null,2)); return; }
  const schedulingRead = dependencies.gh || dependencies.run ? gh : async args => {
    for (let attempt = 0; ; attempt++) {
      try {return await readGitHub(ROOT, args);}
      catch(error) {
        if (attempt === 2 || describeFailure(error).failureCode !== 'NETWORK_UNAVAILABLE') throw error;
        await new Promise(resolve => setTimeout(resolve, [1000,3000][attempt]));
      }
    }
  };
  const consolidation = {
    number:o['batch-pr'],scope:state.prs,dryRun:o['dry-run'],results:[],
    gh:async args=>{
      if(!args.includes('--method')) return schedulingRead(args);
      try {return await (dependencies.gh || dependencies.run ? rawGh(args) : readGitHub(ROOT,args));}
      catch(error) {throw failure('WRITE_UNCERTAIN','Write response unavailable for '+args[3]+': '+error.message);}
    },
    protection:()=>batch.assertEffectiveMainProtection(ROOT,REPO),
  };
  if(o.command==='close-consolidated' && o['dry-run']) {
    await closeConsolidated(consolidation);
    const report={batchPr:consolidation.number,results:consolidation.results};
    console.log(JSON.stringify(report,null,2));return report;
  }
  const filesByTuple = new Map();
  function schedulingPull(pr) {
    const base = pr.base?.sha, head = pr.head?.sha;
    if (pr.state !== 'open' || ![base, head].every(oid => /^[a-f0-9]{40}$/.test(oid || ''))) return pr;
    const tuple = base + '...' + head;
    if (!filesByTuple.has(tuple)) {
      try {
        const paths = execFileSync('git', ['diff', '--no-ext-diff', '--no-renames', '--name-only', '-z', tuple, '--'], {
          cwd: ROOT, env: {...process.env, GIT_NO_LAZY_FETCH: '1'}, encoding: 'utf8',
          timeout: 5000, maxBuffer: 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
        });
        filesByTuple.set(tuple, paths.split('\0').filter(Boolean));
      } catch {
        // Fork objects may not yet be local. Intake and all merge gates still run.
        return pr;
      }
    }
    return {...pr, files: filesByTuple.get(tuple)};
  }
  const schedulingPulls = async () => (await readSchedulingPulls(state.prs, schedulingRead)).map(schedulingPull);
  if(o.command==='run') {
    if(o.prs) throw Error('run processes the complete recorded scope; do not narrow it');
    for(const key of ['completedAt','elapsedMs','measurement','limitations']) delete state[key];
    store.writeBatch('cycle',state);
    const report=await require('./maintenance_run.cjs').drive({maxSteps:Number(o['max-steps']),seconds:Number(o.seconds),allowAlign:o['allow-align']==='true',reviewedHeads:o.reviewedHeads}, {
      snapshot:async()=>{
        batch.assertEffectiveMainProtection(ROOT,REPO);
        return {state:store.readBatch('cycle'),pulls:await schedulingPulls(),
          contract:run('git',['rev-parse','HEAD:AGENTS.md','HEAD:.github/MAINTENANCE.md','HEAD:tools','HEAD:package.json','HEAD:package-lock.json','HEAD:skills/antigravity-maintainer-batch-release'])};
      },
      // Scheduling only: merge_batch independently checks these again, including
      // semantic-review requirements, exact PR tuple and strict protection.
      checks:item=>batch.summarizeRequiredCheckRuns(batch.listCheckRuns(ROOT,REPO,item.head),batch.getRequiredCheckAliases({})),
      approvalPending:item=>batch.listActionRequiredRuns(ROOT,REPO,item.head).some(run=>
        run.head_sha===item.head && run.event==='pull_request' && run.conclusion==='action_required'),
      execute:async(action,item,pull)=>{
        const approvalOnly=action==='approval';
        const args=[approvalOnly?'merge':action,'--state-dir',o['state-dir']];
        if(item)args.push('--prs',String(item.pr));
        if(action==='align')args.push('--expected-head',item.head);
        if(['intake','merge','approval'].includes(action)) {
          for(const head of o.reviewedHeads)args.push('--reviewed-head',head);
          if(o.reviewer)args.push('--reviewer',o.reviewer);
          if(o['review-evidence'])args.push('--review-evidence',o['review-evidence']);
        }
        const expectedApproval=approvalOnly ? {
          baseOid:pull.base.sha,headOid:item.head,bodyDigest:bodyDigest(pull.body),draft:pull.draft,
        } : undefined;
        return mainUnlocked(args,{...dependencies,openStore:()=>store,expectedApproval});
      },
    });
    store.writeBatch('run',{checkedAt:new Date().toISOString(),...report});
    process.exitCode=report.status==='complete'?0:1;
    console.log(JSON.stringify(report,null,2));return report;
  }
  if(o.command==='next') {
    batch.assertEffectiveMainProtection(ROOT,REPO);
    const pulls=await schedulingPulls();
    const report=require('./maintenance_schedule.cjs').schedule(state,pulls);
    store.writeBatch('schedule',{checkedAt:new Date().toISOString(),...report});
    console.log(JSON.stringify(report,null,2));return report;
  }
  // A new action invalidates prior completion; history retains the old proof.
  for(const key of ['completedAt','elapsedMs','measurement','limitations']) delete state[key];
  const attempt={stage:dependencies.expectedApproval?'approval':o.command,startedAt:new Date().toISOString()};state.attempts.push(attempt);store.writeBatch('cycle',state);
  try {
    if(o.command==='intake' || o.command==='merge') {
      const results=await batch.runBatch(ROOT,o.prs?batch.parsePrList(o.prs):state.prs,{stateDir:o['state-dir'],prepareOnly:o.command==='intake',dryRun:o.command==='intake',reviewedHeads:o.reviewedHeads,reviewer:o.reviewer,reviewEvidence:o['review-evidence'],approvalOnly:Boolean(dependencies.expectedApproval),expectedApproval:dependencies.expectedApproval});
      attempt.results=results.map(result=>{
        const row={...result,nextAction:nextAction(result)};
        return o.command==='intake' ? withCategories(row, head=>categoryPlan(head,run,run('git',['rev-parse','HEAD']))) : row;
      });
      attempt.success=attempt.results.every(r=>r.status!=='blocked');
      if(!attempt.success) process.exitCode=1;
    } else if(o.command==='align') {
      const prs=batch.parsePrList(o.prs); if(prs.length!==1) throw Error('Align one exact PR deliberately');
      const expected=batch.assertFullSha(o['expected-head'],'Expected head');
      const pr=gh(['api',`repos/${REPO}/pulls/${prs[0]}`]);
      if(pr.state!=='open' || pr.base.ref!=='main' || pr.head.sha!==expected) throw failure('PR_CHANGED','PR identity changed; re-intake');
      // One explicit request; never force push or retry automatically.
      attempt.result=gh(['api','--method','PUT',`repos/${REPO}/pulls/${prs[0]}/update-branch`,'-f',`expected_head_sha=${expected}`]);
      if(!attempt.result || typeof attempt.result.message!=='string' || typeof attempt.result.url!=='string') throw failure('WRITE_UNCERTAIN','Branch-update response is incomplete; read current PR state before resuming');
      attempt.success=true;
    } else if(o.command==='close-consolidated') {
      attempt.result={batchPr:consolidation.number,results:consolidation.results};
      await closeConsolidated(consolidation);
      attempt.success=true;
    } else if(o.command==='close') {
      const prs=batch.parsePrList(o.prs);
      if(prs.length!==1 || !o.reason || o.reason.trim().length<20) throw Error('close requires one PR and a substantive --reason');
      const expected=batch.assertFullSha(o['expected-head'],'Expected head');
      const pr=gh(['api',`repos/${REPO}/pulls/${prs[0]}`]);
      if(pr.state!=='open' || pr.head.sha!==expected || pr.base.ref!=='main') throw Error('PR changed; inspect before closing');
      const user=gh(['api','user']);
      if(user.login!=='sickn33') throw Error('Only the repository owner may resolve a batch PR without merge');
      const body=`${require('./release_cycle_gate.cjs').MARKER}${expected} -->\n${o.reason.trim()}`;
      // Comment first. Never retry uncertain writes automatically.
      const comment=gh(['api','--method','POST',`repos/${REPO}/issues/${pr.number}/comments`,'-f',`body=${body}`]);
      if(!Number.isSafeInteger(comment?.id) || comment.body!==body || comment.user?.login!==user.login || !Number.isFinite(Date.parse(comment.created_at))) throw failure('WRITE_UNCERTAIN','Comment response incomplete; inspect the PR before closing');
      const current=gh(['api',`repos/${REPO}/pulls/${pr.number}`]);
      if(current.state!=='open' || current.head.sha!==expected) throw Error('PR changed after comment; closure stopped');
      attempt.result=gh(['api','--method','PATCH',`repos/${REPO}/pulls/${pr.number}`,'-f','state=closed']);
      attempt.success=attempt.result.state==='closed';
      if(!attempt.success) throw Error('Closure not confirmed');
    } else if(o.command==='hosts') {
      if(!o.version || !o.config) throw Error('hosts requires --version and --config (existing Codex/Atlas config)');
      attempt.result=await require('./release_inspect.cjs').hostProof('codex',path.resolve(o.config),o.version);
      attempt.success=attempt.result.status==='verified';
      if(!attempt.success) throw Error('Host not verified');
    } else if(o.command==='verify') {
      const sha=batch.ensureTrustedMain(ROOT);batch.assertEffectiveMainProtection(ROOT, REPO);
      const version=readVersion();
      if(version!==state.baselineVersion) throw Error('Runtime version changed during no-release maintenance');
      attempt.categories=categoryPlan(sha,run);
      if(Object.keys(attempt.categories.new).length || attempt.categories.removed.length)
        attempt.categoryFollowUp='Record remaining placements with the next owner source batch before release. Run npm run maintenance:categories -- --check before reviewing Core fingerprints.';
      const pulls=state.prs.map(n=>{const pr=gh(['api',`repos/${REPO}/pulls/${n}`]);if(pr.number!==n) throw Error('PR identity mismatch');return pr;});
      const resolvedPulls = pulls.map(pr => {
        return require('./release_cycle_gate.cjs').resolvedPull(pr, pr.merged ? [] : gh(['api','--paginate','--slurp',`repos/${REPO}/issues/${pr.number}/comments?per_page=100`]).flat(), merge => run('git',['merge-base','--is-ancestor',merge,sha]));
      });
      const readRuns=()=>gh(['api','--paginate','--slurp',`repos/${REPO}/actions/runs?head_sha=${sha}&per_page=100`]).flatMap(p=>p.workflow_runs);
      const proofs=await waitForRuns(readRuns,sha,o.waitSeconds,dependencies);
      const raw=proofs.map(r=>({run:r,jobs:gh(['api','--paginate','--slurp',`repos/${REPO}/actions/runs/${r.id}/attempts/${r.run_attempt || 1}/jobs?per_page=100`]).flatMap(p=>p.jobs)}));
      const ci=raw.find(proof=>proof.run.path==='.github/workflows/ci.yml');
      const source=ci.jobs.find(job=>job.name==='main-validation-and-sync');
      if(source?.conclusion!=='success' || !source.steps?.some(step=>step.name==='Validate protected source diff with ephemeral snapshots' && step.conclusion==='success'))
        throw failure('CI_FAILED','Exact main CI did not execute successful protected source validation; a green workflow alone cannot complete maintenance');
      // Re-read after collecting jobs: a rerun can invalidate a previously green run.
      for(const proof of proofs) {
        const current=gh(['api',`repos/${REPO}/actions/runs/${proof.id}`]);
        proofForRuns([current,...proofs.filter(p=>p.id!==proof.id)],sha);
        if(current.id!==proof.id || current.run_attempt!==proof.run_attempt || current.path!==proof.path) throw failure('CI_WAIT_TIMEOUT','Workflow attempt changed during verification; collect fresh evidence');
      }
      const latestProofs=proofForRuns(readRuns(),sha);
      if(latestProofs.some((current,index)=>current.id!==proofs[index].id || current.run_attempt!==proofs[index].run_attempt)) throw failure('CI_WAIT_TIMEOUT','A newer workflow run appeared during verification; collect fresh evidence');
      if(batch.ensureTrustedMain(ROOT)!==sha) throw Error('Main changed during final verification');
      attempt.result={main:sha,pulls:resolvedPulls,workflows:raw};
      attempt.nextAction=require('./maintenance_run.cjs').sourceVerified;
      attempt.success=true;state.completedAt=new Date().toISOString();state.elapsedMs=Date.parse(state.completedAt)-Date.parse(state.startedAt);
      state.measurement='observed-source-maintenance-through-final-verification';
      state.limitations=['Includes review, agent gaps, blocked attempts and branch updates since start.','Not comparable to a release cycle or CI-only timing.','No runtime/catalog publication or native-client restart is performed.'];
    }
  } catch(error) {attempt.success=false;attempt.error=error.message;Object.assign(attempt,describeFailure(error));process.exitCode=1;}
  finally {attempt.completedAt=new Date().toISOString();attempt.elapsedMs=Date.parse(attempt.completedAt)-Date.parse(attempt.startedAt);store.writeBatch('cycle',state);console.log(JSON.stringify({startedAt:state.startedAt,completedAt:state.completedAt,elapsedMs:state.elapsedMs,attempt},null,2));}
  return attempt;
}
module.exports={parse,nextAction,proofForRuns,readGitHub,mapBounded,readSchedulingPulls,categoryPlan,withCategories,main};
if(require.main===module)Promise.resolve().then(()=>{if(process.argv[2]==='start')require('./maintenance_doctor.cjs').doctor(ROOT);return main(process.argv.slice(2));}).catch(e=>{console.error(e.message);process.exitCode=1;});
