const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { installForTarget } = require("../../bin/install.js");

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aas recovery "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "profilo città");
  const source = path.join(dir, "skills");
  const manifest = path.join(root, ".antigravity-install-manifest.json");
  const child = path.join("family", "child");
  function write(base, file, content) {
    fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true });
    fs.writeFileSync(path.join(base, file), content);
  }
  write(source, "family/SKILL.md", "parent");
  write(source, "family/child/SKILL.md", "v1");
  const update = (...names) => installForTarget(dir, { path: root }, undefined, names);
  const archives = () => fs.readdirSync(dir).filter(n => n.includes(".aas-history-"))
    .map(n => path.join(dir, n, "recovery"));
  update("family", child);
  write(source, "family/child/SKILL.md", "v2");
  return { root, manifest, update, child, archives, write };
}

const read = file => fs.readFileSync(file, "utf8");

test("dropping a parent retains the selected child and archives personal files once", t => {
  const { root, child, archives, update, write, manifest } = fixture(t);
  write(root, "family/è mio.txt", "notes");
  write(root, "personal/SKILL.md", "local");
  const open = fs.openSync(path.join(root, "family/è mio.txt"), "a");
  try {
    update(child);
    fs.writeSync(open, " later");
  } finally {
    fs.closeSync(open);
  }
  assert.equal(read(path.join(root, child, "SKILL.md")), "v2");
  assert.equal(read(path.join(root, "personal/SKILL.md")), "local");
  assert.equal(read(path.join(archives()[0], "originals/family/è mio.txt")), "notes later");
  assert.deepEqual(JSON.parse(read(manifest)).entries, [child]);
  const before = read(manifest);
  update(child);
  assert.equal(read(manifest), before);
  assert.equal(archives().length, 1);
});

test("a second writer is refused and failed manifest publication rolls back", t => {
  const { root, child, update, manifest, archives, write } = fixture(t);
  const before = read(manifest);
  const rename = fs.renameSync;
  t.mock.method(fs, "renameSync", (from, to) => {
    if (to === manifest) {
      t.mock.restoreAll();
      assert.throws(() => update(child), /Update locked/);
      write(root, "family/child/user.txt", "saved during update");
      throw new Error("simulated publication failure");
    }
    return rename(from, to);
  });
  assert.throws(() => update(child), /simulated publication failure/);
  assert.equal(read(manifest), before);
  assert.equal(read(path.join(root, child, "SKILL.md")), "v1");
  assert.equal(read(path.join(archives()[0], "interrupted/family/child/user.txt")), "saved during update");
  assert.ok(!fs.existsSync(root + ".aas-update-lock"));
});

test("an interrupted restore blocks retries and leaves originals available", t => {
  const { root, child, update, manifest } = fixture(t);
  const rename = fs.renameSync;
  t.mock.method(fs, "renameSync", (from, to) => {
    if (to === manifest || from.includes(path.sep + "originals" + path.sep)) {
      throw new Error("simulated I/O failure");
    }
    return rename(from, to);
  });
  assert.throws(() => update(child), /I\/O failure/);
  assert.throws(() => update(child), /Update locked/);
  const lock = root + ".aas-update-lock";
  assert.equal(read(path.join(lock, "originals/family/child/SKILL.md")), "v1");
  assert.equal(Buffer.from(JSON.parse(read(path.join(lock, "plan.json"))).previous, "base64").toString(), read(manifest));
});

test("unreadable manifest stops before replacement", t => {
  const { root, child, update, manifest } = fixture(t);
  fs.writeFileSync(manifest, "{");
  assert.throws(() => update(child), /unreadable manifest/);
  assert.equal(read(path.join(root, child, "SKILL.md")), "v1");
  assert.equal(read(manifest), "{");
});

test("failed migration restores the complete previous clone", t => {
  const { root, child, update, write } = fixture(t);
  write(root, ".git/config", "local config");
  write(root, "notes.txt", "uncommitted");
  const rename = fs.renameSync;
  t.mock.method(fs, "renameSync", (from, to) => {
    if (to === path.join(root, child)) throw new Error("failed migration");
    return rename(from, to);
  });
  assert.throws(() => update(child), /failed migration/);
  assert.equal(read(path.join(root, ".git/config")), "local config");
  assert.equal(read(path.join(root, "notes.txt")), "uncommitted");
});

test("an edit to the manifest during replacement survives rollback", t => {
  const { root, child, update, manifest } = fixture(t);
  const rename = fs.renameSync;
  t.mock.method(fs, "renameSync", (from, to) => {
    const result = rename(from, to);
    if (to === path.join(root, "family")) fs.writeFileSync(manifest, "user edit");
    return result;
  });
  assert.throws(() => update(child), /Manifest changed/);
  assert.equal(read(manifest), "user edit");
  assert.equal(read(path.join(root, child, "SKILL.md")), "v1");
});
