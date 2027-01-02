import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../error-report.mjs";
import { diagnosticCode, toolCode } from "../search-code.mjs";

test("aggregate attribution preserves old and new totals without counting throttles or recoveries", () => {
  const row = (code, outcome = "error") => ({ day: 1, tool: "get_skill", code, outcome, calls: 2 });
  const result = summarize([
    row("AAS_T1_F_AAS_INPUT_SKILL_ID_INVALID"), row("AAS_T1_F_AAS_INPUT_SKILL_ID_INVALID__FORMAT"),
    row("AAS_T1_F_AAS_STACK_MANIFEST_INVALID__PROFILE_TYPE"), row("AAS_T1_F_RPC_32002"),
    row("AAS_T1_F_AAS_SELECTION_EXPIRED"), row("AAS_T1_F_AAS_SKILL_NOT_FOUND"),
    row("AAS_T1_F_UNKNOWN"), row("AAS_T1_F_404", "http-error"), row("AAS_T1_F_429", "throttled"),
    row("AAS_S1_F_PAGE_M", "success"), row("AAS_T1_R_OK", "success"), row("ok", "success"),
    { ...row("eviction", "recovered"), tool: "__session__" },
  ]);
  assert.equal(result.length, 3);
  assert.deepEqual(result.find(x => x.endpoint === "/mcp/full"), {
    date: "1970-01-02", endpoint: "/mcp/full", completed: 18, application: 14,
    input: 4, validation: 2, protocol: 2, session: 2, availability: 2, other: 2, http: 2, throttled: 2,
  });
  assert.throws(() => summarize([{ ...row("ok"), calls: -1 }]));
});

test("diagnostics cannot introduce arbitrary labels or exceed the ledger limit", () => {
  const code = "AAS_SELECTION_EVIDENCE_INVALID";
  for (const [field, keyword, label] of [
    ["payload.capabilities[].private", "uniqueItems", "CAPABILITIES_DUPLICATE"],
    ["private", "private", "INPUT_OTHER"], ["constructor", "toString", "INPUT_OTHER"],
  ]) {
    const status = diagnosticCode({ code, details: { issues: [{ field, keyword, code: "AAS_PRIVATE" }] } });
    assert.equal(status, code + "__" + label);
    assert.match(toolCode("full", status), /^AAS_[A-Z0-9_]{1,76}$/);
  }
});

test("UTC date-only snapshots agree with day numbers and reject conflicting dates", () => {
  const aggregate = { tool: "search_skills", outcome: "success", calls: 1, code: "AAS_S1_F_PAGE_M" };
  const date = { ...aggregate, dt: "2027-01-01" };
  const day = { ...aggregate, day: 20819 };
  assert.deepEqual(summarize([date]), summarize([day]));
  assert.deepEqual(summarize([{ ...day, ...date }]), summarize([day]));
  assert.throws(() => summarize([{ ...date, day: 20818 }]), /Inconsistent/);
  assert.throws(() => summarize([{ ...date, dt: "2026-02-30" }]), /Inconsistent/);
  assert.deepEqual(summarize([{ ...day, dt: null }]), summarize([{ ...date, day: null }]));
  for (const value of [-719529, 2932897, null])
    assert.throws(() => summarize([{ ...day, day: value }]), /UTC day/);
  assert.throws(() => summarize([aggregate]), /UTC day/);
});
