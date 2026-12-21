"use strict";

const { validateInstance } = require("./schema-validator");
const { getSkill } = require("./search");
const { validateManifest } = require("./stack");

function validateSelection(input) {
  const code = "AAS_SELECTION_INPUT_INVALID";
  let issues = [];
  try {
    validateInstance("selection-input.schema.json", input, code, "invalidInput");
  } catch (error) {
    if (error.code !== code || !error.details?.issues?.length) throw error;
    issues = error.details.issues;
  }
  // JSON Schema counts code points, but the manifest bounds UTF-16 units.
  // Include all affected fields in the same sanitized validation response.
  for (const field of ["goals", "languages", "frameworks", "constraints"]) {
    const values = input?.profile?.[field];
    if (!Array.isArray(values) || values.length > 32 || issues.length >= 32) continue;
    const path = "profile." + field + "[]";
    if (values.some(value => typeof value === "string" && value.length > 128) &&
        !issues.some(issue => issue.field === path && issue.keyword === "maxLength")) {
      issues.push({ field: path, keyword: "maxLength", limit: 128 });
    }
  }
  if (issues.length) {
    const error = new Error(code);
    error.code = code;
    error.category = "invalidInput";
    error.details = { issues };
    throw error;
  }
}

function composeStack(catalog, input) {
  validateSelection(input);
  const targets = input.targets || [{ host: "codex", scope: "project" }];
  const selected = input.skillIds.map((id) => getSkill(catalog, id));
  const profile = {
    goals: [...input.profile.goals],
    ...(input.profile.projectType ? { projectType: input.profile.projectType } : {}),
    languages: [...(input.profile.languages || [])],
    frameworks: [...(input.profile.frameworks || [])],
    constraints: [...(input.profile.constraints || [])],
  };
  const manifest = {
    schemaVersion: 2,
    name: input.name || "aas-stack",
    catalog: { package: catalog.package, version: catalog.version, integrity: catalog.digest },
    targets,
    profile,
    skills: input.skillIds.map((id) => ({ id })),
  };
  const validation = validateManifest(manifest);
  if (!validation.ok) {
    const error = new Error(validation.code);
    error.code = validation.code;
    error.category = validation.category;
    error.details = validation.details;
    throw error;
  }
  return {
    ok: true,
    status: "composed",
    catalog: { package: catalog.package, version: catalog.version, digest: catalog.digest },
    selectionSource: "agent",
    selectedSkills: selected.map((skill) => ({
      id: skill.id,
      name: skill.name,
      description: skill.description,
      category: skill.category,
    })),
    manifest,
    manifestDigest: validation.manifestDigest,
  };
}

module.exports = { composeStack };
