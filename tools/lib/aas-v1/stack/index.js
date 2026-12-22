"use strict";

const { getSkill } = require("../search");
const { validateManifest } = require("./manifest");
const { assertVersionHandshake, buildPlanEnvelope, validatePlanEnvelope } = require("./plan");

// Both callers validate the structure before resolving or inspecting the catalog.
function validateManifestCatalog(catalog, manifest) {
  if (manifest.catalog.package !== catalog.package
    || manifest.catalog.version !== catalog.version
    || manifest.catalog.integrity !== catalog.digest) {
    return { ok: false, code: "AAS_STACK_CATALOG_MISMATCH", category: "integrity" };
  }
  for (const skill of manifest.skills) {
    try {
      getSkill(catalog, skill.id);
    } catch (error) {
      if (error.code !== "AAS_SKILL_NOT_FOUND" && error.code !== "AAS_INPUT_SKILL_ID_INVALID") throw error;
      return { ok: false, code: error.code, category: "invalidInput", details: error.details, nextStep: error.nextStep };
    }
  }
  return { ok: true };
}

module.exports = { assertVersionHandshake, buildPlanEnvelope, validateManifest, validateManifestCatalog, validatePlanEnvelope };
