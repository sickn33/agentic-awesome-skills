import { test } from "node:test";
import assert from "node:assert/strict";
import { phraseHints, verifyRetries } from "../phrase-recovery.mjs";
import { normalizeSearchInput } from "../../../tools/lib/aas-v1/search.js";

const page = { totalMatches: 0, catalogTotalMatches: 0, availableMatches: 0 };
const args = { query: "widget filter", matchMode: "topic", availableOnly: true };

test("metadata intersections omit hidden IDs, oversized groups and groups already on the page", () => {
  const skills = Array.from({ length: 8 }, (_, i) => ({ id: "guide-" + i }));
  const positions = skills.map((_, i) => i);
  const tokens = new Map([["widget", positions], ["filter", positions]]);
  const hints = (enabled, visible = new Set()) => phraseHints(args, page, tokens, skills, enabled, visible);
  assert.equal(hints().metadataGroups, undefined);
  const enabled = new Set(["guide-3", "guide-7"]);
  assert.deepEqual(hints(enabled).metadataGroups, [{ words: ["widget", "filter"], ids: [...enabled] }]);
  assert.equal(hints(enabled, enabled).metadataGroups, undefined);
  assert.equal(hints(new Set()).metadataGroups, undefined);
  assert.equal(phraseHints(args, { ...page, catalogTotalMatches: 1 }), undefined);
});

test("retries preserve technical terms and never copy handles or turn related topics into requirements", () => {
  const input = { ...args, query: "C++ APIs", relatedTopics: ["CI/CD deployment"], selectionHandle: "private" };
  const hints = phraseHints(input, { ...page, topicCounts: [
    { topic: "c++ api", count: 0 }, { topic: "ci-cd deployment", count: 0 },
  ] });
  assert.equal(hints.phraseRecovery.length, 2);
  for (const { topic, retry } of hints.phraseRecovery) {
    const normalized = normalizeSearchInput(retry);
    assert.deepEqual([...normalized.queryTokens, ...normalized.requiredTerms], topic.split(" "));
    assert.deepEqual(Object.keys(retry).sort(), ["availableOnly", "matchMode", "query", "requiredTerms"]);
  }
  assert.equal(phraseHints(input, page), undefined);
  const many = Array.from({ length: 16 }, (_, i) => "missing alternative" + i);
  const large = phraseHints({ ...args, relatedTopics: many }, {
    ...page, topicCounts: many.map(topic => ({ topic, count: 0 })),
  });
  assert.equal(large.phraseRecovery, undefined);
});

test("retry checks intersect positions across field masks and enforce endpoint visibility", async () => {
  const skills = [{ id: "hidden" }, { id: "visible" }];
  const enabled = new Set(["visible"]);
  const row = (requiredTerms, availableOnly = true) => ({
    topic: "widget filter", retry: { query: "widget", requiredTerms, availableOnly },
  });
  const rows = [row(["filter"]), row(["filter"], false), row(["price"]), row(["price", "filter"]), row(["missing"])];
  await verifyRetries(rows, terms => {
    assert.deepEqual(terms, ["widget", "filter", "price", "missing"]);
    return new Map([["widget", [1, 17]], ["filter", [2]], ["price", [20]]]);
  }, skills, enabled);
  assert.deepEqual(rows.map(r => !!r.retry), [false, true, true, false, false]);
  assert.equal(rows[0].topic, "widget filter");
  const unavailable = [row(["price"])];
  await verifyRetries(unavailable, () => { throw Error("index unavailable"); }, skills, enabled);
  assert.equal(unavailable[0].retry, undefined);
});
