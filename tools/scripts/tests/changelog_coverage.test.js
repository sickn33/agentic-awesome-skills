"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { audit } = require("../changelog_coverage.cjs");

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
