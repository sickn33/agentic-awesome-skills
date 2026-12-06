"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { collectVerifiedCredits } = require("./release_credits.cjs");

const changelogSections = ["New skills", "Improvements", "Security and distribution", "Contributors"];

function validateReleaseChangelog(section, version) {
  const fail = (detail) => {
    throw new Error(`CHANGELOG.md entry for ${version}: ${detail} See the release entry template at the top of CHANGELOG.md.`);
  };
  const [heading, ...body] = section.split(/\r?\n/);
  const expectedHeading = `## [${version}] - `;
  const metadata = /^(\d{4}-\d{2}-\d{2}) - "([^"]+)"$/.exec(heading.slice(expectedHeading.length));
  if (!heading.startsWith(expectedHeading) || !metadata || !metadata[2].trim()) {
    fail('use the heading ## [version] - YYYY-MM-DD - "Release title".');
  }
  const date = new Date(metadata[1]);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== metadata[1]) {
    fail("use a valid release date.");
  }

  const blocks = body.join("\n").trim().split(/^(#{1,6}(?:[ \t]+.*)?)[ \t]*$/m);
  const summary = blocks[0].trim();
  if (!summary || /\n[ \t]*\n|^(?:[-+*>]|\d+[.)])[ \t]/m.test(summary)) {
    fail("start with one short summary paragraph.");
  }
  if (blocks.length === 1) {
    fail("include at least one section.");
  }

  let previous = -1;
  for (let i = 1; i < blocks.length; i += 2) {
    const sectionHeading = blocks[i].trimEnd();
    const index = changelogSections.findIndex((name) => sectionHeading === `### ${name}`);
    if (index === -1) {
      fail(`unexpected heading "${sectionHeading}". Use ${changelogSections.join(", ")}.`);
    }
    if (index <= previous) {
      fail(`"${changelogSections[index]}" is duplicated or out of order.`);
    }
    const entries = blocks[i + 1].replace(/^(?:[ \t]*\n)+/, "").trimEnd();
    if (!/^- [^\s]/.test(entries)) {
      fail(`"${changelogSections[index]}" must start with a bullet entry.`);
    }
    if (entries.split("\n").some((line) => line.trim() && !/^(?:- \S| {2}|\t)/.test(line))) {
      fail(`"${changelogSections[index]}" must contain bullet entries only. Indent any continuation lines.`);
    }
    previous = index;
  }
}

function extractTopChangelogEntry(changelogText, targetVersion = null) {
  // Mask comments with whitespace so text on either side cannot form a new heading.
  const visible = [];
  let cursor = 0;
  for (let start = changelogText.indexOf("<!--"); start !== -1; start = changelogText.indexOf("<!--", cursor)) {
    visible.push(changelogText.slice(cursor, start), " ");
    const end = changelogText.indexOf("-->", start + 4);
    if (end === -1) throw new Error("Unclosed HTML comment in CHANGELOG.md");
    cursor = end + 3;
  }
  visible.push(changelogText.slice(cursor));
  const lines = visible.join("").split(/\r?\n/);
  const headingIndexes = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^## \[(\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?)\] - /.exec(lines[i]);
    if (match) headingIndexes.push({ index: i, version: match[1] });
  }
  if (!headingIndexes.length) {
    throw new Error("CHANGELOG.md does not contain any versioned release heading.");
  }
  const selectedPos = targetVersion
    ? headingIndexes.findIndex((item) => item.version === targetVersion)
    : 0;
  if (selectedPos === -1) {
    throw new Error(`CHANGELOG.md entry for ${targetVersion} not found.`);
  }
  const start = headingIndexes[selectedPos].index;
  const end = selectedPos + 1 < headingIndexes.length ? headingIndexes[selectedPos + 1].index : lines.length;
  return {
    version: headingIndexes[selectedPos].version,
    section: lines.slice(start, end).join("\n").trim(),
  };
}

function sanitizeLine(text) {
  return String(text || "").replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
}

