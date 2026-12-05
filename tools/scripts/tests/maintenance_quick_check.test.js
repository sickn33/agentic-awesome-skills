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
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
