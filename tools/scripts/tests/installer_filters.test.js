const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const installer = require(path.resolve(__dirname, "..", "..", "bin", "install.js"));

// Neither the local manifest nor the checkout can insert a new terminal line
// or a formatting directive into the plan that a user reviews.
{
  const unsafe = "item\u001b[0m\nforged\u009b\u202e";
  assert.throws(() => installer.normalizeInstallEntry(unsafe), /Unsafe install entry/);
  const output = [];
  const log = console.log;
  try {
    console.log = (line) => output.push(line);
    installer.printDryRunPlan({
      ref: "v1.0.0", skills: ["example"],
      targets: [{ name: "Custom", path: "target", installOrUpdate: [], remove: [],
        ignoredUnsafeManifestEntries: [unsafe] }],
    });
    installer.printAuditReport([{
      skill: "example", findings: [{ file: unsafe, line: 42, categories: ["network"] }],
    }], "v1.0.0");
  } finally {
    console.log = log;
  }
  assert.doesNotMatch(output.join("\n"), /[\u001b\u009b\u202e]|\nforged/);
  assert.match(output.join("\n"), /ignored unsafe manifest entry: item\\u001b/);
  assert.match(output.join("\n"), /\\u202e":42/);
}

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "installer-filters-"));
  try {
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function writeSkill(repoRoot, skillPath, frontmatter) {
  const skillDir = path.join(repoRoot, "skills", skillPath);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, "SKILL.md"),
    `---\n${frontmatter}\n---\n\n# ${skillPath}\n`,
    "utf8",
  );
}

assert.deepStrictEqual(
  installer.parseSelectorArg("safe,critical,offensive-"),
  { include: ["safe", "critical"], exclude: ["offensive"] },
  "parseSelectorArg should split CSV values and treat suffix - as exclude",
);

assert.deepStrictEqual(
  installer.parseSelectorArg("safe,safe-,none"),
  { include: ["none"], exclude: ["safe"] },
  "parseSelectorArg should let excludes win over duplicate includes",
);

withTempDir((root) => {
  const index = path.join(root, "skills_index.json");
  const filter = (categoryArg, opts, ids) => installer.getInstallEntries(
    root, installer.buildInstallSelectors({ categoryArg, ...opts }), ids,
  );
  writeSkill(root, "group/demo", "name: example\ncategory: legacy\nrisk: safe\ntags: [client]");
  writeSkill(root, "other/demo", "name: different\ncategory: legacy\nrisk: unknown");
  writeSkill(root, "fallback", "name: fallback\ncategory: backend\nrisk: safe");
  const rows = [
    { path: "skills/group/demo", id: "demo", category: "frontend", former_category: "web-development", technologies: ["react", "typescript"], risk: "unknown" },
    { path: "skills/other/demo", id: "another", category: "testing", risk: "safe" },
    { path: "skills/removed", id: "removed", category: "frontend" },
  ];
  assert.deepStrictEqual(filter("back-end"), ["fallback"]);
  // Releases such as v2.15.0 index paths but omit category entirely.
  const legacy = { path: "skills/group/demo", id: "demo" };
  fs.writeFileSync(index, JSON.stringify([legacy, { ...rows[1], category: null }]));
  assert.deepStrictEqual(filter("legacy"), ["group/demo", "other/demo"]);
  assert.deepStrictEqual(filter(undefined, { tagsArg: "client,tech-react" }), ["group/demo"]);
  assert.throws(() => filter(undefined, { tagsArg: "tech-react" }), /No skills matched.*release index/);
  fs.writeFileSync(index, JSON.stringify([legacy, rows[0]]));
  assert.throws(() => filter("legacy"), /duplicate category/);
  for (const bad of [{ category: false }, { category: "" }, { category: " " },
    { technologies: ["react"] }, { former_category: "web-development" }]) {
    fs.writeFileSync(index, JSON.stringify([{ ...legacy, ...bad }]));
    assert.throws(() => filter("legacy"), /Invalid or duplicate category/);
  }
  fs.writeFileSync(index, JSON.stringify([legacy, rows[1]]));
  assert.deepStrictEqual(filter("legacy"), ["group/demo"]);
  assert.deepStrictEqual(filter("testing"), ["other/demo"]);
  fs.writeFileSync(index, JSON.stringify(rows));
  assert.deepStrictEqual(filter(undefined, { tagsArg: "tech-react" }), ["group/demo"]);
  assert.deepStrictEqual(filter("web-development"), ["group/demo"]);
  assert.throws(() => filter("frontend,web-development-"), /No skills matched/);
  assert.deepStrictEqual(filter("frontend", { tagsArg: "tech-typescript" }), ["group/demo"]);
  assert.throws(() => filter("testing", { tagsArg: "tech-react" }), /No skills matched/);
  assert.throws(() => filter("frontend", { tagsArg: "client,tech-react-" }), /No skills matched/);
  assert.throws(() => filter("frontend", { tagsArg: "tech-react", riskArg: "unknown" }), /No skills matched/);
  assert.deepStrictEqual(filter("front_end", { riskArg: "safe", tagsArg: "client" }), ["group/demo"]);
  assert.deepStrictEqual(filter("frontend", {}, ["group/demo"]), ["group/demo"]);
  assert.deepStrictEqual(filter("testing,front-end-"), ["other/demo"]);
  assert.deepStrictEqual(filter("backend"), ["fallback"]);
  assert.throws(() => filter("legacy"), /No skills matched/);
  assert.throws(() => filter("testing", { riskArg: "safe" }), /No skills matched/);
  assert.throws(() => filter("frontend,front-end-"), /No skills matched/);
  assert.throws(() => filter("\u200B"), /Empty filter value/);
  fs.writeFileSync(index, JSON.stringify([...rows, rows[0]]));
  assert.throws(() => filter("frontend"), /duplicate category/);
  assert.deepStrictEqual(filter(undefined, { tagsArg: "client" }), ["group/demo"]);
  for (const technologies of [["bad value"], ["react", "react"], ["a".repeat(60)], {}]) {
    fs.writeFileSync(index, JSON.stringify([{ ...rows[0], technologies }]));
    assert.throws(() => filter(undefined, { tagsArg: "tech-react" }), /Invalid technology/);
  }
  fs.writeFileSync(index, JSON.stringify([{ ...rows[0], former_category: ["frontend"] }]));
  assert.throws(() => filter("frontend"), /Invalid retired category/);
  fs.unlinkSync(index);
  fs.mkdirSync(index);
  assert.throws(() => filter("frontend"), /AAS_SKILL_FILE_UNSAFE/);
});

