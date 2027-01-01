"use strict";
const fs = require("node:fs");
const path = require("node:path");
const home = path.join(require("node:os").homedir(), ".local/share/aas-maintenance");
const sections = {
  "exa-radar": ["security", "docsDrift", "seo", "discovery"],
  "upstream-monitor": ["queue", "held", "anomalies"],
};

// Called only after checking the official clean main, never during merge.
function refresh(root, dir = home) {
  if (process.env.CI || !fs.existsSync(path.join(dir, "config.json"))) return;
  const { status } = require("node:child_process").spawnSync(
    "python3", ["-I", "tools/scripts/maintenance_evidence.py"],
    { cwd: root, timeout: 90000, stdio: "ignore" }
  );
  return status === 0 ? "refreshed" : "unavailable";
}

function readReports(dir = home, now = Date.now()) {
  try {
    const file = path.join(dir, "latest.json");
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 6000000 || (stat.mode & 0o077)) return [];
    const reports = JSON.parse(fs.readFileSync(file, "utf8"));
    return reports.filter(r => {
      const age = now - Date.parse(r.observed);
      return age >= 0 && age < 14 * 86400000 && Object.hasOwn(sections, r.source)
        && /^\d{1,20}$/.test(r.run) && typeof r.run === "string" && Array.isArray(r.findings)
        && typeof r.sha === "string" && /^[a-f0-9]{40}$/.test(r.sha)
        && r.findings.every(f => sections[r.source].includes(f.section) && Array.isArray(f.skills)
          && Number.isSafeInteger(f.index) && f.index >= 0
          && Number.isSafeInteger(f.observations) && f.observations >= 1
          && [0, 1, 2, 3, null].includes(f.priority));
    });
  } catch {
    return [];
  }
}

function advisory(reports, trees) {
  const ids = new Set(trees.flatMap(t => [path.posix.basename(t.root), t.root.replace(/^skills\//, "")]));
  const matches = [];
  for (const { source, run, sha, findings } of reports) {
    for (const { section, index, observations, priority, skills } of findings) {
      const affected = skills.filter(id => ids.has(id));
      if (affected.length) matches.push({ source, run, sha, section, index, observations, priority, affected });
    }
  }
  matches.sort((a, b) => (a.priority ?? 4) - (b.priority ?? 4));
  return { advisoryOnly: true, sources: reports.map(r => r.source), total: matches.length, matches: matches.slice(0, 30) };
}

// Independently generated from public catalog text. Never send PR data.
function relatedGuides(trees, dir = home, now = Date.now()) {
  try {
    const file = path.join(dir, "related.json");
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 4000000 || (stat.mode & 0o077)) return [];
    const { observed, sha, related } = JSON.parse(fs.readFileSync(file, "utf8"));
    const age = now - Date.parse(observed);
    if (!(age >= 0 && age < 14 * 86400000) || typeof sha !== "string" || !/^[a-f0-9]{40}$/.test(sha)) return [];
    const valid = id => typeof id === "string" && id.length < 500 &&
      id.split("/").every(p => /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,149}$/.test(p));
    const roots = new Set(trees.map(t => t.root.replace(/^skills\//, "")));
    return [...roots].filter(id => valid(id) && Object.hasOwn(related, id)).flatMap(id =>
      related[id].slice(0, 3).filter(r => valid(r.id) && r.id !== id &&
        Number.isFinite(r.score) && r.score >= 0 && r.score <= 1)
        .map(r => ({ source: id, candidate: r.id, lexicalSimilarity: r.score, sha, advisoryOnly: true })));
  } catch {
    return [];
  }
}

module.exports = { refresh, readReports, advisory, relatedGuides };
