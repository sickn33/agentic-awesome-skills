"use strict";

const ontology = require("./ontology.v1.json");

function compareStrings(left, right) {
  return left < right ? -1 : (left > right ? 1 : 0);
}

function normalizeSearchText(value) {
  return String(value ?? "").normalize("NFKC").replace(/[\u200B-\u200F\u2060\uFEFF]/gu, "");
}

function normalizeToken(value) {
  const token = normalizeSearchText(String(value))
    .toLowerCase()
    .replace(/[^a-z0-9+#./-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return Object.hasOwn(ontology.aliases, token) ? ontology.aliases[token] : token;
}

function normalizeCategory(value) {
  const category = String(value || "uncategorized").normalize("NFKC").trim().toLowerCase().replace(/[\s_]+/g, "-");
  return Object.hasOwn(ontology.categoryAliases, category) ? ontology.categoryAliases[category] : category;
}

function tokenize(value) {
  const values = Array.isArray(value) ? value : [value];
  const tokens = [];
  for (const item of values) {
    const source = normalizeSearchText(item);
    const whole = normalizeToken(source);
    if (whole) tokens.push(whole);
    // Keep technical names (Next.js, .NET, CI/CD) inside prose as well as
    // their individual components. A sentence's final dot is punctuation.
    for (const piece of source.split(/[\s,:;()[\]{}!?"']+/)) {
      const token = normalizeToken(piece.replace(/\.+$/, ""));
      if (token && token !== whole) tokens.push(token);
    }
    for (const piece of source.split(/[\s/.,:;()_-]+/)) {
      const token = normalizeToken(piece);
      if (token && token !== whole) tokens.push(token);
    }
  }
  return tokens;
}

function sortedUnique(values) {
  return [...new Set(values.filter(Boolean))].sort(compareStrings);
}

module.exports = {
  normalizeSearchText,
  normalizeToken,
  normalizeCategory,
  compareStrings,
  tokenize,
  sortedUnique,
};
