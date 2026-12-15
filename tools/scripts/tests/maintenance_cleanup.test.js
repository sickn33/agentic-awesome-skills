"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {inventory} = require("../maintenance_cleanup.cjs");

const input = {
  local: ["main", "topic", "base", "locked", "old"].map(name => ({name, scope: "local"})),
  remote: [{name: "main"}, {name: "topic"}, {name: "stable", protected: true}, {name: "old"}],
  pulls: [{state: "open", draft: true, base: {ref: "base", repo: {full_name: "sickn33/agentic-awesome-skills"}},
    head: {ref: "topic", repo: {full_name: "fork/agentic-awesome-skills"}}}],
  worktrees: [
    "worktree /repo\0HEAD abc\0branch refs/heads/main",
    "worktree /tmp/line\nbreak\0HEAD def\0branch refs/heads/topic",
    "worktree /tmp/locked\0HEAD abc\0branch refs/heads/locked\0locked active",
    "worktree /tmp/review\0HEAD abc\0detached",
  ].join("\0\0") + "\0\0",
};
const result = inventory(input);
assert.deepEqual(result.checkouts.map(w => w.reason), ["primary", "main or open PR", "locked", "review"]);
assert.equal(result.checkouts[1].dir, "/tmp/line\nbreak");
assert.deepEqual(result.branches.map(b => b.reason), [
  "main or open PR", "main or open PR", "main or open PR", "checked out", "review",
  "main or open PR", "main or open PR", "protected", "review",
]);
assert.throws(() => inventory({...input, pulls: [{}]}), /Incomplete/);
assert.throws(() => inventory({...input, remote: []}), /Missing/);
assert.throws(() => inventory({...input, worktrees: ""}), /Missing/);
for (const file of ["AGENTS.md", ".github/MAINTENANCE.md", "docs/maintainers/maintenance-cycle.md",
  "docs/maintainers/maintenance-contract.md", "skills/antigravity-maintainer-batch-release/SKILL.md"]) {
  const text = fs.readFileSync(path.resolve(__dirname, "../../..", file), "utf8");
  assert.match(text, /npm run maintenance:cleanup -- --verify-origin/, file);
}

const {verifiedHeads, reconcile} = require("../maintenance_cleanup.cjs");
const repo = input.pulls[0].base.repo;
const head = "a".repeat(40);
const rows = [{number: 12, head}];
const state = {repository: repo.full_name, prs: [12], attempts: [
  {stage: "verify", success: true, result: {pulls: rows}},
]};
const pr = {number: 12, state: "closed", merged: false, base: {repo, ref: "main"},
  head: {repo, sha: head, ref: "snyk-upgrade-example"}};
const branch = {scope: "origin", name: pr.head.ref, sha: head, reason: "review"};
assert.deepEqual(verifiedHeads(state), rows);
for (const bad of [{prs: [12, 13]}, {prs: []}, {repository: "fork/repo"},
  {attempts: []}, {attempts: [{...state.attempts[0], success: false}]}]) {
  assert.throws(() => verifiedHeads({...state, ...bad}), /verified source/);
}
const check = (pull, branches = [branch]) => reconcile(rows, () => pull, branches);
assert.equal(check(pr)[0].reason, "review");
assert.equal(check({...pr, merged: true}).length, 1);
assert.deepEqual(check(pr, []), []);
assert.deepEqual(check(pr, [{...branch, scope: "local"}]), []);
assert.deepEqual(check({...pr, head: {...pr.head, repo: {full_name: "fork/repo"}}}), []);
for (const reason of ["protected", "checked out", "main or open PR"]) {
  assert.equal(check(pr, [{...branch, reason}])[0].reason, reason);
}
assert.equal(check(pr, [{...branch, sha: "b".repeat(40)}])[0].reason, "tip changed");
for (const bad of [{state: "open"}, {number: 13}, {head: {...pr.head, repo: null}},
  {head: {...pr.head, sha: "b".repeat(40)}}, {base: {...pr.base, ref: "other"}}]) {
  assert.throws(() => check({...pr, ...bad}), /changed PR/);
}
