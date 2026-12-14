"use strict";

const indexes = new WeakMap();

// Only register fresh, unique bundled records. Shallow freezing an arbitrary
// caller's array would leave mutable IDs and accessor properties unchecked.
function lockSkillIds(skills) {
  for (const skill of skills) {
    Object.defineProperty(skill, "id", { writable: false, configurable: false });
  }
  Object.freeze(skills);
  indexes.set(skills, null);
}

function lookupSkill(skills, id, membershipOnly = false) {
  let index = indexes.get(skills);
  if (!index) {
    // Avoid populating the map for one-off CLI requests. Unregistered arrays
    // always retain their original find/some semantics, including duplicates.
    if (index === null) indexes.set(skills, new Map());
    return membershipOnly
      ? skills.some((entry) => entry.id === id)
      : skills.find((entry) => entry.id === id);
  }
  if (!index.size) {
    for (const skill of skills) index.set(skill.id, skill);
  }
  return membershipOnly ? index.has(id) : index.get(id);
}

module.exports = { lockSkillIds, lookupSkill };