function draftReleaseChangelog(root, options = {}, dependencies = {}) {
  const version = String(options.version || "").trim();
  if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(version)) {
    throw new Error("A valid semantic version is required to draft a changelog entry.");
  }
  const date = String(options.date || new Date().toISOString().slice(0, 10)).trim();
  const parsedDate = new Date(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    throw new Error("A valid YYYY-MM-DD release date is required.");
  }
  const title = sanitizeLine(options.title || `Release ${version} draft`);
  const head = options.head || "HEAD";
  const run = dependencies.run || ((cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: "utf8", timeout: 120000 }).trim());
  const collectCredits = dependencies.collectVerifiedCredits || collectVerifiedCredits;

  const { base, contributors, allPulls } = collectCredits(root, run, { baseTag: options.baseTag, head });
  const diffOutput = run("git", ["diff", "--name-status", "--no-renames", `${base}..${head}`]);
  const addedSkills = [];
  const modifiedSkills = [];
  const removedSkills = [];
  let securityOrDistTouched = false;

  for (const line of diffOutput.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [status, filePath] = line.split("\t");
    if (!filePath) continue;
    const skillMatch = /^skills\/(.+)\/SKILL\.md$/.exec(filePath);
    if (skillMatch) {
      if (status === "A") addedSkills.push(skillMatch[1]);
      else if (status === "M") modifiedSkills.push(skillMatch[1]);
      else if (status === "D") removedSkills.push(skillMatch[1]);
    }
    if (/^(?:tools\/|\.github\/|package\.json$|schemas\/)/.test(filePath)) {
      securityOrDistTouched = true;
    }
  }

  addedSkills.sort();
  modifiedSkills.sort();
  removedSkills.sort();

  const summaryParts = [];
  if (addedSkills.length) summaryParts.push(`adds ${addedSkills.length} catalog skill${addedSkills.length === 1 ? "" : "s"}`);
  if (modifiedSkills.length) summaryParts.push(`updates ${modifiedSkills.length} existing skill${modifiedSkills.length === 1 ? "" : "s"}`);
  if (removedSkills.length) summaryParts.push(`removes ${removedSkills.length} catalog skill${removedSkills.length === 1 ? "" : "s"}`);
  if (allPulls.length) summaryParts.push(`includes ${allPulls.length} merged pull request${allPulls.length === 1 ? "" : "s"} since ${base}`);
  const summary = summaryParts.length
    ? `Draft release notes for v${version}: ${summaryParts.join(", ")}. Review and refine this summary before publishing.`
    : `Draft release notes for v${version} based on changes since ${base}. Review and refine this summary before publishing.`;

  const sections = [];
  if (addedSkills.length) {
    const shown = addedSkills.slice(0, 20).map((id) => `\`${id}\``).join(", ");
    const overflow = addedSkills.length > 20 ? `, and ${addedSkills.length - 20} more` : "";
    sections.push(`### New skills\n\n- Added ${addedSkills.length} skill${addedSkills.length === 1 ? "" : "s"}: ${shown}${overflow}.`);
  }

  const improvementLines = [];
  if (modifiedSkills.length) {
    const shown = modifiedSkills.slice(0, 15).map((id) => `\`${id}\``).join(", ");
    const overflow = modifiedSkills.length > 15 ? `, and ${modifiedSkills.length - 15} more` : "";
    improvementLines.push(`- Refreshed ${modifiedSkills.length} existing skill${modifiedSkills.length === 1 ? "" : "s"}: ${shown}${overflow}.`);
  }
  if (removedSkills.length) {
    const shown = removedSkills.slice(0, 15).map((id) => `\`${id}\``).join(", ");
    const overflow = removedSkills.length > 15 ? `, and ${removedSkills.length - 15} more` : "";
    improvementLines.push(`- Removed ${removedSkills.length} skill${removedSkills.length === 1 ? "" : "s"}: ${shown}${overflow}.`);
  }
  for (const pr of allPulls.slice(0, 20)) {
    const label = sanitizeLine(pr.title) || `PR #${pr.pr}`;
    improvementLines.push(`- ${label} ([#${pr.pr}](${pr.url})).`);
  }
  if (improvementLines.length) {
    sections.push(`### Improvements\n\n${improvementLines.join("\n")}`);
  }

  if (securityOrDistTouched) {
    sections.push("### Security and distribution\n\n- Updated repository tooling, workflows, or distribution metadata since " + base + ".");
  }

  if (contributors.length) {
    const byLogin = new Map();
    for (const item of contributors) {
      if (!byLogin.has(item.login)) byLogin.set(item.login, []);
      byLogin.get(item.login).push(item);
    }
    const creditLines = [...byLogin.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([login, items]) => {
        const links = items.map((item) => `[#${item.pr}](${item.url})`).join(", ");
        return `- Thanks to @${login} (${links}).`;
      });
    sections.push(`### Contributors\n\n${creditLines.join("\n")}`);
  }

  if (!sections.length) {
    sections.push(`### Improvements\n\n- Maintenance changes since ${base}.`);
  }

  const markdown = `## [${version}] - ${date} - "${title}"\n\n${summary}\n\n${sections.join("\n\n")}\n`;
  validateReleaseChangelog(markdown.trim(), version);

  // Verify every external contributor credit is present in the generated draft.
  for (const { pr, login } of contributors) {
    if (
      !new RegExp(`@${login}(?![A-Za-z0-9-])`).test(markdown) ||
      !new RegExp(`https://github[.]com/sickn33/agentic-awesome-skills/pull/${pr}(?![0-9])`).test(markdown)
    ) {
      throw new Error(`Draft changelog failed verified credit check for @${login} #${pr}`);
    }
  }

  return {
    draft: true,
    needsHumanEdit: true,
    version,
    date,
    title,
    baseTag: base,
    head,
    addedSkills,
    modifiedSkills,
    removedSkills,
    verifiedCredits: contributors.map(({ pr, login, url }) => ({ pr, login, url })),
    markdown,
  };
}

