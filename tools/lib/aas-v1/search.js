"use strict";

const { canonicalJson } = require("./canonical-json");
const { sortedUnique, tokenize, normalizeToken, normalizeCategory, normalizeSearchText } = require("./normalize");
const { topicTerms, topicKeys, decodeTopicPosting, formatMatchedFields } = require("./topic-index");

const FORBIDDEN_QUERY_SYNTAX = /[\u0000-\u001f\u007f\\^$*?()[\]{}|]/u;

function validateLimit(value, fallback = 20, maximum = 50) {
  const limit = value === undefined ? fallback : value;
  if (!Number.isInteger(limit) || limit < 1 || limit > maximum) {
    const error = new Error(`limit must be an integer between 1 and ${maximum}`);
    error.code = "AAS_INPUT_LIMIT_INVALID";
    throw error;
  }
  return limit;
}

function searchInputError(code) {
  const error = new Error(code);
  error.code = code;
  throw error;
}

function normalizeSearchInput(input = {}) {
  const query = input.query === undefined ? "" : input.query;
  if (typeof query !== "string" || [...query].length > 256
    || Buffer.byteLength(query, "utf8") > 1024 || FORBIDDEN_QUERY_SYNTAX.test(query)) {
    const error = new Error("query must be a string of at most 256 characters");
    error.code = "AAS_INPUT_QUERY_INVALID";
    throw error;
  }
  const matchMode = input.matchMode === undefined ? "any" : input.matchMode;
  if (!["any", "all", "topic"].includes(matchMode)) searchInputError("AAS_INPUT_MATCH_MODE_INVALID");
  const list = (key, normalize, singleToken = false) => {
    const values = input[key] === undefined ? [] : input[key];
    if (!Array.isArray(values) || values.length > 16 || values.some((value) => typeof value !== "string"
      || value.length < 1 || value.length > 64 || FORBIDDEN_QUERY_SYNTAX.test(value)
      || (singleToken && /\s/u.test(normalizeSearchText(value))) || !normalize(value))) searchInputError("AAS_INPUT_SEARCH_FILTER_INVALID");
    return sortedUnique(values.map(normalize));
  };
  const requiredTerms = list("requiredTerms", matchMode === "topic"
    ? (value) => {
      const terms = topicTerms(value, { splitHyphens: false });
      return terms.length === 1 ? terms[0] : "";
    }
    : normalizeToken, true);
  const common = {
    query,
    matchMode,
    requiredTerms,
    categories: list("categories", normalizeCategory),
    tags: list("tags", normalizeToken),
    limit: validateLimit(input.limit),
  };
  if (matchMode !== "topic") {
    if (input.relatedTopics !== undefined) searchInputError("AAS_INPUT_SEARCH_FILTER_INVALID");
    const queryTokens = matchMode === "all"
      ? sortedUnique(normalizeSearchText(query).trim().split(/\s+/u).map(normalizeToken))
      : sortedUnique(tokenize(query));
    return { ...common, queryTokens };
  }
  const relatedTopics = list("relatedTopics", (value) => topicTerms(value).join(" "));
  const topicGroups = [topicTerms(query), ...relatedTopics.map((topic) => topic.split(" "))]
    .filter((terms) => terms.length > 0)
    .map((terms) => ({ terms, keys: topicKeys(terms) }));
  const queryTokens = sortedUnique(topicGroups.flatMap(({ terms }) => terms));
  const lookupTerms = sortedUnique([...topicGroups.flatMap(({ keys }) => keys), ...requiredTerms]);
  if (topicGroups.length === 0 || lookupTerms.length > 32) {
    searchInputError("AAS_INPUT_TOPIC_TERMS_INVALID");
  }
  return { ...common, queryTokens, topicGroups, lookupTerms };
}

function validateSearchCursor(catalog, cursor = 0) {
  if (!Number.isInteger(cursor) || cursor < 0 || cursor > catalog.skills.length) {
    const error = new Error("cursor must be a valid catalog offset");
    error.code = "AAS_INPUT_CURSOR_INVALID";
    throw error;
  }
  return cursor;
}

