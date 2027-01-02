function profileCode(profile) {
  return profile === "reviewed" ? "R" : profile === "full" ? "F" : "L";
}

// Keep the existing ledger's bounded status alphabet. The route comes from
// the Worker, never client metadata, arguments or the session ID.
export function toolCode(profile, code) {
  const status = code === "ok" ? "OK"
    : /^-[0-9]{5}$/.test(code) ? "RPC_" + code.slice(1)
    : /^(?:[1-5][0-9]{2}|AAS_[A-Z0-9_]{1,67})$/.test(code) ? code
    : "UNKNOWN";
  return "AAS_T1_" + profileCode(profile) + "_" + status;
}

// Only successful search RPCs enter this classifier. Fixed labels, no text,
// no IDs and no extra lookup. Preserve the existing daily outcome dimension.
export function searchCode(profile, args, page) {
  const scope = profileCode(profile);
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

// One bounded private suffix per failed operation. Use only the first
// sanitized issue and never copy any input, property name or issue text.
const sections = new Map([
  ["project", "PROJECT"], ["dimensions", "DIMENSIONS"], ["capabilities", "CAPABILITIES"],
  ["catalog", "CATALOG"], ["profile", "PROFILE"], ["targets", "TARGETS"],
  ["skills", "SKILLS"], ["selectedSkillIds", "SKILLS"], ["schemaVersion", "VERSION"],
  ["name", "NAME"], ["processTrace", "TRACE"], ["runtimeObservations", "TRACE"],
  ["manifest", "MANIFEST"], ["manifestDigest", "MANIFEST"], ["digest", "DIGEST"],
]);
const reasons = new Map([
  ["type", "TYPE"], ["pattern", "FORMAT"], ["required", "REQUIRED"],
  ["additionalProperties", "EXTRA"], ["const", "MISMATCH"], ["enum", "VALUE"],
  ["uniqueItems", "DUPLICATE"], ["minItems", "COUNT"], ["maxItems", "COUNT"],
  ["minLength", "LENGTH"], ["maxLength", "LENGTH"],
]);

export function diagnosticCode(payload) {
  const code = payload?.code;
  if (code !== "AAS_STACK_MANIFEST_INVALID" && code !== "AAS_SELECTION_EVIDENCE_INVALID" &&
      code !== "AAS_INPUT_SKILL_ID_INVALID" && code !== "AAS_SKILL_FILE_PATH_INVALID") return code;
  const issue = payload.details?.issues?.[0];
  const reason = reasons.get(issue?.keyword) ?? "OTHER";
  if (code === "AAS_INPUT_SKILL_ID_INVALID" || code === "AAS_SKILL_FILE_PATH_INVALID")
    return code + "__" + reason;
  const field = typeof issue?.field === "string" ? issue.field : "";
  const section = field.replace(/^payload\./, "").split(/[.\[]/, 1)[0];
  return code + "__" + (sections.get(section) ?? "INPUT") + "_" + reason;
}
