#!/usr/bin/env node
"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const REQUIRED_FILES = [
  "data/catalog.json",
  "data/plugin-compatibility.json",
  "data/skills_index.json",
  "skills_index.json",
];
const ALLOWED_PREFIX = "data/aas-v1/";
const SHA_RE = /^[0-9a-f]{40}$/;
const DIGEST_RE = /^[0-9a-f]{64}$/;
const REPOSITORY_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function canonicalJson(value) {
  return JSON.stringify(canonicalize(value));
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function parsePositiveInteger(value, label) {
  if (!/^[1-9]\d*$/.test(String(value))) throw new Error(`${label} must be a positive integer`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) throw new Error(`${label} is outside the safe integer range`);
  return parsed;
}

function validateAllowedPath(relPath) {
  if (typeof relPath !== "string" || !relPath || /[\0-\x1f\x7f\\]/.test(relPath)) {
    throw new Error(`Invalid relative path: ${relPath}`);
  }
  if (path.posix.isAbsolute(relPath) || path.posix.normalize(relPath) !== relPath) {
    throw new Error(`Non-canonical relative path: ${relPath}`);
  }
  if (relPath.split("/").some((part) => part === "" || part === "." || part === "..")) {
    throw new Error(`Unsafe path segment: ${relPath}`);
  }
  if (!REQUIRED_FILES.includes(relPath) && !relPath.startsWith(ALLOWED_PREFIX)) {
    throw new Error(`Path is outside the Core preview handoff allowlist: ${relPath}`);
  }
  return relPath;
}

function collectFilesRecursive(baseDir, currentDir, files) {
  if (!fs.lstatSync(currentDir).isDirectory()) {
    throw new Error(`Expected directory at ${currentDir}`);
  }
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, "en"))) {
    const full = path.join(currentDir, entry.name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) {
      throw new Error(`Symlink is not allowed in Core preview handoff: ${full}`);
    }
    if (stat.isDirectory()) {
      collectFilesRecursive(baseDir, full, files);
    } else if (stat.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join("/");
      files.push(validateAllowedPath(rel));
    } else {
      throw new Error(`Unsupported file type in Core preview handoff: ${full}`);
    }
  }
}

function checkOutputPaths(root, files) {
  if (!fs.lstatSync(root).isDirectory()) throw new Error("Expected a real output root");
  for (const relative of files) {
    const parts = relative.split("/");
    let current = root;
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part);
      const stat = fs.lstatSync(current, { throwIfNoEntry: false });
      if (!stat) break;
      if (index < parts.length - 1 ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1) {
        throw new Error(`Invalid Core catalog path: ${relative}`);
      }
    }
  }
}

function collectSourceOutputs(sourceRoot) {
  const root = path.resolve(sourceRoot);
  checkOutputPaths(root, REQUIRED_FILES);
  const paths = [];
  for (const rel of REQUIRED_FILES) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) throw new Error(`Missing required Core preview output: ${rel}`);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`Required Core preview output must be a regular file: ${rel}`);
    }
    paths.push(rel);
  }
  const aasV1Dir = path.join(root, "data", "aas-v1");
  if (!fs.existsSync(aasV1Dir)) {
    throw new Error("Missing required data/aas-v1 directory");
  }
  const aasStat = fs.lstatSync(aasV1Dir);
  if (aasStat.isSymbolicLink() || !aasStat.isDirectory()) {
    throw new Error("data/aas-v1 must be a real directory");
  }
  const v1Files = [];
  collectFilesRecursive(root, aasV1Dir, v1Files);
  if (v1Files.length === 0) {
    throw new Error("data/aas-v1 must contain at least one generated file");
  }
  return [...paths, ...v1Files].sort();
}

function validateManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("Manifest must be a JSON object");
  }
  const expectedKeys = [
    "files", "headSha", "repository", "runAttempt", "runId", "schemaVersion", "workflowSha",
  ];
  if (JSON.stringify(Object.keys(manifest).sort()) !== JSON.stringify(expectedKeys)) {
    throw new Error("Manifest contains missing or unsupported fields");
  }
  if (manifest.schemaVersion !== 1) throw new Error("Unsupported manifest schemaVersion");
  if (typeof manifest.repository !== "string" || !REPOSITORY_RE.test(manifest.repository)) {
    throw new Error("repository must use the owner/name form");
  }
  if (typeof manifest.runId !== "string" || !/^\d+$/.test(manifest.runId)) {
    throw new Error("runId must contain decimal digits");
  }
  parsePositiveInteger(manifest.runAttempt, "runAttempt");
  for (const [label, value] of [["workflowSha", manifest.workflowSha], ["headSha", manifest.headSha]]) {
    if (typeof value !== "string" || !SHA_RE.test(value)) {
      throw new Error(`${label} must be a full lowercase SHA-1`);
    }
  }
  if (!manifest.files || typeof manifest.files !== "object" || Array.isArray(manifest.files)) {
    throw new Error("Manifest files must be an object");
  }
  const relPaths = Object.keys(manifest.files).sort();
  for (const required of REQUIRED_FILES) {
    if (!Object.hasOwn(manifest.files, required)) {
      throw new Error(`Manifest is missing required Core output: ${required}`);
    }
  }
  if (!relPaths.some((item) => item.startsWith(ALLOWED_PREFIX))) {
    throw new Error("Manifest must include at least one data/aas-v1/ file");
  }
  for (const rel of relPaths) {
    validateAllowedPath(rel);
    const digest = manifest.files[rel];
    if (typeof digest !== "string" || !DIGEST_RE.test(digest)) {
      throw new Error(`Invalid SHA-256 digest for ${rel}`);
    }
  }
  return manifest;
}

function parseOptions(argv) {
  if (argv.length === 0) throw new Error("Expected create or verify-apply command");
  const command = argv[0];
  if (!new Set(["create", "verify-apply"]).has(command)) {
    throw new Error(`Unknown command: ${command}`);
  }
  const flags = new Set(["write-github-output"]);
  const options = { command };
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) throw new Error(`Unexpected argument: ${token}`);
    const name = token.slice(2);
    const key = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    if (flags.has(name)) {
      if (options[key]) throw new Error(`Duplicate option: ${token}`);
      options[key] = true;
      continue;
    }
    const value = argv[i + 1];
    if (!value || value.startsWith("--")) throw new Error(`${token} requires a value`);
    if (options[key] !== undefined) throw new Error(`Duplicate option: ${token}`);
    options[key] = value;
    i += 1;
  }
  return options;
}

function requireOptions(options, names) {
  for (const name of names) {
    if (options[name] === undefined) {
      throw new Error(`--${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)} is required`);
    }
  }
}

function createHandoff(options) {
  requireOptions(options, [
    "output", "repository", "runId", "runAttempt", "workflowSha", "headSha",
  ]);
  const sourceRoot = path.resolve(options.sourceRoot || process.cwd());
  const outputDir = path.resolve(options.output);
  const filesDir = path.join(outputDir, "files");
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(filesDir, { recursive: true });

  const relPaths = collectSourceOutputs(sourceRoot);
  const files = {};
  for (const rel of relPaths) {
    const src = path.join(sourceRoot, rel);
    const dst = path.join(filesDir, rel);
    const bytes = fs.readFileSync(src);
    files[rel] = sha256(bytes);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, bytes);
  }

  const manifest = validateManifest({
    schemaVersion: 1,
    repository: options.repository,
    runId: String(options.runId),
    runAttempt: parsePositiveInteger(options.runAttempt, "runAttempt"),
    workflowSha: options.workflowSha,
    headSha: options.headSha,
    files,
  });
  const serialized = canonicalJson(manifest);
  const digest = sha256(serialized);
  fs.writeFileSync(path.join(outputDir, "manifest.json"), `${serialized}\n`, { encoding: "utf8", mode: 0o600 });

  if (options.writeGithubOutput) {
    if (!process.env.GITHUB_OUTPUT) {
      throw new Error("GITHUB_OUTPUT is required with --write-github-output");
    }
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `manifest_digest=${digest}\n`, "utf8");
  }
  process.stdout.write(`${digest}\n`);
  return { digest, manifest };
}

