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
  assert.deepEqual(result, { enabled: 1, excluded: 0, changed: ["changed"], absent: ["retired"], discoveryOnly: 1, unrecorded: ["new"] });
  const summary = summarize({ counts: {}, availability: result, duplicates: [], findings: [] });
  assert.match(summary, /- `new`/);
  assert.doesNotMatch(summary, /- `(kept|changed|retired)`/);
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
  assert.deepEqual(findings, [["link-unresolved", 7], ["example-json", 9, "inspect-syntax"], ["unclosed-fence", 12]]);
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

test("failed snippets keep their diagnostics and distinguish JSON lines from templates", () => {
  const hints = [];
  for (const body of ['{}\n{}', '{"x": ...}', '{"x": {{value}}}', '// note\n{}', '{"x":1,}']) {
    inspectMarkdown("~~~json\n" + body + "\n~~~", "skills/example/SKILL.md", new Set(), {},
      (code, line, hint) => {
        assert.equal(code, "example-json");
        assert.equal(line, 1);
        hints.push(hint);
      });
  }
  assert.deepEqual(hints, ["multiple-json-values", "ellipsis", "template", "comment", "inspect-syntax"]);
  const links = [];
  inspectMarkdown("[repo](../../README.md) [missing](./data.json)", "skills/example/SKILL.md",
    new Set(), { links: 0 }, code => links.push(code));
  assert.deepEqual(links, ["link-outside-catalog", "link-unresolved"]);
});

test("Conductor metadata and status examples are consistent JSON", () => {
  function example(id) {
    const file = path.resolve(__dirname, "../../../skills", id, "SKILL.md");
    return JSON.parse(fs.readFileSync(file, "utf8").split("```json").at(-1).split("```")[0]);
  }
  const created = example("conductor-new-track"), status = example("conductor-status");
  assert.equal(created.id, status.current.track);
  assert.equal(created.tasks.total, status.tasks.total);
  for (const counts of [status.tracks, status.tasks]) {
    assert.equal(counts.completed + counts.in_progress + counts.pending + (counts.blocked ?? 0), counts.total);
  }
});

test("rclone offline command references and Ceph dump remain usable", () => {
  const base = path.resolve(__dirname, "../../../skills/rclone-cli/references");
  const files = new Set(fs.readdirSync(base, { recursive: true }).map(name => name.split(path.sep).join("/")));
  for (const file of ["bisync.md", "providers/webdav.md", "providers/s3.md"]) {
    inspectMarkdown(fs.readFileSync(path.join(base, file), "utf8"), file, files, { links: 0 },
      (code, line, hint) => {
        assert.notEqual(code, "link-unresolved", file + ":" + line);
        if (file === "providers/s3.md" && code === "example-json") assert.notEqual(hint, "inspect-syntax");
      });
  }
});

test("a no-key disclaimer alone never triggers a conflicting credential claim", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-credentials-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = "skills/example/SKILL.md";
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  function check(text) {
    fs.writeFileSync(path.join(root, file), text);
    const skill = { id: "example", description: "example", untrustedContentPath: file,
      untrustedFiles: [{ type: "file", path: "SKILL.md", size: Buffer.byteLength(text), sha256: sha256(text) }] };
    return audit(root, { skills: [skill] }, {}).findings.map(f => f.code);
  }
  assert.deepEqual(check("No API key is required. No API key needed."), []);
  assert.deepEqual(check("No API key needed. Set API_KEY."), ["credential-claims"]);
});

test("dependency review distinguishes supporting docs and examples regardless of inventory order", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-dependencies-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = Object.entries({
    "SKILL.md": "See the detailed guide.",
    "references/setup.md": "Review scripts/requirements.txt",
    "scripts/requirements.txt": "# Only the standard library",
    "examples/app/package.json": "{}",
    "go.mod": "module example",
  }).map(([name, text]) => {
    const file = path.join(root, "skills/demo", name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return { type: "file", path: name, size: Buffer.byteLength(text), sha256: sha256(text) };
  });
  for (const untrustedFiles of [files, [...files].reverse()]) {
    const skill = { id: "demo", description: "demo", untrustedContentPath: "skills/demo/SKILL.md", untrustedFiles };
    const { findings } = audit(root, { skills: [skill] }, {});
    assert.deepEqual(findings.map(f => f.hint).sort(),
      ["inspect-setup", "mentioned-in-supporting-markdown", "possible-example"]);
    assert.deepEqual(findings.find(f => f.file.endsWith(".txt")).references, ["references/setup.md"]);
  }
});

