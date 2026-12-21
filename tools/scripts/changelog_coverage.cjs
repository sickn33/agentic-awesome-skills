#!/usr/bin/env node
"use strict";

// Audits one CHANGELOG release entry against the actual tag range it describes.
// Reports user-facing pull requests that the entry never links and catalog skills
// that the entry never names, so a release note cannot silently omit half a range.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { extractTopChangelogEntry } = require("./release_changelog.cjs");

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const BOOKKEEPING = [
  /^chore: release /i,
  /^chore\(core\): record Core review/i,
  /^Consolidate \d+ reviewed/i,
  /^docs: draft .*release notes/i,
  /^chore\(policy\)/i,
  /^chore\(maintainers\)/i,
  /^docs\(changelog\)/i,
  /^docs: set the next release version/i,
];
const USAGE = [
  "Usage: node tools/scripts/changelog_coverage.cjs --version X.Y.Z [--ref REF] [--base TAG] [--json] [--soft]",
  "",
  "  --version  release version whose CHANGELOG entry is audited (required)",
  "  --ref      git ref that holds the entry (default: v<version> when it exists, else HEAD)",
  "  --base     previous tag (default: nearest tag reachable from <ref>^)",
  "  --json     print the report as JSON",
  "  --soft     always exit 0; gaps are still reported",
].join("\n");

function parseArgs(argv) {
  const options = { json: false, soft: false };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--json") {
      options.json = true;
      continue;
    }
    if (flag === "--soft") {
      options.soft = true;
      continue;
    }
    if (!["--version", "--ref", "--base"].includes(flag)) throw new Error(`Unknown option: ${flag}`);
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for ${flag}`);
    options[flag.slice(2)] = value;
    index += 1;
  }
  if (!options.version) throw new Error("--version is required");
  if (!SEMVER.test(options.version)) throw new Error(`Invalid semantic version: ${options.version}`);
  return options;
}

function git(root, args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trimEnd();
}

function refExists(root, ref) {
  try {
    git(root, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

function isBookkeeping(subject) {
  return BOOKKEEPING.some(pattern => pattern.test(subject));
}

function linkedPullRequests(entry) {
  const numbers = new Set();
  for (const match of entry.matchAll(/github\.com\/[^/\s)]+\/[^/\s)]+\/pull\/(\d+)/g)) {
    numbers.add(Number(match[1]));
  }
  return numbers;
}

function namesSkill(entry, id) {
  // Entries name skills either as `id` or as a bare word; both are accepted.
  return new RegExp(`(^|[^a-z0-9-])${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9-]|$)`, "i").test(entry);
}

function addedSkills(root, base, ref) {
  return git(root, ["diff", "--diff-filter=A", "--name-only", base, ref, "--", "skills"])
    .split("\n")
    .filter(Boolean)
    .map(file => /^skills\/([^/]+)\/SKILL\.md$/.exec(file)?.[1])
    .filter(Boolean)
    .sort();
}

function audit(root, options) {
  const ref = options.ref || (refExists(root, `v${options.version}`) ? `v${options.version}` : "HEAD");
  const base = options.base
    || git(root, ["describe", "--tags", "--abbrev=0", `${ref}^`]);
  if (!base || !/^v\d+\.\d+\.\d+/.test(base)) throw new Error(`Unable to resolve the previous tag for ${ref}`);

  const changelogText = git(root, ["show", `${ref}:CHANGELOG.md`]);
  const entry = extractTopChangelogEntry(changelogText, options.version).section;
  const linked = linkedPullRequests(entry);

  const commits = git(root, ["log", "--first-parent", "--format=%h%x09%s", `${base}..${ref}`])
    .split("\n")
    .filter(Boolean)
    .map(line => {
      const [hash, ...rest] = line.split("\t");
      return { hash, subject: rest.join("\t") };
    });

  const uncited = [];
  for (const commit of commits) {
    if (isBookkeeping(commit.subject)) continue;
    const number = Number(/\(#(\d+)\)$/.exec(commit.subject)?.[1] || 0);
    if (number && linked.has(number)) continue;
    const skills = addedSkills(root, base, commit.hash);
    if (skills.length && skills.every(id => namesSkill(entry, id))) continue;
    uncited.push({
      commit: commit.hash,
      pullRequest: number || null,
      subject: commit.subject,
      unnamedSkills: skills.filter(id => !namesSkill(entry, id)),
    });
  }

  const unnamedSkills = addedSkills(root, base, ref).filter(id => !namesSkill(entry, id));

  return {
    schemaVersion: 1,
    version: options.version,
    ref,
    base,
    commits: commits.length,
    bookkeeping: commits.filter(commit => isBookkeeping(commit.subject)).length,
    linkedPullRequests: linked.size,
    addedSkills: addedSkills(root, base, ref),
    unnamedSkills,
    uncited,
    complete: uncited.length === 0,
  };
}

function formatReport(report) {
  const lines = [
    `CHANGELOG coverage for ${report.version} (${report.base}..${report.ref})`,
    `commits: ${report.commits}, bookkeeping: ${report.bookkeeping}, linked pull requests: ${report.linkedPullRequests}, added skills: ${report.addedSkills.length}`,
  ];
  if (report.complete) {
    lines.push("result: complete");
    return lines.join("\n");
  }
  lines.push(`result: incomplete (${report.uncited.length} uncited change(s))`);
  for (const item of report.uncited) {
    const label = item.pullRequest ? `#${item.pullRequest}` : item.commit;
    lines.push(`- ${label} ${item.subject}`);
  }
  if (report.unnamedSkills.length) lines.push(`note: ${report.unnamedSkills.length} added skill(s) are described only in groups: ${report.unnamedSkills.join(", ")}`);
  return lines.join("\n");
}

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  const options = parseArgs(argv);
  const root = path.resolve(__dirname, "../..");
  const report = audit(root, options);
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else console.log(formatReport(report));
  return report.complete || options.soft ? 0 : 1;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { audit, parseArgs, formatReport, USAGE };
