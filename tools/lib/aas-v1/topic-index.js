"use strict";

const ontology = require("./ontology.v1.json");

// Keep technical identifiers such as .NET, C++, CI/CD and pg_dump intact.
const TOPIC_TERMS = /\.?[\p{L}\p{M}\p{N}]+(?:[./_-][\p{L}\p{M}\p{N}]+)*(?:\+\+|#)?/gu;

function normalizeTopicTerm(term) {
  return Object.hasOwn(ontology.aliases, term) ? ontology.aliases[term] : term;
}

function topicTerms(value) {
  return (String(value ?? "").normalize("NFKC").toLowerCase().match(TOPIC_TERMS) || [])
    .map(normalizeTopicTerm);
}

function topicKeys(terms) {
  if (terms.length < 2) return terms;
  return terms.slice(1).map((term, i) => `${terms[i]} ${term}`);
}

function indexTopicFields(index, position, fields, wanted) {
  const terms = new Set();
  const add = (term) => {
    if (!wanted || wanted.has(term)) terms.add(term);
  };
  for (const field of fields) {
    const text = String(field ?? "").normalize("NFKC").toLowerCase();
    let previousTerm;
    let previousEnd = 0;
    for (const match of text.matchAll(TOPIC_TERMS)) {
      const [term] = match;
      const normalized = normalizeTopicTerm(term);
      add(normalized);
      // Also index components of compounds such as postgres-operator and postgresql.conf.
      for (const component of term.split(/[./_-]/u)) {
        if (component) add(normalizeTopicTerm(component));
      }
      const compounds = term.split(/[./]/u);
      for (const compound of compounds) {
        const words = compound.split(/[-_]/u).map(normalizeTopicTerm);
        if (words.length > 1) for (const pair of topicKeys(words)) add(pair);
      }
      if (previousTerm && /^[\p{Zs}\t]+$/u.test(text.slice(previousEnd, match.index))) {
        add(`${previousTerm} ${normalized}`);
      }
      previousTerm = normalized;
      previousEnd = match.index + term.length;
    }
  }
  for (const term of terms) {
    if (!index.has(term)) index.set(term, []);
    index.get(term).push(position);
  }
}

module.exports = { topicTerms, topicKeys, indexTopicFields };
