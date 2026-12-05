#!/usr/bin/env node
"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const SHA_RE = /^[0-9a-f]{40}$/;
const DIGEST_RE = /^[0-9a-f]{64}$/;
const REPOSITORY_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const BASE_DRIFT_EXIT_CODE = 10;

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

function readRegularFileBytes(filePath, label) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) throw new Error(`${label} is missing`);
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`${label} must be a regular file`);
  }
  return fs.readFileSync(resolved);
}

function validateManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("Manifest must be a JSON object");
  }
  const expectedKeys = [
    "baseOid", "eventDigest", "headOid", "preflightDigest",
    "repository", "runAttempt", "runId", "schemaVersion", "workflowSha",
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
  for (const [label, value] of [
    ["workflowSha", manifest.workflowSha],
    ["baseOid", manifest.baseOid],
    ["headOid", manifest.headOid],
  ]) {
    if (typeof value !== "string" || !SHA_RE.test(value)) {
      throw new Error(`${label} must be a full lowercase SHA-1`);
    }
  }
  for (const [label, value] of [
    ["eventDigest", manifest.eventDigest],
    ["preflightDigest", manifest.preflightDigest],
  ]) {
    if (typeof value !== "string" || !DIGEST_RE.test(value)) {
      throw new Error(`${label} must be a lowercase SHA-256`);
    }
  }
  return manifest;
}

function parseOptions(argv) {
  if (argv.length === 0) throw new Error("Expected create or verify command");
  const command = argv[0];
  if (!new Set(["create", "verify"]).has(command)) {
    throw new Error(`Unknown command: ${command}`);
  }
  const flags = new Set(["write-github-output", "allow-base-drift"]);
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
    "preflight", "output", "repository", "runId", "runAttempt",
    "workflowSha", "baseOid", "headOid", "eventPath",
  ]);
  const preflightBytes = readRegularFileBytes(options.preflight, "preflight JSON");
  let payload;
  try {
    payload = JSON.parse(preflightBytes.toString("utf8"));
  } catch (error) {
    throw new Error(`Preflight payload is not valid JSON: ${error.message}`);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Preflight payload must be a JSON object");
  }
  if (payload.baseOid !== options.baseOid || payload.headOid !== options.headOid) {
    throw new Error("Preflight payload baseOid/headOid does not match expected commit identity");
  }

  const eventBytes = readRegularFileBytes(options.eventPath, "event payload");
  const manifest = validateManifest({
    schemaVersion: 1,
    repository: options.repository,
    runId: String(options.runId),
    runAttempt: parsePositiveInteger(options.runAttempt, "runAttempt"),
    workflowSha: options.workflowSha,
    baseOid: options.baseOid,
    headOid: options.headOid,
    eventDigest: sha256(eventBytes),
    preflightDigest: sha256(preflightBytes),
  });

  const serialized = canonicalJson(manifest);
  const digest = sha256(serialized);
  const outputDir = path.resolve(options.output);
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, "preflight.json"), preflightBytes, { mode: 0o600 });
  fs.writeFileSync(path.join(outputDir, "manifest.json"), `${serialized}\n`, { encoding: "utf8", mode: 0o600 });

  if (options.writeGithubOutput) {
    if (!process.env.GITHUB_OUTPUT) {
      throw new Error("GITHUB_OUTPUT is required with --write-github-output");
    }
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `preflight_digest=${digest}\n`, "utf8");
  }
  process.stdout.write(`${digest}\n`);
  return { digest, manifest };
}

function verifyHandoff(options) {
  requireOptions(options, [
    "handoffDir", "output", "expectedRepository", "expectedRunId",
    "expectedRunAttempt", "expectedWorkflowSha", "expectedBaseOid",
    "expectedHeadOid", "expectedEventPath", "expectedDigest",
  ]);
  if (!DIGEST_RE.test(options.expectedDigest)) {
    throw new Error("--expected-digest must be a lowercase SHA-256");
  }
  for (const [label, value] of [
    ["--expected-workflow-sha", options.expectedWorkflowSha],
    ["--expected-base-oid", options.expectedBaseOid],
    ["--expected-head-oid", options.expectedHeadOid],
  ]) {
    if (!SHA_RE.test(value)) throw new Error(`${label} must be a full lowercase SHA-1`);
  }

  const handoffDir = path.resolve(options.handoffDir);
  const rawManifest = readRegularFileBytes(path.join(handoffDir, "manifest.json"), "handoff manifest").toString("utf8");
  let manifest;
  try {
    manifest = JSON.parse(rawManifest);
  } catch (error) {
    throw new Error(`Manifest is not valid JSON: ${error.message}`);
  }
  validateManifest(manifest);
  const serialized = canonicalJson(manifest);
  if (rawManifest !== `${serialized}\n`) {
    throw new Error("Manifest is not encoded as canonical JSON with one trailing newline");
  }
  const digest = sha256(serialized);
  if (digest !== options.expectedDigest) {
    throw new Error("Manifest SHA-256 does not match --expected-digest");
  }

  const strictBindings = [
    ["repository", options.expectedRepository],
    ["runId", String(options.expectedRunId)],
    ["runAttempt", parsePositiveInteger(options.expectedRunAttempt, "expectedRunAttempt")],
    ["workflowSha", options.expectedWorkflowSha],
    ["headOid", options.expectedHeadOid],
  ];
  for (const [key, expected] of strictBindings) {
    if (manifest[key] !== expected) {
      throw new Error(`Manifest ${key} does not match expected workflow identity`);
    }
  }

  const eventBytes = readRegularFileBytes(options.expectedEventPath, "expected event payload");
  if (manifest.eventDigest !== sha256(eventBytes)) {
    throw new Error("Manifest eventDigest does not match current PR event payload");
  }

  const preflightBytes = readRegularFileBytes(path.join(handoffDir, "preflight.json"), "handoff preflight JSON");
  if (manifest.preflightDigest !== sha256(preflightBytes)) {
    throw new Error("Preflight JSON SHA-256 does not match manifest");
  }

  let payload;
  try {
    payload = JSON.parse(preflightBytes.toString("utf8"));
  } catch (error) {
    throw new Error(`Preflight JSON is invalid: ${error.message}`);
  }
  if (payload.baseOid !== manifest.baseOid || payload.headOid !== manifest.headOid) {
    throw new Error("Preflight payload commit identity does not match manifest");
  }

  if (manifest.baseOid !== options.expectedBaseOid) {
    if (options.allowBaseDrift) {
      return { status: "base-drift", digest, manifest };
    }
    throw new Error("Manifest baseOid does not match expected base commit");
  }

  const outputPath = path.resolve(options.output);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, preflightBytes, { mode: 0o600 });
  process.stdout.write(`${digest}\n`);
  return { status: "reused", digest, manifest };
}

function main(argv = process.argv.slice(2)) {
  const options = parseOptions(argv);
  if (options.command === "create") {
    return createHandoff(options);
  }
  const result = verifyHandoff(options);
  if (result.status === "base-drift") {
    process.stderr.write("[pr-preflight-handoff] Base branch moved since pr-policy; recomputing fresh preflight.\n");
    process.exitCode = BASE_DRIFT_EXIT_CODE;
  }
  return result;
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`[pr-preflight-handoff] ${error.message}`);
    process.exit(2);
  }
}

module.exports = {
  BASE_DRIFT_EXIT_CODE,
  canonicalJson,
  createHandoff,
  parseOptions,
  sha256,
  validateManifest,
  verifyHandoff,
};
