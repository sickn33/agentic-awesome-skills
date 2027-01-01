"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { relatedGuides, advisory, readReports, refresh } = require("../../lib/maintenance-evidence");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "aas-evidence-"));
try {
  assert.equal(refresh(".", dir), undefined);
  assert.deepEqual(readReports(dir), []);
  const file = path.join(dir, "latest.json");
  const finding = { section: "security", index: 3, skills: ["demo"], observations: 2, priority: 1, title: "never return" };
  const entry = { source: "exa-radar", run: "123", observed: new Date().toISOString(), sha: "a".repeat(40), findings: [finding] };
  fs.writeFileSync(file, JSON.stringify([entry]), { mode: 0o600 });
  const result = advisory(readReports(dir), [{ root: "skills/nested/demo" }]);
  assert.equal(result.matches[0].observations, 2);
  assert.equal(result.advisoryOnly, true);
  assert.equal(JSON.stringify(result).includes("never return"), false);
  assert.equal(advisory(readReports(dir), [{ root: "skills/other" }]).total, 0);
  assert.deepEqual(readReports(dir, Date.now() + 15 * 86400000), []);
  for (const unsafe of [{ run: "abc" }, { source: "__proto__" }, { findings: [null] }]) {
    fs.writeFileSync(file, JSON.stringify([{ ...entry, ...unsafe }]));
    assert.deepEqual(readReports(dir), []);
  }
  const trees = [{ root: "skills/nested/demo" }];
  const lab = path.join(dir, "related.json");
  const pair = { id: "another/skill", score: 0.81 };
  fs.writeFileSync(lab, JSON.stringify({ ...entry,
    related: { "nested/demo": [pair, { ...pair, id: "../escape" }, { ...pair, score: 3 }] }
  }), { mode: 0o600 });
  assert.equal(relatedGuides(trees, dir).length, 1);
  assert.equal(relatedGuides(trees, dir)[0].candidate, pair.id);
  assert.deepEqual(relatedGuides(trees, dir, Date.now() + 15 * 86400000), []);
  assert.deepEqual(relatedGuides([{ root: "skills/demo" }], dir), []);
  assert.equal(advisory([{ ...entry, findings: [{ ...finding, skills: ["nested/demo"] }] }], trees).total, 1);
  fs.writeFileSync(file, "invalid");
  assert.deepEqual(readReports(dir), []);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