function verifyAndApplyHandoff(options) {
  requireOptions(options, [
    "handoffDir", "targetRoot", "expectedRepository", "expectedRunId",
    "expectedRunAttempt", "expectedWorkflowSha", "expectedHeadSha", "expectedDigest",
  ]);
  if (!DIGEST_RE.test(options.expectedDigest)) {
    throw new Error("--expected-digest must be a lowercase SHA-256");
  }
  const handoffDir = path.resolve(options.handoffDir);
  const targetRoot = path.resolve(options.targetRoot);
  const manifestPath = path.join(handoffDir, "manifest.json");
  if (!fs.existsSync(manifestPath) || fs.lstatSync(manifestPath).isSymbolicLink()) {
    throw new Error("Core preview handoff manifest is missing or unsafe");
  }
  const raw = fs.readFileSync(manifestPath, "utf8");
  let manifest;
  try {
    manifest = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Manifest is not valid JSON: ${error.message}`);
  }
  validateManifest(manifest);
  const serialized = canonicalJson(manifest);
  if (raw !== `${serialized}\n`) {
    throw new Error("Manifest is not encoded as canonical JSON with one trailing newline");
  }
  const digest = sha256(serialized);
  if (digest !== options.expectedDigest) {
    throw new Error("Manifest SHA-256 does not match --expected-digest");
  }
  const bindings = [
    ["repository", options.expectedRepository],
    ["runId", String(options.expectedRunId)],
    ["runAttempt", parsePositiveInteger(options.expectedRunAttempt, "expectedRunAttempt")],
    ["workflowSha", options.expectedWorkflowSha],
    ["headSha", options.expectedHeadSha],
  ];
  for (const [key, expected] of bindings) {
    if (manifest[key] !== expected) {
      throw new Error(`Manifest ${key} does not match expected workflow identity`);
    }
  }

  const filesDir = path.join(handoffDir, "files");
  if (!fs.existsSync(filesDir) || fs.lstatSync(filesDir).isSymbolicLink() || !fs.lstatSync(filesDir).isDirectory()) {
    throw new Error("Core preview handoff files directory is missing or unsafe");
  }
  const actualFiles = [];
  collectFilesRecursive(filesDir, filesDir, actualFiles);
  actualFiles.sort();
  const expectedFiles = Object.keys(manifest.files).sort();
  if (JSON.stringify(actualFiles) !== JSON.stringify(expectedFiles)) {
    throw new Error("Core preview handoff file inventory does not match manifest");
  }

  const verifiedBytes = new Map();
  for (const rel of expectedFiles) {
    const filePath = path.join(filesDir, rel);
    const bytes = fs.readFileSync(filePath);
    if (sha256(bytes) !== manifest.files[rel]) {
      throw new Error(`Core preview handoff digest mismatch for ${rel}`);
    }
    verifiedBytes.set(rel, bytes);
  }

  checkOutputPaths(targetRoot, expectedFiles);
  // Apply only after every identity and digest check has succeeded.
  fs.rmSync(path.join(targetRoot, "data", "aas-v1"), { recursive: true, force: true });
  for (const [rel, bytes] of verifiedBytes.entries()) {
    const destination = path.resolve(targetRoot, rel);
    if (!destination.startsWith(targetRoot + path.sep)) {
      throw new Error(`Destination escapes target root: ${rel}`);
    }
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, bytes);
  }

  process.stdout.write(`${digest}\n`);
  return { digest, manifest, appliedFiles: expectedFiles };
}

function main(argv = process.argv.slice(2)) {
  const options = parseOptions(argv);
  return options.command === "create"
    ? createHandoff(options)
    : verifyAndApplyHandoff(options);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`[preview-core-handoff] ${error.message}`);
    process.exit(2);
  }
}

module.exports = {
  REQUIRED_FILES,
  canonicalJson,
  createHandoff,
  parseOptions,
  sha256,
  validateAllowedPath,
  validateManifest,
  verifyAndApplyHandoff,
};
