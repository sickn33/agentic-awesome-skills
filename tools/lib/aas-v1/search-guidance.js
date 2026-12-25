"use strict";

const { FIELD_METADATA, FIELD_HEADING, FIELD_BODY, FIELD_REPEATED, formatMatchedFields } = require("./topic-index");
const { compareStrings, normalizeCategory, sortedUnique, technologyKey } = require("./normalize");

// "Go" can be a verb. Suggest an optional filter for a whole product name
// without expanding any term, reordering results or guessing from fragments.
function technologyFilter(input, { technologyNames, technologyAliases }, page, canRetry, results) {
  if (!technologyNames && !technologyAliases) return;
  const lookup = (table, key) => table && Object.hasOwn(table, key) ? table[key] : undefined;
  const resolve = key => lookup(technologyAliases, key) ?? lookup(technologyNames, key);
  const query = technologyKey(input.query);
  const targets = [resolve(query), ...(input.relatedTopics ?? []).map(name => resolve(technologyKey(name)))];
  // Only offer to replace a misspelled filter when the original lookup missed.
  // A real author tag, or another technology in the request, takes precedence.
  const replace = [];
  if (!page.catalogTotalMatches) {
    for (const tag of input.tags) {
      if (!tag.startsWith("tech-")) continue;
      const key = tag.slice(5);
      const target = resolve(key);
      if (target && target !== key) {
        targets.push(target);
        replace.push(tag);
      }
    }
  }
  const unique = new Set(targets.filter(Boolean));
  if (unique.size !== 1) return;
  const [id] = unique;
  const tag = "tech-" + id;
  if (input.tags.includes(tag)) return;
  if (lookup(technologyNames, query) === id && !page.nextCursor &&
      results.length && results.every(row => row.tags.includes(tag))) return;
  if (canRetry(tag, replace)) return tag;
}

// Explain only the indexes and filters the caller used. Never issue another
// query, fetch skill text, or move an entry ahead of its catalog position.
function nextStep(input, page, topics) {
  const { matchMode, topicGroups, requiredTerms, tags, categories, queryTokens } = input;
  if (page.cursor && !page.totalMatches) return "No matches for these inputs. Restart each changed search at cursor 0.";
  if (page.cursor && !page.resultCount) {
    return "This cursor is past the last match. Restart at cursor 0 or use nextCursor from the preceding page with unchanged inputs.";
  }
  if (page.cursor) return;
  const empty = !page.totalMatches;
  const filtered = requiredTerms.length || tags.length || categories.length;
  const parts = [];
  const discoveryOnly = page.catalogTotalMatches && !page.availableMatches;
  if (discoveryOnly) {
    parts.push("Only discovery entries matched. Try a different query with availableOnly: true before calling get_skill on this endpoint.");
  }
  if (page.technologyFilter) {
    parts.push(`If targeting this technology, use tag ${page.technologyFilter} instead of its name or alias. Keep other constraints. For filters alone, omit query, relatedTopics and matchMode.`);
  }
  if (discoveryOnly) return parts.join(" ");
  if (empty && queryTokens.length) {
    parts.push("Batch short alternatives for the underlying work in topic mode with relatedTopics. Omit optional format terms. For categories, use browseCategories if present, then browse with no query.");
  }
  if (page.exactIdMatch?.contentAvailable && page.exactIdMatch.cursor >= page.resultCount) {
    parts.push("The exact ID is on a later page. Pass exactIdMatch.cursor as cursor with the same filters to inspect it.");
  } else if (!empty && (matchMode === "topic" || page.resultCount > 1)) {
    parts.push("Compare plausible candidates. Verify action and outcome with get_skill and includeContent: true. For gaps, batch alternatives in topic mode via relatedTopics.");
  }
  if (empty && filtered) parts.push("Check filters and requiredTerms. Keep the constraints your task needs.");
  if (empty && !page.technologyFilter && tags.some((tag) => tag.startsWith("tech-"))) {
    parts.push("Search the software name without filters and copy the exact tech- value from a readable result's tags, e.g. tech-csharp or tech-nextjs.");
  }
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
    parts.push("For an inventory, follow nextCursor. Jumps by ID initial via idInitialCursors can skip matches.");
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
    exactIdMatch: page.exactIdMatch, technologyFilter: page.technologyFilter, nextStep: page.nextStep,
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
    // When many alternatives compete for space, reduce the maximum group
    // size uniformly. Never cut a topic's list or break ties by input order.
    if (key === "offPageTopicIds" && bytes > remaining) {
      for (let limit = MAX_GROUP_CURSORS / 2; limit >= 1; limit /= 2) {
        values = values.filter(row => row.ids.length <= limit);
        if (!values.length) break;
        bytes = Buffer.byteLength(JSON.stringify({ [key]: values }));
        if (bytes <= remaining) break;
      }
    }
    if (bytes <= remaining) {
      page[key] = values;
      remaining -= bytes;
    }
  }
}

