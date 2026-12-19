"use strict";

const { FIELD_METADATA, FIELD_HEADING, FIELD_BODY, FIELD_REPEATED, formatMatchedFields } = require("./topic-index");
const { compareStrings, normalizeCategory, sortedUnique } = require("./normalize");

// Explain only the indexes and filters the caller used. Never issue another
// query, fetch skill text, or move an entry ahead of its catalog position.
function nextStep(input, page, topics) {
  const { matchMode, topicGroups, requiredTerms, tags, categories, queryTokens } = input;
  if (page.cursor && !page.totalMatches) return "No matches for these inputs. Restart each changed search at cursor 0.";
  if (page.cursor && !page.resultCount) {
    return "This cursor is past the last match. Restart at cursor 0 or use nextCursor from the preceding page with unchanged inputs.";
  }
  if (page.cursor) return;
  if (page.catalogTotalMatches && !page.availableMatches) {
    return "Only discovery entries matched. Try a different query with availableOnly: true before calling get_skill on this endpoint.";
  }
  const empty = !page.totalMatches;
  const filtered = requiredTerms.length || tags.length || categories.length;
  const parts = [];
  if (empty && queryTokens.length) {
    parts.push('Search for the underlying work separately from its output format. To explore categories, try "any" with limit 1, no query and no filters except availableOnly.');
  }
  if (!empty && (matchMode === "topic" || page.resultCount > 1)) {
    parts.push("Compare plausible candidates now. Check the action and outcome with get_skill and includeContent: true. Refine for missing capabilities.");
  }
  if (empty && filtered) parts.push("Check filters and requiredTerms. Keep the constraints your task needs.");
  if (empty && matchMode === "topic" && queryTokens.some(term => /\p{Script=Han}{5}/u.test(term))) {
    parts.push("Inside unspaced Han text, try a contiguous sequence of 2 to 4 characters.");
  } else if (empty && queryTokens.some(term => /[^\x00-\x7f]/u.test(term))) {
    parts.push("Spelling and accents matter. You can try a short English equivalent.");
  }
  if (matchMode === "topic") {
    const alternatives = topics.length > 1;
    const phrase = topicGroups.some(group => group.terms.length > 1);
    if (!empty && alternatives && topicGroups[0].source === "query" && topics[0].count === 0) {
      parts.push("Only alternatives matched. Check the intended operation separately from the format or tool.");
    }
    const redundant = alternatives && topics.some(({ topic }) => requiredTerms.includes(topic));
    if (redundant) {
      parts.push("One topic is also in requiredTerms after normalization. The union includes every row satisfying the required terms and filters.");
    }
    if (phrase && (empty || (!alternatives && !page.nextCursor))) {
      parts.push('Topic phrases require adjacent pairs. For separate metadata words try matchMode: "all" without relatedTopics. In full text, use requiredTerms only for words essential to this capability.');
    } else if (empty) {
      parts.push("Try a shorter capability or add spelling variants as alternatives in relatedTopics.");
    } else if (page.nextCursor !== null && !redundant) {
      if (!requiredTerms.length) parts.push("Use requiredTerms only for words every candidate must contain.");
      if (alternatives) parts.push("Use firstCursor or cursors in topicCounts, when present, to inspect alternatives beyond this page.");
      parts.push('For metadata only, try one topic with matchMode: "all" and omit relatedTopics.');
    }
  } else if (matchMode === "all" && queryTokens.length > 1 && page.nextCursor === null && !filtered) {
    parts.push('If none fit a known label, try the distinctive tool or format alone in "any" for ID prefixes. In "topic", keep mandatory words in requiredTerms. An alternative in relatedTopics can match without the main topic.');
  } else if (empty) {
    parts.push('Try matchMode: "topic" with one short capability to include headings and body text.');
  } else if (page.nextCursor !== null && queryTokens.length) {
    if (matchMode === "any" && queryTokens.length > 1) {
      parts.push('Any token or ID prefix can match. For tasks, search one underlying capability in "topic" and verify guides. Use matchMode: "all" for all metadata words.');
    } else if (!filtered) {
      parts.push('Search the intended action in "topic". Use requiredTerms or categories only where essential.');
    }
  }
  if (page.nextCursor !== null && queryTokens.length) {
    parts.push("Follow nextCursor for complete coverage. Jumps by ID initial via idInitialCursors can skip matches.");
  }
  return parts.join(" ") || undefined;
}

function categoryCounts(rawCounts) {
  const normalized = new Map();
  for (const [raw, count] of rawCounts) {
    const category = normalizeCategory(raw);
    normalized.set(category, (normalized.get(category) || 0) + count);
  }
  // A dictionary fits even broad searches without repeating the field
  // names for every category. Use data properties for arbitrary labels.
  return Object.fromEntries([...normalized].sort(([a], [b]) => compareStrings(a, b)));
}

