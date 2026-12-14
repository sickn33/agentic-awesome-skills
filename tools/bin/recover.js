#!/usr/bin/env node
"use strict";

// Offline recovery only. Never apply an archive to the live installation.
const fs = require("node:fs");
const path = require("node:path");
const { assertSafeInstallAncestors, assertSafeDestinationPath, resolveInstallManifestPath,
  readInstallManifest, normalizeManifestEntries } = require("./install.js");
const SECTIONS = ["originals", "interrupted", "previous-clone", "partial-clone"];

function directory(dir) {
  assertSafeInstallAncestors(path.dirname(dir));
  if (!fs.lstatSync(dir).isDirectory()) throw new Error("Expected an ordinary directory: " + dir);
}

function listArchives(target) {
  const parent = path.dirname(target);
  directory(parent);
  const prefix = path.basename(target) + ".aas-history-";
  const archives = [], incomplete = [];
  for (const name of fs.readdirSync(parent).sort()) {
    if (!name.startsWith(prefix) || !/^[a-zA-Z0-9]{6}$/.test(name.slice(prefix.length))) continue;
    const source = path.join(parent, name, "recovery");
    // A crash between mkdtemp and rename can leave an empty archive.
    directory(path.join(parent, name));
    if (!fs.lstatSync(source, { throwIfNoEntry: false })) {
      incomplete.push(name);
      continue;
    }
    directory(source);
    const sections = SECTIONS.filter(part => fs.lstatSync(path.join(source, part),
      { throwIfNoEntry: false })?.isDirectory());
    archives.push({ name, sections, modified: fs.statSync(source).mtime.toISOString() });
  }
  return { archives, incomplete, locked: !!fs.lstatSync(target + ".aas-update-lock", { throwIfNoEntry: false }) };
}

// Only check managed paths. Never infer ownership of other local files.
function diagnose(target) {
  const { archives, incomplete, locked } = listArchives(target);
  const result = { archives: archives.length, incomplete, locked, issues: [], managed: 0 };
  if (locked) {
    result.issues.push("update-lock-present");
    return result;
  }
  if (!fs.lstatSync(target, { throwIfNoEntry: false })) {
    result.issues.push("target-missing");
    return result;
  }
  directory(target);
  if (!fs.existsSync(resolveInstallManifestPath(target))) {
    result.issues.push("manifest-missing");
    return result;
  }
  const { entries, invalid } = normalizeManifestEntries(readInstallManifest(target, true));
  if (invalid.length) throw new Error("Unsafe manifest entries");
  result.managed = entries.length;
  for (const entry of entries) {
    const dest = path.resolve(target, entry);
    assertSafeDestinationPath(dest, target);
    if (!fs.lstatSync(dest, { throwIfNoEntry: false })?.isDirectory()) {
      result.issues.push({ entry, reason: "missing-directory" });
    } else if (entry !== "docs") {
      const guide = path.join(dest, "SKILL.md");
      const stat = fs.lstatSync(guide, { throwIfNoEntry: false });
      if (!stat?.isFile() || stat.nlink !== 1 || !stat.size) {
        result.issues.push({ entry, reason: "missing-empty-or-linked-guide" });
      }
    }
  }
  return result;
}

function copyTree(source, dest) {
  directory(source);
  let files = 0;
  let bytes = 0;
  for (const name of fs.readdirSync(source)) {
    const from = path.join(source, name);
    const to = path.join(dest, name);
    const stat = fs.lstatSync(from);
    if (stat.isDirectory()) {
      fs.mkdirSync(to, { mode: 0o700 });
      const child = copyTree(from, to);
      files += child.files;
      bytes += child.bytes;
    } else {
      if (!stat.isFile() || stat.nlink !== 1) throw new Error("Refusing link or special file: " + from);
      fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
      fs.chmodSync(to, 0o600);
      const after = fs.lstatSync(from);
      if (["dev", "ino", "size", "mtimeMs", "ctimeMs"].some(key => stat[key] !== after[key])
          || fs.lstatSync(to).size !== stat.size) throw new Error("Source changed during recovery");
      files++;
      bytes += stat.size;
    }
  }
  return { files, bytes };
}

function recover(target, name, section) {
  const { archives, locked } = listArchives(target);
  if (locked) throw new Error("Update lock present. Reconcile the interrupted update first.");
  if (!archives.some(a => a.name === name && a.sections.includes(section))) {
    throw new Error("Choose an archive and section from list");
  }
  const source = path.join(path.dirname(target), name, "recovery", section);
  const destination = fs.mkdtempSync(target + ".aas-recovered-");
  try {
    return { destination, ...copyTree(source, destination) };
  } catch (error) {
    fs.rmSync(destination, { recursive: true, force: true });
    throw error;
  }
}

if (require.main === module) {
  const [action, target, name, section, ...extra] = process.argv.slice(2);
  try {
    const readOnly = ["list", "doctor"].includes(action) && name === undefined;
    const exporting = action === "export" && name && section;
    if (!target || extra.length || !(readOnly || exporting)) {
      throw new Error("Usage: node tools/bin/recover.js list|doctor <target> | export <target> <archive-name> <section>");
    }
    const root = path.resolve(target);
    const report = action === "doctor" ? diagnose(root)
      : action === "list" ? listArchives(root) : recover(root, name, section);
    console.log(JSON.stringify(report, null, 2));
    if (action === "doctor" && (report.issues.length || report.incomplete.length)) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { diagnose, listArchives, recover };
