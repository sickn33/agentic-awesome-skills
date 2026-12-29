"use strict";

const { execFile } = require("node:child_process");
const { terminalText } = require("./terminal-text");

// One bounded read for the whole dossier. Never poll, request a review or wait
// for this child after the mandatory GitHub and Git reads have finished.
function startSnapshot(repo, numbers, launch = execFile) {
  const [owner, name] = repo.split("/");
  const fields = [...new Set(numbers)].map(n => `
    p${n}: pullRequest(number: ${n}) {
      number headRefOid baseRefOid
      reviews(last: 8) {
        pageInfo { hasPreviousPage }
        nodes { author { __typename login } state commit { oid } url bodyText }
      }
      reviewThreads(last: 40) {
        pageInfo { hasPreviousPage }
        nodes {
          isResolved isOutdated path line
          comments(first: 1) {
            nodes { author { __typename login } originalCommit { oid } url bodyText }
          }
        }
      }
    }`).join("\n");
  const query = `query($owner:String!, $name:String!) {
    repository(owner:$owner, name:$name) { ${fields} }
  }`;
  let child;
  let snapshot;
  try {
    child = launch("gh", ["api", "graphql", "-f", "query=" + query,
      "-f", "owner=" + owner, "-f", "name=" + name],
    { timeout: 10000, maxBuffer: 8 * 1024 * 1024, killSignal: "SIGKILL" },
    (error, stdout) => {
      child = null;
      if (error) return;
      try {
        const response = JSON.parse(stdout);
        if (!response.errors?.length) snapshot = response.data?.repository;
      } catch { /* Optional data is unavailable. */ }
    });
  } catch { /* A missing optional reader cannot block the dossier. */ }
  return () => {
    try { child?.kill("SIGKILL"); } catch { /* Reader may have exited. */ }
    return snapshot;
  };
}

function bot(item) {
  return item?.author?.__typename === "Bot" && item.author.login === "coderabbitai";
}

function excerpt(text, limit) {
  const line = terminalText(text.replace(/\s+/gu, " ").trim());
  return line.length > limit ? line.slice(0, limit) + "…" : line;
}

function codeRabbit(row, snapshot) {
  const result = { advisoryOnly: true, status: "unavailable", findings: [], reviewSummaries: [] };
  const pr = snapshot?.["p" + row.number];
  if (!pr || pr.number !== row.number || pr.headRefOid !== row.head || pr.baseRefOid !== row.base)
    return result;
  const { reviews, reviewThreads } = pr;
  if (!Array.isArray(reviews?.nodes) || !Array.isArray(reviewThreads?.nodes)) return result;
  result.truncated = Boolean(reviews.pageInfo?.hasPreviousPage || reviewThreads.pageInfo?.hasPreviousPage);
  const seen = new Set();
  for (const thread of reviewThreads.nodes) {
    const comment = thread?.comments?.nodes?.[0];
    if (!bot(comment) || comment.originalCommit?.oid !== row.head ||
        thread.isResolved !== false || thread.isOutdated !== false ||
        typeof thread.path !== "string" || typeof comment.bodyText !== "string" ||
        typeof comment.url !== "string" || seen.has(comment.url)) continue;
    seen.add(comment.url);
    result.findings.push({
      path: terminalText(thread.path), line: thread.line,
      excerpt: excerpt(comment.bodyText, 420), url: comment.url,
    });
  }
  // Review summaries also carry findings outside the diff. They may repeat
  // inline or resolved comments, so never count them as open threads.
  for (const review of reviews.nodes) {
    if (!bot(review) || review.commit?.oid !== row.head ||
        review.state !== "COMMENTED" || typeof review.bodyText !== "string" ||
        typeof review.url !== "string") continue;
    result.reviewSummaries.push({
      excerpt: excerpt(review.bodyText.split(/\nReview info\s*\n/u)[0], 900),
      url: review.url,
    });
  }
  result.status = result.findings.length || result.reviewSummaries.length ? "available" : "none-observed";
  return result;
}

module.exports = { startSnapshot, codeRabbit };