// Budget complete sections, never a partial list that could bias a choice.
function addCounts(page, fields) {
  let remaining = 3072 - Buffer.byteLength(JSON.stringify({
    exactIdMatch: page.exactIdMatch, nextStep: page.nextStep,
  }));
  for (const [key, rows] of Object.entries(fields)) {
    if (!rows) continue;
    let values = rows;
    let bytes = Buffer.byteLength(JSON.stringify({ [key]: values }));
    // Preserve the complete topic counts when optional offsets do not fit.
    if (key === "topicCounts" && bytes > remaining && values.some(row => row.cursors)) {
      values = values.map(({ cursors, ...row }) => row);
      bytes = Buffer.byteLength(JSON.stringify({ [key]: values }));
    }
    if (bytes <= remaining) {
      page[key] = values;
      remaining -= bytes;
    }
  }
}

const MAX_GROUP_CURSORS = 32;

function countMatches(rows, mask, cursor) {
  for (const { bit, row, cursors } of rows) {
    if (mask & bit) {
      row.count++;
      row.firstCursor ??= cursor;
      if (row.count <= MAX_GROUP_CURSORS) cursors.push(cursor);
    }
  }
}

function searchGuidance(input, topicPositions, literal) {
  const { topicGroups = [], relatedTopics = [], lookupTerms, queryTokens, requiredTerms } = input;
  const keys = lookupTerms || sortedUnique([...queryTokens, ...requiredTerms]);
  const terms = keys.length <= 32 ? keys.map(term => ({
    term, count: topicPositions ? topicPositions.get(term).size : literal?.tokens.get(term).length ?? 0,
  })) : [];
  const topics = [...new Set(topicGroups.map(group => group.topic))].map(topic => ({
    topic, count: 0, firstCursor: null,
    relatedTopicIndexes: relatedTopics.flatMap((name, i) => name === topic ? [i] : []),
  }));
  // The main query may also occur among the normalized alternatives.
  // Count that topic once even though matchedBy still reports "both".
  const groups = relatedTopics.length
    ? topics.map(row => ({ row, cursors: [], bit: 1 << topicGroups.findIndex(group => group.topic === row.topic) })) : [];
  const fields = topicPositions ? [FIELD_METADATA, FIELD_HEADING, FIELD_BODY, FIELD_REPEATED].map(bit => ({
    bit, cursors: [], row: { field: formatMatchedFields(bit)[0], count: 0, firstCursor: null },
  })) : [];
  const categories = new Map();
  const initials = new Map();
  // Reuse the local token checks for filtering and page explanations. Keep
  // one position per term instead of allocating a hit set for every skill.
  const localHits = !literal && !topicPositions && terms.length > 1 ? new Map() : null;
  return {
    scan: localHits && ((position, has) => {
      for (const row of terms) {
        if (has(row.term)) {
          row.count++;
          localHits.set(row.term, position);
        }
      }
      return term => localHits.get(term) === position;
    }),
    record(skill, cursor, matches, position) {
      const initial = skill.id[0];
      if (!initials.has(initial)) initials.set(initial, cursor);
      // Unfiltered pages also expose the active category vocabulary.
      categories.set(skill.category, (categories.get(skill.category) || 0) + 1);
      if (matches) {
        countMatches(groups, matches.membership[position], cursor);
        countMatches(fields, matches.fields[position], cursor);
      }
    },
    finish(page) {
      const browsing = !keys.length && !input.tags.length && !input.categories.length;
      const advice = nextStep(input, page, topics);
      if (advice) page.nextStep = advice;
      for (const { row, cursors } of [...groups, ...fields]) {
        // Only include a complete list if it can reach another page.
        if (row.count > 1 && row.count < page.totalMatches && row.count === cursors.length
          && cursors.at(-1) >= page.resultCount) row.cursors = cursors;
      }
      addCounts(page, {
        idInitialCursors: page.nextCursor !== null && initials.size > 1 ? Object.fromEntries(initials) : null,
        topicCounts: relatedTopics.length ? topics : null,
        fieldCounts: fields.length && page.nextCursor !== null ? fields.map(field => field.row) : null,
        catalogTermCounts: terms.length > 1 || (terms.length && topicPositions && !page.totalMatches) ? terms : null,
        categoryCounts: (browsing || page.nextCursor !== null) && categories.size ? categoryCounts(categories) : null,
      });
    },
  };
}

module.exports = { searchGuidance, nextStep };
