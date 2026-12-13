"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { loadBundledCatalog, syntheticCatalog, getSkill } = require("../../lib/aas-v1");
const { lockSkillIds } = require("../../lib/aas-v1/skill-index");

test("locked bundled lookups preserve identity and discovery errors", () => {
  const catalog = loadBundledCatalog({ lockSkillIds: true });
  const linear = { skills: [...catalog.skills] };
  for (const skill of catalog.skills) assert.equal(getSkill(catalog, skill.id), skill);
  const first = catalog.skills[0];
  assert.throws(() => { first.id = "changed"; }, TypeError);
  assert.throws(() => catalog.skills.reverse(), TypeError);
  for (const id of [null, "INVALID", "nonexistent-test-id", first.id]) {
    const endpoint = (discoveryCatalog) => ({ skills: [], discoveryCatalog });
    const error = (source) => {
      try { getSkill(endpoint(source), id); } catch (err) {
        return { message: err.message, ...err };
      }
      assert.fail("expected lookup error");
    };
    assert.deepEqual(error(catalog), error(linear));
  }
  catalog.skills = [];
  assert.throws(() => getSkill(catalog, first.id), { code: "AAS_SKILL_NOT_FOUND" });
});

test("repeated hits and misses stop scanning locked arrays", () => {
  const skills = [{ id: "one" }];
  let scans = 0;
  skills.find = function (predicate) {
    scans++;
    return Array.prototype.find.call(this, predicate);
  };
  lockSkillIds(skills);
  for (let i = 0; i < 4; i++) {
    assert.equal(getSkill({ skills }, "one"), skills[0]);
    assert.throws(() => getSkill({ skills }, "two"), { code: "AAS_SKILL_NOT_FOUND" });
  }
  assert.equal(scans, 1);
});

test("mutable catalogs retain first-match semantics after edits and replacement", () => {
  const catalog = syntheticCatalog([{ id: "a" }, { id: "b" }]);
  const [a, b] = catalog.skills;
  for (let i = 0; i < 3; i++) assert.equal(getSkill(catalog, "b"), b);
  a.id = "b";
  assert.equal(getSkill(catalog, "b"), a);
  catalog.skills.reverse();
  assert.equal(getSkill(catalog, "b"), b);
  catalog.skills[0] = { id: "c" };
  Object.freeze(catalog.skills);
  a.id = "d";
  assert.equal(getSkill(catalog, "d"), a);
  assert.throws(() => getSkill(catalog, "b"), { code: "AAS_SKILL_NOT_FOUND" });
});
