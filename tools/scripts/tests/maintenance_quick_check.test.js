'use strict';
const assert = require('node:assert/strict');
const { plan } = require('../maintenance_quick_check.cjs');

// Skill changes select targeted skill validation, references and security:docs
const skillPlan = plan(['skills/example/SKILL.md']);
assert.equal(skillPlan.length, 3);
assert(skillPlan.some(([, args]) => args.includes('tools/scripts/validate_skills.py')));
assert(skillPlan.some(([, args]) => args.includes('tools/scripts/validate_references.py')));
assert(skillPlan.some(([, args]) => args.includes('tools/scripts/tests/docs_security_content.test.js')));

// Docs changes select security:docs, stale claims and references (plus sync_repo_metadata for README.md)
const docsPlan = plan(['docs/maintainers/maintenance-contract.md']);
assert.equal(docsPlan.length, 3);
assert(docsPlan.some(([, args]) => args.includes('tools/scripts/check_stale_claims.py')));
const readmePlan = plan(['README.md', 'tools/scripts/sync_repo_metadata.py']);
assert.equal(readmePlan.length, 4);
assert(readmePlan.some(([, args]) => args.includes('tools/scripts/tests/test_sync_repo_metadata.py')));

// Skill + docs deduplicates shared checks
const combinedPlan = plan(['skills/example/SKILL.md', 'docs/users/bundles.md']);
assert.equal(combinedPlan.length, 4);

// AAS Core changes select aas-v1 test suite and offline catalog check
const corePlan = plan(['tools/lib/aas-v1/selector.js', 'schemas/aas-v1/plan.schema.json']);
assert.equal(corePlan.length, 2);
assert(corePlan.some(([cmd, args]) => cmd === 'npm' && args.join(' ') === 'run test:aas-v1'));
assert(corePlan.some(([, args]) => args.includes('tools/scripts/build-aas-v1-offline-catalog.js')));
assert(corePlan.every(([, , target]) => target === 'preview'));
assert.deepEqual(plan(['tools/scripts/tests/aas_v1_catalog.test.js']), corePlan);
for (const snapshot of ['skills_index.json', 'data/catalog.json', 'data/aas-v1/catalog-manifest.v1.json']) {
  const checks = plan(['tools/lib/aas-v1/catalog.js', snapshot]);
  assert.equal(checks.length, 2);
  assert(checks.every(([, , target]) => target === 'checkout'));
}

// Changelog changes select changelog validate + draft/credit tests
const changelogPlan = plan(['CHANGELOG.md']);
assert.equal(changelogPlan.length, 2);
assert(changelogPlan.some(([, args]) => args.includes('tools/scripts/release_changelog.cjs') && args.includes('validate')));
assert(changelogPlan.some(([, args]) => args.includes('tools/scripts/tests/release_changelog_draft.test.js')));

// Web app and workflows preserved
assert(plan(['apps/web-app/src/components/CatalogNavigation.tsx'])[0][1].includes('src/pages/__tests__/Landing.test.tsx'));
assert.equal(plan(['.github/workflows/ci.yml']).length, 2);

// Negative: unsafe shell characters or unrelated paths yield 0 commands
assert.equal(plan(['README.md; touch /tmp/unsafe']).length, 0);
assert.equal(plan(['skills/example/SKILL.md; rm -rf /']).length, 0);
assert.equal(plan(['--flag-injection']).length, 0);
assert.equal(plan(['notes/unrelated.txt']).length, 0);

console.log('Quick checks are scoped, deduplicated, cover skill/docs/Core/changelog and do not replace full validation.');

