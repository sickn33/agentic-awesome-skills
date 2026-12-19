import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { encodeTopicShard, readTopicShard } from "../topic-shard.cjs";
import search from "../../../tools/lib/aas-v1/search.js";

function nameOf(bytes) {
  return createHash("sha256").update(bytes).digest("hex") + ".txt";
}

test("topic reads select whole encoded keys, including first and last rows", () => {
  const keys = [
    "api key", "api", "a", "C++", "__proto__", "constructor", "toString",
    'a\n"other"\t[15]', 'text"quoted\\', "数据库", "résumé", "🚀",
  ];
  const entries = keys.map((key, index) => [key, [index * 16 + 1, index * 16 + 4]]);
  const encoded = encodeTopicShard(Object.fromEntries(entries));
  const results = new Map();
  readTopicShard(encoded, nameOf(encoded), [...keys].reverse().concat(["ap", "other", "quoted"]), results);
  assert.deepEqual(results, new Map(entries));
  const subset = new Map();
  readTopicShard(encoded, nameOf(encoded), ["a", "absent"], subset);
  assert.deepEqual(subset, new Map([entries[2]]));
  const empty = encodeTopicShard({});
  readTopicShard(empty, nameOf(empty), ["api"], subset);
  assert.equal(subset.size, 1);
});

test("a missing lookup cannot hide a truncated, stale or invalid shard", () => {
  const data = encodeTopicShard({ api: [2] });
  const result = new Map();
  const altered = encodeTopicShard({ api: [1] });
  assert.throws(() => readTopicShard(altered, nameOf(data), ["other"], result));
  for (const bad of [data.subarray(0, -1), Buffer.from('aas-topic-v2\n'), Buffer.from("{}\n")]) {
    assert.throws(() => readTopicShard(bad, nameOf(bad), ["missing"], result));
  }
  const invalid = Buffer.from('aas-topic-v1\n"api"\tnull\n');
  assert.throws(() => readTopicShard(invalid, nameOf(invalid), ["api"], result));
  assert.equal(result.size, 0);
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
