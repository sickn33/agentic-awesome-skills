"use strict";

// Shared by Core and the offline Workbench after schema validation. Check
// recorded facts without rerunning searches or requiring a complete inventory.
const fields = {
  search_skills: { input: ["query", "cursor", "limit"], output: ["returnedSkillIds", "nextCursor", "totalMatches"] },
  get_skill: { input: ["id", "includeContent"], output: ["openedSkillId"] },
  compose_stack: { input: ["skillIds"], output: ["manifestDigest", "selectedSkillIds"] },
  inspect_stack: { input: ["manifestDigest"], output: ["status", "manifestDigest", "selectedSkillIds"] },
};

function validPage({ cursor, limit }, { returnedSkillIds, totalMatches, nextCursor }) {
  const count = returnedSkillIds.length;
  if (!Number.isSafeInteger(cursor) || !Number.isSafeInteger(totalMatches) || count > limit) return false;
  // A valid catalog cursor can be past the end of a filtered result set.
  if (cursor >= totalMatches) return count === 0 && nextCursor === null;
  const end = cursor + count;
  return count > 0 && end <= totalMatches && nextCursor === (end < totalMatches ? end : null);
}

function issue(field, code, keyword, limit) {
  return { field: "processTrace.calls[]." + field, code, keyword, ...(limit === undefined ? {} : { limit }) };
}

function traceIssue({ calls }) {
  let previous = -1;
  const sequences = new Set();
  for (const { sequence, retryOf, attempt, tool, input, output } of calls) {
    if (sequence <= previous) return issue("sequence", "AAS_EVIDENCE_TRACE_SEQUENCE_INVALID", "uniqueItems");
    if (retryOf !== undefined && (!sequences.has(retryOf) || attempt < 2)) {
      return issue("retryOf", "AAS_EVIDENCE_TRACE_RETRY_INVALID", "minimum", 0);
    }
    previous = sequence;
    sequences.add(sequence);
    if (input.inputValid === false) {
      if (Object.keys(input).length !== 1) return issue("input", "AAS_EVIDENCE_TRACE_INPUT_INVALID", "additionalProperties", false);
      if (output.ok) return issue("input", "AAS_EVIDENCE_TRACE_INPUT_INVALID", "const");
    } else if (fields[tool].input.some((key) => !Object.hasOwn(input, key))) {
      return issue("input", "AAS_EVIDENCE_TRACE_INPUT_INVALID", "required");
    }
    if (!output.ok) {
      if (!output.code || !output.category) return issue("output", "AAS_EVIDENCE_TRACE_ERROR_INVALID", "required");
      continue;
    }
    if (fields[tool].output.some((key) => !Object.hasOwn(output, key))) {
      return issue("output", "AAS_EVIDENCE_TRACE_OUTPUT_INVALID", "required");
    }
    if (tool === "get_skill" && input.id !== output.openedSkillId) {
      return issue("output", "AAS_EVIDENCE_TRACE_READ_MISMATCH", "const");
    }
    if (tool === "search_skills" && !validPage(input, output)) {
      return issue("output", "AAS_EVIDENCE_TRACE_PAGE_INVALID", "const");
    }
    if (tool === "compose_stack" && (input.skillIds.length !== output.selectedSkillIds.length
      || input.skillIds.some((id, index) => id !== output.selectedSkillIds[index]))) {
      return issue("output", "AAS_EVIDENCE_TRACE_COMPOSE_MISMATCH", "const");
    }
    if (tool === "inspect_stack" && (input.manifestDigest !== output.manifestDigest || output.status !== "valid")) {
      return issue("output", "AAS_EVIDENCE_TRACE_INSPECT_MISMATCH", "const");
    }
  }
  return null;
}

module.exports = { traceIssue };
