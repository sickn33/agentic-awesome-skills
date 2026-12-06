const assert=require('node:assert/strict');
const test=require('node:test');
const gate=require('../release_cycle_gate.cjs');
const sha='a'.repeat(40), repo='sickn33/agentic-awesome-skills';
const pr={number:1,state:'closed',merged:false,comments:1,base:{ref:'main',repo:{full_name:repo}},head:{sha},closed_at:'2026-10-22T12:00:00Z'};
const comment={id:100,user:{login:'sickn33',type:'User'},body:`${gate.MARKER}${sha} -->\nSuperseded by the reviewed owner consolidation #123.`,created_at:'2026-10-22T11:00:00Z',updated_at:'2026-10-22T11:00:00Z'};
assert.doesNotThrow(()=>gate.resolvedPull(pr,[comment],()=>{}));
assert.strictEqual(gate.resolvedPull({...pr,merge_commit_sha:'f'.repeat(40)},[comment],()=>{}).merge,null,'closed non-merged PRs never publish GitHub merge_commit_sha as a merge');
for(const comments of [[],[{...comment,body:'<!-- nested <!-- prefix -->'+comment.body}],[{...comment,updated_at:'2026-10-22T13:00:00Z'}],[{...comment,user:{login:'contributor'}}],[{...comment,body:'Unbound reason that cannot authorize closure'}],[{...comment,created_at:'2026-10-22T13:00:00Z'}],[{...comment,body:`${gate.MARKER}${'b'.repeat(40)} -->\nWrong head rationale with enough text.`}]]) assert.throws(()=>gate.resolvedPull(pr,comments,()=>{}),/rationale/);
assert.throws(()=>gate.resolvedPull({...pr,state:'open'},[comment],()=>{}),/still open/);
assert.throws(()=>gate.resolvedPull({...pr,merged:true,merge_commit_sha:sha},[],()=>{throw Error('not ancestor');}),/not ancestor/);
const proof={schemaVersion:1,repository:repo,version:'20.0.0',main:sha,prs:[1],pulls:[{number:1,head:sha,merge:null,closedAt:pr.closed_at}],completedAt:'2026-10-22T12:01:00Z'};
let open=false, failed=false, skipped=false;
const deps={ancestor:()=>{},gh:args=>{
 const url=args.at(-1);
 if(url.endsWith('/pulls/1'))return {...pr,state:open?'open':'closed'};
 if(url.includes('/comments'))return [[comment]];
 if(url.includes('/jobs?'))return [{total_count:1,jobs:[{id:1,run_id:1,head_sha:sha,name:'main-validation-and-sync',conclusion:'success',steps:[{name:'Validate protected source diff with ephemeral snapshots',conclusion:skipped?'skipped':'success'}]}]}];
 return [{total_count:2,workflow_runs:['ci.yml','codeql.yml'].map((name,i)=>({id:i+1,run_attempt:1,path:'.github/workflows/'+name,head_sha:sha,head_branch:'main',event:'push',status:'completed',conclusion:failed?'failure':'success'}))}];
}};
assert.doesNotThrow(()=>gate.validateProof(proof,'20.0.0',deps));
for(const invalid of [null,{...proof,completedAt:null},{...proof,prs:[1,1]},{...proof,repository:'other/repo'}])assert.throws(()=>gate.validateProof(invalid,'20.0.0',deps));
assert.throws(()=>gate.validateProof(proof,'20.1.0',deps));
open=true;assert.throws(()=>gate.validateProof(proof,'20.0.0',deps),/still open/);open=false;
failed=true;assert.throws(()=>gate.validateProof(proof,'20.0.0',deps),/failed/);failed=false;
skipped=true;assert.throws(()=>gate.validateProof(proof,'20.0.0',deps),/source validation/);
skipped=false;

