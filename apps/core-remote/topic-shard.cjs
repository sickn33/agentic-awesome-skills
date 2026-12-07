const { createHash } = require("node:crypto");

module.exports = function topicShard(term) {
  return createHash("sha256").update(term).digest("hex").slice(0, 2);
};
