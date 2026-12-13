const assert=require('node:assert/strict');
const test=require('node:test');
const {main,parse}=require('../maintenance_cycle.cjs');
const {buildSquashMergeBody}=require('../merge_batch.cjs');
const {MARKER,resolvedPull}=require('../release_cycle_gate.cjs');
const sha='a'.repeat(40),repo='sickn33/agentic-awesome-skills';
let saved={repository:repo,prs:[1],attempts:[]}, writes=[], uncertain=false, changed=false, malformed=false;
const store={readBatch:()=>structuredClone(saved),writeBatch:(_,s)=>{saved=structuredClone(s);}};
const deps={openStore:()=>store,gh:args=>{
 if(args.includes('POST')){writes.push('comment');if(uncertain)throw Error('lost response');return malformed ? {} : {id:1,body:args.at(-1).slice(5),user:{login:'sickn33'},created_at:'2026-10-22T12:00:00Z'};}
 if(args.includes('PATCH')){writes.push('close');return {state:'closed'};}
 if(args.at(-1)==='user')return {login:'sickn33'};
 return {number:1,state:'open',head:{sha:changed&&writes.length?'b'.repeat(40):sha},base:{ref:'main'}};
}};
test('single closure keeps comment-first ordering and stops on uncertain writes',async()=>{
 const log=console.log,exit=process.exitCode;console.log=()=>{};
 try {
  const args=['close','--state-dir','/unused','--prs','1','--expected-head',sha,'--reason','Superseded by a complete reviewed owner consolidation #123.'];
  await main(args,deps);assert.deepEqual(writes,['comment','close']);assert.equal(saved.attempts.at(-1).success,true);
  writes=[];uncertain=true;await main(args,deps);assert.deepEqual(writes,['comment']);assert.equal(saved.attempts.at(-1).failureCode,'WRITE_UNCERTAIN');
  writes=[];uncertain=false;malformed=true;await main(args,deps);assert.deepEqual(writes,['comment']);assert.equal(saved.attempts.at(-1).failureCode,'WRITE_UNCERTAIN');
  writes=[];malformed=false;changed=true;await main(args,deps);assert.deepEqual(writes,['comment']);assert.equal(saved.attempts.at(-1).success,false);
  writes=[];await main(args.map(a=>a==='1'?'2':a),deps).then(()=>assert.fail('scope shrink'),e=>assert.match(e.message,/outside/));assert.deepEqual(writes,[]);
 }finally{console.log=log;process.exitCode=exit;}
});

const batchNumber=50;
const mergeSha='c'.repeat(40);
const base={ref:'main',repo:{full_name:repo}};
const mergedAt='2026-10-22T11:00:00Z';
const commentAt='2026-10-22T12:00:00Z';
const closedAt='2026-10-22T12:01:00Z';
const originalHead=n=>n===1?sha:'b'.repeat(40);
const provenance=n=>`- [#${n}](https://github.com/${repo}/pull/${n}) by @author-${n}, reviewed head \`${originalHead(n)}\`. This batch supersedes that head if merged.`;
const batchBody=(...rows)=>[
 `Consolidates ${rows.length} reviewed pull request heads on \`${'d'.repeat(40)}\`.`,
 '',
 ...rows,
 '',
 'Co-authored-by: Example <example@example.com>',
 '',
 '## Summary',
 '',
 'Integration scope.',
].join('\n');
const rationale=(n,batch=batchNumber)=>`${MARKER}${originalHead(n)} -->\nConsolidated and merged into main via #${batch} (exact head ${originalHead(n)}; Co-authored-by attribution preserved).`;
const commentFixture=(body,id=1)=>({id,body,user:{login:'sickn33',type:'User'},created_at:commentAt,updated_at:commentAt});

