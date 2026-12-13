"use strict";

const ontology = require("./ontology.v1.json");
const { normalizeSearchText } = require("./normalize");

// A generic -ses rule would also strip the e from words like databases and responses.
const pluralExceptions = new Map([
  ["aliases", "alias"],
  ["statuses", "status"],
]);
const uninflectedTerms = new Set([...Object.values(ontology.aliases), ...pluralExceptions.values(), "postgres"]);

// Keep technical identifiers such as .NET, C++, CI/CD and pg_dump intact.
const TOPIC_TERMS = /\.?[\p{L}\p{M}\p{N}]+(?:[./_-][\p{L}\p{M}\p{N}]+)*(?:\+\+|#)?/gu;

function normalizeTopicTerm(term) {
  if (Object.hasOwn(ontology.aliases, term)) return ontology.aliases[term];
  if (!term.endsWith("s") || uninflectedTerms.has(term) || !/^[a-z]{5,}$/u.test(term)
    || /(?:ss|us|is)$/u.test(term)) return term;

  // Apply regular suffix rules only when they leave a word of at least four letters.
  let singular = pluralExceptions.get(term) ?? term.slice(0, -1);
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
  let inFence = false;
  for (const line of withoutFrontmatter.split(/\r?\n/u)) {
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      bodyLines.push(line);
      continue;
    }
    const heading = !inFence && /^\s*#{1,6}\s+(.+)$/.exec(line);
    if (heading) headings.push(heading[1]);
    else bodyLines.push(line);
  }
  return { headings, body: bodyLines.join("\n") };
}

// The hosted shard builder and local search must agree on every field and
// occurrence. Only the key representation differs between the two consumers.
function topicFieldMasks(fields, keyFor, wanted, wordFor = normalizeTopicTerm) {
  const termMasks = new Map();
  const add = (bit, first, second) => {
    const key = keyFor(first, second);
    if (wanted && !wanted.has(key)) return;
    // Bits above the field mask count non-metadata occurrences up to three.
    const previous = termMasks.get(key) || 0;
    let mask = previous | bit;
    if (bit !== FIELD_METADATA && !(mask & FIELD_REPEATED)) {
      mask += 1 << FIELD_BITS;
      if ((mask >> FIELD_BITS) >= REPEATED_THRESHOLD) mask |= FIELD_REPEATED;
    }
    termMasks.set(key, mask);
  };
  const pattern = new RegExp(TOPIC_TERMS);
  const scan = (values, bit) => {
    for (const field of values) {
      const text = normalizeSearchText(field).toLowerCase();
      let previousTerm;
      let previousEnd = 0;
      let match;
      while ((match = pattern.exec(text))) {
        const term = match[0];
        const normalized = wordFor(term);
        add(bit, normalized);
        // Also index components of compounds such as foo-bar and config.conf.
        if (/[./_-]/u.test(term)) {
          let previousWord;
          let start = 0;
          for (let i = 0; i <= term.length; i++) {
            const separator = term[i];
            if (i < term.length && separator !== "." && separator !== "/" && separator !== "-" && separator !== "_") continue;
            if (i > start) {
              const word = wordFor(term.slice(start, i));
              add(bit, word);
              if (previousWord) add(bit, previousWord, word);
              previousWord = word;
            }
            // Only hyphens and underscores connect adjacent components.
            if (separator === "." || separator === "/") previousWord = undefined;
            start = i + 1;
          }
        }
        if (previousTerm && ((match.index === previousEnd + 1 && text.charCodeAt(previousEnd) === 32)
          || /^[\p{Zs}\t]+$/u.test(text.slice(previousEnd, match.index)))) {
          add(bit, previousTerm, normalized);
        }
        previousTerm = normalized;
        previousEnd = match.index + term.length;
      }
    }
  };
  if (Array.isArray(fields)) {
    scan(fields, FIELD_METADATA);
  } else {
    scan(fields.metadata || [], FIELD_METADATA);
    const { headings, body } = splitMarkdownSections(fields.text || "");
    scan(headings, FIELD_HEADING);
    scan([body], FIELD_BODY);
  }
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
// followed by the four field bits. All 44 bits fit exactly in a JS number.
const WORD_BASE = 2 ** 20;
const FIELD_BASE = 1 << FIELD_BITS;
const TOPIC_LIMITS = { words: 300_000, characters: 6_000_000, postings: 6_000_000 };

function compileTopicLookup(documents, limits = TOPIC_LIMITS) {
  const words = new Map();
  const rows = [];
  let characters = 0;
  let postings = 0;
  // Cache common short spellings only during compilation. Pairs reuse the
  // resolved IDs, while the lookup dictionary retains only canonical words.
  const spellings = new Map();
  function intern(term) {
    const cached = spellings.get(term);
    if (cached !== undefined) return cached;
    const word = normalizeTopicTerm(term);
    let id = words.get(word);
    if (id === undefined) {
      id = words.size + 1;
      characters += word.length;
      words.set(word, id);
    }
    if (term.length <= 12 && spellings.size < 16384) spellings.set(term, id);
    return id;
  }
  const encode = (first, second = 0) => first * WORD_BASE + second;
  for (const fields of documents) {
    const masks = topicFieldMasks(fields, encode, undefined, intern);
    postings += masks.size;
    if (words.size >= WORD_BASE || words.size > limits.words || characters > limits.characters
      || postings > limits.postings) return null;
    const row = new Float64Array(masks.size);
    let i = 0;
    for (const [key, flags] of masks) row[i++] = key * FIELD_BASE + (flags & FIELD_MASK);
    rows.push(row.sort());
  }

  return createLookup(words, rows);
}

function createLookup(words, rows) {
  return function lookup(terms) {
    const result = new Map();
    for (const term of terms) {
      const [first, second, extra] = term.split(" ");
      const left = words.get(first);
      const right = second === undefined ? 0 : words.get(second);
      if (!left || right === undefined || extra !== undefined) continue;
      const start = (left * WORD_BASE + right) * FIELD_BASE;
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
