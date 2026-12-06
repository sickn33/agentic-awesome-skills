const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

async function main() {
  const { copySkillMarkdownFiles, copyIndexFiles } = require("../../scripts/setup_web.js");

  const root = fs.mkdtempSync(path.join(os.tmpdir(), "setup-web-sync-"));
  try {
    const source = path.join(root, "skills_index.json");
    const dest = path.join(root, "public", "skills.json");
    const backup = path.join(root, "public", "skills.json.backup");

    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(source, JSON.stringify([{ id: "demo", category: "testing" }], null, 2));

    copyIndexFiles(source, dest, backup);

    assert.deepStrictEqual(
      JSON.parse(fs.readFileSync(dest, "utf8")),
      JSON.parse(fs.readFileSync(source, "utf8")),
    );
    assert.deepStrictEqual(
      JSON.parse(fs.readFileSync(backup, "utf8")),
      JSON.parse(fs.readFileSync(source, "utf8")),
    );

    const skillsSource = path.join(root, "skills");
    const skillsDest = path.join(root, "public", "skills");
    fs.mkdirSync(path.join(skillsSource, "visible-skill"), { recursive: true });
    fs.mkdirSync(path.join(skillsSource, ".disabled", "hidden-skill"), { recursive: true });
    fs.writeFileSync(path.join(skillsSource, "visible-skill", "SKILL.md"), "# Visible\n", "utf8");
    fs.writeFileSync(path.join(skillsSource, "visible-skill", "viewer.html"), "<script>alert(1)</script>", "utf8");
    fs.writeFileSync(path.join(skillsSource, ".disabled", "hidden-skill", "SKILL.md"), "# Hidden\n", "utf8");

    copySkillMarkdownFiles(skillsSource, skillsDest);

    assert.ok(fs.existsSync(path.join(skillsDest, "visible-skill", "SKILL.md")));
    assert.strictEqual(
      fs.existsSync(path.join(skillsDest, ".disabled")),
      false,
      "web asset setup must not publish dot-prefixed skills directories",
    );
    assert.strictEqual(
      fs.existsSync(path.join(skillsDest, "visible-skill", "viewer.html")),
      false,
      "web asset setup must publish markdown only, never active community assets",
    );

    const sourceFile = path.join(skillsSource, "visible-skill", "SKILL.md");
    const mirror = path.join(skillsDest, "visible-skill", "SKILL.md");
    const times = new Date("2000-01-01T00:00:00Z");
    fs.utimesSync(mirror, times, times);
    const relativeDestination = path.relative(process.cwd(), skillsDest);
    const destinationWithSlash = path.isAbsolute(relativeDestination)
      ? relativeDestination + path.sep
      : `.${path.sep}${relativeDestination}${path.sep}`;
    copySkillMarkdownFiles(skillsSource, destinationWithSlash);
    assert.equal(fs.statSync(mirror).mtimeMs, times.valueOf());

    fs.writeFileSync(mirror, "# visible\n");
    fs.utimesSync(mirror, times, times);
    copySkillMarkdownFiles(skillsSource, skillsDest);
    assert.deepStrictEqual(fs.readFileSync(mirror), fs.readFileSync(sourceFile));

    if (process.platform !== "win32") {
      const expected = fs.statSync(sourceFile).mode & 0o777;
      fs.chmodSync(mirror, expected ^ 0o100);
      copySkillMarkdownFiles(skillsSource, skillsDest);
      assert.equal(fs.statSync(mirror).mode & 0o777, expected);
    }
    const obsolete = path.join(skillsDest, "obsolete", "extra.txt");
    fs.mkdirSync(path.dirname(obsolete));
    fs.writeFileSync(obsolete, "stale");
    const renamed = path.join(skillsSource, "new-name");
    fs.renameSync(path.dirname(sourceFile), renamed);
    copySkillMarkdownFiles(skillsSource, skillsDest);
    assert(!fs.existsSync(path.dirname(obsolete)));
    assert(!fs.existsSync(path.dirname(mirror)));
    const newMirror = path.join(skillsDest, "new-name", "SKILL.md");
    assert(fs.existsSync(newMirror));

    if (process.platform !== "win32") {
      const { execFileSync } = require("node:child_process");
      const fifo = path.join(skillsDest, "fifo");
      execFileSync("mkfifo", [fifo]);
      assert.throws(() => copySkillMarkdownFiles(skillsSource, skillsDest), /unsupported/i);
      fs.unlinkSync(fifo);
      const outside = path.join(root, "hardlink-target");
      fs.writeFileSync(outside, "outside must remain unchanged");
      fs.unlinkSync(newMirror);
      fs.linkSync(outside, newMirror);
      copySkillMarkdownFiles(skillsSource, skillsDest);
      assert.equal(fs.readFileSync(outside, "utf8"), "outside must remain unchanged");
      assert.deepStrictEqual(fs.readFileSync(newMirror), fs.readFileSync(path.join(renamed, "SKILL.md")));
      fs.unlinkSync(newMirror);
      fs.symlinkSync(path.join(renamed, "SKILL.md"), newMirror);
      assert.throws(() => copySkillMarkdownFiles(skillsSource, skillsDest), /symlink/i);
      assert.equal(fs.readFileSync(path.join(renamed, "SKILL.md"), "utf8"), "# Visible\n");
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

main();
{
 const {writePublicInfoApi}=require('../setup_web.js');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'info-boundary-'));
 try {
  const publicRoot=path.join(root,'public');fs.mkdirSync(publicRoot);
  const catalog=path.join(root,'catalog.json'),pkg=path.join(root,'package.json'),outside=path.join(root,'secret');
  fs.writeFileSync(catalog,'[]');fs.writeFileSync(pkg,'{"version":"1.0.0"}');fs.writeFileSync(outside,'canary');
  fs.symlinkSync(root,path.join(publicRoot,'api'),'dir');
  assert.throws(()=>writePublicInfoApi(catalog,pkg,path.join(publicRoot,'api','secret'),publicRoot),/symlink/);
  assert.equal(fs.readFileSync(outside,'utf8'),'canary');
  fs.unlinkSync(path.join(publicRoot,'api'));fs.mkdirSync(path.join(publicRoot,'api'));
  fs.symlinkSync(outside,path.join(publicRoot,'api','info.json'));
  assert.throws(()=>writePublicInfoApi(catalog,pkg,path.join(publicRoot,'api','info.json'),publicRoot),/symlink/);
  assert.equal(fs.readFileSync(outside,'utf8'),'canary');
 } finally {fs.rmSync(root,{recursive:true,force:true});}
}