function fixture(ids=[1,2,3], scope=[1,2,4]) {
 const replacement={
  number:batchNumber,state:'closed',merged:true,draft:false,base,merged_at:mergedAt,
  merge_commit_sha:mergeSha,body:batchBody(...ids.map(provenance)),
 };
 const ancestry={
  status:'ahead',merge_base_commit:{sha:mergeSha},
  base_commit:{sha:mergeSha,commit:{message:`Integrate (#${batchNumber})\n\n${buildSquashMergeBody(replacement)}\n`}},
 };
 const pulls=new Map(ids.map(n=>[n,{number:n,state:'open',merged:false,base,head:{sha:originalHead(n)}}]));
 const comments=new Map(ids.map(n=>[n,[]]));
 const writes=[];
 let state={repository:repo,prs:scope,attempts:[],completedAt:closedAt};
 const opts={owner:'sickn33'};
 const openStore=()=>({
  readBatch:()=>structuredClone(state),
  writeBatch:(_,s)=>{state=structuredClone(s);},
 });
 const gh=args=>{
  if(args.at(-1)==='user') return {login:opts.owner};
  const endpoint=args.find(value=>value.startsWith('repos/'));
  if(endpoint.includes('/compare/')) {
   assert.equal(endpoint,`repos/${repo}/compare/${mergeSha}...main?per_page=1`);
   return ancestry;
  }
  const n=Number(/\/(?:pulls|issues)\/(\d+)/.exec(endpoint)?.[1]);
  if(args.includes('POST')) {
   writes.push(['comment',n]);
   const comment=commentFixture(args.at(-1).slice(5),writes.length);
   comments.get(n).push(comment);
   return opts.afterComment ? opts.afterComment(n,comment) : comment;
  }
  if(args.includes('PATCH')) {
   writes.push(['close',n]);
   const pr=pulls.get(n);
   Object.assign(pr,{state:'closed',closed_at:closedAt});
   return opts.afterClose ? opts.afterClose(n,pr) : pr;
  }
  if(endpoint.includes('/comments')) return [comments.get(n)];
  if(n===batchNumber) return replacement;
  const pr=pulls.get(n);
  return {...pr,comments:comments.get(n).length};
 };
 async function run(...flags) {
  const log=console.log,exit=process.exitCode;
  console.log=()=>{};
  try {
   return await main(['close-consolidated','--state-dir','/unused','--batch-pr',String(batchNumber),...flags],{
    openStore,gh:opts.request ? args=>opts.request(args,gh) : gh,batch:{assertEffectiveMainProtection:()=>{
     if(opts.protectionError) throw Error(opts.protectionError);
    }},
   });
  } finally {console.log=log;process.exitCode=exit;}
 }
 return {replacement,ancestry,pulls,comments,writes,opts,run,state:()=>state};
}

test('close-consolidated accepts only its explicit options and one full PR number',()=>{
 const args=['close-consolidated','--state-dir','/unused','--batch-pr','50'];
 assert.equal(parse([...args,'--dry-run'])['dry-run'],true);
 for(const invalid of ['0','50,51','50x','9007199254740992']) {
  assert.throws(()=>parse([...args.slice(0,-1),invalid]),/positive PR number/);
 }
 assert.throws(()=>parse([...args,'--prs','1']),/Unknown/);
 assert.throws(()=>parse([...args,'--batch-pr','51']),/duplicate/);
});

test('dry-run reports only in-scope originals and preserves the journal',async()=>{
 const f=fixture();
 const before=f.state();
 const report=await f.run('--dry-run');
 assert.deepEqual(report.results.map(({number,status})=>[number,status]),[[1,'would-close'],[2,'would-close']]);
 assert.equal(f.state(),before);
 assert.deepEqual(f.writes,[]);
});

test('closes multiple originals comment-first with evidence accepted by the release gate',async()=>{
 const f=fixture();
 const attempt=await f.run();
 assert.equal(attempt.success,true,attempt.error);
 assert.deepEqual(f.writes,[['comment',1],['close',1],['comment',2],['close',2]]);
 assert.deepEqual(attempt.result.results.map(result=>result.status),['closed','closed']);
 for(const n of [1,2]) {
  assert.equal(f.comments.get(n)[0].body,rationale(n));
  assert.equal(resolvedPull(f.pulls.get(n),f.comments.get(n),()=>assert.fail('expected a closure')).head,originalHead(n));
 }
 assert.equal(f.pulls.get(3).state,'open');
 assert.equal(f.state().completedAt,undefined);
});

for(const [description,mutation] of [
 ['open batch',{state:'open',merged:false}],
 ['batch closed without merge',{merged:false}],
 ['draft batch',{draft:true}],
 ['wrong batch base',{base:{...base,ref:'topic'}}],
 ['wrong batch repository',{base:{...base,repo:{full_name:'other/repo'}}}],
]) {
 test(`rejects ${description} before any write`,async()=>{
  const f=fixture();
  Object.assign(f.replacement,mutation);
  assert.match((await f.run()).error,/must be merged, ready and target/);
  assert.deepEqual(f.writes,[]);
 });
}

for(const [description,body] of [
 ['empty',null],
 ['malformed SHA',batchBody(provenance(1).replace(sha,'ab'),provenance(2))],
 ['inconsistent count',batchBody(provenance(1)).replace('Consolidates 1','Consolidates 2')],
 ['mismatched link',batchBody(provenance(1).replace('/pull/1','/pull/2'),provenance(2))],
 ['duplicate',batchBody(provenance(1),provenance(1))],
]) {
 test(`rejects ${description} provenance before any write`,async()=>{
  const f=fixture();
  f.replacement.body=body;
  assert.match((await f.run()).error,/provenance/);
  assert.deepEqual(f.writes,[]);
 });
}

