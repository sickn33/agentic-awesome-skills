import normalize from "../../tools/lib/aas-v1/normalize.js";
import topicIndex from "../../tools/lib/aas-v1/topic-index.js";

// Reuse only the postings already collected for wordIndex. Never scan
// documents, expand the search or return a prefix of an ambiguous group.
function metadataGroup(words, tokens, skills, enabledIds, visible) {
  const lists = words.map(word => tokens.get(word));
  if (lists.some(list => !list?.length)) return;
  lists.sort((a, b) => a.length - b.length);
  if (lists[0].length > 128) return;
  const [shortest, ...others] = lists;
  const ids = [];
  for (const position of shortest) {
    if (!others.every(list => list.includes(position))) continue;
    const id = skills[position].id;
    if (enabledIds && !enabledIds.has(id)) continue;
    ids.push(id);
    if (ids.length > 6) return;
  }
  if (ids.some(id => !visible.has(id))) return { words, ids: ids.sort() };
}

// Diagnostics use the original topic boundaries, never the union of all
// keywords in a batch. Keep retry inputs independent of selection handles.
export function phraseHints(args, page, tokens, skills, enabledIds, visible) {
  const batch = !!args.relatedTopics?.length;
  if (batch ? !page.topicCounts?.some(row => !row.count) : page.catalogTotalMatches > 1) return;
  if (page.catalogTotalMatches && !page.availableMatches) return;
  const phrases = [args.query ?? "", ...(args.relatedTopics ?? [])];
  const missing = [], groups = [], seen = new Set();
  for (const phrase of phrases) {
    const terms = topicIndex.topicTerms(phrase);
    if (terms.length < 2 || terms.length > 3 || new Set(terms).size !== terms.length) continue;
    const topic = terms.join(" ");
    if (seen.has(topic)) continue;
    seen.add(topic);
    const count = batch ? page.topicCounts.find(row => row.topic === topic)?.count : page.totalMatches;
    if (batch && count !== 0) continue;
    const pairs = topicIndex.topicKeys(terms);
    const counts = pairs.map(key => page.catalogTermCounts?.find(row => row.term === key)?.count);
    const absent = pairs.filter((_, i) => counts[i] === 0);
    if (!count) {
      // Reusing a normalized term must not tokenize or inflect it again.
      if (terms.some(term => term.length > 64 || topicIndex.topicTerms(term).join(" ") !== term)) continue;
      const retry = { matchMode: "topic", availableOnly: args.availableOnly === true, query: terms[0], requiredTerms: terms.slice(1) };
      if (args.limit !== undefined) retry.limit = args.limit;
      const reason = absent.length ? "missing-pair"
        : !batch && counts.every(n => n > 0) ? "no-overlap" : "no-match";
      missing.push({ topic, reason, ...(absent.length && { missingPairs: absent }), retry });
    }

    // Only group literal words as sent. Splitting a technology name or
    // substituting a normalized topic alias could change the metadata query.
    if (!tokens) continue;
    const raw = normalize.normalizeSearchText(phrase).trim().split(/\s+/u);
    const words = raw.map(normalize.normalizeToken);
    if (words.length !== terms.length || new Set(words).size !== words.length ||
        words.some(word => !tokens.has(word))) continue;
    const sets = [words];
    // Two-word addresses give partial coverage only. If a pair is absent
    // from the topic index, avoid suggesting unrelated fragments.
    if (words.length === 3 && counts.every(n => n > 0)) {
      sets.push(words.slice(0, 2), words.slice(1), [words[0], words[2]]);
    }
    for (const set of sets) {
      if (groups.some(group => group.words.join(" ") === set.join(" "))) continue;
      const group = metadataGroup(set, tokens, skills, enabledIds, visible);
      if (group) groups.push(group);
    }
  }
  // Retain every existing wordIndex entry. Omit whole optional sections
  // uniformly when a batch is too large, never favor earlier alternatives.
  const hints = {};
  if (missing.length && Buffer.byteLength(JSON.stringify(missing)) <= 1024) hints.phraseRecovery = missing;
  if (groups.length && Buffer.byteLength(JSON.stringify(groups)) <= 1024) hints.metadataGroups = groups;
  return hints;
}

// Only first-page, unfiltered hints within the 1 KiB budget reach this point.
// Check the same single-word postings as a topic + requiredTerms search.
// No search dispatch, guide reads, or disclosure of matching IDs.
export async function verifyRetries(rows, lookup, skills, enabledIds) {
  const terms = rows.map(({ retry }) => [retry.query, ...retry.requiredTerms]);
  let postings;
  try {
    postings = await lookup?.([...new Set(terms.flat())]);
  } catch {
    // An optional index page must not invalidate the original response.
  }
  for (const [i, row] of rows.entries()) {
    const lists = terms[i].map(term => postings?.get(term) ?? []).sort((a, b) => a.length - b.length);
    const [shortest, ...rest] = lists;
    if (shortest.length) {
      const sets = rest.map(list => new Set(Array.from(list, entry => topicIndex.decodeTopicPosting(entry).position)));
      const found = shortest.some(entry => {
        const { position } = topicIndex.decodeTopicPosting(entry);
        return (!row.retry.availableOnly || !enabledIds || enabledIds.has(skills[position].id))
          && sets.every(set => set.has(position));
      });
      if (found) continue;
    }
    delete row.retry;
  }
}
