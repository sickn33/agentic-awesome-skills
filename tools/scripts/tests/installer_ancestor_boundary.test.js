"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const installer = require("../../bin/install");
test("preview and apply reject a project ancestor link before touching a separate profile", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-ancestor-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const project = path.join(root, "project"), profile = path.join(root, "profile");
  const source = path.join(root, "source"), actual = path.join(profile, "skills");
  fs.mkdirSync(project); fs.mkdirSync(actual, { recursive: true });
  fs.mkdirSync(path.join(source, "skills", "demo"), { recursive: true });
  fs.writeFileSync(path.join(source, "skills", "demo", "SKILL.md"), "# Demo\n");
  fs.writeFileSync(path.join(actual, "keep.txt"), "unchanged");
  fs.symlinkSync(profile, path.join(project, ".agents"), process.platform === "win32" ? "junction" : "dir");
  const target = { name: "Test", path: path.join(project, ".agents", "skills") };
  assert.throws(() => installer.buildDryRunTargetPlan(target, installer.getInstallEntries(source)), /ancestor symlink/);
  assert.throws(() => installer.installForTarget(source, target), /ancestor symlink/);
  assert.equal(fs.readFileSync(path.join(actual, "keep.txt"), "utf8"), "unchanged");
  assert.equal(fs.existsSync(path.join(actual, "demo")), false);
});

test("dangling destination links fail before a preview, copy or update can follow them", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-dangling-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const src = path.join(root, "source");
  const file = path.join(src, "skills", "group", "demo", "SKILL.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "# Demo\n");
  for (const [index, suffix] of ["", "group", "group/demo"].entries()) {
    const target = { name: "Test", path: path.join(root, "target-" + index) };
    const link = path.join(target.path, suffix);
    const missing = path.join(root, "absent-" + index);
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(missing, link, process.platform === "win32" ? "junction" : "dir");
    const entries = ["group/demo"];
    assert.throws(() => installer.buildDryRunTargetPlan(target, entries), /symlink/i);
    assert.throws(() => installer.installForTarget(src, target, undefined, entries), /symlink/i);
    assert.throws(() => installer.copyRecursiveSync(file, link, src, true, target.path), /symlink/i);
    assert.equal(fs.existsSync(missing), false);
    assert.equal(fs.lstatSync(link).isSymbolicLink(), true);
  }
});
