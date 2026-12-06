"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { draftReleaseChangelog, validateReleaseChangelog, extractTopChangelogEntry } = require("../release_changelog.cjs");
const { validateCredits, collectVerifiedCredits } = require("../release_credits.cjs");

function makeMockRun(overrides = {}) {
  return (cmd, args) => {
    if (cmd === "git" && args[0] === "describe") return overrides.baseTag || "v21.9.0";
    if (cmd === "git" && args[0] === "log") {
      return overrides.log || [
        "feat: add alpha-skill (#3001)",
        "fix: refine beta-skill (#3002)",
        "chore: owner tweak (#3003)",
        "chore: bot bump (#3004)",
      ].join("\n");
    }
    if (cmd === "git" && args[0] === "diff") {
      return overrides.diff || [
        "A\tskills/alpha-skill/SKILL.md",
        "M\tskills/beta-skill/SKILL.md",
        "D\tskills/retired-skill/SKILL.md",
        "D\tskills/retired-skill/references/guide.md",
        "M\ttools/scripts/maintenance_measure.cjs",
      ].join("\n");
    }
    if (cmd === "gh" && args[0] === "api") {
      const id = args[1].split("/").at(-1);
      if (overrides.pulls && overrides.pulls[id]) return JSON.stringify(overrides.pulls[id]);
      const defaults = {
        "3001": { merged_at: "2026-12-01T10:00:00Z", user: { login: "alice-dev" }, title: "Add alpha-skill" },
        "3002": { merged_at: "2026-12-02T10:00:00Z", user: { login: "bob-dev" }, title: "Refine beta-skill" },
        "3003": { merged_at: "2026-12-03T10:00:00Z", user: { login: "sickn33" }, title: "Owner tweak" },
        "3004": { merged_at: "2026-12-04T10:00:00Z", user: { login: "dependabot[bot]" }, title: "Bot bump" },
      };
      return JSON.stringify(defaults[id]);
    }
    throw new Error(`Unexpected command: ${cmd} ${args.join(" ")}`);
  };
}

// Positive: draft includes verified credits, skips owner/bots, passes validateReleaseChangelog & validateCredits
const run = makeMockRun();
const draft = draftReleaseChangelog("/fixture", { version: "21.10.0", date: "2026-12-05", title: "Winter polish" }, { run });
assert.equal(draft.draft, true);
assert.equal(draft.needsHumanEdit, true);
assert.deepEqual(draft.addedSkills, ["alpha-skill"]);
assert.deepEqual(draft.modifiedSkills, ["beta-skill"]);
assert.deepEqual(draft.removedSkills, ["retired-skill"]);
assert.match(draft.markdown, /removes 1 catalog skill/);
assert.match(draft.markdown, /Removed 1 skill: `retired-skill`\./);
assert.deepEqual(draft.verifiedCredits.map((c) => c.login), ["alice-dev", "bob-dev"]);
validateReleaseChangelog(draft.markdown.trim(), "21.10.0");
const creditCheck = validateCredits("/fixture", draft.markdown, run);
assert.deepEqual(creditCheck.contributors, [{ pr: 3001, login: "alice-dev" }, { pr: 3002, login: "bob-dev" }]);
assert(!/@sickn33\b/.test(draft.markdown), "owner should not be duplicated as external contributor");
assert(!/dependabot\[bot\]/.test(draft.markdown), "bot should not be credited as external contributor");

// Negative: unmerged PR provenance must fail closed
const unmergedRun = makeMockRun({
  pulls: {
    "3001": { merged_at: null, user: { login: "alice-dev" }, title: "Unmerged PR" },
  },
});
assert.throws(
  () => draftReleaseChangelog("/fixture", { version: "21.10.0", date: "2026-12-05" }, { run: unmergedRun }),
  /Missing merged PR provenance #3001/,
);
assert.throws(
  () => collectVerifiedCredits("/fixture", unmergedRun),
  /Missing merged PR provenance #3001/,
);

// Negative: missing login fails closed
const missingUserRun = makeMockRun({
  pulls: {
    "3001": { merged_at: "2026-12-01T10:00:00Z", user: null, title: "Ghost PR" },
  },
});
assert.throws(
  () => collectVerifiedCredits("/fixture", missingUserRun),
  /Missing merged PR provenance #3001/,
);

// Negative: invalid version or date fails closed
assert.throws(() => draftReleaseChangelog("/fixture", { version: "not-a-semver", date: "2026-12-05" }, { run }), /semantic version/);
assert.throws(() => draftReleaseChangelog("/fixture", { version: "21.10.0", date: "2026-02-30" }, { run }), /release date/);

// Commented examples and headings split by a comment are not release entries.
const release = '## [1.0.0] - 2026-12-01 - "Winter"';
const examples = '<!--\n## [3.0.0] - example\n-->\n#<!-- note --># [2.0.0] - example';
assert.equal(extractTopChangelogEntry(examples + "\n" + release).version, "1.0.0");
assert.throws(() => extractTopChangelogEntry("<!-- open\n" + release), /Unclosed HTML comment/);

// Verify extractTopChangelogEntry works on real CHANGELOG.md
const realChangelog = fs.readFileSync(path.resolve(__dirname, "../../../CHANGELOG.md"), "utf8");
const top = extractTopChangelogEntry(realChangelog);
validateReleaseChangelog(top.section, top.version);

console.log("Release changelog draft with verified credits and negative provenance checks passed");
