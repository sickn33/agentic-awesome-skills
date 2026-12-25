"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { buildArtifacts, updateArtifacts } = require("../build-aas-v1-offline-catalog");
const { loadBundledCatalog } = require("../../lib/aas-v1/catalog");
const { canonicalJson, sha256 } = require("../../lib/aas-v1/canonical-json");
const { CATALOG_ASSET_PATHS } = require("../../lib/aas-v1/cache");
const versions = require("../../lib/aas-v1/versions");

const ROOT = path.resolve(__dirname, "../../..");

test("offline catalog assets are deterministic, complete, and content-addressed", () => {
  const first = buildArtifacts();
  const second = buildArtifacts();
  const canonicalSkillCount = JSON.parse(fs.readFileSync(path.join(ROOT, "skills_index.json"), "utf8")).length;
  assert.equal(first.manifest.skillCount, canonicalSkillCount);
  assert.equal(first.manifest.catalogSchemaVersion, versions.catalogSchemaVersion);
  assert.deepEqual(
    first.manifest.assets.map((asset) => asset.path).sort(),
    [...CATALOG_ASSET_PATHS].sort(),
  );
  assert.equal(first.manifest.assets.some((asset) => /metadata|review-queue|plugin-compatibility/.test(asset.path)), false);
  assert.equal(first.catalogDigest, second.catalogDigest);
  for (const [relativePath, bytes] of first.generated) {
    assert.equal(fs.readFileSync(path.join(ROOT, ...relativePath.split("/"))).equals(bytes), true, relativePath);
  }
  const index = JSON.parse(first.generated.get("data/aas-v1/skill-content-index.v1.json"));
  assert.equal(Object.keys(index.entries).length, canonicalSkillCount);
  assert.ok(index.entries.android_ui_verification);
  assert.ok(index.entries["2d-games"]);
});

function fixture(t) {
  const { mkdtempSync, mkdirSync, writeFileSync } = fs;
  const root = mkdtempSync(path.join(require("node:os").tmpdir(), "aas-offline-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [file, bytes] of [
    ["skills_index.json", JSON.stringify([{ id: "sample", path: "skills/sample" }])],
    ["skills/sample/SKILL.md", Buffer.from([0x61, 0xff, 0x62, 0x0a])],
    ["data/catalog.json", "[]"],
    ["tools/lib/aas-v1/ontology.v1.json", "{}"],
  ]) {
    const destination = path.join(root, file);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, bytes);
  }
  require("node:child_process").execFileSync("git", ["init", "-q"], { cwd: root });
  return root;
}

function searchFixture(t, text) {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, "data/catalog.json"), JSON.stringify({
    skills: [{ id: "sample", description: "Test entry", path: "skills/sample/SKILL.md" }],
  }));
  fs.writeFileSync(path.join(root, "skills/sample/SKILL.md"), text);
  updateArtifacts(root, buildArtifacts(root).generated, false);
  return root;
}

