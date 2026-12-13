#!/usr/bin/env node
"use strict";

const { hash } = require("node:crypto");
const fs = require("node:fs");
const { isUtf8 } = require("node:buffer");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const packageMetadata = require("../../package.json");
const { canonicalJson, sha256 } = require("../lib/aas-v1/canonical-json");
const versions = require("../lib/aas-v1/versions");
const { readInventoryFile, readSkillFileBytes, validateSkillFilePath } = require("../lib/aas-v1/skill-files");

const ROOT = path.resolve(__dirname, "../..");
const CONTENT_RELATIVE = "data/aas-v1/skill-content.v1.ndjson";
const INDEX_RELATIVE = "data/aas-v1/skill-content-index.v1.json";
const MANIFEST_RELATIVE = "data/aas-v1/catalog-manifest.v1.json";
const STATIC_ASSETS = [
  "data/catalog.json",
  "tools/lib/aas-v1/ontology.v1.json",
];

function compareStrings(left, right) {
  return left < right ? -1 : (left > right ? 1 : 0);
}

function record(relativePath, bytes) {
  return { path: relativePath, size: bytes.length, sha256: sha256(bytes) };
}

function buildFileInventory(root, entries) {
  const owners = new Map(entries.map((entry) => [entry.path, entry.id]));
  const files = new Map(entries.map((entry) => [entry.id, []]));
  const primaryBytes = new Map();
  const paths = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "skills"],
    { cwd: root, maxBuffer: 8 * 1024 * 1024 }).toString("utf8").split("\0").filter(Boolean);
  for (const relativePath of [...new Set(paths)].sort(compareStrings)) {
    let directory = path.posix.dirname(relativePath);
    while (directory !== "." && !owners.has(directory)) directory = path.posix.dirname(directory);
    if (!owners.has(directory)) continue;
    const filePath = relativePath.slice(directory.length + 1);
    validateSkillFilePath(filePath);
    const primary = filePath === "SKILL.md";
    const records = files.get(owners.get(directory));
    const read = primary ? readSkillFileBytes : readInventoryFile;
    const bytes = read(root, relativePath, 64 * 1024 * 1024);
    if (bytes === undefined) continue;
    if (bytes === null) {
      records.push({ path: filePath, type: "symlink" });
      continue;
    }
    const digest = `sha256-${hash("sha256", bytes)}`;
    records.push({ path: filePath, sha256: digest, size: bytes.length, type: "file" });
    if (primary) primaryBytes.set(relativePath, { bytes, digest });
  }
  return { files, primaryBytes };
}

function buildArtifacts(root = ROOT) {
  const index = JSON.parse(fs.readFileSync(path.join(root, "skills_index.json"), "utf8"));
  const entries = [...index].sort((left, right) => compareStrings(left.id, right.id));
  const { files, primaryBytes } = buildFileInventory(root, entries);
  const seen = new Set();
  const lines = [];
  // Emit fixed fields in canonical key order. IDs are already sorted, so
  // serializing directly avoids rebuilding the entire inventory to sort keys.
  const contentIndex = { entries: Object.create(null), schemaVersion: 1 };
  let offset = 0;
  for (const entry of entries) {
    if (seen.has(entry.id)) throw new Error(`Duplicate canonical skill ID: ${entry.id}`);
    seen.add(entry.id);
    const relativeSkillPath = `${entry.path}/SKILL.md`;
    const primary = primaryBytes.get(relativeSkillPath);
    if (!primary) throw new Error(`Primary skill file is missing from inventory: ${relativeSkillPath}`);
    // Keep the content digest over decoded UTF-8, while the file inventory
    // above hashes the original bytes, including any malformed sequences.
    const text = primary.bytes.toString("utf8");
    const digest = isUtf8(primary.bytes) ? primary.digest : sha256(Buffer.from(text));
    if (typeof entry.id !== "string") throw new TypeError("Expected a string skill ID");
    const line = Buffer.from(`${JSON.stringify({ id: entry.id, sha256: digest, text })}\n`);
    lines.push(line);
    contentIndex.entries[entry.id] = {
      files: files.get(entry.id),
      length: line.length,
      offset,
      sha256: sha256(line),
    };
    offset += line.length;
  }
  const contentBytes = Buffer.concat(lines, offset);
  const indexBytes = Buffer.from(`${JSON.stringify(contentIndex)}\n`);
  const generated = new Map([
    [CONTENT_RELATIVE, contentBytes],
    [INDEX_RELATIVE, indexBytes],
  ]);
  const assets = [
    ...STATIC_ASSETS.map((relativePath) => record(relativePath, fs.readFileSync(path.join(root, ...relativePath.split("/"))))),
    ...[...generated].map(([relativePath, bytes]) => record(relativePath, bytes)),
  ].sort((left, right) => compareStrings(left.path, right.path));
  const catalogDigest = sha256(canonicalJson({ digestVersion: 1, assets }));
  const manifest = {
    schemaVersion: 1,
    package: packageMetadata.name,
    packageVersion: packageMetadata.version,
    catalogSchemaVersion: versions.catalogSchemaVersion,
    digestVersion: 1,
    catalogDigest,
    assets,
    skillCount: entries.length,
  };
  generated.set(MANIFEST_RELATIVE, Buffer.from(`${canonicalJson(manifest)}\n`));
  return { catalogDigest, generated, manifest };
}

