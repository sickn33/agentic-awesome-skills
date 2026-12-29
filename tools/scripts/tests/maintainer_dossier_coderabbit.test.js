const assert = require("node:assert/strict");
const { startSnapshot, codeRabbit } = require("../../lib/coderabbit-dossier");
const { buildDossier } = require("../maintainer_dossier.cjs");

const repo = "example/repo";
const head = "b".repeat(40), base = "a".repeat(40);
const row = { number: 42, head, base };
const author = { __typename: "Bot", login: "coderabbitai" };
const comment = {
  author, originalCommit: { oid: head }, bodyText: "Check source\n\u001b[31m\u202e" + "x".repeat(800),
  url: "https://github.com/example/repo/pull/42#discussion_r123",
};
const thread = {
  path: "skills/test/SKILL.md", line: 12, isResolved: false, isOutdated: false,
  comments: { nodes: [comment] },
};
const review = {
  author, commit: { oid: head }, state: "COMMENTED", bodyText: "Outside diff\nReview info\nmetadata",
  url: "https://github.com/example/repo/pull/42#pullrequestreview-123",
};
const pr = {
  number: 42, headRefOid: head, baseRefOid: base,
  reviewThreads: { nodes: [thread, thread], pageInfo: { hasPreviousPage: true } },
  reviews: { nodes: [review] },
};
const snapshot = { p42: pr };
const data = codeRabbit(row, snapshot);
assert.equal(data.advisoryOnly, true);
assert.equal(data.status, "available");
assert.equal(data.truncated, true);
assert.equal(data.findings.length, 1);
assert.ok(data.findings[0].excerpt.length <= 421);
assert.doesNotMatch(data.findings[0].excerpt, /[\n\u001b\u202e]/);
assert.deepEqual(data.reviewSummaries, [{ url: review.url, excerpt: "Outside diff" }]);
for (const override of [{ number: 1 }, { headRefOid: base }, { baseRefOid: head }, { reviews: null }]) {
  assert.equal(codeRabbit(row, { p42: { ...pr, ...override } }).status, "unavailable");
}

const untrusted = { ...author, __typename: "User" };
const otherBot = { ...author, login: "other" };
const stale = { ...comment, originalCommit: { oid: base }, commit: { oid: head } };
const ignored = codeRabbit(row, { p42: {
  ...pr,
  reviewThreads: { nodes: [
    { ...thread, isResolved: true }, { ...thread, isOutdated: true },
    ...[stale, null, { ...comment, author: untrusted }, { ...comment, author: otherBot }]
      .map(first => ({ ...thread, comments: { nodes: [first, comment] } })),
  ] },
  reviews: { nodes: [
    { ...review, state: "DISMISSED" }, { ...review, commit: { oid: base } },
    { ...review, author: untrusted }, { ...review, author: otherBot },
  ] },
} });
assert.equal(ignored.status, "none-observed");
assert.deepEqual(ignored.findings, []);
assert.deepEqual(ignored.reviewSummaries, []);

async function testCollection() {
  const commands = [];
  const run = (cmd, args) => {
    commands.push(cmd);
    if (cmd === "gh") return JSON.stringify({
      base: { ref: "main", sha: base }, head: { sha: head, repo: { full_name: "fork/repo" } },
    });
    if (args[0] === "merge-base") return base;
    if (args[0] === "diff") return Buffer.alloc(0);
    assert.equal(args[0], "fetch");
  };
  let launches = 0, kills = 0;
  const slow = (target, prs) => startSnapshot(target, prs, (cmd, args, options) => {
    launches++;
    assert.equal(commands.length, 0);
    assert.equal(cmd, "gh");
    assert.deepEqual(args.slice(0, 2), ["api", "graphql"]);
    assert.match(args[3], /p42: pullRequest[\s\S]*p43: pullRequest/);
    assert.ok(options.timeout > 0);
    // Never call back. The normal dossier must finish regardless.
    return { kill() { kills++; } };
  });
  const result = await buildDossier([42, 43], repo, run, slow);
  assert.equal(launches, 1);
  assert.equal(kills, 1);
  assert.equal(commands.filter(cmd => cmd === "gh").length, 4);
  assert.equal(result.reviewed, false);
  assert.ok(result.prs.every(p => !p.reviewed && p.codeRabbit.status === "unavailable"));
  for (const [err, payload, expected] of [
    [null, JSON.stringify({ data: { repository: snapshot } }), "available"],
    [new Error("denied"), "", "unavailable"],
    [null, "{", "unavailable"],
    [null, JSON.stringify({ errors: [{}], data: { repository: snapshot } }), "unavailable"],
  ]) {
    const start = (target, prs) => startSnapshot(target, prs, (_cmd, _args, _options, callback) => {
      queueMicrotask(() => callback(err, payload));
      return { kill() { assert.fail("reader finished"); } };
    });
    const report = await buildDossier([42], repo, run, start);
    assert.equal(report.prs[0].codeRabbit.status, expected);
    assert.equal(report.prs[0].reviewed, false);
    assert.deepEqual(report.prs[0].policy, result.prs[0].policy);
  }
  await assert.rejects(buildDossier([42], repo, () => { throw Error("required read failed"); },
    () => () => { kills++; }), /required read failed/);
  assert.equal(kills, 2);
}
testCollection().then(() => console.log("CodeRabbit advisory dossier tests passed"));
