"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "../../..");
const helper = path.join(root, "tools/scripts/activate_skills.cjs");
const bat = fs.readFileSync(path.join(root, "scripts/activate-skills.bat"), "utf8");
assert.match(bat, /DisableDelayedExpansion/);
assert.match(bat, /node "%~dp0\.\.\\tools\\scripts\\activate_skills\.cjs" %\*/i);
assert.doesNotMatch(bat, /\b(?:for|call|robocopy|eval)\b/i);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aas-activate-"));
const base = path.join(tmp, "user profile");
const active = path.join(base, "skills");
const library = path.join(base, "skills_library");
const repo = path.join(tmp, "source");
const run = (...args) => spawnSync(process.execPath, [helper, ...args], {
  env: { ...process.env, AG_BASE_DIR: base, AG_REPO_SKILLS_DIR: repo,
    AG_SKILLS_DIR: active, AG_LIBRARY_DIR: library, AG_ARCHIVE_PREFIX: path.join(base, "skills_archive") },
  encoding: "utf8",
});
function create(dir, id) {
  fs.mkdirSync(path.join(dir, id), { recursive: true });
  fs.writeFileSync(path.join(dir, id, "SKILL.md"), id);
}
try {
  create(active, "personal");
  for (const id of ["demo", "demo/child", "other", "category/sub"]) create(repo, id);
  const tainted = run("--clear", "bad\u001b[0m\nforged\u202e");
  assert.notEqual(tainted.status, 0);
  assert.doesNotMatch(tainted.stderr, /[\u001b\u202e]|\nforged/);
  assert.match(tainted.stderr, /\\u001b/);
  const linkType = process.platform === "win32" ? "junction" : "dir";
  fs.symlinkSync(path.join(repo, "absent"), path.join(repo, "retired"), linkType);
  const retired = run("--clear", "retired");
  assert.notEqual(retired.status, 0);
  assert.match(retired.stderr, /Unresolved skill entry: retired/);
  assert.deepEqual(fs.readdirSync(base), ["skills"]);
  assert.deepEqual(fs.readdirSync(active), ["personal"]);
  for (const args of [[], ["--clear"], ["--clear", "../outside"], ["--clear", "demo", "missing"],
    ["--clear", "bad&name"], ["--unknown"], ["--clear", "demo/.."], ["--clear", "Essent"]]) {
    const blocked = run(...args);
    assert.notEqual(blocked.status, 0, args.join(" "));
    assert.deepEqual(fs.readdirSync(base), ["skills"]);
    assert.deepEqual(fs.readdirSync(active), ["personal"]);
  }
  const plan = run("--dry-run", "--clear", "demo", "category/sub");
  assert.equal(plan.status, 0, plan.stderr);
  assert.match(plan.stdout, /Archive entire active directory/);
  assert.deepEqual(fs.readdirSync(base), ["skills"]);
  const result = run("--clear", "demo", "category/sub");
  assert.equal(result.status, 0, result.stderr);
  for (const folder of [active, library]) {
    assert.equal(fs.readFileSync(path.join(folder, "category/sub/SKILL.md"), "utf8"), "category/sub");
    assert.deepEqual(fs.readdirSync(path.join(folder, "demo")), ["SKILL.md"]);
    assert.equal(fs.existsSync(path.join(folder, "other")), false);
  }
  const archive = fs.readdirSync(base).find((entry) => entry.startsWith("skills_archive_"));
  assert.equal(fs.readFileSync(path.join(base, archive, "personal/SKILL.md"), "utf8"), "personal");
  fs.writeFileSync(path.join(active, "demo", "user.txt"), "keep");
  assert.equal(run("demo/child").status, 0);
  assert.equal(fs.readFileSync(path.join(active, "demo", "user.txt"), "utf8"), "keep");
  assert.ok(fs.existsSync(path.join(active, "demo/child/SKILL.md")));
  fs.symlinkSync(base, path.join(library, "other"), process.platform === "win32" ? "junction" : "dir");
  assert.notEqual(run("--clear", "other").status, 0);
  assert.equal(fs.readFileSync(path.join(active, "demo", "user.txt"), "utf8"), "keep");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