function main(argv) {
  const command = argv[0];
  if (command === "validate") {
    let file = path.join(process.cwd(), "CHANGELOG.md");
    let version = null;
    for (let i = 1; i < argv.length; i += 2) {
      if (argv[i] === "--file" && argv[i + 1]) file = path.resolve(argv[i + 1]);
      else if (argv[i] === "--version" && argv[i + 1]) version = argv[i + 1];
      else throw new Error("Usage: release_changelog.cjs validate [--file CHANGELOG.md] [--version X.Y.Z]");
    }
    const text = fs.readFileSync(file, "utf8");
    const entry = extractTopChangelogEntry(text, version);
    validateReleaseChangelog(entry.section, entry.version);
    console.log(JSON.stringify({ valid: true, version: entry.version, file }));
    return;
  }
  if (command === "draft") {
    const options = {};
    let output = null;
    let asJson = false;
    for (let i = 1; i < argv.length; i += 1) {
      const flag = argv[i];
      if (flag === "--json") {
        asJson = true;
      } else if (["--version", "--date", "--title", "--base", "--head", "--output"].includes(flag) && argv[i + 1]) {
        const value = argv[++i];
        if (flag === "--output") output = value;
        else if (flag === "--base") options.baseTag = value;
        else options[flag.slice(2)] = value;
      } else {
        throw new Error("Usage: release_changelog.cjs draft --version X.Y.Z [--date YYYY-MM-DD] [--title TEXT] [--base TAG] [--head REF] [--output FILE] [--json]");
      }
    }
    const result = draftReleaseChangelog(process.cwd(), options);
    const rendered = asJson ? JSON.stringify(result, null, 2) + "\n" : result.markdown;
    if (output) fs.writeFileSync(output, rendered, "utf8");
    else process.stdout.write(rendered);
    return;
  }
  throw new Error("Usage: release_changelog.cjs <draft|validate> ...");
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { validateReleaseChangelog, extractTopChangelogEntry, draftReleaseChangelog };
