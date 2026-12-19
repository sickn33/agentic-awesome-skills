"use strict";

const { lookupSkill } = require("./skill-index");
const { canonicalJson } = require("./canonical-json");
const { sortedUnique, tokenize, normalizeToken, normalizeCategory, normalizeSearchText } = require("./normalize");
const { topicTerms, topicKeys, decodeTopicPosting, formatMatchedFields } = require("./topic-index");

const FORBIDDEN_QUERY_SYNTAX = /[\u0000-\u001f\u007f\\^$*?()[\]{}|]/u;
const NON_ASCII = /[^\x00-\x7f]/u;

function validationError(code, field, keyword, limit, nextStep) {
  const error = new Error(nextStep);
  error.code = code;
  error.details = { issues: [{ field, code, keyword, ...(limit === undefined ? {} : { limit }) }] };
  error.nextStep = nextStep;
  return error;
}

function validateIntegerRange(value, minimum, maximum, field, code) {
  const nextStep = `Pass an integer ${field} between ${minimum} and ${maximum}.`;
  if (!Number.isInteger(value)) throw validationError(code, field, "type", "integer", nextStep);
  if (value < minimum) throw validationError(code, field, "minimum", minimum, nextStep);
  if (value > maximum) throw validationError(code, field, "maximum", maximum, nextStep);
  return value;
}

function validateLimit(value, fallback = 20, maximum = 50) {
  return validateIntegerRange(value === undefined ? fallback : value, 1, maximum, "limit", "AAS_INPUT_LIMIT_INVALID");
}

function validateCursor(cursor = 0, maximum) {
  return validateIntegerRange(cursor, 0, maximum, "cursor", "AAS_INPUT_CURSOR_INVALID");
}

function normalizeSearchInput(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("AAS_MCP_ARGUMENTS_INVALID", "input", "type", "object", "Pass search arguments as an object.");
  }
  const query = input.query === undefined ? "" : input.query;
  const queryCode = "AAS_INPUT_QUERY_INVALID";
  const queryHelp = "Pass a plain-text query of at most 256 characters without regular expression syntax.";
  if (typeof query !== "string") throw validationError(queryCode, "query", "type", "string", queryHelp);
  if ([...query].length > 256 || Buffer.byteLength(query, "utf8") > 1024) {
    throw validationError(queryCode, "query", "maxLength", 256, queryHelp);
  }
  if (FORBIDDEN_QUERY_SYNTAX.test(query)) throw validationError(queryCode, "query", "pattern", undefined, queryHelp);

  const matchMode = input.matchMode === undefined ? "any" : input.matchMode;
  if (!["any", "all", "topic"].includes(matchMode)) {
    throw validationError("AAS_INPUT_MATCH_MODE_INVALID", "matchMode", "enum", undefined, 'Set matchMode to "any", "all", or "topic".');
  }
  const availableOnly = input.availableOnly === undefined ? false : input.availableOnly;
  if (typeof availableOnly !== "boolean") {
    throw validationError("AAS_INPUT_SEARCH_FILTER_INVALID", "availableOnly", "type", "boolean", "Set availableOnly to true or false.");
  }
  const filterCode = "AAS_INPUT_SEARCH_FILTER_INVALID";
  const list = (key, normalize, singleToken = false) => {
    const values = input[key] === undefined ? [] : input[key];
    const help = `Pass ${key} as an array of up to 16 ${singleToken ? "single terms" : "strings"} of 1 to 64 characters each.`;
    if (!Array.isArray(values)) throw validationError(filterCode, key, "type", "array", help);
    if (values.length > 16) throw validationError(filterCode, key, "maxItems", 16, help);
    for (const [index, value] of values.entries()) {
      const field = `${key}[${index}]`;
      if (typeof value !== "string") throw validationError(filterCode, field, "type", "string", help);
      if (value.length < 1) throw validationError(filterCode, field, "minLength", 1, help);
      if (value.length > 64) throw validationError(filterCode, field, "maxLength", 64, help);
      if (FORBIDDEN_QUERY_SYNTAX.test(value) || (singleToken && /\s/u.test(normalizeSearchText(value))) || !normalize(value)) {
        throw validationError(filterCode, field, "pattern", undefined, `${help} Use plain text with searchable terms.`);
      }
    }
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
    availableOnly,
    requiredTerms,
    categories: list("categories", normalizeCategory),
    tags: list("tags", normalizeToken),
    limit: validateLimit(input.limit),
  };
  if (matchMode !== "topic") {
    if (input.relatedTopics !== undefined) {
      throw validationError(filterCode, "relatedTopics", "additionalProperties", false,
        'Set matchMode to "topic" to use relatedTopics, or omit relatedTopics.');
    }
    const queryTokens = matchMode === "all"
      ? sortedUnique(normalizeSearchText(query).trim().split(/\s+/u).map(normalizeToken))
      : sortedUnique(tokenize(query));
    return { ...common, queryTokens };
  }
  const relatedTopics = list("relatedTopics", (value) => topicTerms(value).join(" "));
  const queryTopic = topicTerms(query).join(" ");
  const topicGroups = [
    ...(queryTopic ? [{ topic: queryTopic, source: "query" }] : []),
    ...relatedTopics.map((topic) => ({ topic, source: "relatedTopic" })),
  ].map((group) => {
    const terms = group.topic.split(" ");
    return { ...group, terms, keys: topicKeys(terms) };
  });
  const queryTokens = sortedUnique(topicGroups.flatMap(({ terms }) => terms));
  const lookupTerms = sortedUnique([...topicGroups.flatMap(({ keys }) => keys), ...requiredTerms]);
  if (topicGroups.length === 0) {
    throw validationError("AAS_INPUT_TOPIC_TERMS_INVALID", "query", "minItems", 1,
      "Provide a searchable query or at least one related topic in topic mode.");
  }
  if (lookupTerms.length > 32) {
    throw validationError("AAS_INPUT_TOPIC_TERMS_INVALID", "input", "maxItems", 32,
      "Shorten the query, relatedTopics, or requiredTerms to fit within 32 distinct topic index keys.");
  }
  return { ...common, queryTokens, topicGroups, lookupTerms };
}

