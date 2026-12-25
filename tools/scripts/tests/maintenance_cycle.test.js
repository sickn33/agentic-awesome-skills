const assert=require('node:assert/strict');
const test=require('node:test');
const cycle=require('../maintenance_cycle.cjs');
assert.throws(()=>cycle.parse(['merge','--state-dir','/tmp/state','--admin','yes']),/Unknown/);
assert.throws(()=>cycle.parse(['release','--state-dir','/tmp/state']),/Use start/);
assert.throws(()=>cycle.parse(['merge','--state-dir','/tmp/state','--reviewed-head','short']),/exact/);
assert.match(cycle.nextAction({reason:'new_unapproved_path'}),/continue other PRs/);
assert.throws(()=>cycle.categoryPlan('HEAD',()=>assert.fail('never run with a symbolic ref')),/exact/);
assert.throws(()=>cycle.categoryPlan('a'.repeat(40),()=>'{}'),/Invalid category inventory/);
assert.throws(()=>cycle.categoryPlan('a'.repeat(40),()=>'{"count":0,"new":{},"removed":[]}'),/Invalid/);
const unavailable = {prepared:false,status:'blocked'};
assert.equal(cycle.withCategories(unavailable,()=>assert.fail('blocked before analysis')),unavailable);
const prepared = {prepared:true,headSha:'a'.repeat(40),nextAction:'Review.'};
assert.equal(cycle.withCategories(prepared,()=>{throw Error('Missing blob');}).status,'blocked');
assert.equal(cycle.withCategories(prepared,()=>({count:2,new:{},removed:[]})),prepared);
assert.deepEqual(cycle.withCategories(prepared,()=>({count:2,new:{},removed:['gone']})).categories.removed,['gone']);
const editorial = cycle.withCategories(prepared,()=>({
  count:2,new:{},removed:[],editorialChanges:['data/category-overrides.json'],
}));
assert.match(editorial.nextAction,/--check/);
assert.doesNotMatch(editorial.nextAction,/--write/);
assert.throws(()=>cycle.categoryPlan(prepared.headSha,()=>assert.fail('never run'), 'HEAD'),/exact/);
const sha='a'.repeat(40);
const runs=['ci.yml','codeql.yml'].map((f,i)=>({id:i+1,path:'.github/workflows/'+f,head_sha:sha,head_branch:'main',event:'push',status:'completed',conclusion:'success'}));
assert.equal(cycle.proofForRuns(runs,sha).length,2);
for(const mutation of [{head_sha:'b'.repeat(40)},{event:'pull_request'},{head_branch:'topic'},{status:'in_progress'},{conclusion:'failure'}]) {
 const invalid=[{...runs[0],...mutation},runs[1]];
 assert.throws(()=>cycle.proofForRuns(invalid,sha),/missing, pending or failed/);
}
assert.throws(()=>cycle.proofForRuns([...runs,{...runs[0],id:10,conclusion:'failure'}],sha),/failed/);
const batch=require('../merge_batch.cjs');
const results=batch.prepareBatch('/unused','owner/repo',[1,2],{dryRun:true}, {
 load:(_,__,n)=>({number:n,state:"OPEN",headRefOid:sha}),
 approve:(_,__,pr)=>{if(pr.number===1)throw Error('blocked path'); return {approvedRuns:[]};}
});
assert.equal(results[0].status,'blocked');assert.equal(results[1].prepared,true);
console.log('maintenance cycle fail-closed completion and independent intake passed');

const behind=batch.prepareBatch('/unused','owner/repo',[1,2],{dryRun:true},{
 load:(_,__,n)=>({number:n,state:"OPEN",headRefOid:sha,mergeStateStatus:n===1?'BEHIND':'CLEAN'}),
 approve:(_,__,pr)=>{assert.equal(pr.number,2,'do not approve/wait on stale head');return {approvedRuns:[]};}
});
assert.equal(behind[0].status,'blocked');assert.match(behind[0].reason,/BEHIND/);assert.equal(behind[1].prepared,true);

let analyses=0;
for(const state of ['CLOSED','MERGED',undefined]) {
 const rows=batch.prepareBatch('/unused','owner/repo',[1],{dryRun:true},{load:()=>({number:1,state}),approve:()=>{analyses++;return {approvedRuns:[]};}});
 assert.equal(rows[0].failureCode,'PR_NOT_OPEN');assert.equal(rows[0].status,'blocked');assert.equal(rows[0].prepared,undefined);
}
assert.equal(analyses,0,'closed/unknown PRs must stop before content analysis or workflow approval');

const pull = number=>({number,state:'open',draft:false,body:null,mergeable_state:'unknown',base:{ref:'main',sha},head:{sha}});
test('reads exact inventory in bounded concurrent chunks and retains input order',async()=>{
 const numbers=Array.from({length:15},(_,i)=>15-i);
 let active=0,peak=0;
 const results=await cycle.readSchedulingPulls(numbers,async args=>{
  active++;peak=Math.max(active,peak);
  const number=Number(args.at(-1).split('/').at(-1));
  await new Promise(resolve=>setImmediate(resolve));
  active--;
  return pull(number);
 });
 assert.deepEqual(results.map(pr=>pr.number),numbers);
 assert.equal(peak,6);
});
test('invalid or partial responses stop scheduling and drain the active chunk',async()=>{
 for(const mutation of [{number:99},{state:undefined},{head:{sha:'ab'}},{body:undefined},{draft:undefined},{base:undefined}]) {
  let started=0, ended=0;
  await assert.rejects(cycle.readSchedulingPulls([1,2,3,4,5,6,7],async args=>{
   started++;
   const number=Number(args.at(-1).split('/').at(-1));
   await new Promise(resolve=>setImmediate(resolve));
   ended++;
   return number===1 ? {...pull(number),...mutation} : pull(number);
  }),error=>error.failureCode==='INVALID_RESPONSE');
  assert.equal(started,6);
  assert.equal(ended,6);
 }
});
