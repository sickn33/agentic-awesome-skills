// The stored positions refer to the unfiltered catalog, including neutral
// discovery rows. The leading slash avoids special object keys.
function literalIndex(table, extra, enabledIds) {
  function prepare(size, queryTokens, requiredTerms, unicode) {
    const tokens = new Map();
    // Both term sets are unique after input normalization, and the build
    // excludes base positions from the supplemental Unicode postings.
    const counts = terms => {
      if (!terms.length) return null;
      const hits = new Uint16Array(size);
      for (const token of terms) {
        const key = "/" + token;
        const positions = Object.hasOwn(table, key) ? table[key] : [];
        const added = unicode && Object.hasOwn(extra, key) && extra[key];
        const list = added ? positions.concat(added) : positions;
        for (const position of list) hits[position]++;
        tokens.set(token, list);
      }
      return hits;
    };
    return { query: counts(queryTokens), required: counts(requiredTerms), tokens };
  }
  return { enabledIds, prepare };
}
module.exports = { literalIndex };