test("technology filters preserve author tags and index human names without the filter prefix", t => {
  const root = searchFixture(t, "Sample document");
  const entry = {
    id: "sample", description: "Test entry", path: "skills/sample/SKILL.md",
    category: "animation", former_category: "media", tags: ["existing"],
    technologies: ["blender", "csharp"],
  };
  const write = (technologyLabels, technologyAliases) => {
    fs.writeFileSync(path.join(root, "data/catalog.json"), JSON.stringify({ technologyLabels, technologyAliases, skills: [entry] }));
    updateArtifacts(root, buildArtifacts(root).generated, false);
  };
  write({ blender: "Blender", csharp: "C#" });
  const catalog = loadBundledCatalog({ root });
  const { searchSkills } = require("../../lib/aas-v1/search");
  assert.deepEqual(catalog.skills[0].tags, ["existing", "tech-blender", "tech-csharp"]);
  for (const matchMode of ["any", "all", "topic"]) {
    const count = (query, filters = {}) => searchSkills(catalog, { matchMode, query, ...filters }).totalMatches;
    assert.equal(count("C#", { categories: ["media"], tags: ["tech-blender"] }), 1);
    assert.equal(count("Blender", { categories: ["animation"], tags: ["existing", "tech-csharp"] }), 1);
    assert.equal(count("Blender", { tags: ["tech-python"] }), 0);
    assert.equal(count("tech"), 0);
  }
  write({ blender: "Blender", csharp: "C#" }, { "c-sharp": "csharp" });
  const updated = loadBundledCatalog({ root });
  assert.notEqual(updated.digest, catalog.digest);
  assert.deepEqual(updated.skills, catalog.skills);
  for (const query of ["C#", "Ｃ＃", "csharp"]) {
    const page = searchSkills(updated, { query, categories: ["missing"] });
    assert.equal(page.technologyFilter, undefined);
    assert.equal(page.totalMatches, 0);
    assert.deepEqual(page.filters.categories, ["missing"]);
    assert.equal(searchSkills(updated, { query, categories: ["animation"] }).totalMatches, 1);
  }
  for (const alias of ["tech-c#", "tech-Ｃ＃", "tech-c-sharp"]) {
    const page = searchSkills(updated, { tags: [alias], categories: ["media"] });
    assert.equal(page.totalMatches, 0);
    assert.equal(page.technologyFilter, "tech-csharp");
    assert.equal(searchSkills(updated, { tags: [page.technologyFilter], categories: ["media"] }).totalMatches, 1);
  }
  assert.equal(searchSkills(updated, { query: "C++" }).technologyFilter, undefined);
  assert.equal(searchSkills(updated, { query: "C Sharp" }).technologyFilter, "tech-csharp");
  assert.equal(searchSkills(catalog, { query: "C Sharp" }).technologyFilter, undefined);
  for (const invalid of [[], "alias", { c: "missing" }, { "bad key": "blender" }, { blender: "csharp" }]) {
    write({ blender: "Blender", csharp: "C#" }, invalid);
    assert.throws(() => loadBundledCatalog({ root }), /Invalid offline technology alias/);
  }
  write({ blender: "Foo Bar", csharp: "Foo_Bar" });
  assert.throws(() => loadBundledCatalog({ root }), /Ambiguous offline technology name/);
  write({ blender: "Blender", csharp: "C#", "bad id": "Other" });
  assert.throws(() => loadBundledCatalog({ root }), /Invalid offline technology label/);
  write({ blender: "Blender" });
  assert.throws(() => loadBundledCatalog({ root }), /Invalid offline technology/);
});

// Model internally inconsistent inputs with valid outer digests. A rejection
// must come from the structural checks, not a stale checksum in the fixture.
function rewriteCatalog(root, mutate) {
  const file = (name) => path.join(root, name);
  const control = file("data/aas-v1/catalog-manifest.v1.json");
  const manifest = JSON.parse(fs.readFileSync(control));
  const index = "data/aas-v1/skill-content-index.v1.json";
  const records = "data/catalog.json";
  const data = JSON.parse(fs.readFileSync(file(records)));
  const refs = JSON.parse(fs.readFileSync(file(index)));
  mutate(data.skills, refs, manifest);
  for (const [name, value] of [[records, data], [index, refs]]) {
    const bytes = Buffer.from(canonicalJson(value) + "\n");
    fs.writeFileSync(file(name), bytes);
    Object.assign(manifest.assets.find(asset => asset.path === name), { size: bytes.length, sha256: sha256(bytes) });
  }
  const assets = [...manifest.assets].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  manifest.catalogDigest = sha256(canonicalJson({ digestVersion: 1, assets }));
  fs.writeFileSync(control, canonicalJson(manifest) + "\n");
}

test("the manifest and all asset parents must be ordinary files and directories", t => {
  const root = searchFixture(t, "Static fixture");
  const control = path.join(root, "data/aas-v1/catalog-manifest.v1.json");
  fs.linkSync(control, path.join(root, "other-manifest"));
  assert.throws(() => loadBundledCatalog({ root }), /AAS_SKILL_FILE_UNSAFE/);
  fs.unlinkSync(path.join(root, "other-manifest"));
  const directory = path.join(root, "tools/lib");
  const moved = path.join(root, "moved");
  fs.renameSync(directory, moved);
  fs.symlinkSync(moved, directory, process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => loadBundledCatalog({ root }), /AAS_SKILL_FILE_UNSAFE/);
});

test("asset paths stay unique across validation batches and the last record still gets schema validation", t => {
  const root = searchFixture(t, "Static fixture");
  rewriteCatalog(root, (_skills, _refs, { assets }) => {
    for (let i = 0; i < 130; ++i) {
      const name = "data/extra-" + i;
      fs.writeFileSync(path.join(root, name), "fixture");
      assets.push({ path: name, size: 7, sha256: sha256("fixture") });
    }
  });
  assert.equal(loadBundledCatalog({ root }).skills.length, 1);
  rewriteCatalog(root, (_skills, _refs, { assets }) => { assets.at(-1).path = "data/extra-0"; });
  assert.throws(() => loadBundledCatalog({ root }), /asset paths collide/);
  rewriteCatalog(root, (_skills, _refs, { assets }) => { assets.at(-1).sha256 = "bad"; });
  assert.throws(() => loadBundledCatalog({ root }), { code: "AAS_CATALOG_MANIFEST_SCHEMA_INVALID" });
});

