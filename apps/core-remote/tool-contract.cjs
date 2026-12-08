const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { canonicalJson } = require("../../tools/lib/aas-v1/canonical-json");

// Complete canonical tools/list for the selected release runtime.
const legacyHashes = [
  "b75ca52eca7eff17f9c27521c8cb5ba07766fbab01e4ef29bc24e3e42e61d385",
  "c8f02da2679334160bed3c540bf8b9acf861a3252a5dc7ce14b3855125209271",
];
const preSnapshotTopicHashes = [
  "015effb385cdf2ad30431c199c6f1b790a63eea9c2ccdb6b2cb8d6983f8d216a",
  "42ac6816a415fd42e7aa4f64f8f8f144b70b17581b1851683d0f792dc071905b",
];
const topicHashes = [
  "cb33d835eae61dc5e201bd8a814bb230ff2e563b400f894cd4c6625717067dae",
  "def3309e6d91a471e59cdef7a2c02564b141db8a4d36138b7b4b3512a7567d8c",
];

function assertToolContract(tools, product = false) {
  assert.equal(tools.length, product ? 10 : 9);
  const hash = createHash("sha256").update(canonicalJson(tools)).digest("hex");
  const { topicSearch, durableSessions } = require("./dist/build-receipt.json");
  const hashes = durableSessions ? topicHashes : topicSearch ? preSnapshotTopicHashes : legacyHashes;
  assert.equal(hash, hashes[Number(product)], "Published MCP tool definitions changed");
}

module.exports = { assertToolContract };