function validateSearchCursor(catalog, cursor) {
  return validateCursor(cursor, (catalog.discoveryCatalog || catalog).skills.length);
}

function skillAvailability(enabled) {
  return {
    catalogPresent: true,
    contentAvailable: enabled,
    selectableOnEndpoint: enabled,
    availabilityReason: enabled ? "enabled-on-endpoint" : "not-enabled-on-endpoint",
  };
}

function matchSnippet(skill, matchedTerms, topicMode) {
  const name = skill.name || skill.id;
  const termsFor = topicMode ? topicTerms : tokenize;
  const hasMatch = (text) => matchedTerms.length > 0 && termsFor(text).some((term) => matchedTerms.includes(term));
  const descriptions = (skill.description || "").trim().split(/(?<=[.!?])\s+/u).filter(Boolean);
  const matchingTrigger = (skill.triggers || []).find((trigger) => /\s/u.test(trigger.trim()) && hasMatch(trigger));
  const snippetText = descriptions.find(hasMatch) || matchingTrigger || descriptions[0] || "";
  const snippet = (snippetText ? `${name} — ${snippetText}` : name).replace(/\s+/gu, " ").trim();
  const characters = [...snippet];
  if (characters.length <= 160) return snippet;
  const prefix = characters.slice(0, 159).join("");
  const boundary = prefix.lastIndexOf(" ");
  return `${(boundary > 0 && characters[159] !== " " ? prefix.slice(0, boundary) : prefix).trimEnd()}…`;
}

// Older v1 tokens only encode ASCII. Derive the rest from the metadata
// visible to this endpoint. Never fall through to a hidden bundle's text.
function additionalSearchTokens(skill) {
  return tokenize([skill.name, skill.description, skill.category,
    ...(skill.tags || []), ...(skill.triggers || [])].filter((value) => NON_ASCII.test(value)));
}

