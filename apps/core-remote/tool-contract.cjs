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
  "42190a8362fb5ac469623cc6e0838e33229ce7e3c48ec095163f135b41265446",
  "4073da31551d730de58b5f3f2d29034771cdb97326245fb6026f6b350eb2f6b7",
];

const strictReadHashes = [
  "8b69ccdfbffb93f9a6ee39386d1b95bea98889c0ad150ba296ddab4c7c995658",
  "0ae7b752adf5c55ae542b8f75d234b2b6724ec4f779d110ec4e4b192575b2278",
];

function assertToolContract(tools, product = false) {
  assert.equal(tools.length, product ? 10 : 9);
  const hash = createHash("sha256").update(canonicalJson(tools)).digest("hex");
  const { topicSearch, durableSessions, strictReadIds } = require("./dist/build-receipt.json");
  const hashes = strictReadIds ? strictReadHashes : durableSessions ? topicHashes : topicSearch ? preSnapshotTopicHashes : legacyHashes;
  assert.equal(hash, hashes[Number(product)], "Published MCP tool definitions changed");
}

module.exports = { assertToolContract };
