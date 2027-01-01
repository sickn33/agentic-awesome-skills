"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { classify, requireComplete } = require("../core_review.cjs");
const { fingerprint } = require("../../../apps/core-remote/reviewed.cjs");

const skill = { id: "example", description: "one", untrustedContentRef: { offset: 1, sha256: "a" }, untrustedFiles: [{ path: "guide.md", sha256: "b" }] };
const fp = fingerprint(skill);
const yes = { example: fp };
const no = { example: { fingerprint: fp, reason: "Privileged owner operations only." } };
function check(item, approved, excluded) {
  return requireComplete(classify([item], approved, excluded));
}
test("a current decision survives unrelated offset changes", () => {
  const moved = { ...skill, untrustedContentRef: { ...skill.untrustedContentRef, offset: 20 } };
  assert.equal(check(moved, yes, {}).enabled, 1);
  assert.equal(check(moved, {}, no).excluded, 1);
});
test("missing, ambiguous or unjustified decisions stop release", () => {
  assert.throws(() => check(skill, {}, {}), /Pending Core reviews .*next individual bundle.*Never approve in bulk.*\n.*unreviewed/);
  assert.throws(() => check(skill, yes, no), /conflicting/);
  for (const reason of ["", null, "TODO review later", "  "]) {
    assert.throws(() => check(skill, {}, { example: { fingerprint: fp, reason } }), /rationale/);
  }
});
test("metadata, instructions and attachment drift reopen either decision", () => {
  for (const change of [{description:"two"}, {untrustedContentRef:{sha256:"c"}}, {untrustedFiles:[]}]) {
    for (const [approved, excluded] of [[yes, {}], [{}, no]]) {
      assert.throws(() => check({...skill, ...change}, approved, excluded), /changed/);
    }
  }
});