assert.strictEqual(
  installer.isOpenCodeStylePath(path.join("/tmp", ".agents", "skills")),
  true,
  "OpenCode-style paths should be detected from .agents/skills",
);

assert.strictEqual(
  installer.isOpenCodeStylePath(path.join("/tmp", ".codex", "skills")),
  false,
  "non-OpenCode paths should not trigger the .agents/skills guidance",
);

withTempDir((root) => {
  const repoRoot = path.join(root, "repo");
  fs.mkdirSync(path.join(repoRoot, "skills"), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, "docs"), { recursive: true });

  writeSkill(
    repoRoot,
    "safe-debugger",
    'name: safe-debugger\ncategory: development\nrisk: safe\ntags: [debugging, typescript]',
  );
  writeSkill(
    repoRoot,
    "offensive-tool",
    'name: offensive-tool\ncategory: security\nrisk: offensive\ntags: [pentest, red-team]',
  );
  writeSkill(
    repoRoot,
    path.join("nested", "metadata-tags"),
    'name: metadata-tags\ncategory: backend\nrisk: none\nmetadata:\n  tags: "api,saas"',
  );
  writeSkill(
    repoRoot,
    path.join("skills", "x402-express-wrapper"),
    'name: x402-express-wrapper\ncategory: backend\nrisk: unknown\ntags: [payments]',
  );

  assert.deepStrictEqual(
    installer.getInstallEntries(repoRoot, installer.buildInstallSelectors({})),
    ["nested/metadata-tags", "offensive-tool", "safe-debugger", "skills/x402-express-wrapper", "docs"],
    "full installs should return recursive skill paths plus docs",
  );

  assert.deepStrictEqual(
    installer.getInstallEntries(
      repoRoot,
      installer.buildInstallSelectors({
        riskArg: "safe,none",
        categoryArg: "development,backend",
        tagsArg: "typescript,saas",
      }),
    ),
    ["nested/metadata-tags", "safe-debugger", "docs"],
    "filters should AND across flags and keep docs when skills match",
  );

  assert.deepStrictEqual(
    installer.getInstallEntries(
      repoRoot,
      installer.buildInstallSelectors({
        tagsArg: "pentest-",
      }),
    ),
    ["nested/metadata-tags", "safe-debugger", "skills/x402-express-wrapper", "docs"],
    "exclude-only tag filters should remove only matching skills",
  );

  assert.strictEqual(
    installer.matchesInstallSelectors(
      { risk: "safe", category: "development", tags: ["debugging", "typescript"] },
      installer.buildInstallSelectors({
        riskArg: "safe",
        categoryArg: "development",
        tagsArg: "typescript",
      }),
    ),
    true,
    "skills should match when all selector dimensions pass",
  );

  assert.strictEqual(
    installer.matchesInstallSelectors(
      { risk: "", category: "development", tags: ["debugging"] },
      installer.buildInstallSelectors({
        riskArg: "safe",
      }),
    ),
    false,
    "missing scalar metadata should not satisfy positive selectors",
  );

  const openCodeMessages = installer.getPostInstallMessages(
    [{ name: "Custom", path: path.join(root, ".agents", "skills") }],
    installer.buildInstallSelectors({}),
  );

  assert.ok(
    openCodeMessages.some((message) => message.includes("reduced install")),
    "OpenCode-style paths should get reduced-install guidance",
  );

  const filteredOpenCodeMessages = installer.getPostInstallMessages(
    [{ name: "Custom", path: path.join(root, ".agents", "skills") }],
    installer.buildInstallSelectors({ categoryArg: "development" }),
  );

  assert.strictEqual(
    filteredOpenCodeMessages.some((message) => message.includes("Example:")),
    false,
    "OpenCode guidance should skip the example once selectors are already active",
  );

  const installTarget = path.join(root, "target");
  installer.installSkillsIntoTarget(repoRoot, installTarget, [
    "nested/metadata-tags",
    "skills/x402-express-wrapper",
  ]);

  assert.strictEqual(
    fs.existsSync(path.join(installTarget, "nested", "metadata-tags", "SKILL.md")),
    true,
    "valid nested skill paths should keep their nested install destination",
  );
  assert.strictEqual(
    fs.existsSync(path.join(installTarget, "x402-express-wrapper", "SKILL.md")),
    true,
    "accidental skills/ prefixed entries should install at the target root",
  );
  assert.strictEqual(
    fs.existsSync(path.join(installTarget, "skills", "x402-express-wrapper", "SKILL.md")),
    false,
    "accidental skills/ prefixed entries should not create target/skills/*",
  );

  writeSkill(
    repoRoot,
    "parent-skill",
    'name: parent-skill\ncategory: development\nrisk: unknown\ntags: [parent]',
  );
  writeSkill(
    repoRoot,
    path.join("parent-skill", "safe-child"),
    'name: safe-child\ncategory: development\nrisk: safe\ntags: [child]',
  );
  const filteredTarget = path.join(root, "filtered-target");
  const unknownEntries = installer.getInstallEntries(
    repoRoot,
    installer.buildInstallSelectors({ riskArg: "unknown" }),
  );
  assert.deepStrictEqual(
    unknownEntries,
    ["parent-skill", "skills/x402-express-wrapper", "docs"],
    "the selected parent must not implicitly select its differently classified child",
  );
  installer.installSkillsIntoTarget(repoRoot, filteredTarget, unknownEntries);
  assert.strictEqual(
    fs.existsSync(path.join(filteredTarget, "parent-skill", "SKILL.md")),
    true,
    "the selected parent skill should be installed",
  );
  assert.strictEqual(
    fs.existsSync(path.join(filteredTarget, "parent-skill", "safe-child", "SKILL.md")),
    false,
    "a nested skill that does not match filters must not leak into the installation",
  );
});