function updateArtifacts(root, generated, check) {
  const base = fs.realpathSync(root);
  const stale = [];
  for (const [relativePath, bytes] of generated) {
    const outputPath = path.join(base, relativePath);
    const parent = path.dirname(outputPath);
    // Inspect existing parents before mkdir or any output read/write.
    for (const directory of [path.join(base, "data"), parent]) {
      const stat = fs.lstatSync(directory, { throwIfNoEntry: false });
      if (stat && !stat.isDirectory()) throw new Error(`Unsafe catalog output directory: ${directory}`);
    }
    const existing = fs.lstatSync(outputPath, { throwIfNoEntry: false });
    if (existing && (!existing.isFile() || existing.nlink !== 1)) {
      throw new Error(`Unsafe catalog output file: ${relativePath}`);
    }
    if (existing?.size === bytes.length
        && (process.platform === "win32" || (existing.mode & 0o7777) === 0o644)
        && readSkillFileBytes(base, relativePath, bytes.length).equals(bytes)) {
      const after = fs.lstatSync(outputPath);
      if (["dev", "ino", "mode", "size", "mtimeMs", "ctimeMs"].some(key => after[key] !== existing[key])) {
        throw new Error(`Catalog output changed during verification: ${relativePath}`);
      }
      continue;
    }
    stale.push(relativePath);
    if (check) continue;
    fs.mkdirSync(parent, { recursive: true });
    const staging = fs.mkdtempSync(path.join(parent, ".offline-catalog-"));
    try {
      const file = path.join(staging, path.basename(relativePath));
      fs.writeFileSync(file, bytes, { flag: "wx", mode: 0o644 });
      if (process.platform !== "win32") fs.chmodSync(file, 0o644);
      fs.renameSync(file, outputPath);
    } finally {
      fs.rmSync(staging, { recursive: true, force: true });
    }
  }
  return stale;
}

function main() {
  const check = process.argv.includes("--check");
  const { generated, manifest } = buildArtifacts();
  const stale = updateArtifacts(ROOT, generated, check);
  if (check && stale.length) throw new Error(`Offline catalog assets are stale: ${stale.join(", ")}`);
  if (check) {
    const { run, summarize } = require("./catalog_quality.cjs");
    const summary = summarize(run(ROOT));
    console.log(summary);
    if (process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
    }
  }
  const action = stale.length ? "Wrote" : "Validated";
  process.stdout.write(`${action} ${manifest.skillCount} skill records; catalog ${manifest.catalogDigest}.\n`);
}

if (require.main === module) main();

module.exports = { buildArtifacts, updateArtifacts };
