import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import search from "../../../tools/lib/aas-v1/search.js";
import { tokenize } from "../../../tools/lib/aas-v1/normalize.js";
import { discoverySkill } from "../reviewed.cjs";
import { literalIndex } from "../literal-index.cjs";

const read = file => JSON.parse(fs.readFileSync(new URL("../dist/" + file, import.meta.url), "utf8"));
const original = read("catalog.json");
const embedded = read("worker-catalog.json");
const enabled = new Set(read("reviewed.json").ids);
const { base, full, reviewed } = read("literal-index.json");

function reconstruct(index) {
  const rows = original.skills.map(() => []);
  for (const [key, list] of Object.entries(index)) {
    assert.ok(key.startsWith("/"));
    let previous = -1;
    for (const position of list) {
      assert.ok(Number.isInteger(position) && position > previous && position < rows.length);
      rows[position].push(key.slice(1));
      previous = position;
    }
  }
  return rows.map(row => row.sort());
}

test("the hosted index reconstructs all literal terms and only visible Unicode supplements", () => {
  assert.deepEqual(embedded, {
    ...original, skills: original.skills.map(({ searchTokens, ...metadata }) => metadata),
  });
  assert.deepEqual(reconstruct(base), original.skills.map(skill => skill.searchTokens));
  const supplements = skill => {
    const metadata = [skill.name, skill.description, skill.category, ...skill.tags, ...skill.triggers];
    const terms = tokenize(metadata.filter(text => /[^\x00-\x7f]/u.test(text)));
    return [...new Set(terms)].filter(token => !skill.searchTokens.includes(token)).sort();
  };
  assert.deepEqual(reconstruct(full), original.skills.map(supplements));
  assert.deepEqual(reconstruct(reviewed), original.skills.map(skill => supplements(discoverySkill(skill, enabled))));
  const hidden = discoverySkill({
    id: "example", name: "秘密", description: "内容", category: "技術",
    tags: ["隠し"], triggers: ["詳細"], searchTokens: ["example"],
  }, new Set());
  assert.deepEqual(supplements(hidden), ["技術"]);
});

function limited(catalog) {
  return {
    ...catalog,
    skills: catalog.skills.filter(skill => enabled.has(skill.id)),
    discoveryCatalog: { ...catalog, skills: catalog.skills.map(skill => discoverySkill(skill, enabled)) },
  };
}

test("available counts, page boundaries and literal explanations match the unindexed catalog", () => {
  const inputs = [
    {}, { query: "", cursor: 9, limit: 1 }, { query: "api", cursor: 11 },
    { query: "python python", matchMode: "all", requiredTerms: ["python", "python"] },
    { query: "react typescript", requiredTerms: ["react"], availableOnly: true },
    { query: "python-", availableOnly: true, limit: 50 }, { query: "open source", matchMode: "all" },
    { query: "Ｃ＋＋", tags: ["cpp"] }, { categories: ["web_development", "ai"] },
    { query: "東京 développeur résumé", matchMode: "any" },
    { query: "constructor toString" }, { query: "…", matchMode: "all" },
    ...Object.keys(full).filter(key => /[^\x00-\x7f]/u.test(key) && key.length < 50 &&
      !search.FORBIDDEN_QUERY_SYNTAX.test(key)).slice(0, 3).map(key => ({ query: key.slice(1) })),
  ];
  for (const [before, after, prepared] of [
    [original, embedded, literalIndex(base, full)],
    [limited(original), limited(embedded), literalIndex(base, reviewed, enabled)],
  ]) {
    for (const input of inputs) {
      assert.deepEqual(search.searchSkills(after, input, undefined, prepared), search.searchSkills(before, input));
    }
  }
});
