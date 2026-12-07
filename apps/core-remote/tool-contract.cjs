const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { canonicalJson } = require("../../tools/lib/aas-v1/canonical-json");

// Complete canonical tools/list for the selected release runtime.
const legacyHashes = [
  "b75ca52eca7eff17f9c27521c8cb5ba07766fbab01e4ef29bc24e3e42e61d385",
  "c8f02da2679334160bed3c540bf8b9acf861a3252a5dc7ce14b3855125209271",
];
const topicHashes = [
  "015effb385cdf2ad30431c199c6f1b790a63eea9c2ccdb6b2cb8d6983f8d216a",
  "3d7fa2daab82d4c2b6fae2e580ae59b2a9a1e6b547e800dc159286bce4dc3247",
];

function assertToolContract(tools, product = false) {
  assert.equal(tools.length, product ? 10 : 9);
  const hash = createHash("sha256").update(canonicalJson(tools)).digest("hex");
  const hashes = require("./dist/build-receipt.json").topicSearch ? topicHashes : legacyHashes;
  assert.equal(hash, hashes[Number(product)], "Published MCP tool definitions changed");
}

module.exports = { assertToolContract };
