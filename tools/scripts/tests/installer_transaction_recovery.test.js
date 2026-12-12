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
  assert.throws(() => update(child), /Git checkout protected/);
  assert.equal(read(path.join(root, "notes.txt")), "uncommitted");
  assert.throws(() => installForTarget(path.dirname(root), { path: root, migrateClone: true },
    undefined, [child]), /failed migration/);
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

const { listArchives, recover } = require("../../bin/recover.js");

test("recover a private copy without changing the live selection or the archive", t => {
  const { root, child, update, write } = fixture(t);
  write(root, "family/è mio.txt", "personal");
  update(child);
  const { archives: [archive] } = listArchives(root);
  assert.deepEqual(archive.sections, ["originals"]);
  assert.throws(() => recover(root, archive.name, "../plan.json"), /Choose/);
  assert.throws(() => recover(root, "../other", "originals"), /Choose/);
  const first = recover(root, archive.name, "originals");
  assert.equal(first.files, 3);
  assert.equal(read(path.join(first.destination, "family/è mio.txt")), "personal");
  assert.equal(read(path.join(root, child, "SKILL.md")), "v2");
  assert.notEqual(recover(root, archive.name, "originals").destination, first.destination);
  const link = path.join(path.dirname(root), archive.name, "recovery/originals/link");
  fs.linkSync(path.join(root, child, "SKILL.md"), link);
  const before = fs.readdirSync(path.dirname(root));
  assert.throws(() => recover(root, archive.name, "originals"), /Refusing/);
  assert.deepEqual(fs.readdirSync(path.dirname(root)), before);
  fs.mkdirSync(root + ".aas-update-lock");
  assert.throws(() => recover(root, archive.name, "originals"), /lock present/);
});

test("all directory profiles install the same selected nested files in a synthetic home", t => {
  const { root, child } = fixture(t);
  const home = path.join(path.dirname(root), "fake home");
  const { spawnSync } = require("node:child_process");
  const installer = require.resolve("../../bin/install.js");
  const code = `
    const { getTargets, parseArgs, installForTarget } = require(process.argv[1]);
    const options = parseArgs(["--cursor", "--codex", "--claude", "--gemini", "--kiro", "--antigravity", "--agy"]);
    const targets = getTargets(options);
    if (targets.length !== 7) throw Error("Profile missing");
    for (const target of targets) {
      if (!target.path.startsWith(process.env.HOME + require("node:path").sep)) throw Error("Outside fixture");
      installForTarget(process.argv[2], target, undefined, [process.argv[3]]);
    }
  `;
  const run = spawnSync(process.execPath, ["-e", code, installer, path.dirname(root), child], {
    encoding: "utf8", env: { ...process.env, HOME: home, USERPROFILE: home, CODEX_HOME: path.join(home, "custom") },
  });
  assert.equal(run.status, 0, run.stderr);
  for (const dir of [".cursor", "custom", ".claude", ".gemini", ".kiro", ".agents", ".gemini/antigravity-cli"]) {
    const dest = path.join(home, dir, "skills");
    assert.equal(read(path.join(dest, child, "SKILL.md")), "v2");
    assert.equal(fs.existsSync(path.join(dest, "family/SKILL.md")), false);
  }
});

test("migration requires an explicit path and refuses linked worktrees even when opted in", t => {
  const { root, child, write } = fixture(t);
  const { getTargets, parseArgs } = require("../../bin/install.js");
  assert.throws(() => getTargets(parseArgs(["--codex", "--migrate-clone"])), /requires --path/);
  const [target] = getTargets(parseArgs(["--path", root, "--migrate-clone"]));
  assert.equal(target.migrateClone, true);
  write(root, ".git", "gitdir: ../other");
  assert.throws(() => installForTarget(path.dirname(root), target, undefined, [child]), /linked Git/);
  assert.equal(read(path.join(root, ".git")), "gitdir: ../other");
});

const { diagnose } = require("../../bin/recover.js");

test("an interrupted archive creation does not hide earlier recoverable copies", t => {
  const { root, update, child } = fixture(t);
  update(child);
  const empty = root + ".aas-history-ABC123";
  fs.mkdirSync(empty);
  const { archives, incomplete } = listArchives(root);
  assert.deepEqual(incomplete, [path.basename(empty)]);
  assert.equal(archives.length, 1);
  assert.ok(recover(root, archives[0].name, "originals").files > 0);
  assert.deepEqual(fs.readdirSync(empty), []);
});

test("doctor checks nested selections without reading or replacing personal files", t => {
  const { root, manifest, child, write } = fixture(t);
  write(root, "unmanaged/private.txt", "untouched");
  assert.deepEqual(diagnose(root).issues, []);
  write(root, "family/child/SKILL.md", "");
  assert.deepEqual(diagnose(root).issues, [{ entry: child, reason: "missing-empty-or-linked-guide" }]);
  assert.equal(read(path.join(root, child, "SKILL.md")), "");
  fs.writeFileSync(manifest, JSON.stringify({ entries: ["../outside"] }));
  assert.throws(() => diagnose(root), /Unsafe manifest/);
  fs.mkdirSync(root + ".aas-update-lock");
  assert.deepEqual(diagnose(root).issues, ["update-lock-present"]);
  assert.equal(read(path.join(root, "unmanaged/private.txt")), "untouched");
});

test("doctor CLI reports incomplete installations and leaves them unchanged", t => {
  const { root, manifest, child } = fixture(t);
  const run = () => require("node:child_process").spawnSync(process.execPath,
    [require.resolve("../../bin/recover.js"), "doctor", root], { encoding: "utf8" });
  const healthy = run();
  assert.equal(healthy.status, 0, healthy.stderr);
  assert.equal(JSON.parse(healthy.stdout).managed, 2);
  const bytes = fs.readFileSync(manifest);
  fs.rmSync(path.join(root, child), { recursive: true });
  const missing = run();
  assert.equal(missing.status, 1);
  assert.deepEqual(JSON.parse(missing.stdout).issues, [{ entry: child, reason: "missing-directory" }]);
  assert.deepEqual(fs.readFileSync(manifest), bytes);
  assert.equal(fs.existsSync(path.join(root, child)), false);
});
