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

function indexTopicFields(index, position, fields, wanted) {
  const termMasks = new Map();
  const contentCounts = new Map();
  const add = (term, bit) => {
    if (wanted && !wanted.has(term)) return;
    termMasks.set(term, (termMasks.get(term) || 0) | bit);
    if (bit !== FIELD_METADATA) contentCounts.set(term, (contentCounts.get(term) || 0) + 1);
  };
  const scan = (values, bit) => {
    for (const field of values) {
      const text = normalizeSearchText(field).toLowerCase();
      let previousTerm;
      let previousEnd = 0;
      for (const match of text.matchAll(TOPIC_TERMS)) {
        const [term] = match;
        const normalized = normalizeTopicTerm(term);
        add(normalized, bit);
        // Also index components of compounds such as foo-bar and config.conf.
        for (const component of term.split(/[./_-]/u)) {
          if (component && component !== term) add(normalizeTopicTerm(component), bit);
        }
        const compounds = term.split(/[./]/u);
        for (const compound of compounds) {
          const words = compound.split(/[-_]/u);
          if (words.length > 1) {
            for (const pair of topicKeys(words.map(normalizeTopicTerm))) add(pair, bit);
          }
        }
        if (previousTerm && /^[\p{Zs}\t]+$/u.test(text.slice(previousEnd, match.index))) {
          add(`${previousTerm} ${normalized}`, bit);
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
  for (const [term, baseMask] of termMasks) {
    const mask = baseMask | ((contentCounts.get(term) || 0) >= REPEATED_THRESHOLD ? FIELD_REPEATED : 0);
    if (!index.has(term)) index.set(term, []);
    index.get(term).push((position * (1 << FIELD_BITS)) + mask);
  }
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
};
