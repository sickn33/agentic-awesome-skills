// A string per block keeps the JS engine from building thousands of objects
// on discovery, list or file requests. Cache only the fixed release blocks.
function literalBlocks(table) {
  const keys = Object.keys(table).sort();
  const blocks = [];
  const size = 48;
  for (let i = 0; i < keys.length; i += size) {
    const rows = keys.slice(i, i + size).map(key => [key, table[key]]);
    blocks.push([keys[i], JSON.stringify(Object.fromEntries(rows))]);
  }
  return blocks;
}

function literalReader(blocks) {
  const decoded = [];
  return key => {
    let low = 0, high = blocks.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (key < blocks[mid][0]) high = mid;
      else low = mid + 1;
    }
    if (!low) return [];
    const page = low - 1;
    const rows = decoded[page] ??= JSON.parse(blocks[page][1]);
    return Object.hasOwn(rows, key) ? rows[key] : [];
  };
}

// The stored positions refer to the unfiltered catalog, including neutral
// discovery rows. The leading slash avoids special object keys.
function literalIndex(readBase, extra, enabledIds) {
  function prepare(size, queryTokens, requiredTerms, unicode) {
    const tokens = new Map();
    // Both term sets are unique after input normalization, and the build
    // excludes base positions from the supplemental Unicode postings.
    const counts = terms => {
      if (!terms.length) return null;
      const hits = new Uint16Array(size);
      for (const token of terms) {
        const key = "/" + token;
        const positions = readBase(key);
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
module.exports = { literalBlocks, literalReader, literalIndex };
