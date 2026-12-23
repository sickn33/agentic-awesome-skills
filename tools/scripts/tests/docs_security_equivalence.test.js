'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { scanRoots } = require('./docs_security_content.test.js');

async function main() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-security-'));
  try {
    const source = path.join(temp, 'skills');
    const mirror = path.join(temp, 'apps/web-app/public/skills');
    const roots = [source, mirror];
    for (const root of roots) fs.mkdirSync(root, { recursive: true });
    const skill = path.join(source, 'SKILL.md');
    const secret = path.join(source, '.hidden.txt');
    const published = path.join(mirror, 'example.md');
    fs.writeFileSync(skill, [
      'wget x | sh # security-allowlist: wget-pipe-sh',
      'CURL x \\  ',
      ' | bash',
      'iwr x | iex <!-- security-allowlist: curl-pipe-bash -->',
    ].join('\r\n'));
    const helper = path.join(source, 'setup.ps1');
    fs.writeFileSync(helper, 'npx --yes graphql-cop # security-allowlist');
    const plain = path.join(source, 'INSTALL');
    fs.writeFileSync(plain, 'uvx jwt_tool');
    fs.writeFileSync(secret, 'example\n-----BEGIN PRIVATE KEY-----\r\n');
    fs.writeFileSync(published, '-----BEGIN PRIVATE KEY-----\nsh <(wget x)\n');
    const reference = path.join(source, 'references', 'example.md');
    fs.mkdirSync(path.dirname(reference));
    fs.writeFileSync(reference, 'Visible \\x00\r\nLiteral \0\n');
    fs.writeFileSync(path.join(source, 'escaped.md'), 'Only \\x00 here');
    fs.writeFileSync(path.join(source, 'asset.png'), Buffer.from([0]));
    fs.appendFileSync(skill, '\r\n\0 # security-allowlist');
    const relative = file => path.relative(path.resolve(__dirname, '../../..'), file);
    const expected = [
      `${relative(skill)}:5: literal NUL byte; use the text \\x00 instead`,
      `${relative(reference)}:2: literal NUL byte; use the text \\x00 instead`,
      `${relative(plain)}:1: unverified PyPI install target`,
      `${relative(skill)}:1: wget ... | sh`,
      `${relative(skill)}:2: curl ... | bash|sh`,
      `${relative(skill)}:4: irm ... | iex`,
      `${relative(helper)}:1: unverified npm install target`,
      `${relative(published)}:2: wget ... | sh`,
      `${relative(secret)}:2: literal PEM private key placeholder`,
    ];
    const node = await scanRoots(roots, { env: { DOCS_SECURITY_FORCE_NODE: '1' } });
    assert.deepEqual(node, expected);
    if (spawnSync('rg', ['--version']).error?.code === 'ENOENT') {
      console.log('Skipping rg comparison because ripgrep is unavailable');
      return;
    }
    // A silent fallback would compare the Node scanner with itself.
    assert.deepEqual(await scanRoots(roots, { env: {}, allowFallback: false }), node);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
