"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { audit, parseArgs, formatReport } = require("../changelog_coverage.cjs");

function git(root, args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trimEnd();
}

function writeRepo(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-changelog-coverage-"));
  git(root, ["init", "--quiet"]);
  git(root, ["config", "user.email", "test@example.com"]);
  git(root, ["config", "user.name", "Test"]);
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  return root;
}

function commitAll(root, message) {
  git(root, ["add", "-A"]);
  git(root, ["commit", "--quiet", "-m", message]);
}

const baseEntry = `# Changelog

## [1.0.0] - 2026-01-01 - "Base"

One skill exists.

### New skills

- Add \`existing-skill\` (https://github.com/example/repo/pull/1).
`;

test("flags an entry that omits a user-facing pull request and its new skill", () => {
  const root = writeRepo({
    "CHANGELOG.md": baseEntry,
    "skills/existing-skill/SKILL.md": "# Existing\n",
  });
  commitAll(root, "chore: base");
  git(root, ["tag", "v1.0.0"]);

  fs.mkdirSync(path.join(root, "skills/new-skill"), { recursive: true });
  fs.writeFileSync(path.join(root, "skills/new-skill/SKILL.md"), "# New\n");
  fs.writeFileSync(
    path.join(root, "CHANGELOG.md"),
    baseEntry.replace(
      "## [1.0.0]",
      `## [1.1.0] - 2026-01-02 - "Next"

A maintenance release.

### Improvements

- Speed up catalog search.

## [1.0.0]`,
    ),
  );
  commitAll(root, "feat: add new-skill for widgets (#2)");
  git(root, ["tag", "v1.1.0"]);

  const report = audit(root, { version: "1.1.0" });
  assert.equal(report.complete, false);
  assert.equal(report.uncited.length, 1);
  assert.equal(report.uncited[0].pullRequest, 2);
  assert.deepEqual(report.unnamedSkills, ["new-skill"]);
  fs.rmSync(root, { recursive: true, force: true });
});

test("accepts an entry that links the pull request and names the added skill", () => {
  const root = writeRepo({
    "CHANGELOG.md": baseEntry,
    "skills/existing-skill/SKILL.md": "# Existing\n",
  });
  commitAll(root, "chore: base");
  git(root, ["tag", "v1.0.0"]);

  fs.mkdirSync(path.join(root, "skills/new-skill"), { recursive: true });
  fs.writeFileSync(path.join(root, "skills/new-skill/SKILL.md"), "# New\n");
  fs.writeFileSync(
    path.join(root, "CHANGELOG.md"),
    baseEntry.replace(
      "## [1.0.0]",
      `## [1.1.0] - 2026-01-02 - "Next"

One new skill.

### New skills

- Add \`new-skill\` for widgets (https://github.com/example/repo/pull/2).

## [1.0.0]`,
    ),
  );
  commitAll(root, "feat: add new-skill for widgets (#2)");
  git(root, ["tag", "v1.1.0"]);

  const report = audit(root, { version: "1.1.0" });
  assert.equal(report.complete, true);
  assert.deepEqual(report.addedSkills, ["new-skill"]);
  fs.rmSync(root, { recursive: true, force: true });
});

test("treats release, consolidation and changelog bookkeeping as covered", () => {
  const root = writeRepo({
    "CHANGELOG.md": baseEntry,
    "skills/existing-skill/SKILL.md": "# Existing\n",
  });
  commitAll(root, "chore: base");
  git(root, ["tag", "v1.0.0"]);

  fs.writeFileSync(
    path.join(root, "CHANGELOG.md"),
    baseEntry.replace("## [1.0.0]", `## [1.1.0] - 2026-01-02 - "Next"\n\nBookkeeping only.\n\n## [1.0.0]`),
  );
  commitAll(root, "Consolidate 3 reviewed pull requests (#3)");
  fs.writeFileSync(path.join(root, "release-metadata.json"), "{}\n");
  commitAll(root, "chore: release v1.1.0 (#4)");
  git(root, ["tag", "v1.1.0"]);

  const report = audit(root, { version: "1.1.0" });
  assert.equal(report.complete, true);
  assert.equal(report.uncited.length, 0);
  fs.rmSync(root, { recursive: true, force: true });
});

function draftRepo(t) {
  const root = writeRepo({ "CHANGELOG.md": baseEntry.replace("1.0.0", "0.9.0") });
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  commitAll(root, "initial");
  git(root, ["tag", "v0.9.0"]);
  return root;
}

