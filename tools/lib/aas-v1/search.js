"use strict";

const { searchGuidance, nextStep } = require("./search-guidance");
const { lookupSkill } = require("./skill-index");
const { canonicalJson } = require("./canonical-json");
const { sortedUnique, tokenize, normalizeToken, normalizeCategory, normalizeSearchText } = require("./normalize");
const { topicTerms, topicKeys, decodeTopicPosting, formatMatchedFields } = require("./topic-index");

const FORBIDDEN_QUERY_SYNTAX = /[\u0000-\u001f\u007f\\^$*?()[\]{}|]/u;
const SKILL_ID_PATTERN = /^[a-z0-9](?:[a-z0-9_-]{0,126}[a-z0-9])?$/;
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
  if (FORBIDDEN_QUERY_SYNTAX.test(query)) {
    throw validationError(queryCode, "query", "pattern", undefined,
      "Use short plain terms. Remove control characters and these symbols: ? ( ) [ ] { } * | ^ $ \\. Keep technical names such as C++, .NET or CI/CD.");
  }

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
    const normalized = [];
    for (const [index, value] of values.entries()) {
      const field = `${key}[${index}]`;
      if (typeof value !== "string") throw validationError(filterCode, field, "type", "string", help);
      if (value.length < 1) throw validationError(filterCode, field, "minLength", 1, help);
      if (value.length > 64) throw validationError(filterCode, field, "maxLength", 64, help);
      const term = normalize(value);
      if (FORBIDDEN_QUERY_SYNTAX.test(value) || (singleToken && /\s/u.test(normalizeSearchText(value))) || !term) {
        throw validationError(filterCode, field, "pattern", undefined, `${help} Use plain text with searchable terms.`);
      }
      normalized.push(term);
    }
    return key === "relatedTopics" ? normalized : sortedUnique(normalized);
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
    ...sortedUnique(relatedTopics).map((topic) => ({ topic, source: "relatedTopic" })),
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
      "Use at most 32 distinct topic index keys. Count each single term and each adjacent word pair once. Split alternatives across batches and retain requiredTerms and filters.");
  }
  return { ...common, queryTokens, topicGroups, lookupTerms, relatedTopics };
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
    size: 0,
    has(position) { return masks[position] > 0; },
    get(position) { return masks[position] ? masks[position] - 1 : undefined; },
    set(position, fields) {
      if (!masks[position]) this.size++;
      masks[position] = fields + 1;
    },
  };
}

// A query and up to 16 alternatives fit in one bit mask per row. All
// diagnostics and explanations use the same matches as the result page.
// Global requirements apply to the entire union in the main loop.
function topicMembership(size, input, postings, prepared) {
  const { topicGroups, lookupTerms, requiredTerms } = input;
  const membership = new Uint32Array(size);
  const fields = new Uint8Array(size);
  const positions = new Map();

  // A single word or adjacent pair needs no intersection. Mark these
  // groups as we decode each posting, even for overlapping alternatives.
  const direct = new Map();
  topicGroups.forEach(({ keys }, index) => {
    if (keys.length === 1) direct.set(keys[0], (direct.get(keys[0]) || 0) | (1 << index));
  });
  for (const term of lookupTerms) {
    const byPosition = prepared ? hostedTopicPositions(size) : new Map();
    const groups = direct.get(term);
    for (const entry of postings.get(term) || []) {
      const { position, mask } = decodeTopicPosting(entry);
      byPosition.set(position, (byPosition.get(position) || 0) | mask);
      if (groups) {
        membership[position] |= groups;
        fields[position] |= mask;
      }
    }
    positions.set(term, byPosition);
  }

  // Longer phrases require every pair. Start with the shortest posting
  // list and add field flags only when all pairs match the same skill.
  topicGroups.forEach(({ keys }, index) => {
    if (keys.length === 1) return;
    let shortest = keys[0];
    for (const key of [...keys, ...requiredTerms]) {
      if (positions.get(key).size < positions.get(shortest).size) shortest = key;
    }
    const masks = keys.map(key => positions.get(key));
    candidate: for (const entry of postings.get(shortest) || []) {
      const { position } = decodeTopicPosting(entry);
      let combined = 0;
      for (const rows of masks) {
        const mask = rows.get(position);
        if (mask === undefined) continue candidate;
        combined |= mask;
      }
      membership[position] |= 1 << index;
      fields[position] |= combined;
    }
  });
  return { membership, fields, positions };
}

