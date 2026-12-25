"""Repository guides, not the independently authored skill corpus or generated mirrors."""
import collections
import json
from pathlib import Path
import re
import shlex
import unittest
import unicodedata

import yaml
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[3]
MAINTAINER_SKILL = ROOT / 'skills/antigravity-maintainer-batch-release/SKILL.md'
# Immutable release history and a relocated backup retain links to their old tree.
HISTORICAL_LINKS = {'CHANGELOG.md', 'docs/maintainers/backups/README-2026-06-02.md'}
SCRIPT_EXCEPTIONS = {
    'CHANGELOG.md': {'verify:seo'},
    'docs/maintainers/full-repo-audit-2026-05-23.md': {'verify:seo', 'lint'},
    'walkthrough.md': {'typecheck'},
    'docs/contributors/skill-anatomy.md': {'migrate', 'seed'},
    'docs_zh-CN/contributors/skill-anatomy.md': {'migrate', 'seed'},
    'docs/vietnamese/SKILL_ANATOMY.vi.md': {'migrate', 'seed'},
}


def documents():
    files = list(ROOT.glob('*.md'))
    for directory in ('docs', 'docs_zh-CN', '.github', 'skill_categorization', 'tools'):
        files.extend((ROOT / directory).rglob('*.md'))
    files.extend([ROOT / 'apps/web-app/README.md', ROOT / 'supabase/README.md', ROOT / 'tools/README.md', MAINTAINER_SKILL])
    return sorted(set(p for p in files if p.is_file()))


def prose(text):
    return re.sub(r'^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$', '', text, flags=re.M)


def anchors(text):
    text = prose(text)
    result = set(re.findall(r'<(?:a|h\d)\s[^>]*(?:id|name)=["\']([^"\']+)', text))
    seen = collections.Counter()
    for heading in re.findall(r'^#{1,6}\s+(.+)', text, re.M):
        heading = re.sub(r'\[([^]]+)\]\([^)]*\)', r'\1', heading)
        heading = re.sub('<[^>]+>', '', heading).strip().lower()
        slug = ''.join(c for c in heading if c in '-_ ' or unicodedata.category(c)[0] in 'LN').replace(' ', '-')
        count = seen[slug]
        seen[slug] += 1
        result.add(slug + (f'-{count}' if count else ''))
    return result


def broken_links(path):
    failures = []
    for match in re.finditer(r'\]\(([^\s)]+)(?:\s+"[^"]*")?\)', prose(path.read_text())):
        target = match[1].strip('<>')
        parsed = urlsplit(target)
        if parsed.scheme or target.startswith('/'):
            continue
        dest = path.parent / unquote(parsed.path) if parsed.path else path
        if not dest.exists():
            failures.append(target)
        elif parsed.fragment and dest.is_file() and dest.suffix == '.md':
            if unquote(parsed.fragment) not in anchors(dest.read_text()):
                failures.append(target)
    return failures


def missing_npm_scripts(text, scripts):
    commands = set(re.findall(r'\bnpm[ \t]+run[ \t]+(?:--silent[ \t]+)?([\w:-]+)', text))
    return sorted(commands - scripts)


