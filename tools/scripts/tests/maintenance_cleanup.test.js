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
  assert.match(text, /npm run maintenance:cleanup/, file);
}