test("a valid digest cannot conceal invalid or ambiguous content references", t => {
  const root = searchFixture(t, "Static fixture");
  const check = (change) => {
    rewriteCatalog(root, (_skills, refs) => Object.assign(refs.entries.sample, change));
    assert.throws(() => loadBundledCatalog({ root }), /content reference is invalid/);
  };
  check({ offset: -1 });
  check({ offset: 0, length: 0 });
  check({ offset: 1, length: Number.MAX_SAFE_INTEGER });
  rewriteCatalog(root, (skills, refs, manifest) => {
    const ref = refs.entries.sample;
    ref.offset = 0;
    ref.length = 5;
    refs.entries.second = { ...ref, offset: 4 };
    manifest.skillCount = 2;
    skills.push({ id: "second" });
  });
  assert.throws(() => loadBundledCatalog({ root }), /references overlap/);
  rewriteCatalog(root, skills => { skills[1].canonical_id = "sample"; });
  assert.throws(() => loadBundledCatalog({ root }), /skill IDs disagree/);
  rewriteCatalog(root, skills => skills.pop());
  assert.throws(() => loadBundledCatalog({ root }), /skill count mismatch/);
});

test("local topic lookups are isolated, immutable to callers and reverify even a repeated query", t => {
  const root = searchFixture(t, "## First topic\nInteractive data.\n");
  const catalog = loadBundledCatalog({ root });
  const other = loadBundledCatalog({ root: searchFixture(t, "## Second topic\n") });
  const terms = ["first topic", "second topic"];
  const expected = new Map([["first topic", [2]]]);
  const first = catalog.topicIndex(terms);
  assert.deepEqual(first, expected);
  first.get("first topic").push(42);
  assert.deepEqual(catalog.topicIndex(terms), expected);
  assert.deepEqual(other.topicIndex(terms), new Map([["second topic", [2]]]));
  assert.deepEqual(catalog.topicIndex(["interactive"]), new Map([["interactive", [4]]]));
  assert.deepEqual(catalog.topicIndex(terms), expected);
  const content = path.join(root, "data/aas-v1/skill-content.v1.ndjson");
  const original = fs.readFileSync(content, "utf8");
  fs.writeFileSync(content, original.replace("First", "Other"));
  assert.throws(() => catalog.topicIndex(terms), /digest mismatch/);
  assert.throws(() => catalog.topicIndex(["other"]), /digest mismatch/);
  fs.writeFileSync(content, original);
  assert.deepEqual(catalog.topicIndex(terms), expected);
});

test("single primary snapshot uses raw file bytes and separately hashes decoded UTF-8", t => {
  const root = fixture(t);
  const { generated } = buildArtifacts(root);
  const raw = fs.readFileSync(path.join(root, "skills/sample/SKILL.md"));
  const bytes = generated.get("data/aas-v1/skill-content.v1.ndjson");
  const { sample } = JSON.parse(generated.get("data/aas-v1/skill-content-index.v1.json")).entries;
  const line = bytes.subarray(sample.offset, sample.offset + sample.length);
  assert.equal(sample.offset, 0);
  assert.equal(sample.length, bytes.length);
  assert.equal(sample.sha256, sha256(line));
  assert.equal(sample.files[0].sha256, sha256(raw));
  assert.deepEqual(JSON.parse(line), { id: "sample", text: "a\ufffdb\n", sha256: sha256(Buffer.from("a\ufffdb\n")) });
});

test("auxiliary inventory is canonical, deterministic and never follows links", t => {
  const root = fixture(t);
  const directory = path.join(root, "skills/sample");
  const raw = Buffer.from([0, 0xff, 42]);
  fs.writeFileSync(path.join(directory, "z.bin"), raw);
  fs.symlinkSync("../../skills_index.json", path.join(directory, "alias"));
  const first = buildArtifacts(root);
  assert.deepEqual(buildArtifacts(root).generated, first.generated);
  const bytes = first.generated.get("data/aas-v1/skill-content-index.v1.json");
  const index = JSON.parse(bytes);
  assert.equal(bytes.toString(), `${canonicalJson(index)}\n`);
  const line = first.generated.get("data/aas-v1/skill-content.v1.ndjson");
  assert.equal(line.toString(), `${canonicalJson(JSON.parse(line))}\n`);
  assert.deepEqual(index.entries.sample.files.slice(1), [
    { path: "alias", type: "symlink" },
    { path: "z.bin", type: "file", size: raw.length, sha256: sha256(raw) },
  ]);
});