test('rejects missing protection, unreachable merge and post-merge provenance edits',async()=>{
 for(const [mutate,expected] of [
  [f=>{f.opts.protectionError='Not strict';},/Not strict/],
  [f=>{f.ancestry.status='diverged';},/not reachable/],
  [f=>{f.replacement.body=batchBody(provenance(1),provenance(2));},/differs from its protected squash commit/],
  [f=>{f.opts.owner='another-user';},/repository owner/],
 ]) {
  const f=fixture();
  mutate(f);
  assert.match((await f.run()).error,expected);
  assert.deepEqual(f.writes,[]);
 }
});

test('rejects head drift on a later original before any writes',async()=>{
 const f=fixture();
 f.pulls.get(2).head={sha};
 assert.equal((await f.run()).failureCode,'PR_CHANGED');
 assert.deepEqual(f.writes,[]);
});

test('rechecks the exact head after commenting and stops before closure on drift',async()=>{
 const f=fixture();
 f.opts.afterComment=(n,comment)=>{
  f.pulls.get(n).head={sha:originalHead(2)};
  return comment;
 };
 assert.equal((await f.run()).failureCode,'PR_CHANGED');
 assert.deepEqual(f.writes,[['comment',1]]);
});

for(const [kind,hook,firstWrites,resumeWrites] of [
 ['comment','afterComment',[['comment',1]],[['close',1],['comment',2],['close',2]]],
 ['closure','afterClose',[['comment',1],['close',1]],[['comment',2],['close',2]]],
]) {
 test(`stops without retry on uncertain ${kind} and resumes from live evidence`,async()=>{
  const f=fixture();
  f.opts[hook]=()=>{throw Error('response lost');};
  assert.equal((await f.run()).failureCode,'WRITE_UNCERTAIN');
  assert.deepEqual(f.writes,firstWrites);
  delete f.opts[hook];
  const attempt=await f.run();
  assert.equal(attempt.success,true,attempt.error);
  assert.deepEqual(f.writes,[...firstWrites,...resumeWrites]);
  assert.equal(f.comments.get(1).length,1);
  assert.equal((await f.run()).result.results.every(result=>result.status==='already-closed'),true);
  assert.deepEqual(f.writes,[...firstWrites,...resumeWrites]);
 });
}

test('treats an incomplete closure response as an uncertain write',async()=>{
 const f=fixture();
 f.opts.afterClose=()=>({state:'closed'});
 assert.equal((await f.run()).failureCode,'WRITE_UNCERTAIN');
 assert.deepEqual(f.writes,[['comment',1],['close',1]]);
});

test('prior closures require a matching owner comment created and unchanged before closure',async()=>{
 for(const invalid of [
  null,
  commentFixture(rationale(1,51)),
  {...commentFixture(rationale(1)),user:{login:'contributor',type:'User'}},
  {...commentFixture(rationale(1)),updated_at:'2026-10-22T13:00:00Z'},
 ]) {
  const f=fixture();
  Object.assign(f.pulls.get(1),{state:'closed',closed_at:closedAt});
  if(invalid) f.comments.get(1).push(invalid);
  assert.match((await f.run()).error,/closed without exact-head owner attribution/);
  assert.deepEqual(f.writes,[]);
 }
});

test('consolidation bounds requests and journals results in provenance order',async()=>{
 const ids=[3,2,1,4,5,6], f=fixture(ids,ids);
 let active=0, peak=0;
 f.opts.request=async(args,gh)=>{
  peak=Math.max(peak,++active);
  await new Promise(resolve=>setTimeout(resolve,args.some(a=>a.includes('/3'))?5:1));
  active--;
  return gh(args);
 };
 const attempt=await f.run();
 assert.equal(attempt.success,true);
 assert.equal(peak,4);
 assert.deepEqual(f.state().attempts.at(-1).result.results.map(r=>r.number),ids);
 for(const id of ids) assert.deepEqual(f.writes.filter(w=>w[1]===id),[['comment',id],['close',id]]);
});

test('uncertain comment drains outstanding requests without another close or queued write',async()=>{
 const ids=[1,2,3,4,5], f=fixture(ids,ids);
 let active=0;
 f.opts.request=async(args,gh)=>{
  if(args.includes('POST')) {
   active++;
   await new Promise(resolve=>setTimeout(resolve,args[3].includes('/1/')?1:10));
   active--;
  }
  return gh(args);
 };
 f.opts.afterComment=(n,comment)=>{if(n===1) throw Error('lost response');return comment;};
 const attempt=await f.run();
 assert.equal(attempt.failureCode,'WRITE_UNCERTAIN');
 assert.equal(active,0);
 assert.deepEqual(f.writes.map(w=>w[1]).sort(),[1,2,3,4]);
 assert.ok(f.writes.every(w=>w[0]==='comment'));
});
