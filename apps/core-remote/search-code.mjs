// Only successful search RPCs enter this classifier. Fixed labels, no text,
// no IDs and no extra lookup. Preserve the existing daily outcome dimension.
export function searchCode(profile, args, page) {
  const scope = profile === "reviewed" ? "R" : profile === "full" ? "F" : "L";
  const topic = page.matchMode === "topic";
  const batch = topic && !!args.relatedTopics?.length;
  const shape = batch ? "BATCH" : topic ? (page.queryTokens.length > 1 ? "MULTI" : "TOPIC")
    : !args.query?.trim() ? "BROWSE" : page.matchMode === "all" ? "ALL" : "ANY";
  const filters = page.requiredTerms.length || page.filters.categories.length || page.filters.tags.length;
  const mode = filters ? "FILTER" : args.availableOnly && scope === "R" ? "READ" : "OPEN";
  // A character class is not a language. Never count strings or store tokens.
  const chars = page.queryTokens.some(token => /[^\x00-\x7f]/u.test(token)) ? "U" : "A";
  if (page.cursor) return "AAS_S1_" + scope + "_PAGE";
  let detail = "HIT";
  if (page.totalMatches === 0) {
    // All non-availability filters have already been applied to catalogTotalMatches.
    const counts = page.catalogTermCounts;
    if (page.catalogTotalMatches > 0) detail = "ACCESS";
    else if (filters) detail = "CONSTRAINED";
    else if (batch || !counts?.length) detail = "MISS";
    else if (counts.some(row => row.count === 0)) detail = "MISSING_KEY";
    else detail = "NO_OVERLAP";
  }
  return ["AAS", "S1", scope, shape, mode, chars, detail].join("_");
}