function addSkill(root, id, subject) {
  const directory = path.join(root, "skills", id);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "SKILL.md"), id);
  commitAll(root, subject);
}

test("a named skill in the draft cannot cover a later unrelated PR", t => {
  const root = draftRepo(t);
  addSkill(root, "skill-a", "feat: skill A (#2)");
  fs.writeFileSync(path.join(root, "README.md"), "Updated");
  commitAll(root, "docs: improve onboarding (#3)");
  fs.writeFileSync(path.join(root, "CHANGELOG.md"), baseEntry.replace("existing-skill", "skill-a"));
  const report = audit(root, { version: "1.0.0" });
  assert.equal(report.complete, false);
  assert.deepEqual(report.uncited.map(item => item.pullRequest), [3]);
  assert.deepEqual(report.uncited[0].unnamedSkills, []);
  assert.throws(() => audit(root, { version: "1.0.0", ref: "HEAD" }), /not found/);
});

test("nested paths distinguish same-named skills even when the PR is linked", t => {
  const root = draftRepo(t);
  addSkill(root, "group/nested-skill", "feat: nested (#1)");
  addSkill(root, "other/nested-skill", "feat: other (#2)");
  fs.writeFileSync(path.join(root, "CHANGELOG.md"), baseEntry.replace("existing-skill", "other/nested-skill"));
  const report = audit(root, { version: "1.0.0" });
  assert.deepEqual(report.addedSkills, ["group/nested-skill", "other/nested-skill"]);
  assert.deepEqual(report.unnamedSkills, ["group/nested-skill"]);
  assert.equal(report.complete, true);
  assert.match(formatReport(report), /group\/nested-skill/);
});

test("--file replaces only the historical changelog, preserving both tag endpoints", t => {
  const root = draftRepo(t);
  fs.writeFileSync(path.join(root, "CHANGELOG.md"), baseEntry);
  commitAll(root, "fix: missed change (#2)");
  git(root, ["tag", "v1.0.0"]);
  git(root, ["tag", "v0.9.9"]);
  addSkill(root, "later", "feat: later (#3)");
  fs.writeFileSync(path.join(root, "CHANGELOG.md"), baseEntry.replace("pull/1", "pull/2"));
  assert.equal(audit(root, { version: "1.0.0" }).complete, false);
  const report = audit(root, parseArgs(["--file", "CHANGELOG.md", "--version", "1.0.0"]));
  assert.equal(report.ref, "v1.0.0");
  assert.equal(report.base, "v0.9.0");
  assert.equal(report.complete, true);
  assert.deepEqual(report.addedSkills, []);
});

test("a draft on the last stable tag skips unrelated, future and prerelease tags", t => {
  const root = draftRepo(t);
  for (const tag of ["v0.10.0", "v1.0.0-rc.2", "v1.0.0-rc.10", "v2.0.0", "preview"]) {
    git(root, ["tag", tag]);
  }
  fs.writeFileSync(path.join(root, "CHANGELOG.md"), baseEntry);
  const report = audit(root, { version: "1.0.0" });
  assert.equal(report.base, "v0.10.0");
  assert.equal(report.commits, 0);
  fs.writeFileSync(path.join(root, "CHANGELOG.md"), baseEntry.replace("1.0.0", "1.0.0-rc.11"));
  assert.equal(audit(root, { version: "1.0.0-rc.11" }).base, "v1.0.0-rc.10");
});

test("only reviewed PR batches qualify as consolidations", t => {
  const root = draftRepo(t);
  for (const subject of [
    "feat(skills): consolidate 18 reviewed skill PRs for 22.8.0 (#3387)",
    "feat(skills): consolidate 18 reviewed PRs and v22.1.0 changelog (#3033)",
    "feat: consolidate reviewed PR batch for v22.7.0 (13 skills, README) (#3341)",
    "perf: consolidate AAS Core rate limits (#3348)",
    "chore(policy): change installer defaults (#4)",
  ]) git(root, ["commit", "--quiet", "--allow-empty", "-m", subject]);
  fs.writeFileSync(path.join(root, "CHANGELOG.md"), baseEntry);
  const report = audit(root, { version: "1.0.0" });
  assert.equal(report.bookkeeping, 3);
  assert.deepEqual(report.uncited.map(item => item.pullRequest), [4, 3348]);
});