function searchSkills(catalog, input = {}, hostedPostings) {
  const { query, matchMode, queryTokens, topicGroups, lookupTerms, requiredTerms, categories, tags, limit } = normalizeSearchInput(input);
  const cursor = validateSearchCursor(catalog, input.cursor);
  const topicMode = matchMode === "topic";
  const postings = topicMode ? (hostedPostings ?? catalog.topicIndex?.(lookupTerms)) : null;
  if (topicMode && !postings) {
    const error = new Error("Topic index unavailable");
    error.code = "AAS_TOPIC_INDEX_UNAVAILABLE";
    error.category = "unavailable";
    throw error;
  }
  const topicPositions = topicMode
    ? new Map(lookupTerms.map((term) => {
      const byPosition = new Map();
      for (const entry of postings.get(term) || []) {
        const { position, mask } = decodeTopicPosting(entry);
        byPosition.set(position, (byPosition.get(position) || 0) | mask);
      }
      return [term, byPosition];
    }))
    : null;
  const normalizedQuery = normalizeSearchText(query).trim().toLowerCase();
  const matches = catalog.skills.map((skill, position) => {
    const document = topicMode ? null : new Set(skill.searchTokens || []);
    const has = (token) => topicMode ? topicPositions.get(token).has(position) : document.has(token);
    const matchedTopics = topicMode ? topicGroups.filter(({ keys }) => keys.every(has)) : null;
    const matchedTokens = topicMode
      ? sortedUnique(matchedTopics.flatMap(({ terms }) => terms))
      : queryTokens.filter(has);
    let matchedFieldMask = 0;
    if (topicMode && matchedTopics.length > 0) {
      for (const { keys } of matchedTopics) {
        for (const key of keys) matchedFieldMask |= topicPositions.get(key).get(position) || 0;
      }
    }
    const prefixMatch = matchMode === "any" && skill.id.startsWith(normalizedQuery);
    const queryMatches = topicMode ? matchedTopics.length > 0
      : !normalizedQuery || (matchMode === "all"
      ? queryTokens.length > 0 && matchedTokens.length === queryTokens.length
      : prefixMatch || matchedTokens.length > 0);
    const filterTags = topicMode ? skill.topicFilterTags ?? skill.tags : skill.tags;
    const matchesQuery = queryMatches && requiredTerms.every(has)
      && (categories.length === 0 || categories.includes(normalizeCategory(skill.category)))
      && tags.every((tag) => (filterTags || []).some((value) => normalizeToken(value) === tag));
    return { skill, matchedTokens, matchedFieldMask, matchesQuery, prefixMatch };
  }).filter((entry) => entry.matchesQuery);
  const results = matches.slice(cursor, cursor + limit)
    .map(({ skill, matchedTokens, matchedFieldMask, prefixMatch }) => {
      const result = {
        id: skill.id,
        name: skill.name,
        category: skill.category,
        matchedTokens,
        ...(topicMode ? { matchedFields: formatMatchedFields(matchedFieldMask) } : {}),
        matchedRequiredTerms: requiredTerms,
        matchReason: topicMode ? "topic-tokens"
          : normalizedQuery ? (prefixMatch ? "id-prefix" : "tokens") : "filters-or-all",
        categoryFacet: normalizeCategory(skill.category),
        description: skill.description,
        tags: skill.tags,
        triggers: skill.triggers,
      };
      return result;
    });
  const nextCursor = cursor + results.length < matches.length ? cursor + results.length : null;
  return { queryTokens, matchMode, requiredTerms, filters: { categories, tags }, totalMatches: matches.length, cursor, nextCursor, resultCount: results.length, results };
}

function getSkill(catalog, id) {
  if (typeof id !== "string" || !/^[a-z0-9](?:[a-z0-9_-]{0,126}[a-z0-9])?$/.test(id)) {
    const error = new Error("skill id is invalid");
    error.code = "AAS_INPUT_SKILL_ID_INVALID";
    throw error;
  }
  const skill = catalog.skills.find((entry) => entry.id === id);
  if (!skill) {
    const error = new Error("skill was not found in the selected catalog");
    error.code = "AAS_SKILL_NOT_FOUND";
    throw error;
  }
  return skill;
}

function diffCatalogs(left, right) {
  const leftById = new Map(left.skills.map((skill) => [skill.id, skill]));
  const rightById = new Map(right.skills.map((skill) => [skill.id, skill]));
  const ids = sortedUnique([...leftById.keys(), ...rightById.keys()]);
  const added = [];
  const removed = [];
  const changed = [];
  for (const id of ids) {
    if (!leftById.has(id)) added.push(id);
    else if (!rightById.has(id)) removed.push(id);
    else if (canonicalJson(leftById.get(id)) !== canonicalJson(rightById.get(id))) changed.push(id);
  }
  return {
    left: { package: left.package, version: left.version, digest: left.digest },
    right: { package: right.package, version: right.version, digest: right.digest },
    added,
    removed,
    changed,
  };
}

module.exports = { FORBIDDEN_QUERY_SYNTAX, validateLimit, validateSearchCursor, normalizeSearchInput, searchSkills, getSkill, diffCatalogs };
