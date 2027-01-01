"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { startChecks, chainguard } = require("../../lib/chainguard-dossier");
const { observe, remember } = require("../../lib/review-memory");
const head = "b".repeat(40), base = "a".repeat(40);
const file = "skills/test/SKILL.md";
const row = { number: 42, head, base, skills: [{ tree: head, files: [{ path: file, sha256: "1".repeat(64) }] }],
  codeRabbit: { status:"available", findings:[{ path:file,line:1,excerpt:"private prose" }] },
  skillSpector: { status:"complete", findings:[] } };
const run = { id: 33, app: { id:210473, slug:"chainguard" }, head_sha:head,
  name:"presubmit / ci / skill-review", status:"completed", conclusion:"success", output:{annotations_count:1} };
const item = { path:file, start_line:3, annotation_level:"notice", message:"private prose" };
async function read(runs, annotations = [item]) {
  const checks = startChecks("sickn33/agentic-awesome-skills", (_,args,opts,done) => {
    const value = args[1].includes("/annotations") ? annotations :
      {total_count:runs.length,check_runs:runs};
    queueMicrotask(() => done(null,JSON.stringify(value)));
    return {kill() {}};
  });
  checks.read(head);
  await new Promise(resolve => setImmediate(resolve));
  return chainguard(row, checks.finish());
}
async function test() {
  assert.equal((await read([{...run,head_sha:base}])).status,"absent");
  assert.equal((await read([{...run,app:{id:123,slug:"chainguard"}}])).status,"absent");
  assert.equal((await read([run,{...run,id:45,status:"queued"}])).status,"pending");
  assert.equal((await read([run],[{...item,path:"private"}])).status,"mismatch");
  assert.equal((await read([run],[])).status,"unavailable");
  row.chainguard = await read([run]);
  assert.equal(row.chainguard.findings.length,1);
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"review-memory-"));
  try {
    remember([row],()=>({}),dir);
    assert.deepEqual(fs.readdirSync(dir),[]);
    fs.writeFileSync(path.join(dir,"reviews.enabled"),"",{mode:0o600});
    const rec = observe(row,{});
    assert.equal(JSON.stringify(rec).includes("private prose"),false);
    assert.notEqual(rec.items[0].key,rec.items[1].key);
    const decisions = rec.items.map(i=>({...i,pr:42,head,reason:"quoted_example",verdict:"false_positive"}));
    fs.writeFileSync(path.join(dir,"review-memory.json"),JSON.stringify({updated:new Date(),decisions}),{mode:0o600});
    remember([row],()=>({}),dir);
    assert.equal(row.reviewMemory.prior.length,2);
    assert.ok(row.reviewMemory.prior.every(d=>d.recheckRequired));
    assert.equal(row.chainguard.findings.length,1);
    row.skills[0].tree = base;
    remember([row],()=>({}),dir);
    assert.deepEqual(row.reviewMemory.prior,[]);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
