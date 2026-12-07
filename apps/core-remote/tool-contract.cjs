const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { canonicalJson } = require("../../tools/lib/aas-v1/canonical-json");

// Complete canonical tools/list for the selected release runtime.
const legacyHashes = [
  "b75ca52eca7eff17f9c27521c8cb5ba07766fbab01e4ef29bc24e3e42e61d385",
  "c8f02da2679334160bed3c540bf8b9acf861a3252a5dc7ce14b3855125209271",
];
const topicHashes = [
  "1afe38d0302a8b4e7d1bffe64bb7f343d92c67a54baac43fb4f89541047e60b6",
  "5c9893cb8d790a32946d1248052d3be46ae4417c375c0263fde9d6df6e08a1b2",
];

function assertToolContract(tools, product = false) {
  assert.equal(tools.length, product ? 10 : 9);
  const hash = createHash("sha256").update(canonicalJson(tools)).digest("hex");
  const hashes = require("./dist/build-receipt.json").topicSearch ? topicHashes : legacyHashes;
  assert.equal(hash, hashes[Number(product)], "Published MCP tool definitions changed");
}

module.exports = { assertToolContract };
