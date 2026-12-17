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