test("Devcontainer snippets and Deployment alternatives have usable structure", () => {
  const source = file => fs.readFileSync(path.resolve(__dirname, "../../../skills", file), "utf8");
  const dev = source("devcontainer-setup/SKILL.md");
  assert.doesNotMatch(dev, /uv run \/opt\/post_install\.py/);
  const snippets = [...dev.matchAll(/```json\n([\s\S]*?)\n[ \t]*```/g)].map(m => JSON.parse(m[1]));
  assert.ok(snippets.some(s => Array.isArray(s) && s.includes("golang.go")));
  assert.ok(snippets.every(s => s && typeof s === "object"));
  const text = source("k8s-manifest-generator/references/deployment-spec.md");
  const docs = [...text.matchAll(/```yaml\n([\s\S]*?)\n[ \t]*```/g)]
    .flatMap(m => require("yaml").parseAllDocuments(m[1], { schema: "core" }));
  for (const doc of docs) assert.deepEqual(doc.errors, []);
  const examples = docs.map(doc => doc.toJS({ maxAliasCount: 10 }));
  assert.ok(examples.some(e => e?.strategy?.type === "Recreate"));
  assert.ok(examples.some(e => e?.affinity?.podAffinity && e.affinity.podAntiAffinity));
  assert.ok(examples.some(e => e?.spec?.template?.spec?.containers?.some(c =>
    Array.isArray(c.lifecycle?.preStop?.exec?.command))));
});

test("overlapping editions explain the alternative and distinguish their scope", () => {
  const guide = id => fs.readFileSync(path.resolve(__dirname, "../../../skills", id, "SKILL.md"), "utf8");
  const description = id => /^description: (.+)$/m.exec(guide(id))[1].replace(/^"|"$/g, "");
  for (const [edition, alternative] of [
    ["code-showcase-testing-patterns", "testing-patterns"],
    ["code-showcase-react-ui-patterns", "react-ui-patterns"],
    ["codebase-cleanup-refactor-clean", "code-refactoring-refactor-clean"],
    ["codebase-cleanup-deps-audit", "dependency-management-deps-audit"],
    ["error-diagnostics-smart-debug", "debugging-toolkit-smart-debug"],
    ["supabase-postgres-best-practices", "postgres-best-practices"],
  ]) {
    assert.notEqual(description(edition), description(alternative));
    assert.ok(guide(edition).includes("`" + alternative + "`"));
  }
  const tests = guide("code-showcase-testing-patterns");
  assert.doesNotMatch(tests, /\bit\([^\n]*=>\s*\{\s*\}\)/);
  assert.match(tests, /import \{[^}]*waitFor[^}]*\} from '@testing-library\/react-native'/);
});

function examples(id, format, file = "SKILL.md") {
  const source = fs.readFileSync(path.resolve(__dirname, "../../../skills", id, file), "utf8");
  const blocks = [...source.matchAll(/^```(\w+)\r?\n([\s\S]*?)\r?\n```[ \t]*\r?$/gm)]
    .filter((match) => match[1] === format);
  assert.ok(blocks.length, `${id}/${file} has no ${format} examples`);
  if (format === "json") return blocks.map(([, , body]) => JSON.parse(body));
  return blocks.flatMap(([, , body]) => require("yaml").parseAllDocuments(body).map(doc => {
    assert.equal(doc.errors.length, 0, doc.errors[0]?.message);
    return doc.toJS({ maxAliasCount: 100 });
  }));
}

test("YAML checklists remain strings and each safeguard retains its own actions", () => {
  const refs = ["access-review", "asset-inventory", "change-management", "disaster-recovery",
    "gcp-audit-logs", "gdpr-compliance", "vendor-management"];
  const entries = ["audit-logging", "azure-monitor-audit", "gdpr-compliance", "hipaa-compliance",
    "incident-management", "pci-dss-compliance"];
  const docs = [...refs.flatMap(id => examples(id, "yaml", "references/details.md")),
    ...entries.flatMap(id => examples(id, "yaml"))];
  function count(value) {
    if (typeof value === "string") return Number(/^\[[ xX]\] /.test(value));
    return value && typeof value === "object" ? Object.values(value).reduce((n, v) => n + count(v), 0) : 0;
  }
  assert.ok(count(docs) >= 402);
  const { administrative_safeguards, technical_safeguards } = docs.find(d => d.security_rule).security_rule;
  const rules = Object.values({ ...administrative_safeguards, ...technical_safeguards });
  assert.equal(rules.length, 12);
  for (const rule of rules) {
    assert.ok(rule.title && Array.isArray(rule.actions) && rule.actions.length);
  }
  const playbook = examples("incident-response", "yaml", "references/details.md")
    .find(doc => doc.playbook === "compromised-credentials");
  const containment = playbook.steps["2_contain"];
  assert.ok(containment.actions.length && containment.guidance.length);
});