class DocumentationConsistency(unittest.TestCase):
    def test_installer_examples_select_skills_and_never_write_from_an_unpinned_tag(self):
        examples = re.compile(r'node "\$AAS_SOURCE/tools/bin/install\.js" --tag [^`\n|]+')
        for folder in ('docs/users', 'docs/vietnamese', 'docs_zh-CN'):
            seen = 0
            for guide in (ROOT / folder).rglob('*.md'):
                for example in examples.findall(guide.read_text(encoding='utf-8')):
                    args = shlex.split(example)
                    if '--help' in args:
                        continue
                    seen += 1
                    with self.subTest(file=guide.relative_to(ROOT), example=example):
                        self.assertTrue({'--skills', '--category', '--risk', '--tags', '--all'}.intersection(args))
                        if '--dry-run' not in args:
                            self.assertIn('--commit', args)
                            self.assertTrue(args[args.index('--commit') + 1])
            self.assertGreater(seen, 0, folder)
        for folder in ('docs/users', 'docs_zh-CN/users'):
            guide = (ROOT / folder / 'kiro-integration.md').read_text(encoding='utf-8')
            self.assertNotIn('rm -rf ~/.kiro/skills', guide)
            for name in ('agent-overload-recovery.md', 'faq.md', 'usage.md'):
                content = (ROOT / folder / name).read_text(encoding='utf-8')
                for line in content.splitlines():
                    if './scripts/activate-skills.sh ' in line and '--clear' in line:
                        self.assertIn('--dry-run', shlex.split(line), (folder, name, line))

    def test_onboarding_pins_match_the_github_release(self):
        github = json.loads((ROOT / "package.json").read_text())["version"]
        content = (ROOT / "docs/users/getting-started.md").read_text()
        pins = re.findall(r"(?:SKILL\.md@v|--pin v|--branch v|--tag v)([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?)", content)
        self.assertEqual(set(pins), {github})
        for prefix in ("SKILL.md@v", "--pin v", "--tag v"):
            self.assertIn(f"{prefix}{github}", content)

    def test_public_core_setup_uses_the_release_checkout(self):
        setup_anchor = '#prepare-the-github-release-checkout'
        local_configure = 'node "$AAS_SOURCE/tools/bin/aas.js" mcp configure'
        npm_distribution = re.compile(
            r'''(?:\bnpx\s+(?:--\S+\s+)*|--package(?:=|\s+)|npmjs\.com/package/)["']?aas_core\b''',
            re.I,
        )
        setup_guides = {'aas-core', 'codex-cli-skills', 'claude-code-skills'}
        for guide in ('getting-started', 'faq', 'usage', *sorted(setup_guides)):
            with self.subTest(guide=guide):
                content = (ROOT / f'docs/users/{guide}.md').read_text()
                self.assertNotRegex(content, npm_distribution)
                self.assertIn(setup_anchor, content)
                if guide in setup_guides:
                    self.assertIn(local_configure, content)

    def test_link_parser_rejects_missing_files_and_anchors(self):
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'guide.md'
            path.write_text('# Hello\n[good](#hello) [bad](missing.md) [bad anchor](#absent)\n```md\n[example](not-a-repo-file.md)\n```\n')
            self.assertEqual(broken_links(path), ['missing.md', '#absent'])
        self.assertEqual(anchors('# Hello\n# Hello\n# 安装\n<a id="stable"></a>'), {'hello', 'hello-1', '安装', 'stable'})

    def test_active_repository_links(self):
        failures = []
        for path in documents():
            relative = path.relative_to(ROOT).as_posix()
            if relative in HISTORICAL_LINKS:
                continue
            failures.extend(f'{relative}: {target}' for target in broken_links(path))
        self.assertEqual(failures, [])

    def test_documented_npm_commands_exist(self):
        root_scripts = set(json.loads((ROOT / 'package.json').read_text())['scripts'])
        failures = []
        for path in documents():
            relative = path.relative_to(ROOT).as_posix()
            if '/backups/' in relative:
                continue
            scripts = root_scripts
            if relative == 'apps/web-app/README.md':
                scripts = scripts | set(json.loads((ROOT / 'apps/web-app/package.json').read_text())['scripts'])
            allowed = scripts | SCRIPT_EXCEPTIONS.get(relative, set())
            missing = missing_npm_scripts(path.read_text(), allowed)
            failures.extend(f'{relative}: {command}' for command in missing)
        self.assertEqual(failures, [])

    def test_command_lint_rejects_nonexistent_script_in_code_block(self):
        guide = 'Run `npm run validate`.\n\n```sh\nnpm run missing-script:check -- --flag\n```\n'
        self.assertEqual(missing_npm_scripts(guide, {'validate'}), ['missing-script:check'])

    def test_silent_template_command_still_checks_the_actual_script(self):
        guide = "npm run --silent maintenance:categories -- --template > decisions.json"
        self.assertEqual(missing_npm_scripts(guide, {'maintenance:categories'}), [])
        self.assertEqual(missing_npm_scripts(guide, set()), ['maintenance:categories'])

    def test_maintainer_ci_sequence_matches_workflows(self):
        skill = (ROOT / 'skills/antigravity-maintainer-batch-release/references/maintenance-contract.md').read_text() + (ROOT / 'skills/antigravity-maintainer-batch-release/references/skillspector.md').read_text()
        ci = yaml.load((ROOT / '.github/workflows/ci.yml').read_text(), Loader=yaml.BaseLoader)
        advisory = yaml.load((ROOT / '.github/workflows/skillspector-advisory.yml').read_text(), Loader=yaml.BaseLoader)
        expected = {
            'source-prerequisites': ['pr-policy'],
            'source-worker': ['source-prerequisites'],
            'source-test': ['source-prerequisites'],
            'source-web': ['source-prerequisites'],
            'source-validation': ['pr-policy', 'source-prerequisites', 'source-worker', 'source-test', 'source-web'],
            'pr-evidence': ['pr-policy'],
            'artifact-preview': ['pr-policy', 'source-validation'],
        }
        for job, needs in expected.items():
            actual = ci['jobs'][job]['needs']
            self.assertEqual(actual if isinstance(actual, list) else [actual], needs, job)
        self.assertIn('`pr-evidence` and `source-prerequisites` start after `pr-policy`', skill)
        self.assertIn('It does not wait for `pr-evidence`', skill)
        self.assertEqual(list(advisory['on']), ['pull_request'])
        self.assertEqual(advisory['on']['pull_request']['branches'], ['main'])
        scan = advisory['jobs']['skillspector-advisory']
        self.assertEqual(scan['needs'], 'evidence-ready')
        self.assertEqual(scan['continue-on-error'], 'true')
        self.assertIn('green overall result alone is not a scanner pass', skill)
        self.assertIn('a nonzero exit may report findings', skill)
        self.assertIn('empty list with `errors`', skill)
        # Every documented state must be a real wrapper state, so renaming one
        # cannot silently leave the operational guide stale.
        wrapper = (ROOT / 'tools/scripts/skillspector_advisory.py').read_text()
        section = skill.split('Interpret manifest states', 1)[1].split('Review findings', 1)[0]
        states = re.findall(r'^\| `([^`]+)` \|', section, re.M)
        self.assertEqual(len(states), 6)
        for state in states:
            self.assertRegex(wrapper, r'[\"\']' + re.escape(state) + r'[\"\']')
        self.assertEqual(broken_links(MAINTAINER_SKILL), [])

    def test_operational_contracts(self):
        agents = (ROOT / 'AGENTS.md').read_text()
        self.assertNotIn('the latter means Tessl did not run', agents)
        for relative in ('docs/maintainers/ci-drift-fix.md', 'docs_zh-CN/maintainers/ci-drift-fix.md'):
            text = (ROOT / relative).read_text()
            self.assertIn('automation/canonical-repo-state', text)
            self.assertNotIn('git add $(node tools/scripts/generated_files.js', text)
        for relative in ('docs/maintainers/merging-prs.md', 'docs_zh-CN/maintainers/merging-prs.md'):
            self.assertIn('npm run merge:batch', (ROOT / relative).read_text())
        maintenance = (ROOT / '.github/MAINTENANCE.md').read_text()
        self.assertIn('tools/config/validation-budget.json', maintenance)
        self.assertNotIn('legacy `135`', maintenance)


if __name__ == '__main__':
    unittest.main()
