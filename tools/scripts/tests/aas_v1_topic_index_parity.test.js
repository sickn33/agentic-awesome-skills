"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { compileTopicLookup, indexTopicFields } = require("../../lib/aas-v1/topic-index");

function check(documents, expected, absent = []) {
  const hosted = new Map();
  documents.forEach((fields, position) => indexTopicFields(hosted, position, fields));
  assert.deepEqual(hosted, expected);
  const lookup = compileTopicLookup(documents);
  assert.deepEqual(lookup([...expected.keys(), ...absent]), expected);
}

function metadata(terms) {
  return new Map(terms.map((term) => [term, [1]]));
}

test("technical suffixes, aliases and compound boundaries preserve exact keys", () => {
  check([[".NET C++ CI/CD pg_dump foo-bar", "a.b-c_d/e#"]], metadata([
    ".net", "net", "c++", ".net c++", "ci-cd", "ci", "cd", "c++ ci-cd",
    "pg_dump", "pg", "dump", "pg dump", "ci-cd pg_dump", "foo-bar", "foo",
    "bar", "foo bar", "pg_dump foo-bar", "a.b-c_d/e#", "a", "b", "c", "b c",
    "d", "c d", "e#",
  ]), ["a b", "ci cd", "d e#", "foo-bar a.b-c_d/e#"]);
});

test("NFKC, invisible characters and Unicode spacing preserve scripts and accents", () => {
  check([["Cafe\u0301\u200b\u2003東京\t ＡＢＣ", "Über\u2060blick", "x\u200fy\ufeffz😀𐐀"]],
    metadata(["café", "東京", "café 東京", "abc", "東京 abc", "überblick", "xyz", "𐐨"]),
    ["cafe", "xyz 𐐨"]);
});

test("metadata never increments repetition and masks reset between documents", () => {
  check([{ metadata: ["alpha beta"], text: "# Alpha beta\nalpha beta\nalpha beta" },
    [], ["alpha beta", "alpha beta", "alpha beta"], { text: "# Alpha\nbeta" }],
  new Map([["alpha", [15, 33, 50]], ["beta", [15, 33, 52]], ["alpha beta", [15, 33]]]));
});

test("heading parsing ignores short nested fences and mismatched fence characters", () => {
  const cases = [
    ["````\n```\n# Misplaced\n```\n````\n# Actual", "misplaced", 4, "actual", 2],
    ["```\n~~~\n# Hidden\n```\n# Visible", "hidden", 4, "visible", 2],
  ];
  for (const [text, bodyTerm, bodyPosting, headingTerm, headingPosting] of cases) {
    check([{ text }], new Map([
      [bodyTerm, [bodyPosting]],
      [headingTerm, [headingPosting]],
    ]));
  }
});

test("scratch buffer growth preserves colliding keys and inclusive limits", () => {
  const terms = Array.from({ length: 5000 }, (_, i) => "word" + i);
  const documents = [terms, [terms[0]]];
  const expected = metadata(terms);
  expected.get(terms[0]).push(17);
  check(documents, expected);
  const limits = { words: terms.length, characters: terms.join("").length, postings: terms.length + 1 };
  assert.ok(compileTopicLookup(documents, limits));
  for (const key of Object.keys(limits)) {
    assert.equal(compileTopicLookup(documents, { ...limits, [key]: limits[key] - 1 }), null);
  }
});

test("technical names do not lose their last letter to English plural handling", () => {
  const { topicTerms } = require("../../lib/aas-v1/topic-index");
  for (const word of ["HTTPS", "NextJS", "NodeJS", "VueJS", "macOS", "Pandas", "GitOps", "MLOps", "DevSecOps",
    "Canvas", "Ethers", "Keras", "Emacs", "Atlas", "AIOps", "SecOps", "DataOps", "SysOps", "Ahrefs",
    "Rails", "Windows", "Jenkins", "Polars", "MongoDBAtlas", "RevOps", "ChatOps"]) {
    const term = word.toLowerCase();
    const clipped = term.slice(0, -1);
    assert.deepEqual(topicTerms(word), [term]);
    check([[word], [clipped]], new Map([[term, [1]], [clipped, [17]]]));
  }
});

test("Canvas and its plural stay distinct from Canva", () => {
  check([["Canva"], ["Canvas"], ["Canvases"]], new Map([["canva", [1]], ["canvas", [17, 33]]]));
});

test("common plural acronyms map to their singular across metadata and headings", () => {
  const { topicTerms } = require("../../lib/aas-v1/topic-index");
  for (const term of ["api", "pdf", "url", "sdk", "llm", "cli", "gpu", "cpu"]) {
    const plural = term.toUpperCase() + "s";
    assert.deepEqual(topicTerms(plural), [term]);
    check([[plural], { text: "# " + term }], new Map([[term, [1, 18]]]));
  }
});

test("short Han terms inside unspaced text are literal, adjacent and counted once per occurrence", () => {
  const documents = [
    { metadata: ["智能健康分析App"], text: "# 健康分析\n用户健康分析报告" },
    { text: "健康 分析\n健康-分析\n健，康分析" },
    { text: "健康分析-工具\n智能健康分析\n健康分析" },
    { metadata: ["a𠀀京东東京駅"], text: "東京" },
  ];
  const hosted = new Map();
  documents.forEach((fields, i) => indexTopicFields(hosted, i, fields));
  const expected = new Map([
    ["健康分析", [7, 44]], ["健康 分析", [20]], ["健康", [7, 20, 44]], ["康分析", [7, 20, 44]],
    ["健康分析 工具", [36]], ["東京", [53]], ["𠀀京东", [49]], ["𠀀京东東", [49]],
  ]);
  const keys = [...expected.keys(), "康", "健分", "分析健康", "健康分析報", "𠀀 京东"];
  const lookup = compileTopicLookup(documents);
  assert.deepEqual(new Map([...hosted].filter(([key]) => keys.includes(key))), expected);
  assert.deepEqual(lookup(keys), expected);
  const filtered = new Map();
  documents.forEach((fields, i) => indexTopicFields(filtered, i, fields, new Set(keys)));
  assert.deepEqual(filtered, expected);
});

test("mixed-script words retain the whole token and attached Latin names", () => {
  check([["葛\u{E0100}城"]], metadata(["葛\u{E0100}城"]), ["\u{E0100}", "葛城"]);
  check([["HTML格式", "去AI味", "React性能优化", "東京Café", "tool-健康分析App"]], metadata([
    "html格式", "html", "格式", "去ai味", "ai", "react性能优化", "react", "性能", "性能优",
    "性能优化", "能优", "能优化", "优化", "東京café", "東京", "café", "tool-健康分析app", "tool",
    "健康分析app", "tool 健康分析app", "健康", "健康分", "健康分析", "康分", "康分析", "分析", "app",
  ]), ["cafe", "a", "去", "味", "react 性能", "东京"]);
});