test('pending CI, missing run pages and newer failed or skipped workflows stop before PR fan-out',()=>{
 for(const variant of ['pending','truncated','failure','skipped']) {
  let calls=0;
  assert.throws(()=>gate.validateProof(proof,proof.version,{...deps,gh:args=>{
   calls++;
   assert.match(args.at(-1),/runs\?head_sha/);
   const [page]=deps.gh(args);
   if(variant==='pending') page.workflow_runs[0].status='in_progress';
   else if(variant==='truncated') page.total_count++;
   else {
    page.total_count++;
    page.workflow_runs.push({...page.workflow_runs[0],id:99,conclusion:variant});
   }
   return [page];
  },dispositions:()=>assert.fail('CI must be ready first')}),/pending or failed|Truncated/);
  assert.equal(calls,1);
 }
});

test('gate rejects a new run attempt, wrong protected source job, changed target and truncated comments',()=>{
 for(const variant of ['attempt','replaced','wrong-job','target','comments','wrong-base']) {
  let runReads=0;
  assert.throws(()=>gate.validateProof(proof,proof.version,{...deps,gh:args=>{
   const url=args.at(-1);
   const result=deps.gh(args);
   if(url.includes('runs?head_sha') && ++runReads===2) {
    if(variant==='attempt')result[0].workflow_runs[0].run_attempt++;
    if(variant==='replaced')result[0].workflow_runs[0].id=99;
   }
   if(url.includes('/jobs?') && variant==='wrong-job') result[0].jobs[0].head_sha='b'.repeat(40);
   if(url.includes('/comments') && variant==='comments') return [[]];
   if(url.endsWith('/pulls/1') && variant==='wrong-base') result.base={...result.base,ref:'topic'};
   return result;
  },assertTarget:()=>{if(variant==='target')throw Error('target changed');}}),/changed|Truncated|invalid repository\/base/);
 }
});

test('disposition reads are bounded, ordered and verify every closure',async()=>{
 const prs=Array.from({length:15},(_,index)=>index+1);
 let active=0, peak=0, reads=0;
 const gh=async args=>{
  active++;reads++;peak=Math.max(peak,active);
  await new Promise(resolve=>setImmediate(resolve));
  active--;
  const url=args.at(-1);
  if(url.includes('/comments')) return [[comment]];
  return {...pr,number:Number(url.split('/').at(-1))};
 };
 const rows=await gate.readDispositions('/unused',{prs,main:sha},{gh});
 assert.deepEqual(rows.map(row=>row.number),prs);
 assert.equal(reads,30);
 assert.equal(peak,6);
});
const fs=require('node:fs');
const workflow=fs.readFileSync(require.resolve('../release_workflow.js'),'utf8');
assert.ok(workflow.indexOf('cycleGate.prepareProof')<workflow.indexOf('["switch", "-c", releaseBranch]'));
assert.ok(workflow.indexOf("verifyFile(projectRoot, version)")<workflow.indexOf('["tag", tagName]'));
assert.throws(()=>gate.prepareProof('/unused','20.0.0'),/requires --state-dir/);
console.log('Release cycle gate rejects incomplete, reopened, undocumented, stale and failed evidence');
const os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const directory=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'aas-release-cycle-test-'));
try {
 fs.chmodSync(directory,0o700);
 const store=require('../../lib/maintenance-state').openStore(directory,root);
 assert.throws(()=>gate.prepareProof(root,'20.0.0',directory),/has not passed/);
 for(const state of [
  {completedAt:proof.completedAt,attempts:[{stage:'verify',success:false}]},
  {completedAt:proof.completedAt,attempts:[{stage:'align',success:true}]},
  {completedAt:proof.completedAt,repository:repo,scope:'source-maintenance-no-release',attempts:[{stage:'verify',success:true,result:{main:sha}}],prs:[1]},
 ]) {
  store.writeBatch('cycle',state);
  assert.throws(()=>gate.prepareProof(root,'20.0.0',directory),/has not passed|Main changed/);
 }
} finally {fs.rmSync(directory,{recursive:true,force:true});}