const MAX_GROUP_CURSORS = 32;
const MAX_METADATA_IDS = 96;

function countMatches(rows, mask, cursor, laterId) {
  for (const { bit, row, cursors, laterIds } of rows) {
    if (mask & bit) {
      row.count++;
      row.firstCursor ??= cursor;
      if (row.count <= MAX_GROUP_CURSORS) {
        cursors.push(cursor);
        if (laterId) laterIds.push(laterId);
      }
    }
  }
}

function searchGuidance(input, topicPositions, literal, catalog) {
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
    ? topics.map(row => ({ row, cursors: [], laterIds: [], bit: 1 << topicGroups.findIndex(group => group.topic === row.topic) })) : [];
  const fields = topicPositions ? [FIELD_METADATA, FIELD_HEADING, FIELD_BODY, FIELD_REPEATED].map(bit => ({
    bit, cursors: [], row: { field: formatMatchedFields(bit)[0], count: 0, firstCursor: null },
  })) : [];
  // Give the agent addresses for later metadata hits in catalog order.
  // Never publish a prefix if the complete set exceeds either budget.
  let offPageMetadataIds = input.availableOnly && topicPositions ? [] : null;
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
        countMatches(groups, matches.membership[position], cursor,
          input.availableOnly && cursor >= input.limit ? skill.id : undefined);
        const mask = matches.fields[position];
        countMatches(fields, mask, cursor);
        if (offPageMetadataIds && cursor >= input.limit && (mask & FIELD_METADATA)) {
          if (offPageMetadataIds.length === MAX_METADATA_IDS) offPageMetadataIds = null;
          else offPageMetadataIds.push(skill.id);
        }
      }
    },
    finish(page, readableSkills, results, canRetry) {
      const browsing = !keys.length && !input.tags.length && !input.categories.length;
      const filter = technologyFilter(input, catalog, page, canRetry, results);
      if (filter) page.technologyFilter = filter;
      const advice = nextStep(input, page, topics);
      if (advice) page.nextStep = advice;
      for (const { row, cursors } of [...groups, ...fields]) {
        // Only include a complete list if it can reach another page.
        if (row.count > 1 && row.count < page.totalMatches && row.count === cursors.length
          && cursors.at(-1) >= page.resultCount) row.cursors = cursors;
      }
      // On a miss, save the separate directory lookup. Deduplicate raw names
      // before normalization and never include discovery-only categories.
      let browseCategories;
      if (!page.totalMatches && queryTokens.length && readableSkills.length) {
        const labels = new Set();
        for (const skill of readableSkills) labels.add(skill.category);
        browseCategories = sortedUnique([...labels].map(normalizeCategory));
      }
      // A broad alternative can push every hit for another topic off page one.
      // Keep each topic's remaining IDs together. Favor filtered addresses
      // over global token counts when a multi-topic page runs out of space.
      const offPageTopicIds = groups
        .filter(({ row, laterIds }) => laterIds.length && row.count <= MAX_GROUP_CURSORS)
        .map(({ row, laterIds }) => ({ topic: row.topic, ids: laterIds }));
      addCounts(page, {
        idInitialCursors: page.nextCursor !== null && initials.size > 1 ? Object.fromEntries(initials) : null,
        topicCounts: relatedTopics.length ? topics : null,
        fieldCounts: fields.length && page.nextCursor !== null ? fields.map(field => field.row) : null,
        offPageTopicIds: offPageTopicIds.length ? offPageTopicIds : null,
        catalogTermCounts: terms.length > 1 || (terms.length && topicPositions && !page.totalMatches) ? terms : null,
        browseCategories,
        categoryCounts: (browsing || page.nextCursor !== null) && categories.size ? categoryCounts(categories) : null,
        offPageMetadataIds: offPageMetadataIds?.length ? offPageMetadataIds : null,
      });
    },
  };
}

module.exports = { searchGuidance, nextStep };
