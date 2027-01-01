"use strict";

const { execFileSync } = require("node:child_process");
const { canonicalJson } = require("../lib/aas-v1/canonical-json");
const path = require("node:path");
const { fingerprint } = require("../../apps/core-remote/reviewed.cjs");
const { loadBundledCatalog } = require("../lib/aas-v1/catalog");
const { readSkillFileBytes } = require("../lib/aas-v1/skill-files");

function readLedger(root, name) {
  const relative = "apps/core-remote/" + name + "-bundles.json";
  const ledger = JSON.parse(readSkillFileBytes(root, relative, 8 * 1024 * 1024));
  if (!ledger || typeof ledger !== "object" || Array.isArray(ledger)) throw Error("Invalid " + relative);
  return ledger;
}

function classify(skills, approved, excluded) {
  const pending = [];
  let enabled = 0, held = 0;
  for (const skill of skills) {
    const id = skill.id;
    const yes = Object.hasOwn(approved, id);
    const no = Object.hasOwn(excluded, id);
    const current = skill.untrustedContentRef ? fingerprint(skill) : null;
    const record = excluded[id];
    let issue;
    if (!current && (yes || no)) issue = "missing content reference";
    else if (yes && no) issue = "conflicting decisions";
    else if (!yes && !no) issue = "unreviewed";
    else if ((yes ? approved[id] : record?.fingerprint) !== current) issue = "changed";
    else if (yes) enabled++;
    else if (typeof record.reason !== "string" || record.reason.trim().length < 12 ||
      /^(pending|todo|tbd|placeholder|unreviewed)\b/i.test(record.reason.trim())) issue = "missing exclusion rationale";
    else held++;
    if (issue) pending.push({ id, fingerprint: current, issue });
  }
  return { enabled, excluded: held, pending };
}

function requireComplete(report) {
  if (report.pending.length) {
    throw Error("Pending Core reviews (" + report.pending.length + "). Release remains gated. For an authorized release, continue with the next individual bundle, record its decision and recheck the candidate. Never approve in bulk.\n" +
      report.pending.map(row => JSON.stringify(row)).join("\n"));
  }
  return report;
}

function assertReviewed(root) {
  const { buildArtifacts, updateArtifacts } = require("./build-aas-v1-offline-catalog.js");
  const { generated, manifest } = buildArtifacts(root);
  // A protected-base validator can run against a newer release checkout.
  const pkg = JSON.parse(readSkillFileBytes(root, "package.json", 1024 * 1024));
  manifest.packageVersion = pkg.version;
  manifest.package = pkg.name;
  generated.set("data/aas-v1/catalog-manifest.v1.json", Buffer.from(canonicalJson(manifest) + "\n"));
  if (updateArtifacts(root, generated, true).length) throw Error("Stale Core catalog. Run npm run chain:generate in the candidate checkout.");
  const { skills } = loadBundledCatalog({ root });
  if (!skills.length) throw Error("Empty Core catalog");
  const paths = new Set(skills.map(skill => skill.untrustedContentPath));
  const sources = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "skills"],
    { cwd: root, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 }).split("\0").filter(file => file.endsWith("/SKILL.md"));
  if (sources.length !== skills.length || sources.some(file => !paths.has(file))) {
    throw Error("Core catalog does not cover the current skill tree. Run npm run chain:generate.");
  }
  return requireComplete(classify(skills, readLedger(root, "reviewed"), readLedger(root, "excluded")));
}

if (require.main === module) {
  try {
    const report = assertReviewed(path.resolve(__dirname, "../.."));
    console.log("Core review complete", JSON.stringify(report));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { assertReviewed, classify, readLedger, requireComplete };