// The prepared hosted catalog has dense, bounded positions. Its topic field
// masks use four bits. Reserve zero for absence so even a zero mask can be
// distinguished from a missing position, just as in the local Map.
function hostedTopicPositions(size) {
  const masks = new Uint8Array(size);
  return {
    has(position) { return masks[position] > 0; },
    get(position) { return masks[position] ? masks[position] - 1 : undefined; },
    set(position, fields) { masks[position] = fields + 1; },
  };
}

// Each topic is an intersection of keys. A match must occur in that
// group's shortest list, including any globally required terms. Keep the
// union as a cheap prefilter. The normal checks still decide every match.
function hostedTopicCandidates(size, groups, required, postings) {
  const candidates = new Uint8Array(size);
  for (const { keys } of groups) {
    let shortest;
    for (const key of [...keys, ...required]) {
      const rows = postings.get(key) || [];
      if (!shortest || rows.length < shortest.length) shortest = rows;
    }
    for (const entry of shortest) candidates[decodeTopicPosting(entry).position] = 1;
  }
  return candidates;
}

function searchSkills(catalog, input = {}, hostedPostings, prepared) {
  const searchCatalog = catalog.discoveryCatalog || catalog;
  const enabledIds = catalog.discoveryCatalog
    ? prepared?.enabledIds ?? new Set(catalog.skills.map((skill) => skill.id))
    : null;
  const { query, matchMode, availableOnly, queryTokens, topicGroups, lookupTerms, requiredTerms, categories, tags, limit } = normalizeSearchInput(input);
  const cursor = validateSearchCursor(catalog, input.cursor);
  const topicMode = matchMode === "topic";
  const postings = topicMode ? (hostedPostings ?? searchCatalog.topicIndex?.(lookupTerms)) : null;
  if (topicMode && !postings) {
    const error = new Error("Topic index unavailable");
    error.code = "AAS_TOPIC_INDEX_UNAVAILABLE";
    error.category = "unavailable";
    throw error;
  }
  const candidates = topicMode && prepared
    ? hostedTopicCandidates(searchCatalog.skills.length, topicGroups, requiredTerms, postings)
    : null;
  const topicPositions = topicMode
    ? new Map(lookupTerms.map((term) => {
      const byPosition = prepared ? hostedTopicPositions(searchCatalog.skills.length) : new Map();
      for (const entry of postings.get(term) || []) {
        const { position, mask } = decodeTopicPosting(entry);
        byPosition.set(position, (byPosition.get(position) || 0) | mask);
      }
      return [term, byPosition];
    }))
    : null;
  const normalizedQuery = normalizeSearchText(query).trim().toLowerCase();
  const unicode = !topicMode && (queryTokens.some((token) => NON_ASCII.test(token))
    || requiredTerms.some((token) => NON_ASCII.test(token)));
  // Only the hosted adapter supplies an index. Keep ordinary local and
  // caller-provided catalogs on the original metadata scan.
  const literal = !topicMode && prepared?.prepare(searchCatalog.skills.length, queryTokens, requiredTerms, unicode);
  // Count every match but only build explanations and snippets for this page.
  // Empty-query pagination needs no token or tag lookups.
  const results = [];
  let catalogTotalMatches = 0;
  let availableMatches = 0;
  for (let position = 0; position < searchCatalog.skills.length; position++) {
    if (candidates && !candidates[position]) continue;
    const skill = searchCatalog.skills[position];
    const extra = unicode && !literal ? additionalSearchTokens(skill) : null;
    const has = (token) => {
      if (topicMode) return topicPositions.get(token).has(position);
      if (literal) return literal.tokens.get(token).includes(position);
      return skill.searchTokens?.includes(token) || extra?.includes(token);
    };
    const matchesTopic = ({ keys }) => keys.every(has);
    const prefixMatch = matchMode === "any" && skill.id.startsWith(normalizedQuery);
    if (topicMode) {
      if (!topicGroups.some(matchesTopic)) continue;
    } else if (normalizedQuery && !prefixMatch) {
      if (!queryTokens.length) continue;
      if (literal) {
        if (matchMode === "all" ? literal.query[position] !== queryTokens.length : !literal.query[position]) continue;
      } else if (!(matchMode === "all" ? queryTokens.every(has) : queryTokens.some(has))) continue;
    }
    if (requiredTerms.length && (literal ? literal.required[position] !== requiredTerms.length : !requiredTerms.every(has))) continue;
    if (categories.length && !categories.includes(normalizeCategory(skill.category))) continue;
    if (tags.length) {
      const filterTags = topicMode ? skill.topicFilterTags ?? skill.tags : skill.tags;
      if (!tags.every((tag) => filterTags?.some((value) => normalizeToken(value) === tag))) continue;
    }
    catalogTotalMatches++;
    const enabled = !enabledIds || enabledIds.has(skill.id);
    if (enabled) availableMatches++;
    else if (availableOnly) continue;
    const ordinal = availableOnly ? availableMatches : catalogTotalMatches;
    if (ordinal <= cursor || results.length === limit) continue;

    const matchedTopics = topicMode ? topicGroups.filter(matchesTopic) : [];
    const matchedTokens = topicMode
      ? sortedUnique(matchedTopics.flatMap(({ terms }) => terms))
      : queryTokens.filter(has);
    let matchedFieldMask = 0;
    for (const { keys } of matchedTopics) {
      for (const key of keys) matchedFieldMask |= topicPositions.get(key).get(position);
    }
    const topicMatch = matchedTopics.some(({ source }) => source === "query");
    const relatedMatch = matchedTopics.some(({ source }) => source === "relatedTopic");
    results.push({
      id: skill.id,
      name: skill.name,
      category: skill.category,
      matchedTokens,
      ...(topicMode ? {
        matchedFields: formatMatchedFields(matchedFieldMask),
        matchedBy: topicMatch && relatedMatch ? "both" : topicMatch ? "query" : "relatedTopic",
        matchedTopics: [...new Set(matchedTopics.map(({ topic }) => topic))],
      } : {}),
      matchSnippet: matchSnippet(skill, [...matchedTokens, ...requiredTerms], topicMode),
      availability: skillAvailability(enabled),
      matchedRequiredTerms: requiredTerms,
      matchReason: topicMode ? "topic-tokens"
        : normalizedQuery ? (prefixMatch ? "id-prefix" : "tokens") : "filters-or-all",
      categoryFacet: normalizeCategory(skill.category),
      description: skill.description,
      tags: skill.tags,
      triggers: skill.triggers,
    });
  }
  const totalMatches = availableOnly ? availableMatches : catalogTotalMatches;
  const nextCursor = cursor + results.length < totalMatches ? cursor + results.length : null;
  return { queryTokens, matchMode, requiredTerms, filters: { categories, tags }, totalMatches,
    availableMatches, catalogTotalMatches, cursor, nextCursor, resultCount: results.length, results };
}

