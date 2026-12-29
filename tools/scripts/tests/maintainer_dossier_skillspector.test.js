const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const { startSkillSpector, skillSpector } = require("../../lib/skillspector-dossier");

const row = { number: 7, head: "a".repeat(40), mergeBase: "b".repeat(40), headRepository: "fork/repo",
  skills: [{ files: [{ path: "skills/foo/SKILL.md" }] }] };
const scope = { branch: "topic", roots: ["skills/foo"] };
const report = { ...row, pr: 7, skills: [{ root: "skills/foo" }], branch: "topic",
  status: "scanner-nonzero", findings: [{ path: "skills/foo/SKILL.md" }] };
assert.equal(skillSpector(row, report, scope).advisoryOnly, true);
assert.equal(skillSpector(row, report, scope).status, "scanner-nonzero");
for (const patch of [{ pr: 8 }, { head: "stale" }, { mergeBase: "stale" }, { headRepository: "other" },
  { branch: "other" }, { findings: [{ path: "skills/foo/other" }] }, { skills: [{ root: "other" }] }]) {
  const result = skillSpector(row, { ...report, ...patch }, scope);
  assert.deepEqual(result.findings, []);
  assert.equal(result.status, "mismatch");
}
assert.equal(skillSpector(row, report, { ...scope, workflowChanged: true }).status, "mismatch");
assert.equal(skillSpector(row, undefined, scope).status, "unavailable");
assert.equal(skillSpector(row, report, { ...scope, roots: [...scope.roots, "skills/x"] }).status, "partial");
let launched = 0, killed = 0;
const finish = startSkillSpector("sickn33/agentic-awesome-skills", [1, 1, 2, 3, 4, 5], () => {
  launched++;
  return Object.assign(new EventEmitter(), { stdout: new PassThrough(), kill() { killed++; } });
});
assert.equal(launched, 4);
assert.equal(finish().size, 0);
assert.equal(killed, launched);
