#!/usr/bin/env node
"use strict";

// Read-only inventory. Ownership, active users and squash provenance need a maintainer.
const {execFileSync} = require("node:child_process");
const path = require("node:path");
const repo = "sickn33/agentic-awesome-skills";

function inventory({local, remote, worktrees, pulls}) {
  const keep = new Set(["main"]);
  for (const pr of pulls) {
    if (pr.state !== "open" || !pr.base?.ref || !pr.head?.ref ||
        pr.base.repo?.full_name !== repo) throw Error("Incomplete open PR inventory");
    // Reserve matching local names even when the head is in a fork.
    keep.add(pr.base.ref);
    keep.add(pr.head.ref);
  }
  const checkouts = worktrees.split("\0\0").filter(Boolean).map((record, i) => {
    const fields = record.split("\0");
    const dir = fields[0].slice("worktree ".length);
    const branch = fields.find(x => x.startsWith("branch refs/heads/"))?.slice(18);
    const locked = fields.some(x => /^locked( |$)/.test(x));
    const reason = i === 0 ? "primary" : locked ? "locked" :
      keep.has(branch) ? "main or open PR" : "review";
    return {dir, branch: branch ?? null, reason};
  });
  if (!checkouts.length || !remote.some(b => b.name === "main")) throw Error("Missing primary checkout or origin/main");
  const branches = [...local, ...remote].map(b => {
    const used = checkouts.some(w => w.branch === b.name);
    const reason = keep.has(b.name) ? "main or open PR" : b.protected ? "protected" :
      used ? "checked out" : "review";
    return {...b, reason};
  });
  return {checkouts, branches};
}

function verifiedHeads(state) {
  const last = state.attempts?.at(-1);
  const rows = last?.result?.pulls;
  if (state.repository !== repo || last?.stage !== "verify" || last.success !== true ||
      !Array.isArray(state.prs) || !state.prs.length || !Array.isArray(rows) ||
      rows.length !== state.prs.length || new Set(state.prs).size !== rows.length ||
      new Set(rows.map(r => r.number)).size !== rows.length ||
      rows.some(r => !Number.isSafeInteger(r.number) || r.number <= 0 ||
        !state.prs.includes(r.number) || !/^[a-f0-9]{40}$/.test(r.head))) {
    throw Error("Expected complete verified source cycle");
  }
  return rows;
}

// Include closed replacements and bot PRs even if there was never a local branch.
function reconcile(rows, lookup, branches) {
  const remaining = [];
  for (const {number, head} of rows) {
    const pr = lookup(number);
    if (pr.number !== number || pr.state !== "closed" || pr.base?.repo?.full_name !== repo ||
        pr.base.ref !== "main" || pr.head?.sha !== head || !pr.head.ref ||
        !pr.head.repo?.full_name) {
      throw Error("Incomplete or changed PR #" + number);
    }
    if (pr.head.repo.full_name !== repo) continue;
    const branch = branches.find(b => b.scope === "origin" && b.name === pr.head.ref);
    if (!branch) continue;
    remaining.push({number, name: branch.name, expected: head, actual: branch.sha,
      reason: branch.sha === head ? branch.reason : "tip changed"});
  }
  return remaining;
}

function collect(args = []) {
  const run = (cmd, ...args) => execFileSync(cmd, args, {
    cwd: path.resolve(__dirname, "../.."), stdio: "pipe", encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    timeout: 120000,
  });
  const git = (...args) => run("git", ...args);
  for (const args of [[], ["--push"]]) {
    const urls = git("remote", "get-url", "--all", ...args, "origin").trim();
    if (![ "https://github.com/" + repo, "git@github.com:" + repo,
           "ssh://git@github.com/" + repo ].includes(urls.replace(/\.git$/, ""))) {
      throw Error("Check origin fetch and push URLs before cleanup");
    }
  }
  const pages = endpoint => JSON.parse(run("gh", "api", "--hostname", "github.com",
    "--paginate", "--slurp", "repos/" + repo + "/" + endpoint)).flat();
  const remote = pages("branches?per_page=100").map(b => {
    if (!b.name || !b.commit?.sha || typeof b.protected !== "boolean") throw Error("Incomplete branch inventory");
    return {scope: "origin", name: b.name, sha: b.commit.sha, protected: b.protected};
  });
  const local = git("for-each-ref", "--format=%(refname:lstrip=2) %(objectname)", "refs/heads")
    .trim().split("\n").filter(Boolean).map(row => {
      const [name, sha] = row.split(" ");
      return {scope: "local", name, sha};
    });
  const report = inventory({local, remote, worktrees: git("worktree", "list", "--porcelain", "-z"),
    pulls: pages("pulls?state=open&per_page=100")});
  if (args.length) {
    if (args[0] !== "--verify-origin" || args.length < 2) throw Error("Expected --verify-origin STATE_DIR ...");
    const rows = args.slice(1).flatMap(dir => verifiedHeads(JSON.parse(
      require("node:fs").readFileSync(path.join(dir, "batch.cycle.json"), "utf8"))));
    const lookup = number => JSON.parse(run("gh", "api", "--hostname", "github.com",
      "repos/" + repo + "/pulls/" + number));
    report.remainingOrigin = reconcile(rows, lookup, report.branches);
  }
  return report;
}

if (require.main === module) {
  const report = collect(process.argv.slice(2));
  console.log(JSON.stringify(report, null, 2));
  if (report.remainingOrigin?.length) process.exitCode = 1;
}
module.exports = {inventory, verifiedHeads, reconcile};
