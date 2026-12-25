const { createHash } = require("node:crypto");
const { Buffer } = require("node:buffer");

// Each directory slot stores a page end offset and the page's full SHA-256.
// Keep the directory digest in the Worker code, separate from the data module.
const SLOT = 4 + 32;
const hash = bytes => createHash("sha256").update(bytes).digest();
const pageFor = (term, count) => hash(term).readUInt16BE(0) % count;
const validCount = count => Number.isInteger(count) && count >= 1 && count <= 65536;

function encodePage(rows) {
  // A page starts with its key count, posting width and n+1 record offsets.
  // Sort by UTF-8 bytes so the reader need not decode neighboring terms.
  rows.sort(([left], [right]) => left.compare(right));
  let width = 2, keyBytes = 0, postings = 0;
  for (const [key, list] of rows) {
    keyBytes += key.length + 1;
    postings += list.length;
    for (const entry of list) {
      if (!Number.isInteger(entry) || entry < 0 || entry > 0xffffffff) throw Error("Invalid topic posting");
      if (entry > 0xffff) width = 4;
    }
  }
  let offset = 5 + 4 * (rows.length + 1);
  const bytes = Buffer.alloc(offset + keyBytes + width * postings);
  bytes.writeUInt32LE(rows.length);
  bytes[4] = width;
  for (const [index, [key, list]] of rows.entries()) {
    bytes.writeUInt32LE(offset, 5 + 4 * index);
    offset += key.copy(bytes, offset) + 1; // Zero terminates the key.
    for (const entry of list) offset = bytes.writeUIntLE(entry, offset, width);
  }
  bytes.writeUInt32LE(offset, 5 + 4 * rows.length);
  return bytes;
}

function packTopics(index, count = 8192) {
  if (!validCount(count)) throw Error("Invalid topic page count");
  const groups = Array.from({ length: count }, () => []);
  for (const [term, list] of index) {
    if (typeof term !== "string" || term.includes("\0")) throw Error("Invalid topic key");
    const key = Buffer.from(term);
    groups[pageFor(key, count)].push([key, list]);
  }
  const header = Buffer.alloc(count * SLOT);
  const pages = groups.map(encodePage);
  let end = header.length;
  for (const [i, page] of pages.entries()) {
    end += page.length;
    header.writeUInt32LE(end, i * SLOT);
    hash(page).copy(header, i * SLOT + 4);
  }
  return { bytes: Buffer.concat([header, ...pages]), directory: { count, digest: hash(header).toString("hex") } };
}

function readPage(bytes, terms, result) {
  const offset = i => bytes.readUInt32LE(5 + 4 * i);
  const width = bytes[4];
  for (const term of terms) {
    const key = Buffer.from(term);
    let low = 0, high = bytes.readUInt32LE(0);
    while (low < high) {
      const mid = (low + high) >>> 1;
      const start = offset(mid), end = bytes.indexOf(0, start);
      const order = key.compare(bytes, start, end);
      if (order < 0) high = mid;
      else if (order > 0) low = mid + 1;
      else {
        const list = [], stop = offset(mid + 1);
        for (let at = end + 1; at < stop; at += width) list.push(bytes.readUIntLE(at, width));
        result.set(term, list);
        break;
      }
    }
  }
}

function openTopics(data, directory) {
  if (!directory) return undefined;
  const bytes = Buffer.from(data);
  const { count, digest } = directory;
  const header = bytes.subarray(0, count * SLOT);
  const valid = validCount(count) && header.length === count * SLOT && hash(header).toString("hex") === digest
    && header.readUInt32LE((count - 1) * SLOT) === bytes.length;
  return function lookup(terms) {
    try {
      if (!valid) throw Error("Invalid topic directory");
      const groups = new Map(), result = new Map();
      for (const term of terms) {
        const page = pageFor(term, count);
        if (!groups.has(page)) groups.set(page, []);
        groups.get(page).push(term);
      }
      for (const [page, keys] of groups) {
        const slot = page * SLOT;
        const start = page ? header.readUInt32LE(slot - SLOT) : header.length;
        const block = bytes.subarray(start, header.readUInt32LE(slot));
        // A missing key is a valid result only after verifying the whole page.
        if (!hash(block).equals(header.subarray(slot + 4, slot + SLOT))) throw Error("Invalid topic page");
        readPage(block, keys, result);
      }
      return result;
    } catch {
      const error = new Error("Topic index unavailable");
      error.code = "AAS_TOPIC_INDEX_UNAVAILABLE";
      error.category = "unavailable";
      throw error;
    }
  };
}

module.exports = { packTopics, openTopics };