withTempDir((root) => {
  const repoRoot = path.join(root, "repo");
  fs.mkdirSync(path.join(repoRoot, "skills"), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, "docs"), { recursive: true });
  writeSkill(
    repoRoot,
    "audited-skill",
    'name: audited-skill\ncategory: testing\nrisk: unknown\ntags: [audit]',
  );
  fs.appendFileSync(
    path.join(repoRoot, "skills", "audited-skill", "SKILL.md"),
    "\n```bash\ngit clone https://example.com/tool.git /tmp/tool\nrm -rf /tmp/tool\n```\nAPI_KEY=synthetic-test-secret\n",
  );
  const report = installer.auditSkillEntries(repoRoot, ["audited-skill", "docs"]);
  assert.strictEqual(report.length, 1);
  assert.strictEqual(report[0].skill, "audited-skill");
  assert.ok(report[0].findings.some((finding) => finding.categories.includes("external-install")));
  assert.ok(report[0].findings.some((finding) => finding.categories.includes("destructive-or-irreversible")));
  assert.ok(report[0].findings.some((finding) => finding.categories.includes("credential")));
  assert.doesNotMatch(JSON.stringify(report), /synthetic-test-secret|git clone|rm -rf/);
  assert.deepStrictEqual(
    installer.buildRiskSummary(repoRoot, ["audited-skill", "docs"]),
    { unknown: 1 },
  );
});