const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-quick-check-'));
try {
  const git = (args) => execFileSync('git', args, { cwd: tmp, encoding: 'utf8' }).trim();
  git(['init', '-q']);
  git(['config', 'user.email', 'fixture@example.invalid']);
  git(['config', 'user.name', 'Fixture']);
  fs.mkdirSync(path.join(tmp, 'tools/scripts'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'tools/scripts/run-python.js'), "require('fs').writeFileSync('called','yes');process.exit(3)");
  fs.writeFileSync(path.join(tmp, 'README.md'), 'before');
  git(['add', '.']);
  git(['commit', '-qm', 'base']);
  const base = git(['rev-parse', 'HEAD']);
  fs.writeFileSync(path.join(tmp, 'README.md'), 'after');
  git(['add', '.']);
  git(['commit', '-qm', 'head']);
  const head = git(['rev-parse', 'HEAD']);
  const run = () => spawnSync(process.execPath, [path.resolve(__dirname, '../maintenance_quick_check.cjs'), '--base', base, '--head', head], { cwd: tmp, encoding: 'utf8' });
  const failed = run();
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr, /First failing/);
  assert.equal(fs.readFileSync(path.join(tmp, 'called'), 'utf8'), 'yes');
  fs.unlinkSync(path.join(tmp, 'called'));
  fs.writeFileSync(path.join(tmp, 'README.md'), 'dirty');
  assert.match(run().stderr, /Commit source/);
  assert(!fs.existsSync(path.join(tmp, 'called')));

  // Model a pre-push hook on a source-only branch whose release snapshot is
  // stale. The fixture verifies both commands see the same fresh checkout.
  git(['restore', 'README.md']);
  fs.mkdirSync(path.join(tmp, 'tools/lib/aas-v1'), { recursive: true });
  fs.writeFileSync(path.join(tmp, '.gitignore'), 'node_modules/\n');
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ scripts: {
    chain: 'node generate.js',
    'test:aas-v1': 'node verify.js',
  } }));
  fs.writeFileSync(path.join(tmp, 'generate.js'), [
    "console.log('generated-in=' + process.cwd());",
    "const sha = require('node:child_process').execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();",
    "require('node:fs').writeFileSync('snapshot', sha);",
    "if (process.env.FAIL_GENERATION === 'yes') process.exit(1);",
  ].join('\n'));
  fs.writeFileSync(path.join(tmp, 'verify.js'), [
    "const fs = require('node:fs');",
    "require('node:assert/strict').equal(fs.readFileSync('snapshot', 'utf8'), process.env.EXPECTED_HEAD);",
    "require('node:assert/strict').equal(fs.readFileSync('node_modules/local', 'utf8'), 'installed');",
    "fs.writeFileSync('node_modules/local', 'preview');",
    "fs.writeFileSync('tested', 'yes');",
    "console.log('ran-tests');",
  ].join('\n'));
  fs.writeFileSync(path.join(tmp, 'tools/scripts/build-aas-v1-offline-catalog.js'), [
    "require('node:assert/strict').equal(process.argv[2], '--check');",
    "require('node:fs').readFileSync('tested');",
    "console.log('checked-catalog');",
  ].join('\n'));
  fs.writeFileSync(path.join(tmp, 'snapshot'), 'old');
  fs.writeFileSync(path.join(tmp, 'tools/lib/aas-v1/catalog.js'), '// source');
  git(['add', '.']);
  git(['commit', '-qm', 'core']);
  const coreHead = git(['rev-parse', 'HEAD']);
  const hook = (fail) => spawnSync(process.execPath, [
    path.resolve(__dirname, '../maintenance_quick_check.cjs'), '--base', head, '--head', coreHead,
  ], {
    cwd: tmp, encoding: 'utf8',
    env: { ...process.env, GIT_DIR: path.join(tmp, '.git'), GIT_WORK_TREE: tmp,
      EXPECTED_HEAD: coreHead, FAIL_GENERATION: fail ? 'yes' : 'no' },
  });
  assert.match(hook(false).stderr, /need local dependencies/);
  fs.mkdirSync(path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'node_modules/local'), 'installed');
  for (const fail of [false, true]) {
    const result = hook(fail);
    assert.equal(result.status, fail ? 1 : 0, result.stderr);
    const generated = [...result.stdout.matchAll(/^generated-in=(.+)$/gm)];
    assert.equal(generated.length, 1, result.stdout);
    assert(!fs.existsSync(generated[0][1]), 'temporary clone must be removed even on failure');
    assert.equal(result.stdout.includes('ran-tests'), !fail);
    assert.equal(result.stdout.includes('checked-catalog'), !fail);
    if (fail) assert.match(result.stderr, /First failing quick check: npm run chain/);
    assert.equal(fs.readFileSync(path.join(tmp, 'snapshot'), 'utf8'), 'old');
    assert.equal(fs.readFileSync(path.join(tmp, 'node_modules/local'), 'utf8'), 'installed');
    assert.equal(git(['status', '--porcelain']), '');
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
