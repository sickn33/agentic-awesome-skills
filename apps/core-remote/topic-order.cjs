"use strict";

const { FIELD_METADATA, FIELD_HEADING, FIELD_REPEATED } = require("../../tools/lib/aas-v1/topic-index");
const { normalizeSearchText, normalizeToken } = require("../../tools/lib/aas-v1/normalize");

function bitCount(bits) {
  let count = 0;
  for (; bits; bits &= bits - 1) count++;
  return count;
}

// Separate presentation order for readable hosted topic hits. Only use
// existing postings and IDs. Never decode a summary or open a guide here.
function topicOrder(catalog) {
  const skills = (catalog.discoveryCatalog ?? catalog).skills;
  const buckets = [];
  let exact, coverage, primary, distinct, prefix;
  return {
    visit(position, membership, fields, input) {
      if (distinct === undefined) {
        const groups = input.topicGroups;
        primary = groups[0].source === "query";
        distinct = (1 << groups.length) - 1;
        if (primary) {
          // Alternatives have already been deduplicated among themselves.
          const duplicate = groups.findIndex((g, i) => i > 0 && g.topic === groups[0].topic);
          if (duplicate > 0) distinct &= ~(1 << duplicate);
          exact = normalizeSearchText(input.query).trim().toLowerCase();
          prefix = groups[0].terms[0] + "-";
          // The literal index retains plurals. Use the caller's spelling
          // when words align, otherwise use the validated topic terms.
          const terms = groups[0].terms;
          const raw = exact.split(/\s+/u).map(normalizeToken);
          const tokens = [...new Set(raw.length === terms.length && raw.every(Boolean) ? raw : terms)];
          // Match plain ID components only after computing the original
          // literal tokens. Keep all other scores and tie breaks unchanged.
          if (/^[a-z0-9]+(?:[ -]+[a-z0-9]+)+$/.test(exact)) exact = exact.replace(/ +/g, "-");
          coverage = catalog.prepared.prepare(skills.length, tokens, [], tokens.some(w => /[^\x00-\x7f]/u.test(w))).query;
        }
      }
      const id = skills[position].id;
      // Reward independent topic evidence and main-query coverage. Field
      // bonuses are binary, regardless of the length of the source guide.
      const score = bitCount(membership & distinct)
        + (primary ? (membership & 1) + coverage[position] : 0)
        + (primary && id.startsWith(prefix) ? 1 : 0)
        + bitCount(fields & (FIELD_METADATA | FIELD_HEADING | FIELD_REPEATED));
      // At equal scores, prefer literal main-query context in metadata.
      // One bit cannot overturn a stronger score.
      const anchored = primary && coverage[position] > 0;
      const bucket = id === exact ? 0 : 2 * score + Number(anchored);
      (buckets[bucket] ??= []).push(id);
    },
    slice(cursor, limit) {
      const ids = [];
      function take(rows) {
        if (!rows) return;
        if (cursor >= rows.length) { cursor -= rows.length; return; }
        for (let i = cursor; i < rows.length && ids.length < limit; i++) ids.push(rows[i]);
        cursor = 0;
      }
      take(buckets[0]);
      for (let i = buckets.length - 1; i > 0 && ids.length < limit; i--) take(buckets[i]);
      return ids;
    },
  };
}

module.exports = { topicOrder };
