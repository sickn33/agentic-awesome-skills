#!/usr/bin/env node
"use strict";

// Audits one CHANGELOG release entry against the actual tag range it describes.
// Reports user-facing pull requests that the entry never links and catalog skills
// that the entry never names, so a release note cannot silently omit half a range.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { extractTopChangelogEntry } = require("./release_changelog.cjs");

const SEMVER = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const BOOKKEEPING = [
  /^chore: release v?\d+\.\d+\.\d+(?:-[\w.-]+)?(?: \(#\d+\))?$/i,
  /^chore\(core\): record Core review decisions\b/i,
  /^(?:feat(?:\(skills\))?: )?consolidate \d+ reviewed (?:skill )?(?:PRs|pull requests)\b/i,
  /^feat: consolidate reviewed PR batch\b/i,
  /^docs: draft .*release notes/i,
  /^chore\((?:policy|maintainers)\): (?:record|bind) (?:the )?reviewed .+ repin\b/i,
  /^docs\(changelog\):/i,
  /^docs: set the next release version/i,
];
const USAGE = [
  "Usage: node tools/scripts/changelog_coverage.cjs --version X.Y.Z [--ref REF] [--base TAG] [--file PATH] [--json] [--soft]",
  "",
  "  --version  release version whose CHANGELOG entry is audited (required)",
  "  --ref      end of range (default: v<version> when it exists, else HEAD)",
  "  --base     previous tag (default: highest older reachable version, stable only for stable releases)",
  "  --file     read this changelog instead of the ref's copy (untagged drafts default to working-tree CHANGELOG.md)",
  "  --json     print the report as JSON",
  "  --soft     always exit 0; gaps are still reported",
].join("\n");

function validVersion(value) {
  if (!SEMVER.test(value)) return false;
  const separator = value.indexOf("-");
  return separator < 0 || !value.slice(separator + 1).split(".").some(part => /^0\d+$/.test(part));
}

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
    if (!["--version", "--ref", "--base", "--file"].includes(flag)) throw new Error(`Unknown option: ${flag}`);
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for ${flag}`);
    options[flag.slice(2)] = value;
    index += 1;
  }
  if (!options.version) throw new Error("--version is required");
  if (!validVersion(options.version)) throw new Error(`Invalid semantic version: ${options.version}`);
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

// SemVer compares numeric identifiers numerically and prerelease text as ASCII.
function compareVersions(left, right) {
  const parts = version => version.replace("-", ".").split(".");
  const a = parts(left);
  const b = parts(right);
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] === b[i]) continue;
    const numericA = /^\d+$/.test(a[i]);
    const numericB = /^\d+$/.test(b[i]);
    if (numericA && numericB) return BigInt(a[i]) < BigInt(b[i]) ? -1 : 1;
    if (numericA !== numericB) return numericA ? -1 : 1;
    return a[i] < b[i] ? -1 : 1;
  }
  if (a.length === b.length) return 0;
  if (a.length === 3 || b.length === 3) return b.length - a.length;
  return a.length - b.length;
}

function previousTag(root, ref, version, tagged) {
  const tags = git(root, ["tag", "--merged", ref, "--list", "v*"]).split("\n");
  const atRelease = tagged && git(root, ["rev-parse", ref + "^{commit}"]) ===
    git(root, ["rev-parse", "refs/tags/v" + version + "^{commit}"]);
  const sameCommit = new Set(atRelease ? git(root, ["tag", "--points-at", ref]).split("\n") : []);
  const candidates = tags.filter(tag => {
    const value = tag.slice(1);
    return validVersion(value) && !sameCommit.has(tag) &&
      (version.includes("-") || !value.includes("-")) && compareVersions(value, version) < 0;
  });
  return candidates.sort((a, b) => compareVersions(b.slice(1), a.slice(1)))[0];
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
  // Require the full nested ID. A leaf may belong to several groups.
  return new RegExp(`(^|[^a-z0-9/-])(?:skills/)?${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:/SKILL[.]md)?([^a-z0-9/-]|$)`, "i").test(entry);
}

function addedSkills(root, base, ref) {
  const diff = base ? ["diff", base, ref] : ["diff-tree", "--root", "-r", "--no-commit-id", ref];
  return git(root, [...diff, "--diff-filter=A", "--name-only", "--", "skills"])
    .split("\n")
    .filter(Boolean)
    .map(file => /^skills\/(.+)\/SKILL\.md$/.exec(file)?.[1])
    .filter(Boolean)
    .sort();
}

function audit(root, options) {
  const tag = `v${options.version}`;
  const tagged = refExists(root, `refs/tags/${tag}`);
  const ref = options.ref || (tagged ? tag : "HEAD");
  const base = options.base || previousTag(root, ref, options.version, tagged);
  if (!base || !base.startsWith("v") || !validVersion(base.slice(1))) {
    throw new Error(`Unable to resolve the previous tag for ${ref}`);
  }

  const file = options.file || (!options.ref && !tagged ? "CHANGELOG.md" : null);
  const changelogText = file
    ? fs.readFileSync(path.resolve(root, file), "utf8")
    : git(root, ["show", `${ref}:CHANGELOG.md`]);
  const entry = extractTopChangelogEntry(changelogText, options.version).section;
  const linked = linkedPullRequests(entry);

  const commits = git(root, ["log", "--first-parent", "--format=%h%x09%P%x09%s", `${base}..${ref}`])
    .split("\n")
    .filter(Boolean)
    .map(line => {
      const [hash, parents, ...rest] = line.split("\t");
      return { hash, parent: parents.split(" ")[0], subject: rest.join("\t") };
    });

  const uncited = [];
  for (const commit of commits) {
    if (isBookkeeping(commit.subject)) continue;
    const number = Number(/\(#(\d+)\)$/.exec(commit.subject)?.[1] || 0);
    if (number && linked.has(number)) continue;
    const skills = addedSkills(root, commit.parent, commit.hash);
    if (skills.length && skills.every(id => namesSkill(entry, id))) continue;
    uncited.push({
      commit: commit.hash,
      pullRequest: number || null,
      subject: commit.subject,
      unnamedSkills: skills.filter(id => !namesSkill(entry, id)),
    });
  }

  const additions = addedSkills(root, base, ref);
  const unnamedSkills = additions.filter(id => !namesSkill(entry, id));

  return {
    schemaVersion: 1,
    version: options.version,
    ref,
    base,
    commits: commits.length,
    bookkeeping: commits.filter(commit => isBookkeeping(commit.subject)).length,
    linkedPullRequests: linked.size,
    addedSkills: additions,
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
  if (report.unnamedSkills.length) lines.push(`note: ${report.unnamedSkills.length} added skill(s) not named: ${report.unnamedSkills.join(", ")}`);
  if (report.complete) {
    lines.push("result: all changes accounted for");
    return lines.join("\n");
  }
  lines.push(`result: incomplete (${report.uncited.length} uncited change(s))`);
  for (const item of report.uncited) {
    const label = item.pullRequest ? `#${item.pullRequest}` : item.commit;
    lines.push(`- ${label} ${item.subject}`);
  }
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
