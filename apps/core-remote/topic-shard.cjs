const { createHash } = require("node:crypto");
const { Buffer } = require("node:buffer");

function topicShard(term, count) {
  return createHash("sha256").update(term).digest().readUInt16BE(0) % count;
}

const header = Buffer.from("aas-topic-v1\n");

function encodeTopicShard(postings) {
  const rows = [header.toString()];
  for (const [term, list] of Object.entries(postings)) {
    rows.push(JSON.stringify(term) + "\t" + JSON.stringify(list) + "\n");
  }
  return Buffer.from(rows.join(""));
}

function readTopicShard(bytes, asset, terms, postings) {
  // Verify the whole shard before interpreting an absent row as no match.
  if (createHash("sha256").update(bytes).digest("hex") + ".txt" !== asset ||
      !bytes.subarray(0, header.length).equals(header) || bytes.at(-1) !== 10) {
    throw Error("Invalid topic shard");
  }
  for (const term of terms) {
    // JSON escapes line feeds and tabs inside strings. Searching for both
    // delimiters distinguishes complete keys from prefixes and substrings.
    const key = Buffer.from("\n" + JSON.stringify(term) + "\t");
    const start = bytes.indexOf(key);
    if (start < 0) continue;
    const value = start + key.length;
    const list = JSON.parse(bytes.toString("utf8", value, bytes.indexOf(10, value)));
    if (!Array.isArray(list)) throw Error("Invalid topic row");
    postings.set(term, list);
  }
}

module.exports = { topicShard, encodeTopicShard, readTopicShard };
