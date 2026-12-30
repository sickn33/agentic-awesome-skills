import { test } from "node:test";
import assert from "node:assert/strict";
import coreOrder from "../topic-order.cjs";
import core from "../pure-core.cjs";
import literal from "../literal-index.cjs";
import topic from "../../../tools/lib/aas-v1/topic-index.js";

const { FIELD_METADATA: metadata, FIELD_BODY: body, FIELD_HEADING: heading } = topic;
const skills = ["a", "b", "c", "hidden", "orchard", "orchard-pruning", "z"].map(id => ({
  id, name: id, category: "garden", description: "", triggers: [], tags: id === "b" ? [] : ["fruit"],
}));
const enabled = new Set(skills.map(s => s.id).filter(id => id !== "hidden"));
const catalog = {
  topicOrder: true, discoveryCatalog: { skills }, skills: skills.filter(s => enabled.has(s.id)),
  prepared: literal.literalIndex(k => k === "/orchard" ? [3, 4, 5] : [], {}, enabled),
};
const postings = new Map([
  ["orchard", skills.map((_, i) => i * 16 + (i === 6 ? heading : body))],
  ["pruning", [3, 5].map(i => i * 16 + metadata)],
  ["pear", [0, 1, 3, 4, 5].map(i => i * 16 + body)],
]);
const input = { query: "Orchard", relatedTopics: ["pruning"], matchMode: "topic", availableOnly: true };
function page(patch, source = catalog) {
  return core.searchSkills(source, { ...input, ...patch }, postings);
}

test("readable topic order covers the full union before slicing and never changes the catalog page", () => {
  const full = page({});
  const { relevanceOrder, ...original } = full;
  assert.deepEqual(original, page({}, { ...catalog, topicOrder: false }));
  assert.deepEqual(relevanceOrder, ["orchard", "orchard-pruning", "z", "a", "b", "c"]);
  assert.deepEqual(full.results.map(row => row.id), ["a", "b", "c", "orchard", "orchard-pruning", "z"]);
  for (const limit of [1, 2, 4]) {
    const ids = [];
    let cursor = 0;
    do {
      const current = page({ limit, cursor });
      ids.push(...current.relevanceOrder);
      cursor = current.nextCursor;
    } while (cursor !== null);
    assert.deepEqual(ids, relevanceOrder);
  }
  assert.equal(page({ cursor: 7 }).relevanceOrder, undefined);
  assert.deepEqual(page({ relatedTopics: ["orchard", "pruning", "pruning"] }).relevanceOrder, relevanceOrder);
  assert.deepEqual(page({ requiredTerms: ["pear"], tags: ["fruit"] }).relevanceOrder, ["orchard", "orchard-pruning", "a"]);
  assert.equal(page({ categories: ["absent"] }).relevanceOrder, undefined);
  assert.equal(page({ availableOnly: false }).relevanceOrder, undefined);
  assert.equal(page({ matchMode: "any", relatedTopics: undefined }).relevanceOrder, undefined);
  assert.deepEqual(page({ query: "", relatedTopics: ["orchard", "pruning"] }).relevanceOrder,
    page({ query: "", relatedTopics: ["pruning", "orchard"] }).relevanceOrder);
});

test("literal word coverage respects plurals and exact technical words without opening summaries", () => {
  const rows = skills.map(({ id }) => ({ id, get description() { throw Error("unexpected read"); } }));
  const { topicOrder } = coreOrder;
  const order = topicOrder({ skills: rows, prepared: literal.literalIndex(
    key => key === "/apple" ? [1] : key === "/apples" ? [2] : key === "/c++" ? [2] : [], {},
  ) });
  const normalized = core.normalizeSearchInput({ query: "C++ apples", matchMode: "topic" });
  for (const i of [0, 1, 2]) order.visit(i, 1, body, normalized);
  assert.deepEqual(order.slice(0, 3), ["c", "a", "b"]);
});
