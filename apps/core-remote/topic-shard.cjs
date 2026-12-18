const { createHash } = require("node:crypto");

module.exports = function topicShard(term, count) {
  return createHash("sha256").update(term).digest().readUInt16BE(0) % count;
};
