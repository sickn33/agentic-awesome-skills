"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { checkPlan, splitComponentChecks, verifyResults } = require("../lib/maintenance-impact");

function identity(env = process.env) {
  return {
    repository: env.GITHUB_REPOSITORY,
    head: env.HEAD_SHA,
    workflow: env.GITHUB_WORKFLOW_SHA,
    run: env.GITHUB_RUN_ID,
    attempt: env.GITHUB_RUN_ATTEMPT,
  };
}

function read(directory, filename) {
  return JSON.parse(fs.readFileSync(path.join(directory, filename), "utf8"));
}

function write(directory, filename, data) {
  fs.writeFileSync(path.join(directory, filename), JSON.stringify(data, null, 2) + "\n");
}

function requireIdentity(record) {
  const expected = identity();
  for (const [key, value] of Object.entries(expected)) {
    if (!value || record[key] !== value) throw new Error(`Invalid component validation ${key}`);
  }
}

function patchDigest(directory) {
  return createHash("sha256").update(fs.readFileSync(path.join(directory, "preview.patch"))).digest("hex");
}

function sealPreview(directory) {
  write(directory, "preview.json", { ...identity(), digest: patchDigest(directory) });
}

function applyPreview(directory) {
  const preview = read(directory, "preview.json");
  requireIdentity(preview);
  if (preview.digest !== patchDigest(directory)) throw new Error("Component preview bytes changed");
  if (execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() !== preview.head) {
    throw new Error("Component preview checkout does not match the PR head");
  }
  const patch = path.join(directory, "preview.patch");
  if (fs.statSync(patch).size) execFileSync("git", ["apply", "--binary", "--whitespace=nowarn", patch], { stdio: "inherit" });
}

async function runLane(directory, lane, output) {
  applyPreview(directory);
  const { executeCheckAsync } = require("./maintenance_validate.cjs");
  const result = await executeCheckAsync(process.cwd(), lane);
  fs.mkdirSync(output, { recursive: true });
  write(output, `${lane}.json`, { ...identity(), result });
  if (result.exitCode !== 0) process.exitCode = 1;
}

function complete(directory) {
  const receipt = read(directory, "component-validation.json");
  if (receipt.headSha !== identity().head || receipt.baseSha !== process.env.BASE_SHA || !receipt.passed) {
    throw new Error("Prerequisite receipt did not pass for this base and head");
  }
  const checks = checkPlan(receipt.profile);
  const { prerequisites, dedicatedChecks } = splitComponentChecks(checks);
  verifyResults(prerequisites, receipt.results);
  const results = [...receipt.results];
  for (const check of dedicatedChecks) {
    const lane = read(directory, `${check}.json`);
    requireIdentity(lane);
    results.push(lane.result);
  }
  verifyResults(checks, results);
  write(directory, "component-validation.json", {
    ...receipt,
    checks,
    results,
    execution: { mode: "dedicated-pr-lanes" },
  });
}

if (require.main === module) {
  const [command, directory, output] = process.argv.slice(2);
  Promise.resolve().then(() => {
    if (command === "apply") return applyPreview(directory);
    if (command === "seal") return sealPreview(directory);
    if (command === "complete") return complete(directory);
    if (command === "test" || command === "web") return runLane(directory, command, output);
    throw new Error("Unknown component lane operation");
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