function getSkill(catalog, id) {
  const idHelp = "Pass an exact lowercase skill ID from search_skills.";
  if (typeof id !== "string") throw validationError("AAS_INPUT_SKILL_ID_INVALID", "id", "type", "string", idHelp);
  if (!/^[a-z0-9](?:[a-z0-9_-]{0,126}[a-z0-9])?$/.test(id)) {
    throw validationError("AAS_INPUT_SKILL_ID_INVALID", "id", "pattern", undefined, idHelp);
  }
  const skill = lookupSkill(catalog.skills, id);
  if (skill) return skill;
  const discovery = catalog.discoveryCatalog;
  if (discovery != null && lookupSkill(discovery.skills, id, true)) {
    const error = validationError("AAS_SKILL_UNAVAILABLE_ON_ENDPOINT", "id", "enum", undefined,
      "Skill exists in the catalog for discovery only and is not enabled on this endpoint. Retry search_skills with availableOnly: true, or use /mcp/full or the local AAS CLI.");
    error.category = "unavailable";
    error.availability = skillAvailability(false);
    throw error;
  }
  throw validationError("AAS_SKILL_NOT_FOUND", "id", "enum", undefined,
    "Search for the skill and retry with an exact ID from search_skills.");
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

module.exports = { FORBIDDEN_QUERY_SYNTAX, validationError, validateLimit, validateCursor, validateSearchCursor, normalizeSearchInput, additionalSearchTokens, searchSkills, getSkill, skillAvailability, diffCatalogs };
