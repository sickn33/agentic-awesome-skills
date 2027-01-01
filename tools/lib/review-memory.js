"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const home = path.join(require("node:os").homedir(), ".local/share/aas-maintenance");
const sources = ["codeRabbit", "skillSpector", "chainguard"];
const digest = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");

// Keep excerpts in the current private dossier only. Different skill trees
// and scanner revisions must never silently inherit a previous disposition.
function observe(row, scanners) {
  const files = new Map();
  for (const tree of row.skills) {
    for (const f of tree.files) if (f.sha256) files.set(f.path, [tree.tree, f.sha256]);
  }
  const items = new Map();
  const scans = sources.map(source => {
    const snapshot = row[source];
    for (const f of snapshot.findings) {
      if (typeof f.path !== "string" || f.path.length > 500 ||
          !/^[a-zA-Z0-9_.@+/-]+$/.test(f.path) ||
          f.path.split("/").some(part => !part || part === "." || part === "..")) continue;
      const line = Number.isSafeInteger(f.line) && f.line > 0 ? f.line : 0;
      const scope = files.get(f.path) || [row.head];
      const key = digest([source, f.path, line, scope, scanners[source],
        f.rule, f.pattern, f.context, f.message, f.excerpt, f.explanation]);
      const id = digest([row.number, row.head, row.base, key]);
      f.observationId = id;
      items.set(id, { id, key, source, path: f.path, line });
    }
    return { source, status: snapshot.status, count: snapshot.findings.length,
      summaries: snapshot.reviewSummaries?.length || 0 };
  });
  return { pr: row.number, head: row.head, base: row.base, scans, items: [...items.values()] };
}

function privateFile(file, limit) {
  const st = fs.lstatSync(file);
  return st.isFile() && st.size <= limit && !(st.mode & 0o077) && st.uid === process.getuid();
}

function remember(rows, scanners, dir = home) {
  try {
    const st = fs.lstatSync(dir);
    if (!st.isDirectory() || st.uid !== process.getuid() || (st.mode & 0o077) ||
        !privateFile(path.join(dir, "reviews.enabled"), 64)) return;
    let history = [];
    const file = path.join(dir, "review-memory.json");
    if (fs.existsSync(file) && privateFile(file, 16000000)) {
      const cache = JSON.parse(fs.readFileSync(file, "utf8"));
      const age = Date.now() - Date.parse(cache.updated);
      if (age >= 0 && age < 14 * 86400000 && Array.isArray(cache.decisions)) history = cache.decisions;
    }
    for (const row of rows) {
      const record = observe(row, scanners(row));
      const prior = new Map(history.map(d => [d.key, d]));
      row.reviewMemory = { advisoryOnly: true, prior: record.items.flatMap(item => {
        const d = prior.get(item.key);
        if (!d || d.source !== item.source || !Number.isSafeInteger(d.pr) ||
            !/^[a-f0-9]{40}$/.test(d.head) || !/^[a-z_]{1,40}$/.test(d.reason) ||
            !["confirmed","false_positive","reopen"].includes(d.verdict)) return [];
        return [{ observationId: item.id, source: item.source, previousPR: d.pr,
          previousHead: d.head, verdict: d.verdict, reason: d.reason, recheckRequired: true }];
      }) };
      const spool = path.join(dir, "review-" + digest(record) + ".pending");
      const data = JSON.stringify(record);
      if (Buffer.byteLength(data) > 1024 * 1024) continue;
      const temp = path.join(dir, crypto.randomUUID() + ".tmp");
      fs.writeFileSync(temp, data, { mode: 0o600, flag: "wx" });
      fs.renameSync(temp, spool);
    }
    // Only the separately installed private bridge has database access.
    const bridge = path.join(dir, "review_memory.py");
    if (dir === home && privateFile(bridge, 100000)) {
      const child = spawn("python3", ["-I", bridge, "sync"], {
        stdio: "ignore", detached: true, cwd: dir,
      });
      child.on("error", () => {});
      child.unref();
    }
  } catch { /* Optional, locally queued reports can be retried independently. */ }
}

module.exports = { observe, remember };