test("auxiliary inventory rejects escaped ancestors and a same-size replacement before open", t => {
  const root = fixture(t);
  const directory = path.join(root, "skills/sample/refs");
  fs.mkdirSync(directory);
  const file = path.join(directory, "note");
  fs.writeFileSync(file, "safe");
  require("node:child_process").execFileSync("git", ["add", "skills/sample/refs/note"], { cwd: root });
  const moved = path.join(root, "outside");
  fs.renameSync(directory, moved);
  fs.symlinkSync(moved, directory, "dir");
  assert.throws(() => buildArtifacts(root), /AAS_SKILL_FILE_UNSAFE/);
  fs.unlinkSync(directory);
  fs.renameSync(moved, directory);
  const open = fs.openSync;
  const target = fs.realpathSync(file);
  t.mock.method(fs, "openSync", (candidate, ...args) => {
    if (candidate === target) {
      fs.renameSync(file, moved);
      fs.copyFileSync(moved, file);
    }
    return open(candidate, ...args);
  });
  assert.throws(() => buildArtifacts(root), /AAS_SKILL_FILE_CHANGED/);
});

test("primary skill symlinks are refused", t => {
  const root = fixture(t);
  const file = path.join(root, "skills/sample/SKILL.md");
  fs.renameSync(file, path.join(root, "outside.md"));
  fs.symlinkSync(path.join(root, "outside.md"), file);
  assert.throws(() => buildArtifacts(root), /AAS_SKILL_FILE_UNSAFE/);
});

for (const mutation of ["modified", "truncated"]) {
  test(`a primary file ${mutation} during its verified read is refused`, t => {
    const root = fixture(t);
    const file = path.join(root, "skills/sample/SKILL.md");
    const read = fs.readSync;
    // Git's output comes from a child process. Intercept the inventory's
    // positional skill read only.
    t.mock.method(fs, "readSync", (fd, buffer, offset, length, position) => {
      if (position === 0 && length === 4) {
        if (mutation === "truncated") fs.truncateSync(file, 1);
        else {
          fs.writeFileSync(file, "same");
          fs.utimesSync(file, 1000, 1000);
        }
      }
      return read(fd, buffer, offset, length, position);
    });
    assert.throws(() => buildArtifacts(root), /AAS_SKILL_FILE_CHANGED/);
  });
}

test("outputs validate bytes, preserve identical files, repair mode drift and reject links", t => {
  const root = fixture(t);
  const { updateArtifacts } = require("../build-aas-v1-offline-catalog");
  const { generated } = buildArtifacts(root);
  assert.equal(updateArtifacts(root, generated, false).length, 3);
  assert.deepEqual(updateArtifacts(root, generated, true), []);
  const file = [...generated.keys()][0];
  const output = path.join(root, file);
  const verifiedTime = new Date("2020-01-01T00:00:00Z");
  fs.utimesSync(output, verifiedTime, verifiedTime);
  assert.deepEqual(updateArtifacts(root, generated, false), []);
  assert.equal(fs.statSync(output).mtimeMs, +verifiedTime);
  if (process.platform !== "win32") {
    fs.chmodSync(output, 0o755);
    assert.deepEqual(updateArtifacts(root, generated, true), [file]);
    assert.deepEqual(updateArtifacts(root, generated, false), [file]);
    assert.equal(fs.statSync(output).mode & 0o777, 0o644);
  }
  fs.writeFileSync(output, Buffer.alloc(generated.get(file).length));
  assert.deepEqual(updateArtifacts(root, generated, true), [file]);
  assert.deepEqual(updateArtifacts(root, generated, false), [file]);
  fs.renameSync(output, path.join(root, "outside"));
  fs.symlinkSync(path.join(root, "outside"), output);
  assert.throws(() => updateArtifacts(root, generated, false), /Unsafe catalog output file/);
  assert.deepEqual(fs.readFileSync(path.join(root, "outside")), generated.get(file));
});
