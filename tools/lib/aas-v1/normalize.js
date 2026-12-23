"use strict";

const ontology = require("./ontology.v1.json");

function compareStrings(left, right) {
  return left < right ? -1 : (left > right ? 1 : 0);
}

function normalizeSearchText(value) {
  return String(value ?? "").normalize("NFKC").replace(/[\u200B-\u200F\u2060\uFEFF]/gu, "");
}

function tokenFromText(text) {
  // Retain letters and combining marks in every script. Dropping non-ASCII
  // suffixes can turn two distinct words into the same filter.
  const token = /^[a-z0-9]+$/.test(text) ? text : text
    .replace(/[^\p{L}\p{M}\p{N}+#./-]+/gu, "-")
    .replace(/^-+|[-.]+$/g, "");
  return Object.hasOwn(ontology.aliases, token) ? ontology.aliases[token] : token;
}

function normalizeToken(value) {
  return tokenFromText(normalizeSearchText(value).toLowerCase());
}

function normalizeCategory(value) {
  const category = normalizeSearchText(value || "uncategorized").trim().toLowerCase().replace(/[\s_]+/g, "-");
  return Object.hasOwn(ontology.categoryAliases, category) ? ontology.categoryAliases[category] : category;
}

// For navigation only. Keep the punctuation in C, C++, C#, .NET and Next.js.
function technologyKey(value) {
  return normalizeSearchText(value).trim().toLowerCase().replace(/[\s_]+/g, "-");
}

function splitTokens(value, token, boundaries) {
  const values = Array.isArray(value) ? value : [value];
  const tokens = [];
  for (const item of values) {
    const source = normalizeSearchText(item);
    const whole = token(source);
    if (whole) tokens.push(whole);
    if (/^[a-zA-Z0-9]+$/.test(source)) continue;
    // Keep technical names (Next.js, .NET, CI/CD) inside prose as well as
    // their individual components. A sentence's final dot is punctuation.
    for (const piece of source.split(boundaries)) {
      const word = token(piece.replace(/\.+$/, ""));
      if (word && word !== whole) tokens.push(word);
    }
    for (const piece of source.split(/[\s/.,:;()_-]+/)) {
      const word = token(piece);
      if (word && word !== whole) tokens.push(word);
    }
  }
  return tokens;
}

function tokenize(value) {
  return splitTokens(value, (piece) => tokenFromText(piece.toLowerCase()), /[\s,:;()[\]{}!?"'“”‘’«»。、]+/u);
}

// The serialized v1 searchTokens field is part of every reviewed bundle's
// fingerprint. Preserve its original encoding exactly. Literal search can
// additionally read Unicode terms from the already-visible source fields.
function catalogTokensV1(fields) {
  return splitTokens(fields, (value) => {
    const word = normalizeSearchText(value).toLowerCase().replace(/[^a-z0-9+#./-]+/g, "-").replace(/^-+|-+$/g, "");
    return Object.hasOwn(ontology.aliases, word) ? ontology.aliases[word] : word;
  }, /[\s,:;()[\]{}!?"']+/);
}

function sortedUnique(values) {
  return [...new Set(values.filter(Boolean))].sort(compareStrings);
}

module.exports = {
  normalizeSearchText,
  technologyKey,
  normalizeToken,
  normalizeCategory,
  compareStrings,
  catalogTokensV1,
  tokenize,
  sortedUnique,
};
