"use strict";

const ontology = require("./ontology.v1.json");
const { normalizeSearchText } = require("./normalize");

// A generic -ses rule would also strip the e from words like databases and responses.
const pluralExceptions = new Map([
  ["aliases", "alias"],
  ["canvases", "canvas"],
  ["statuses", "status"],
  // Allow only explicit short plurals. Stripping every four-letter word
  // would also change protocol and platform names.
  ...["api", "pdf", "url", "sdk", "llm", "cli", "gpu", "cpu"].map(word => [word + "s", word]),
]);
const uninflectedTerms = new Set([
  ...Object.values(ontology.aliases), ...pluralExceptions.values(),
  // Keep product and protocol names distinct, e.g. Canvas vs Canva.
  "ahrefs", "atlas", "canvas", "cosmos", "emacs", "ethers", "https", "jenkins", "keras",
  "macos", "mongodbatlas", "pandas", "polars", "postgres", "rails", "windows",
  "aiops", "chatops", "dataops", "devsecops", "finops", "gitops", "llmops", "mlops", "revops", "secops", "sysops",
]);

// Keep technical identifiers such as .NET, C++, CI/CD and pg_dump intact.
const TOPIC_TERMS = /\.?[\p{L}\p{M}\p{N}]+(?:[./_-][\p{L}\p{M}\p{N}]+)*(?:\+\+|#)?/gu;

function normalizeTopicTerm(term) {
  if (Object.hasOwn(ontology.aliases, term)) return ontology.aliases[term];
  if (pluralExceptions.has(term)) return pluralExceptions.get(term);
  if (!term.endsWith("s") || uninflectedTerms.has(term) || !/^[a-z]{5,}$/u.test(term)
    || /(?:ss|us|is|js)$/u.test(term)) return term;

  // Apply regular suffix rules only when they leave a word of at least four letters.
  let singular = term.slice(0, -1);
  if (/[b-df-hj-np-tv-z]ies$/u.test(term)) {
    singular = term.slice(0, -3) + "y";
  } else if (/(?:[b-df-hj-np-tv-z]ches|shes|sses|xes)$/u.test(term)) {
    singular = term.slice(0, -2);
  }
  if (singular.length < 4) return term;
  return Object.hasOwn(ontology.aliases, singular) ? ontology.aliases[singular] : singular;
}

function topicTerms(value, { splitHyphens = true } = {}) {
  const terms = normalizeSearchText(value).toLowerCase().match(TOPIC_TERMS) || [];
  return terms.flatMap((term) => {
    // Keep aliases and their canonical spellings equivalent.
    if (splitHyphens && term.includes("-") && !/[./_+#]/u.test(term)
      && !Object.hasOwn(ontology.aliases, term) && !uninflectedTerms.has(term)) {
      return term.split("-").map(normalizeTopicTerm);
    }
    return normalizeTopicTerm(term);
  });
}

function topicKeys(terms) {
  if (terms.length < 2) return terms;
  return terms.slice(1).map((term, i) => `${terms[i]} ${term}`);
}

const FIELD_METADATA = 1;
const FIELD_HEADING = 2;
const FIELD_BODY = 4;
const FIELD_REPEATED = 8;
const FIELD_BITS = 4;
const FIELD_MASK = (1 << FIELD_BITS) - 1;
const REPEATED_THRESHOLD = 3;

function decodeTopicPosting(entry) {
  return {
    position: Math.floor(entry / (1 << FIELD_BITS)),
    mask: entry & FIELD_MASK,
  };
}

function formatMatchedFields(mask) {
  const fields = [];
  if (mask & FIELD_METADATA) fields.push("metadata");
  if (mask & FIELD_HEADING) fields.push("headings");
  if (mask & FIELD_BODY) fields.push("body");
  if (mask & FIELD_REPEATED) fields.push("repeated");
  return fields;
}

function splitMarkdownSections(markdown) {
  const withoutFrontmatter = String(markdown ?? "").replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
  const headings = [];
  const bodyLines = [];
  let fence = null;
  for (const line of withoutFrontmatter.split(/\r?\n/u)) {
    if (fence) {
      const close = /^\s*(`{3,}|~{3,})\s*$/.exec(line);
      if (close && close[1][0] === fence.char && close[1].length >= fence.length) fence = null;
      bodyLines.push(line);
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], length: open[1].length };
      bodyLines.push(line);
      continue;
    }
    const heading = /^\s*#{1,6}\s+(.+)$/.exec(line);
    if (heading) headings.push(heading[1]);
    else bodyLines.push(line);
  }
  return { headings, body: bodyLines.join("\n") };
}

// Match TOPIC_TERMS without allocating match arrays for ASCII runs.
function isWord(code) {
  return (code >= 48 && code <= 57) || ((code | 32) >= 97 && (code | 32) <= 122);
}

function isSeparator(code) {
  return code === 46 || code === 47 || code === 45 || code === 95;
}

// Unspaced Han text can contain a short term inside a much longer token.
// Index contiguous spans only, never pairs across punctuation or word breaks.
const HAN = /\p{Script=Han}/u;
const SHORT_HAN = /^(\p{Script=Han}{2})(\p{Script=Han}{1,2})$/u;

function scanTopicFields(fields, wordFor, add) {
  function addHanWord(bit, text, start, end, term) {
    const word = text.slice(start, end);
    if (!HAN.test(word)) return add(bit, term);
    if (!SHORT_HAN.test(word)) add(bit, term);
    // Keep the original mixed token and its Latin components (e.g. HTML格式).
    for (const [part] of word.matchAll(/[\p{Script=Latin}\p{N}][\p{Script=Latin}\p{N}\p{M}]*(?:\+\+|#)?/gu)) {
      add(bit, wordFor(part, 0, part.length));
    }
    for (const [run] of word.matchAll(/\p{Script=Han}{2,}/gu)) {
      const chars = [...run];
      if (run === word && chars.length === 2) continue;
      for (let i = 0; i + 1 < chars.length; i++) {
        const pair = chars[i] + chars[i + 1];
        const left = wordFor(pair, 0, pair.length);
        add(bit, left);
        for (let n = 3; n <= 4 && i + n <= chars.length; n++) {
          const rest = chars.slice(i + 2, i + n).join("");
          add(bit, left, wordFor(rest, 0, rest.length), true);
        }
      }
    }
  }

  const unicodeRun = /[\p{L}\p{M}\p{N}]+/uy;
  function wordEnd(text, start) {
    let i = start;
    while (i < text.length) {
      const code = text.charCodeAt(i);
      if (isWord(code)) i++;
      else if (code >= 128) {
        unicodeRun.lastIndex = i;
        if (!unicodeRun.test(text)) break;
        i = unicodeRun.lastIndex;
      } else break;
    }
    return i;
  }

  function scan(values, bit) {
    for (const field of values) {
      const raw = String(field ?? "");
      const text = (/[^\x00-\x7f]/.test(raw) ? normalizeSearchText(raw) : raw).toLowerCase();
      const hasHan = HAN.test(text);
      let previousTerm;
      let gap = false;
      let i = 0;
      while (i < text.length) {
        const start = i;
        const code = text.charCodeAt(i);
        const first = code === 46 ? i + 1 : i;
        const end = isWord(code) || code === 46 || code >= 128 ? wordEnd(text, first) : first;
        if (end === first) {
          if (code === 32 || code === 9 || (code >= 128 && /\p{Zs}/u.test(text[i]))) gap = true;
          else previousTerm = undefined;
          i++;
          continue;
        }
        i = end;
        while (i < text.length && isSeparator(text.charCodeAt(i))) {
          const next = wordEnd(text, i + 1);
          if (next === i + 1) break;
          i = next;
        }
        const compound = first !== start || i !== end;
        if (text.charCodeAt(i) === 35) i++;
        else if (text.charCodeAt(i) === 43 && text.charCodeAt(i + 1) === 43) i += 2;
        const term = wordFor(text, start, i);
        if (hasHan && !compound) addHanWord(bit, text, start, i, term);
        else add(bit, term);
        if (compound) {
          let previousWord;
          let from = first;
          for (let j = end; j <= i; j++) {
            const separator = text.charCodeAt(j);
            if (j < i && !isSeparator(separator)) continue;
            const word = wordFor(text, from, j);
            if (hasHan) addHanWord(bit, text, from, j, word);
            else add(bit, word);
            if (previousWord) add(bit, previousWord, word);
            previousWord = separator === 46 || separator === 47 ? undefined : word;
            from = j + 1;
          }
        }
        if (previousTerm && gap) add(bit, previousTerm, term);
        previousTerm = term;
        gap = false;
      }
    }
  }
  if (Array.isArray(fields)) {
    scan(fields, FIELD_METADATA);
  } else {
    scan(fields.metadata || [], FIELD_METADATA);
    const { headings, body } = splitMarkdownSections(fields.text || "");
    scan(headings, FIELD_HEADING);
    scan([body], FIELD_BODY);
  }
}

function updateMask(previous, bit) {
  // Bits above the field mask count non-metadata occurrences up to three.
  let mask = previous | bit;
  if (bit !== FIELD_METADATA && !(mask & FIELD_REPEATED)) {
    mask += 1 << FIELD_BITS;
    if ((mask >> FIELD_BITS) >= REPEATED_THRESHOLD) mask |= FIELD_REPEATED;
  }
  return mask;
}

function topicFieldMasks(fields, keyFor, wanted) {
  const termMasks = new Map();
  const add = (bit, first, second, joined) => {
    const key = joined ? first + second : keyFor(first, second);
    if (wanted && !wanted.has(key)) return;
    termMasks.set(key, updateMask(termMasks.get(key) || 0, bit));
  };
  scanTopicFields(fields, (text, start, end) => normalizeTopicTerm(text.slice(start, end)), add);
  return termMasks;
}

function indexTopicFields(index, position, fields, wanted) {
  const asText = (first, second) => second === undefined ? first : first + " " + second;
  for (const [term, flags] of topicFieldMasks(fields, asText, wanted)) {
    if (!index.has(term)) index.set(term, []);
    index.get(term).push((position * (1 << FIELD_BITS)) + (flags & FIELD_MASK));
  }
}

// Keep a bounded, exact in-memory index per verified local catalog. Intern only
// single words. A pair uses two word IDs (zero denotes a missing second word),
// followed by the four field bits. For a three- or four-character Han span,
// reuse two short word IDs and a separate bit to distinguish it from a
// space-separated pair. All 45 bits still fit exactly in a JS number.
const WORD_BASE = 2 ** 20;
const JOINED = WORD_BASE ** 2;
const FIELD_BASE = 1 << FIELD_BITS;
const TOPIC_LIMITS = { words: 300_000, characters: 6_000_000, postings: 6_000_000 };

function compactKey(first, second, joined) {
  return first * WORD_BASE + second + (joined ? JOINED : 0);
}

function compileTopicLookup(documents, limits = TOPIC_LIMITS) {
  const words = new Map();
  const rows = [];
  let characters = 0;
  let postings = 0;
  // Direct-mapped spelling cache. Verify the entire range on a hash hit.
  const spellings = new Array(32768);
  const ids = new Uint32Array(spellings.length);
  function intern(text, start, end) {
    const length = end - start;
    let slot = 0;
    if (length <= 12) {
      for (let i = start; i < end; i++) slot = Math.imul(slot, 31) + text.charCodeAt(i);
      slot &= ids.length - 1;
      const cached = spellings[slot];
      if (cached !== undefined && cached.length === length && text.startsWith(cached, start)) return ids[slot];
    }
    const term = text.slice(start, end);
    const word = normalizeTopicTerm(term);
    let id = words.get(word);
    if (id === undefined) {
      id = words.size + 1;
      characters += word.length;
      words.set(word, id);
    }
    if (length <= 12) {
      spellings[slot] = term;
      ids[slot] = id;
    }
    return id;
  }

  // Reuse a sparse hash table and dense posting buffers across documents.
  // Slot zero means empty, so dense offsets are stored one-based.
  let slots = new Uint32Array(4096);
  let keys = new Float64Array(slots.length / 2);
  let flags = new Uint8Array(keys.length);
  let size = 0;
  function findSlot(key) {
    const first = Math.floor(key / WORD_BASE);
    let slot = (Math.imul(first, 2654435761) ^ Math.imul(key, 1597334677)) & (slots.length - 1);
    while (slots[slot] && keys[slots[slot] - 1] !== key) slot = (slot + 1) & (slots.length - 1);
    return slot;
  }
  function grow() {
    slots = new Uint32Array(slots.length * 2);
    const oldKeys = keys;
    const oldFlags = flags;
    keys = new Float64Array(size * 2);
    flags = new Uint8Array(size * 2);
    keys.set(oldKeys);
    flags.set(oldFlags);
    for (let i = 0; i < size; i++) slots[findSlot(keys[i])] = i + 1;
  }
  function add(bit, first, second = 0, joined = false) {
    const key = compactKey(first, second, joined);
    if (size === keys.length) grow();
    const slot = findSlot(key);
    let index = slots[slot] - 1;
    if (index < 0) {
      index = size++;
      slots[slot] = index + 1;
      keys[index] = key;
      flags[index] = 0;
    }
    flags[index] = updateMask(flags[index], bit);
  }
  for (const fields of documents) {
    size = 0;
    slots.fill(0);
    scanTopicFields(fields, intern, add);
    postings += size;
    if (words.size >= WORD_BASE || words.size > limits.words || characters > limits.characters
      || postings > limits.postings) return null;
    const row = new Float64Array(size);
    for (let i = 0; i < size; i++) row[i] = keys[i] * FIELD_BASE + (flags[i] & FIELD_MASK);
    rows.push(row.sort());
  }

  return createLookup(words, rows);
}

function createLookup(words, rows) {
  return function lookup(terms) {
    const result = new Map();
    for (const term of terms) {
      const joined = SHORT_HAN.exec(term);
      const [first, second, extra] = joined ? joined.slice(1) : term.split(" ");
      const left = words.get(first);
      const right = second === undefined ? 0 : words.get(second);
      if (!left || right === undefined || extra !== undefined) continue;
      const start = compactKey(left, right, joined) * FIELD_BASE;
      const matches = [];
      for (let position = 0; position < rows.length; position++) {
        const row = rows[position];
        let lo = 0;
        let hi = row.length;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (row[mid] < start) lo = mid + 1;
          else hi = mid;
        }
        if (lo < row.length && row[lo] < start + FIELD_BASE) {
          matches.push(position * FIELD_BASE + (row[lo] - start));
        }
      }
      if (matches.length) result.set(term, matches);
    }
    return result;
  };
}

module.exports = {
  FIELD_METADATA,
  FIELD_HEADING,
  FIELD_BODY,
  FIELD_REPEATED,
  topicTerms,
  topicKeys,
  decodeTopicPosting,
  formatMatchedFields,
  indexTopicFields,
  compileTopicLookup,
};
