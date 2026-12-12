#!/usr/bin/env node
"use strict";

// Offline recovery only. Never apply an archive to the live installation.
const fs = require("node:fs");
const path = require("node:path");
const { assertSafeInstallAncestors } = require("./install.js");
const SECTIONS = ["originals", "interrupted", "previous-clone", "partial-clone"];

function directory(dir) {
  assertSafeInstallAncestors(path.dirname(dir));
  if (!fs.lstatSync(dir).isDirectory()) throw new Error("Expected an ordinary directory: " + dir);
}

function listArchives(target) {
  const parent = path.dirname(target);
  directory(parent);
  const prefix = path.basename(target) + ".aas-history-";
  const archives = [];
  for (const name of fs.readdirSync(parent).sort()) {
    if (!name.startsWith(prefix) || !/^[a-zA-Z0-9]{6}$/.test(name.slice(prefix.length))) continue;
    const source = path.join(parent, name, "recovery");
    directory(source);
    const sections = SECTIONS.filter(part => fs.lstatSync(path.join(source, part),
      { throwIfNoEntry: false })?.isDirectory());
    archives.push({ name, sections, modified: fs.statSync(source).mtime.toISOString() });
  }
  return { archives, locked: !!fs.lstatSync(target + ".aas-update-lock", { throwIfNoEntry: false }) };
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
    if (!target || extra.length || !(action === "list" && !name || action === "export" && name && section)) {
      throw new Error("Usage: node tools/bin/recover.js list <target> | export <target> <archive-name> <section>");
    }
    const root = path.resolve(target);
    console.log(JSON.stringify(action === "list" ? listArchives(root) : recover(root, name, section), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { listArchives, recover };