function matchesFacets(skill, categories, tags, topicMode) {
  if (categories.length && !categories.includes(normalizeCategory(skill.category))
      && !categories.includes(skill.formerCategory)) return false;
  // Discovery rows expose technology filters in every mode without returning
  // their tags. Legacy author tags keep their existing visibility.
  return !tags.length || tags.every(tag => {
    const values = topicMode || tag.startsWith("tech-") ? skill.topicFilterTags ?? skill.tags : skill.tags;
    return values?.some(value => normalizeToken(value) === tag);
  });
}

function searchSkills(catalog, input = {}, hostedPostings, prepared, visitTopicMatch) {
  const searchCatalog = catalog.discoveryCatalog || catalog;
  const enabledIds = catalog.discoveryCatalog
    ? prepared?.enabledIds ?? new Set(catalog.skills.map((skill) => skill.id))
    : null;
  const normalized = normalizeSearchInput(input);
  const { query, matchMode, availableOnly, queryTokens, topicGroups, lookupTerms, requiredTerms, categories, tags, limit } = normalized;
  const cursor = validateSearchCursor(catalog, input.cursor);
  const topicMode = matchMode === "topic";
  const postings = topicMode ? (hostedPostings ?? searchCatalog.topicIndex?.(lookupTerms)) : null;
  if (topicMode && !postings) {
    const error = new Error("Topic index unavailable");
    error.code = "AAS_TOPIC_INDEX_UNAVAILABLE";
    error.category = "unavailable";
    throw error;
  }
  const topicMatches = topicMode
    ? topicMembership(searchCatalog.skills.length, normalized, postings, prepared)
    : null;
  const topicPositions = topicMatches?.positions;
  const normalizedQuery = normalizeSearchText(query).trim().toLowerCase();
  const unicode = !topicMode && (queryTokens.some((token) => NON_ASCII.test(token))
    || requiredTerms.some((token) => NON_ASCII.test(token)));
  // Only the hosted adapter supplies an index. Keep ordinary local and
  // caller-provided catalogs on the original metadata scan.
  const literal = !topicMode && prepared?.prepare(searchCatalog.skills.length, queryTokens, requiredTerms, unicode);
  // Count every match but only build explanations and snippets for this page.
  // Empty-query pagination needs no token or tag lookups.
  const guidance = cursor === 0
    ? searchGuidance(normalized, topicPositions, literal, searchCatalog) : null;
  let exactIdMatch;
  const results = [];
  let catalogTotalMatches = 0;
  let availableMatches = 0;
  for (let position = 0; position < searchCatalog.skills.length; position++) {
    if (topicMatches && !topicMatches.membership[position]) continue;
    const skill = searchCatalog.skills[position];
    const extra = unicode && !literal ? additionalSearchTokens(skill) : null;
    const indexed = (token) => {
      if (topicMode) return topicPositions.get(token).has(position);
      if (literal) return literal.tokens.get(token).includes(position);
      return skill.searchTokens?.includes(token) || extra?.includes(token);
    };
    const has = guidance?.scan?.(position, indexed) ?? indexed;
    const prefixMatch = matchMode === "any" && skill.id.startsWith(normalizedQuery);
    if (!topicMode && normalizedQuery && !prefixMatch) {
      if (!queryTokens.length) continue;
      if (literal) {
        if (matchMode === "all" ? literal.query[position] !== queryTokens.length : !literal.query[position]) continue;
      } else if (!(matchMode === "all" ? queryTokens.every(has) : queryTokens.some(has))) continue;
    }
    if (requiredTerms.length && (literal ? literal.required[position] !== requiredTerms.length : !requiredTerms.every(has))) continue;
    if (!matchesFacets(skill, categories, tags, topicMode)) continue;
    catalogTotalMatches++;
    const enabled = !enabledIds || enabledIds.has(skill.id);
    if (enabled) availableMatches++;
    else if (availableOnly) continue;
    // A hosted view can observe the filtered union without re-running the
    // search. Core pagination, explanations and trace stay in catalog order.
    if (topicMatches && availableOnly && visitTopicMatch) {
      visitTopicMatch(position, topicMatches.membership[position], topicMatches.fields[position], normalized);
    }
    const ordinal = availableOnly ? availableMatches : catalogTotalMatches;
    if (guidance) {
      guidance.record(skill, ordinal - 1, topicMatches, position);
      if (normalizedQuery && skill.id === normalizedQuery) {
        exactIdMatch = { id: skill.id, cursor: ordinal - 1, contentAvailable: enabled };
      }
    }
    if (ordinal <= cursor || results.length === limit) continue;

    const matchedTopics = topicMode ? topicGroups.filter((_, i) => topicMatches.membership[position] & (1 << i)) : [];
    const matchedTokens = topicMode
      ? sortedUnique(matchedTopics.flatMap(({ terms }) => terms))
      : queryTokens.filter(has);
    const topicMatch = matchedTopics.some(({ source }) => source === "query");
    const relatedMatch = matchedTopics.some(({ source }) => source === "relatedTopic");
    results.push({
      id: skill.id,
      name: skill.name,
      category: skill.category,
      matchedTokens,
      ...(topicMode ? {
        matchedFields: formatMatchedFields(topicMatches.fields[position]),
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
  const page = { queryTokens, matchMode, requiredTerms, filters: { categories, tags }, totalMatches,
    availableMatches, catalogTotalMatches, cursor, nextCursor, resultCount: results.length };
  if (exactIdMatch) page.exactIdMatch = exactIdMatch;
  // A filter-only retry must still yield a readable guide. Topic requirements
  // can match body text, so never suggest dropping that mode when they apply.
  function canRetry(tag, replace) {
    if (topicMode && requiredTerms.length) return false;
    const remaining = tags.filter(t => !replace.includes(t));
    if (remaining.length >= 16) return false;
    return searchCatalog.skills.some((skill, position) => {
      if (!skill.tags?.includes(tag) || (enabledIds && !enabledIds.has(skill.id))) return false;
      if (!matchesFacets(skill, categories, remaining, false)) return false;
      if (!requiredTerms.length) return true;
      if (literal) return literal.required[position] === requiredTerms.length;
      const extra = unicode && additionalSearchTokens(skill);
      return requiredTerms.every(t => skill.searchTokens?.includes(t) || (extra && extra.includes(t)));
    });
  }
  if (guidance) guidance.finish(page, catalog.skills, results, canRetry);
  else if (!results.length) page.nextStep = nextStep(normalized, page);
  // Keep the navigation visible even when a client clips the result text.
  page.results = results;
  return page;
}

function getSkill(catalog, id) {
  const idHelp = "Pass an exact lowercase skill ID from search_skills.";
  if (typeof id !== "string") throw validationError("AAS_INPUT_SKILL_ID_INVALID", "id", "type", "string", idHelp);
  if (!SKILL_ID_PATTERN.test(id)) {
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

module.exports = { SKILL_ID_PATTERN, FORBIDDEN_QUERY_SYNTAX, validationError, validateLimit, validateCursor, validateSearchCursor, normalizeSearchInput, additionalSearchTokens, searchSkills, getSkill, skillAvailability, diffCatalogs };
