#!/usr/bin/env node
"use strict";

// Local activation, shared by both wrappers. Only Node built-ins are required.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { randomUUID } = require("node:crypto");
const { assertSafeInstallAncestors, resolveSafeRealPath } = require("../lib/symlink-safety");
const { terminalText } = require("../lib/terminal-text");

const stat = (p) => fs.lstatSync(p, { throwIfNoEntry: false });
const base = path.resolve(process.env.AG_BASE_DIR || path.join(os.homedir(), ".agents"));
const active = path.resolve(process.env.AG_SKILLS_DIR || path.join(base, "skills"));
const library = path.resolve(process.env.AG_LIBRARY_DIR || path.join(base, "skills_library"));
const repo = path.resolve(process.env.AG_REPO_SKILLS_DIR || path.join(__dirname, "../../skills"));
const prefix = path.resolve(process.env.AG_ARCHIVE_PREFIX || path.join(base, "skills_archive"));

function validId(id) {
  return typeof id === "string" && id.split("/").every((part) => /^[a-zA-Z0-9_][a-zA-Z0-9._-]*$/.test(part)
    && !part.endsWith(".") && !/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(part));
}

function selectedIds(queries) {
  const { bundles } = require("../../data/editorial-bundles.json");
  const ids = new Set();
  for (const query of queries) {
    const matches = bundles.filter(({ id, name, aliases = [] }) =>
      [id, name, ...aliases].some((value) => value.toLowerCase() === query.toLowerCase()));
    // Some bundle aliases are also exact skill IDs (e.g. python-pro).
    // Keep an existing entry narrow, even when it is a broken local link.
    const single = matches.length > 0 && validId(query) && [repo, library, active].some((root) =>
      stat(path.join(root, query)) || stat(path.join(root, query.toLowerCase())));
    if (!single && matches.length > 1) throw new Error("Ambiguous bundle: " + query);
    const entries = single || !matches.length ? [query] : matches[0].skills;
    for (const entry of entries) {
      const id = typeof entry === "string" ? entry : entry.id;
      if (!validId(id)) {
        throw new Error("Invalid skill ID or unknown bundle: " + query);
      }
      ids.add(id);
    }
  }
  if (!ids.size) throw new Error("Choose exact skill IDs or a named bundle such as Essentials.");
  return [...ids].sort();
}

function contains(parent, child) {
  const relative = path.relative(parent, child);
  return !path.isAbsolute(relative) && relative.split(path.sep)[0] !== "..";
}

function checkRoots(clear) {
  const roots = [active, library, repo];
  for (const [index, dir] of roots.entries()) {
    assertSafeInstallAncestors(dir);
    if (path.dirname(dir) === dir || (stat(dir) && !stat(dir).isDirectory())) {
      throw new Error("Invalid directory: " + dir);
    }
    for (const other of roots.slice(index + 1)) {
      if (contains(dir, other) || contains(other, dir)) throw new Error("Overlapping skill directories");
    }
  }
  if (clear) {
    assertSafeInstallAncestors(path.dirname(prefix));
    for (const protectedPath of [os.homedir(), base, process.cwd(), __dirname, prefix]) {
      if (contains(active, protectedPath)) {
        throw new Error("Refusing to archive a profile or workspace");
      }
    }
    if (stat(path.join(active, ".git"))) throw new Error("Refusing to archive a Git checkout");
  }
}

function sourceFor(id) {
  for (const root of [repo, library, active]) {
    const entry = path.join(root, id);
    if (!stat(entry)) continue;
    // Never copy a link itself or silently substitute a different source.
    let real;
    try {
      real = resolveSafeRealPath(root, entry);
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "ELOOP") throw error;
      throw new Error("Unresolved skill entry: " + id + ". Choose an existing skill ID.");
    }
    if (!real || !stat(real)?.isDirectory()) throw new Error("Unsafe source: " + id);
    if (stat(path.join(real, "SKILL.md"))?.isFile()) return real;
  }
  throw new Error("Skill not found: " + id);
}

function includeFile(root, file) {
  const info = stat(file);
  if (!info || (!info.isFile() && !info.isDirectory())) throw new Error("Unsafe skill entry: " + file);
  if (file === root) return true;
  if ([".git", "node_modules", ".venv", "__pycache__"].includes(path.basename(file))) return false;
  // Selecting a parent never implicitly activates a separately invocable child.
  return !info.isDirectory() || !stat(path.join(file, "SKILL.md"));
}

function checkTree(root, dir = root) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (includeFile(root, file) && entry.isDirectory()) checkTree(root, file);
  }
}

function copyMissing(source, dest) {
  assertSafeInstallAncestors(dest);
  if (stat(dest)) throw new Error("Destination changed: " + dest);
  fs.mkdirSync(path.dirname(dest), { recursive: true, mode: 0o700 });
  fs.cpSync(source, dest, {
    recursive: true, force: false, errorOnExist: true, filter: (file) => includeFile(source, file),
  });
}

function main(args) {
  const clear = args.includes("--clear");
  const dryRun = args.includes("--dry-run");
  checkRoots(clear);
  const ids = selectedIds(args.filter((arg) => !["--clear", "--dry-run"].includes(arg)));
  const plan = ids.map((id) => {
    const source = sourceFor(id);
    checkTree(source);
    const target = path.join(active, id);
    const cache = path.join(library, id);
    assertSafeInstallAncestors(cache);
    assertSafeInstallAncestors(target);
    return { id, source, target, cache, addCache: !stat(cache), activate: clear || !stat(target) };
  });
  const archive = clear && stat(active) ? prefix + "_" + Date.now() + "_" + randomUUID() : null;
  if (archive) console.log(`Archive entire active directory: ${terminalText(active)} -> ${terminalText(archive)}`);
  for (const item of plan) {
    if (item.addCache) console.log("Add to library: " + terminalText(item.cache));
    console.log(`${item.activate ? "Activate" : "Keep existing"}: ${terminalText(item.target)}`);
  }
  if (dryRun) return console.log("Dry run complete. No files changed.");

  for (const item of plan) if (item.addCache) copyMissing(item.source, item.cache);
  if (archive) {
    // Stage everything before moving a live installation. A failed rename
    // leaves the original intact or restores it from the named archive.
    const staging = fs.mkdtempSync(active + ".staging-");
    try {
      for (const item of plan) copyMissing(item.source, path.join(staging, item.id));
      fs.mkdirSync(path.dirname(archive), { recursive: true, mode: 0o700 });
      fs.renameSync(active, archive);
      try {
        fs.renameSync(staging, active);
      } catch (error) {
        if (!stat(active)) fs.renameSync(archive, active);
        throw error;
      }
    } finally {
      fs.rmSync(staging, { recursive: true, force: true });
    }
  } else {
    for (const item of plan) if (item.activate) copyMissing(item.source, item.target);
  }
  console.log("Done! Antigravity skills are now activated.");
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error("Activation stopped: " + terminalText(error.message));
  process.exitCode = 1;
}
