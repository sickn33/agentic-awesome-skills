"use strict";

const { spawn } = require("node:child_process");
const path = require("node:path");

const reader = path.resolve(__dirname, "../scripts/skillspector_snapshot.py");
const unavailable = status => ({ advisoryOnly: true, status, findings: [] });

// A single deadline covers the queue. Never drain it after the required reads.
function startSkillSpector(repo, numbers, launch = spawn) {
  const pending = [...new Set(numbers)];
  const active = new Set();
  const results = new Map();
  let stopped = false;
  function cancel(child) {
    try {
      if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGKILL");
      else child.kill("SIGKILL");
    } catch { /* Already exited. */ }
  }
  function stop() {
    stopped = true;
    for (const child of active) cancel(child);
    active.clear();
  }
  const timer = setTimeout(stop, 10000);
  function next() {
    if (stopped || !pending.length) return;
    const number = pending.shift();
    let child;
    try {
      child = launch("python3", ["-I", reader, String(number)], {
        detached: process.platform !== "win32", stdio: ["ignore", "pipe", "ignore"],
      });
    } catch {
      results.set(number, { status: "error" });
      return next();
    }
    active.add(child);
    let output = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", chunk => {
      if (output.length + chunk.length > 512 * 1024) cancel(child);
      else output += chunk;
    });
    child.on("error", () => results.set(number, { status: "error" }));
    child.on("close", code => {
      if (!active.delete(child)) return;
      try {
        results.set(number, code === 0 ? JSON.parse(output) : { status: "error" });
      } catch { results.set(number, { status: "error" }); }
      next();
    });
  }
  if (repo === "sickn33/agentic-awesome-skills") {
    for (let i = 0; i < 4; i++) next();
  }
  return () => {
    clearTimeout(timer);
    stop();
    return results;
  };
}

function skillSpector(row, result, { branch, roots, workflowChanged }) {
  if (!result) return unavailable("unavailable");
  if (workflowChanged || (result.head && result.head !== row.head)) return unavailable("mismatch");
  if (!result.skills && ["expired", "absent", "error"].includes(result.status)) return unavailable(result.status);
  if (result.pr !== row.number || result.head !== row.head || result.mergeBase !== row.mergeBase ||
      result.headRepository !== row.headRepository || result.branch !== branch ||
      !Array.isArray(result.skills) || !Array.isArray(result.findings)) return unavailable("mismatch");
  const files = new Set(row.skills.flatMap(s => s.files.map(f => f.path)));
  const reported = result.skills.map(s => s.root);
  if (reported.some((root, index) => roots[index] !== root) ||
      result.findings.some(f => f.path.split("/").length > 2 && !files.has(f.path)))
    return unavailable("mismatch");
  const status = result.status === "error" || reported.length === roots.length ? result.status : "partial";
  return { ...result, status, advisoryOnly: true };
}

module.exports = { startSkillSpector, skillSpector };
