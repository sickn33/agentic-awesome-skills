import { test } from "node:test";
import assert from "node:assert/strict";
import topics from "../topic-shard.cjs";
import search from "../../../tools/lib/aas-v1/search.js";

const { packTopics, openTopics } = topics;

test("binary topic lookup preserves whole keys, wide positions and empty buckets", () => {
  const keys = [
    "api key", "api", "a", "C++", "__proto__", "constructor", "toString",
    'a\n"other"\t[15]', 'text"quoted\\', "数据库", "résumé", "🚀",
  ];
  const entries = keys.map((key, index) => [key, [index * 16 + 1, index * 16 + 4]]);
  entries.push(["wide", [0, 0xffff, 0x10000, 0xffffffff]], ["empty", []]);
  for (const count of [1, 64]) {
    const { bytes, directory } = packTopics(new Map(entries), count);
    const lookup = openTopics(Uint8Array.from(bytes).buffer, directory);
    const terms = [...entries.map(([key]) => key)].reverse().concat(["ap", "other", "quoted", "api"]);
    const results = lookup(terms);
    assert.deepEqual(results, new Map(entries));
    results.get("api")[0] = 100;
    assert.deepEqual(lookup(["api", "absent"]), new Map([entries[1]]));
    assert.deepEqual(lookup([]), new Map());
  }
  assert.equal(openTopics(new ArrayBuffer(0), null), undefined);
});

test("corruption fails closed even when a requested term does not exist", () => {
  const { bytes, directory } = packTopics(new Map([["api", [1, 2]]]), 1);
  const broken = Buffer.from(bytes);
  broken[broken.length - 1] ^= 1;
  const damagedIndex = Buffer.from(bytes);
  damagedIndex[1] ^= 1;
  const unavailable = { code: "AAS_TOPIC_INDEX_UNAVAILABLE", category: "unavailable" };
  for (const input of [broken, bytes.subarray(0, -1), bytes.subarray(0, 2), damagedIndex]) {
    assert.throws(() => openTopics(input, directory)(["other"]), unavailable);
  }
  for (const count of [0, -1, 0.1, 65537]) {
    assert.throws(() => openTopics(bytes, { ...directory, count })(["api"]), unavailable);
  }
  const changed = packTopics(new Map([["api", [3, 4]]]), 1);
  assert.throws(() => openTopics(changed.bytes, directory)(["api"]), unavailable);
  assert.throws(() => packTopics(new Map([["bad\0key", [4]]])));
  for (const value of [-1, 0x100000000, 1.5, NaN]) {
    assert.throws(() => packTopics(new Map([["bad", [value]]]), 1));
  }
  assert.throws(() => packTopics(new Map(), 0));
});

test("hosted topic masks preserve duplicate postings, zero masks and page boundaries", () => {
  const skills = ["alpha", "beta", "gamma", "delta"].map(id => ({
    id, name: id, description: "API design", category: "development", tags: [], triggers: [],
  }));
  const catalog = { skills };
  const lookup = new Map([["api", [1, 2, 4, 8, 16, 49]], ["design", [2, 17, 34, 52]]]);
  const input = { query: "api", matchMode: "topic", limit: 1 };
  for (const args of [
    input, { ...input, cursor: 1 }, { ...input, cursor: 3 },
    { ...input, relatedTopics: ["design"], requiredTerms: ["api"], limit: 4 },
    { ...input, requiredTerms: ["missing"] },
  ]) {
    const expected = search.searchSkills(catalog, args, lookup);
    assert.deepEqual(search.searchSkills(catalog, args, lookup, {}), expected);
  }
  const all = search.searchSkills(catalog, { ...input, limit: 4 }, lookup, {});
  assert.deepEqual(all.results.map(row => row.id), ["alpha", "beta", "delta"]);
  assert.deepEqual(all.results[0].matchedFields, ["metadata", "headings", "body", "repeated"]);
  assert.deepEqual(all.results[1].matchedFields, []);
});

test("hosted candidates keep the union of topics and the full intersection with required terms", () => {
  const skills = ["a", "b", "c", "d", "e"].map(id => ({
    id, name: id, description: "API design", category: "development", tags: [], triggers: [],
  }));
  const catalog = { skills: skills.slice(0, 3), discoveryCatalog: { skills } };
  const postings = new Map([
    ["api design", [1, 17, 33, 49]], ["design principle", [1, 49]],
    ["database", [33, 33, 65]], ["required", [1, 33, 49, 65]], ["only", [49]],
  ]);
  const input = {
    query: "api design principles", relatedTopics: ["database", "unmatched term"],
    matchMode: "topic", requiredTerms: ["required"], limit: 2,
  };
  for (const extras of [{}, { cursor: 2 }, { availableOnly: true }, { requiredTerms: ["only"] },
    { requiredTerms: ["absent"] }, { categories: ["none"] }, { query: "not found" }]) {
    const args = { ...input, ...extras };
    const expected = search.searchSkills(catalog, args, postings);
    assert.deepEqual(search.searchSkills(catalog, args, postings, {}), expected);
  }
  assert.equal(search.searchSkills(catalog, input, postings, {}).catalogTotalMatches, 4);
});