test("video recipes resolve inputs and reproduce the distributed node maps", () => {
  const recipes = examples("ultrafast", "json", "references/recipes.md");
  assert.equal(recipes.length, 4);
  for (const [i, nodes] of recipes.entries()) {
    for (const node of Object.values(nodes)) {
      for (const ref of Object.values(node.inputs || {})) assert.ok(Object.hasOwn(nodes, ref), ref);
    }
    const output = ["finish", "out", "out", "top"][i];
    assert.ok(Object.hasOwn(nodes, output));
    if (i === 0 || i === 2) {
      const file = i === 0 ? "vertical-promo" : "explainer-chart";
      const asset = JSON.parse(fs.readFileSync(path.resolve(__dirname,
        "../../../skills/ultrafast/assets/examples", file + ".json"), "utf8"));
      assert.deepEqual(nodes, asset.nodes);
      assert.equal(output, asset.output);
    }
  }
  examples("ultrafast", "json", "references/document.md");
});

test("custom skill rules have a version and a skills map, with bounded file triggers", () => {
  for (const file of ["SKILL.md", "SKILL_RULES_REFERENCE.md"]) {
    const rules = examples("skill-developer", "json", file).filter(doc => doc.skills);
    assert.equal(rules.length, file === "SKILL.md" ? 1 : 2);
    for (const doc of rules) {
      assert.equal(doc.version, "1.0");
      for (const rule of Object.values(doc.skills)) {
        assert.ok(rule.priority && rule.type && rule.enforcement);
        if (rule.enforcement === "block") assert.ok(rule.blockMessage && !rule.skipConditions);
      }
    }
  }
  for (const doc of examples("skill-developer", "json", "TRIGGER_TYPES.md")) {
    if (doc.fileTriggers) assert.ok(doc.fileTriggers.pathPatterns.length);
  }
  for (const file of ["TROUBLESHOOTING.md", "ADVANCED.md"]) examples("skill-developer", "json", file);
});

test("workflow examples route refunds only through approval and use scoped thread keys", () => {
  const [edges] = examples("n8n-agents", "json", "references/HUMAN_REVIEW.md");
  const targets = name => edges[name].ai_tool.flat().map(edge => edge.node);
  assert.deepEqual(targets("Refund customer"), ["Slack approval"]);
  assert.deepEqual(targets("Slack approval"), ["AI Agent"]);
  const chat = examples("n8n-agents", "json", "references/CHAT_AGENT_PATTERNS.md");
  assert.match(JSON.stringify(chat), /authorizedThreadKey/);
  for (const file of ["SKILL.md", "references/STRUCTURED_OUTPUT.md", "references/SUBWORKFLOW_AS_TOOL.md"]) {
    examples("n8n-agents", "json", file);
  }
});

test("collection, metadata and build examples are separate JSON documents", () => {
  const [collection, item, fragment, env] = examples("postman-collection-generator", "json");
  assert.equal(collection.item[0].request.url, item.request.url.raw);
  assert.equal(collection.variable[0].value, "https://example.invalid");
  assert.equal(env.values.find(v => v.key === "api_key").value, "");
  assert.deepEqual(JSON.parse(fragment.body.raw), { key: "value" });
  const [, metadata, reviews, score] = examples("app-store-optimization", "json");
  assert.deepEqual(Object.keys(metadata).sort(), ["app_info", "platform", "target_keywords"]);
  assert.ok(reviews.app_name && reviews.reviews.length);
  assert.deepEqual(Object.keys(score).sort(), ["conversion", "keyword_performance", "metadata", "ratings"]);
  const configs = examples("monorepo-management", "json", "resources/implementation-playbook.md");
  assert.ok(configs.some(c => c.tasks?.build) && configs.some(c => c.scripts?.build));
});

