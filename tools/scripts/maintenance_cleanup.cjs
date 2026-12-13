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

function collect() {
  const run = (cmd, ...args) => execFileSync(cmd, args, {
    cwd: path.resolve(__dirname, "../.."), encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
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
  return inventory({local, remote, worktrees: git("worktree", "list", "--porcelain", "-z"),
    pulls: pages("pulls?state=open&per_page=100")});
}

if (require.main === module) console.log(JSON.stringify(collect(), null, 2));
module.exports = {inventory};
