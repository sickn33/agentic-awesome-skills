const assert = require("assert");
const fs = require("fs");
const path = require("path");

const { buildCatalog } = require("../build-catalog");
const { normalizeToken } = require("../../lib/aas-v1/normalize");
const Ajv2020 = require("ajv/dist/2020");

const repoRoot = path.resolve(__dirname, "..", "..", "..");
const bundlesPath = path.join(repoRoot, "data", "bundles.json");

buildCatalog();

const bundleData = JSON.parse(fs.readFileSync(bundlesPath, "utf8"));
const bundles = bundleData.bundles || {};
const catalog = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "data", "catalog.json"), "utf8"),
);
const canonicalIndex = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "skills_index.json"), "utf8"),
);
const validateIndex = new Ajv2020().compile(require("../../../schemas/skills-index.v1.schema.json"));
assert.ok(validateIndex(canonicalIndex), JSON.stringify(validateIndex.errors));
const legacy = { ...canonicalIndex[0] };
delete legacy.technologies;
delete legacy.former_category;
assert.ok(validateIndex([legacy]));
for (const invalid of [
  { technologies: "blender" }, { technologies: ["blender", "blender"] },
  { technologies: ["bad id"] }, { technologies: ["a".repeat(60)] }, { former_category: "../x" },
]) assert.equal(validateIndex([{ ...legacy, ...invalid }]), false);
const skillsById = new Map(catalog.skills.map((skill) => [skill.id, skill]));
assert.deepStrictEqual(catalog.technologyAliases, require("../../../data/skill-categories.json").technologyAliases);
const technologyTags = new Map(Object.keys(catalog.technologyLabels).map((id) => [`tech-${id}`, id]));

assert.strictEqual(
  skillsById.get("before-you-build").category,
  "product",
  "catalog categories must match the canonical skills index",
);
assert.ok(
  !bundles["security-core"].skills.includes("before-you-build"),
  "explicit product frontmatter should keep product-risk skills out of the security bundle",
);
for (const id of ["risk-metrics-calculation", "tax-register", "culture-retention", "romania-supplier-due-diligence"]) {
  assert.ok(!bundles["security-core"].skills.includes(id), `unrelated business risk in security-core: ${id}`);
}

for (const canonicalSkill of canonicalIndex) {
  const catalogSkill = catalog.skills.find(
    (skill) => skill.path === `${canonicalSkill.path}/SKILL.md`,
  );
  assert.ok(catalogSkill, `catalog must contain ${canonicalSkill.path}`);
  assert.strictEqual(catalogSkill.category, canonicalSkill.category);
  assert.deepStrictEqual(catalogSkill.technologies, canonicalSkill.technologies);
  assert.strictEqual(catalogSkill.former_category, canonicalSkill.former_category);
  for (const id of canonicalSkill.technologies ?? []) assert.ok(catalog.technologyLabels[id]);
  // Author tags such as "tech-stack" have their own meaning. A new
  // technology ID must not silently add an unrelated skill to the filter.
  for (const tag of [...canonicalSkill.tags ?? [], ...catalogSkill.tags]) {
    const technology = technologyTags.get(normalizeToken(tag));
    if (technology) {
      assert.ok(canonicalSkill.technologies?.includes(technology),
        `Technology filter collides with existing tag ${tag} on ${canonicalSkill.id}`);
    }
  }
  assert.strictEqual(catalogSkill.risk, canonicalSkill.risk);
  assert.strictEqual(catalogSkill.source, canonicalSkill.source);
}

for (const bundleId of [
  "core-dev",
  "security-core",
  "k8s-core",
  "data-core",
  "ops-core",
  "automation-core",
  "azure-core",
  "commerce-core",
  "mobile-core",
  "seo-core",
  "docs-core",
]) {
  assert.ok(bundles[bundleId], `expected generated bundles to include ${bundleId}`);
}

assert.ok(
  bundles["automation-core"].skills.includes("workflow-automation"),
  "workflow-automation should be included in automation-core",
);
assert.ok(
  bundles["automation-core"].skills.includes("airtable-automation"),
  "airtable-automation should be included in automation-core",
);
assert.ok(
  bundles["azure-core"].skills.includes("azure-ai-openai-dotnet"),
  "azure-ai-openai-dotnet should be included in azure-core",
);
assert.ok(
  bundles["commerce-core"].skills.includes("stripe-automation") ||
    bundles["commerce-core"].skills.includes("plaid-fintech"),
  "commerce-core should include a representative commerce skill",
);
assert.ok(
  bundles["mobile-core"].skills.includes("expo-api-routes"),
  "expo-api-routes should be included in mobile-core",
);
assert.ok(
  bundles["seo-core"].skills.includes("seo-fundamentals"),
  "seo-fundamentals should be included in seo-core",
);
assert.ok(
  bundles["docs-core"].skills.includes("office-productivity"),
  "office-productivity should be included in docs-core",
);

for (const removed of ["docx-official", "pptx-official"]) {
  assert.ok(!skillsById.has(removed), `${removed} must stay absent after restrictive-license removal`);
  assert.ok(!bundles["docs-core"].skills.includes(removed));
}
