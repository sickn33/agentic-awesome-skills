"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { sha256 } = require("../../lib/aas-v1/canonical-json");
const { fingerprint } = require("../../../apps/core-remote/reviewed.cjs");
const { audit, availability, checkExample, inspectMarkdown, summarize } = require("../catalog_quality.cjs");

test("reviewed availability separates metadata drift, dropped IDs and intentional discovery", () => {
  const skill = { id: "kept", untrustedContentRef: { offset: 1, sha256: "original" } };
  const changed = { ...skill, id: "changed" };
  const ledger = { kept: fingerprint(skill), changed: fingerprint(changed), retired: "old" };
  const result = availability([
    { ...skill, untrustedContentRef: { ...skill.untrustedContentRef, offset: 2 } },
    { ...changed, description: "new" }, { id: "new" },
  ], ledger);
  assert.deepEqual(result, { enabled: 1, changed: ["changed"], absent: ["retired"], discoveryOnly: 1 });
  assert.equal(ledger.changed, fingerprint(changed));
});

test("Markdown review respects nested examples, directory links, code spans and file case", () => {
  const text = [
    "````markdown", "```json", "{example}", "```", "````",
    "[folder](refs/) `[illustration](nope)` [file](refs/a%20b.md#test)",
    "[wrong](refs/A%20b.md)", "    [indented](missing)",
    "~~~json", "{bad}", "~~~", "```text",
  ].join("\n");
  const findings = [], counts = { links: 0 };
  inspectMarkdown(text, "s/SKILL.md", new Set(["s/refs", "s/refs/a b.md"]), counts,
    (...finding) => findings.push(finding));
  assert.deepEqual(counts, { links: 3, json: 1 });
  assert.deepEqual(findings, [["link-unresolved", 7], ["example-json", 9], ["unclosed-fence", 12]]);
});

test("structured syntax checks avoid evaluating content", () => {
  checkExample("csv", 'a,b\n"one, two","three\nfour"\n');
  checkExample("jsonl", '{}\n{"message":"ok"}');
  checkExample("yaml", "name: example\n---\nx: 1");
  for (const [type, source] of [["csv", "a,b\n1"], ["csv", 'a\n"open'], ["jsonl", "{}\n{"],
    ["json", "{bad}"], ["yaml", "value: [invalid"]]) assert.throws(() => checkExample(type, source));
});

test("audit flags ambiguous aliases, missing dependencies and cross-platform collisions", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-review-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const skills = ["alias-a", "alias-b"].map(id => {
    const dir = path.join(root, "skills", id);
    fs.mkdirSync(dir, { recursive: true });
    const text = "Compatibility alias of `absent`";
    fs.writeFileSync(path.join(dir, "SKILL.md"), text);
    const files = [{ path: "SKILL.md", type: "file", size: text.length, sha256: sha256(text) }];
    if (id === "alias-a") for (const name of ["requirements.txt", "a.txt", "A.txt", "CON.txt"]) {
      files.push({ type: "file", path: name, size: 1 });
    }
    return { id, description: "same", untrustedContentPath: "skills/" + id + "/SKILL.md", untrustedFiles: files };
  });
  const result = audit(root, { skills }, {});
  assert.equal(result.duplicates.length, 2);
  assert.equal(result.duplicates[0].sharedTarget, "absent");
  assert.deepEqual(result.findings.map(f => f.code).sort(), ["manifest-not-mentioned", "missing-alias-target",
    "missing-alias-target", "portable-collision", "windows-name"]);
  assert.ok(!summarize(result).includes("requirements.txt"));
  fs.writeFileSync(path.join(root, "skills/alias-b/SKILL.md"), "edited");
  assert.throws(() => audit(root, { skills }, {}), /Stale catalog/);
});

test("corrected templates keep the following sections outside code blocks", () => {
  const guides = ["amazon-alexa/references/detailed-guide.md", "cpp-pro/resources/implementation-playbook.md",
    "telegram/references/api-reference.md", ...["c4-code", "diagram-generator", "runbook-creation",
      "testing-qa", "tune-monitor"].map(id => id + "/SKILL.md")];
  for (const file of guides) {
    const text = fs.readFileSync(path.resolve(__dirname, "../../../skills", file), "utf8");
    inspectMarkdown(text, file, new Set(), { links: 0 }, (code, line) => {
      assert.notEqual(code, "unclosed-fence", file + ":" + line);
    });
  }
});

test("mirror parity honors declared exclusions and detects stray, changed and missing files", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-mirrors-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const { checkMirrors } = require("../catalog_quality.cjs");
  const catalog = { skills: [{ untrustedContentPath: "skills/nested/child/SKILL.md",
    untrustedFiles: [{ path: "SKILL.md", size: 2, type: "file", sha256: sha256("ok") }] }] };
  const compatibility = { skills: [{ path: "skills/nested/child", targets: { codex: "supported", claude: "blocked" } }] };
  const [codex, claude] = ["", "-claude"].map(suffix => {
    const dir = path.join(root, "plugins/agentic-awesome-skills" + suffix, "skills/nested/child");
    fs.mkdirSync(dir, { recursive: true });
    return path.join(dir, "SKILL.md");
  });
  const result = () => checkMirrors(root, catalog, compatibility);
  assert.equal(result().codex.issues[0].code, "missing");
  fs.writeFileSync(codex, "ok");
  assert.equal(result().codex.verifiedFiles, 1);
  assert.equal(result().claude.excluded, 1);
  assert.deepEqual(result().claude.issues, []);
  fs.writeFileSync(codex, "no");
  fs.writeFileSync(claude, "ok");
  assert.equal(result().codex.issues[0].code, "changed");
  assert.equal(result().claude.issues[0].code, "unexpected-or-unsafe");
});

test("near matches are review leads separate from identical descriptions", () => {
  const { similarDescriptions } = require("../catalog_quality.cjs");
  const description = "Create an annotated monthly report from anonymized marketing survey responses";
  const skills = [description, description, description.replace("monthly", "weekly"), "Write a poem"]
    .map((text, index) => ({ id: String(index), description: text }));
  assert.deepEqual(similarDescriptions(skills).map(pair => pair.ids), [["0", "2"], ["1", "2"]]);
});

test("script references in command examples are relative to the owning skill", () => {
  const issues = [];
  inspectMarkdown('```sh\nnode "<skill-dir>/scripts/run.mjs"\npython "$SKILL_DIR/scripts/missing.py"\n```',
    "s/references/example.md", new Set(["s/scripts/run.mjs"]), { links: 0 },
    (...issue) => issues.push(issue), "s");
  assert.deepEqual(issues, [["unbundled-script", 3]]);
});

test("bundled templates distinguish JSON, separate YAML documents and external runtimes", () => {
  const source = file => fs.readFileSync(path.resolve(__dirname, "../../../skills", file), "utf8");
  for (const file of ["telegram/references/api-reference.md", "debate-review/references/schema.md",
    "tune-monitor/references/custom-sql-monitor.md", "runbook-creation/SKILL.md"]) {
    inspectMarkdown(source(file), file, new Set(), { links: 0 }, (code, line) => {
      assert.ok(!["example-yaml", "example-json", "unclosed-fence"].includes(code), file + ":" + line);
    });
  }
  assert.doesNotMatch(source("debate-review/SKILL.md"), /<skill-dir>\/scripts\/review-pr\.mjs/);
});