test("ASO function table names real module entry points without importing skill code", () => {
  const dir = path.resolve(__dirname, "../../../skills/app-store-optimization");
  const guide = fs.readFileSync(path.join(dir, "SKILL.md"), "utf8");
  const rows = [...guide.matchAll(/^\| \[(\w+\.py)\]\(\1\) \| `(\w+)\(([^)]*)\)`/gm)];
  assert.deepEqual(rows.map(row => row[1]).sort(), fs.readdirSync(dir).filter(f => f.endsWith(".py")).sort());
  for (const [, file, name, args] of rows) {
    const source = fs.readFileSync(path.join(dir, file), "utf8");
    const definition = [...source.matchAll(/^def (\w+)\(([^)]*)\)/gm)].find(m => m[1] === name);
    assert.ok(definition, file);
    const parameters = [...definition[2].matchAll(/(?:^|,)\s*(\w+)\s*:/g)].map(m => m[1]);
    assert.deepEqual(parameters, args.split(", "), name);
  }
});

test("unfinished activation sentences are reported in prose but not in quoted fixtures", () => {
  const clipped = "Use this skill when you need to export a presentation from...";
  const flags = [];
  inspectMarkdown([clipped, "```text", clipped, "```", "Use this skill when you need a draft."].join("\n"),
    "skills/example/SKILL.md", new Set(), {}, (...args) => flags.push(args));
  assert.deepEqual(flags, [["truncated-trigger", 1]]);
});

test("bounded JSON files are checked past 64 KiB without expanding the file read limit", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aas-json-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "skills/example");
  fs.mkdirSync(dir, { recursive: true });
  const row = JSON.stringify({ text: "è".repeat(34000) });
  const contents = { "SKILL.md": "# Test", "valid.json": row, "bad.json": row + ",",
    "rows.jsonl": row + "\n[]", "bad.jsonl": row + "\n{", "large.yaml": row, "huge.json": "x".repeat(1048577) };
  const files = Object.entries(contents).map(([name, data]) => {
    fs.writeFileSync(path.join(dir, name), data);
    return { type: "file", path: name, size: Buffer.byteLength(data), sha256: sha256(data) };
  });
  const skill = { id: "example", description: "Test", untrustedContentPath: "skills/example/SKILL.md", untrustedFiles: files };
  const report = audit(root, { skills: [skill] }, {});
  assert.equal(report.counts.json, 2);
  assert.equal(report.counts.jsonl, 2);
  assert.deepEqual(report.findings.map(f => [path.basename(f.file), f.code]), [
    ["bad.json", "file-json"], ["bad.jsonl", "file-jsonl"],
    ["large.yaml", "example-skipped"], ["huge.json", "over-read-limit"],
  ]);
});

test("alternative configurations and thresholds are independent documents", () => {
  const compose = examples("docker-compose", "yaml").filter(d => d?.services?.web);
  const production = compose.find(d => d.services.web.deploy?.replicas === 3);
  assert.ok(production);
  assert.equal(production.services.web.ports, undefined);
  const gates = examples("llmops-platform-engineering", "yaml").filter(d => d?.gates);
  assert.ok(gates.some(d => d.gates.groundedness && !d.gates.p95_latency));
  assert.ok(gates.some(d => d.gates.p95_latency && !d.gates.groundedness));
  const options = examples("lore", "json", "references/config.md").find(d => d.schema_version);
  assert.equal(options.auto_mirror, false);
  assert.equal(options.sync_updates_mirror, false);
  assert.equal(options.sync_trust, "low");
});

test("approval previews avoid external effects and hold all scripts inside workflow steps", () => {
  const docs = examples("github-workflow-automation", "yaml", "references/detailed-guide.md");
  const triage = docs.find(d => d?.name === "Preview issue triage");
  assert.deepEqual(triage.permissions, {});
  const script = triage.jobs.triage.steps[0].with.script;
  assert.match(script, /context\.payload\.issue/);
  assert.doesNotMatch(script, /github\.rest|\$\{\{/);
  const cleanup = docs.find(d => d?.name === "Preview branch cleanup");
  assert.deepEqual(cleanup.permissions, { contents: "read" });
  assert.equal(cleanup.jobs.preview.steps[0].with["persist-credentials"], false);
  assert.match(cleanup.jobs.preview.steps[1].run, /git for-each-ref/);
});

test("API examples retain pagination and response shape after JSON extraction", () => {
  const page = examples("api-designer", "json").find(d => d.pagination);
  assert.equal(page.data.length, page.pagination.limit);
  assert.equal(page.pagination.totalPages, Math.ceil(page.pagination.total / page.pagination.limit));
  const saved = examples("postman-openapi-converter", "json").find(d => d.response);
  assert.equal(JSON.parse(saved.response[0].body).id, 1);
  assert.equal(saved.response[0].code, 200);
  const group = examples("monte-carlo-monitor-creation", "json", "references/validation-monitor.md")
    .find(d => d.type === "GROUP" && d.operator === "AND");
  assert.ok(group.conditions.length);
});
