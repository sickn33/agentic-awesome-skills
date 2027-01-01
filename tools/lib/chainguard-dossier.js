"use strict";

const { execFile } = require("node:child_process");
const { terminalText } = require("./terminal-text");
const name = "presubmit / ci / skill-review";
const repo = "sickn33/agentic-awesome-skills";
const empty = status => ({ advisoryOnly: true, status, findings: [] });

// Start on the observed SHA. No polling, scans, or waiting after mandatory reads.
function startChecks(repository, launch = execFile) {
  const active = new Set(), data = new Map();
  let stopped = false;
  function stop() {
    stopped = true;
    for (const child of active) {
      try { child.kill("SIGKILL"); } catch { /* Already exited. */ }
    }
    active.clear();
  }
  const timer = setTimeout(stop, 10000);
  function get(path, done) {
    if (stopped || active.size >= 4) return;
    try {
      const child = launch("gh", ["api", "repos/" + repo + "/" + path],
        { timeout: 8000, maxBuffer: 2 * 1024 * 1024, killSignal: "SIGKILL" },
        (error, stdout) => {
          active.delete(child);
          if (!error && !stopped) {
            try { done(JSON.parse(stdout)); } catch { /* Missing evidence. */ }
          }
        });
      active.add(child);
    } catch { /* Advisory only. */ }
  }
  return {
    read(head) {
      if (repository !== repo || !/^[0-9a-f]{40}$/.test(head)) return;
      get("commits/" + head + "/check-runs?app_id=210473&filter=all&per_page=100", result => {
        if (!Array.isArray(result.check_runs) || result.total_count !== result.check_runs.length) return;
        const run = result.check_runs.filter(r => r.name === name && r.app?.id === 210473 &&
          r.app.slug === "chainguard" && r.head_sha === head && Number.isSafeInteger(r.id))
          .sort((a,b) => b.id - a.id)[0];
        if (!run) return data.set(head, empty("absent"));
        if (run.status !== "completed") return data.set(head, empty("pending"));
        const count = run.output?.annotations_count;
        if (!Number.isSafeInteger(count) || count < 0) return;
        const save = items => {
          if (!Array.isArray(items) || items.length !== Math.min(count, 100)) return;
          data.set(head, { advisoryOnly: true, run: run.id, head, count,
            status: count > 100 || run.conclusion !== "success" ? "partial" : "available",
            findings: items });
        };
        if (count) get("check-runs/" + run.id + "/annotations?per_page=100", save);
        else save([]);
      });
    },
    finish() { clearTimeout(timer); stop(); return data; },
  };
}

function chainguard(row, data) {
  const result = data.get(row.head);
  if (!result) return empty("unavailable");
  if (!result.run) return result;
  const files = new Set(row.skills.flatMap(s => s.files.map(f => f.path)));
  const findings = [];
  for (const item of result.findings) {
    if (!files.has(item?.path) || !Number.isSafeInteger(item.start_line) || item.start_line < 1 ||
        !["notice", "warning", "failure"].includes(item.annotation_level) ||
        typeof item.message !== "string") return empty("mismatch");
    findings.push({ path: item.path, line: item.start_line, severity: item.annotation_level,
      message: terminalText(item.message.slice(0, 420)) });
  }
  return { ...result, findings };
}
module.exports = { startChecks, chainguard };
