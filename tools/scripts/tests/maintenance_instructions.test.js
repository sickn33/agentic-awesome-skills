const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const scripts=require('../../../package.json').scripts;
const canonical='skills/antigravity-maintainer-batch-release';
for (const name of ['AGENTS.md', '.github/MAINTENANCE.md', canonical+'/SKILL.md',
  'docs/maintainers/maintenance-contract.md', 'docs/maintainers/maintenance-cycle.md']) {
 const text=fs.readFileSync(path.join(root,name),'utf8');
 assert.match(text,/npm run maintenance:categories -- --write/,name+' must describe category recording');
 assert.match(text,/forks/i,name+' must keep shared files out of forks');
}
const cycle=fs.readFileSync(path.join(root,'docs/maintainers/maintenance-cycle.md'),'utf8');
assert.match(cycle,/npm run --silent maintenance:categories -- --template/);
assert.match(cycle,/npm run maintenance:categories -- --write --decisions/);
assert.match(cycle,/npm run maintenance:categories -- --check/);
for(const name of ['maintenance-cycle.md','review-memory.md','maintenance-contract.md','component-validation.md','release-finalization.md']) {
 assert.equal(fs.readFileSync(path.join(root,canonical,'references',name),'utf8'),fs.readFileSync(path.join(root,'docs/maintainers',name),'utf8'),name+' must match canonical instructions');
}
const files=['AGENTS.md','.github/MAINTENANCE.md',canonical+'/SKILL.md',...fs.readdirSync(path.join(root,canonical,'references')).map(n=>canonical+'/references/'+n),'docs/maintainers/maintainer-sweep.md','docs/maintainers/merge-batch.md'];
for(const file of files) {
 const text=fs.readFileSync(path.join(root,file),'utf8');
 for(const match of text.matchAll(/npm run ([a-z][a-z0-9:-]*)/g))assert.ok(scripts[match[1]],file+': missing command '+match[1]);
}
const sweep=fs.readFileSync(path.join(root,'docs/maintainers/maintainer-sweep.md'),'utf8');
assert.doesNotMatch(sweep,/attestation only on Jev/i);
assert.match(sweep,/Review \*\*every\*\* changed skill tree/);

// A sweep owns repairs even if a contributor was previously asked for edits.
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const entryPoints=['AGENTS.md','.github/MAINTENANCE.md',canonical+'/SKILL.md'];
const guides=['docs/maintainers',canonical+'/references'];
const policies=guides.flatMap(dir=>['maintenance-cycle.md','maintenance-contract.md','contribution-intake.md'].map(n=>dir+'/'+n));
for(const file of [...entryPoints,...policies]) {
 const text=read(file).replace(/\s+/g,' ');
 assert.match(text,/During an authorized maintenance sweep, repair verifiable defects yourself/i,file);
 assert.match(text,/Do not request author edits or wait for replies/i,file);
 assert.match(text,/replacement PR/i,file);
 assert.doesNotMatch(text,/ask the author to (?:fix|fill)|return (?:substantive author-actionable defects|author-owned corrections)|small maintainer repairs remain discretionary/i,file);
}
const intake=guides.map(dir=>read(dir+'/contribution-intake.md'));
const repairSection=text=>text.split('## Authorized maintenance sweeps\n')[1]?.split('\n## ')[0];
assert.ok(repairSection(intake[0]));
assert.equal(repairSection(intake[1]),repairSection(intake[0]));
for(const text of intake) {
 assert.match(text,/In ordinary review, contributors correct submission defects/);
 assert.match(repairSection(text),/preserve authorship, coauthors, licenses and notices/);
 assert.match(repairSection(text),/Do not prepare replacements for drafts/);
 assert.match(repairSection(text),/provide your own evidence/);
 assert.match(repairSection(text),/record the specific blocker and continue independent work/);
 assert.match(text,/Do not manufacture tests, rewrite contributor bodies/);
}
assert.match(read(canonical+'/agents/openai.yaml'),/without requesting or waiting for author edits/);

const releaseGuides=guides.flatMap(dir=>['maintenance-cycle.md','maintenance-contract.md'].map(n=>dir+'/'+n));
for(const file of [...entryPoints,...releaseGuides]) {
 const text=read(file).replace(/\s+/g,' ');
 assert.match(text,/When a release is requested, keep working through the verified tag, public GitHub release and required finalization/i,file);
 assert.match(text,/Pending Core reviews are work to do/i,file);
 assert.match(text,/without ending the turn, then take the next safe action/i,file);
 assert.match(text,/only on user direction or when no authorized step remains/i,file);
}
assert.match(cycle,/merge-only request.*without starting a release/);
assert.match(cycle,/Never bulk-approve/);
assert.match(cycle,/reconcile uncertain writes before any further write/);
assert.match(read(canonical+'/agents/openai.yaml'),/send interim updates without ending the turn/);

for(const file of [...entryPoints,...guides.map(dir=>dir+'/maintenance-cycle.md')]) {
 assert.match(read(file),/Record optional improvements for later without delaying publication/,file);
}
assert.match(cycle,/Never exclude an unreviewed item to clear the queue/);
