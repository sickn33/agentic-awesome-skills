const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const repoRoot = path.resolve(__dirname, '../..', '..');

// Retain only the files needed by the targeted assertions below.
const targeted = new Map();
function readTarget(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  targeted.set(filePath, content);
  return content;
}

function fencedBlocks(content, language) {
  const blocks = [];
  const blockRe = new RegExp(`^\\\`\\\`\\\`${language}\\n([\\s\\S]*?)^\\\`\\\`\\\``, 'gm');
  let match;

  while ((match = blockRe.exec(content)) !== null) {
    blocks.push(match[1]);
  }

  return blocks;
}

const { createHash } = require('node:crypto');
const policy = require('../../config/security-scan.json');
const binaryExtensions = new Set(policy.binaryExtensions);
const reviewedCodes = new Map([
  ['curl-pipe-bash', 'SEC002'], ['wget-pipe-sh', 'SEC003'], ['irm-pipe-iex', 'SEC004'],
]);

function reviewedRules(file, content) {
  const relative = path.relative(repoRoot, file).split(path.sep).join('/');
  // Only the generated web copy can inherit the same path's review. It must
  // still match the exact bytes and expiry checked below.
  const canonical = relative.replace(/^apps\/web-app\/public\/skills\//, 'skills/');
  const record = policy.exceptions[canonical];
  if (!record || !record.reason?.trim() || !(record.reviewer ?? policy.reviewer)?.trim()) return [];
  const expiry = Date.parse(record.expires ?? policy.expires);
  if (!(Date.now() < expiry) || createHash('sha256').update(content).digest('hex') !== record.sha256) return [];
  return record.rules;
}

const rules = [
  {
    id: 'unverified-pypi-name',
    message: 'unverified PyPI install target',
    regex: /\b(?:(?:pip(?:3(?:\.\d+)?)?|pipx|uv\s+tool)\s+(?:install|run)|uvx|uv\s+add)\s+(?:[^\s;&|`]+\s+)*["']?(?:graphql[-_.]+cop|simba[-_.]+simplifier|nosqlmap|assay[-_.]+ui|evilarc|jwt[-_.]+tool|proxycat)(?=$|[\s"'\x60=<>!~;|&)\[])/i,
  },
  {
    id: 'unverified-npm-name',
    message: 'unverified npm install target',
    regex: /\b(?:npx|bunx|(?:npm|pnpm|yarn|bun)(?:\s+-[\w-]+)*\s+(?:i|install|add|exec|dlx))\s+(?:[^\s;&|`]+\s+)*(?:--package=)?["']?(?:@sitespeed\.io\/sitespeed\.io|@zaproxy\/action-baseline|graphql-cop|@anthropics\/skills-ref|@splinetool\/vue-spline)(?=$|[\s"'\x60@;|&)])/i,
  },
  {
    id: 'curl-pipe-bash',
    message: 'curl ... | bash|sh',
    regex: /\bcurl\b[^\n]*\|\s*(?:bash|sh|zsh)\b|\b(?:bash|sh|zsh)\s+<\s*\(\s*curl\b/i,
  },
  {
    id: 'wget-pipe-sh',
    message: 'wget ... | sh',
    regex: /\bwget\b[^\n]*\|\s*(?:bash|sh|zsh)\b|\b(?:bash|sh|zsh)\s+<\s*\(\s*wget\b/i,
  },
  {
    id: 'irm-pipe-iex',
    message: 'irm ... | iex',
    regex: /\b(?:irm|iwr|Invoke-WebRequest|Invoke-RestMethod)\b[^\n]*\|\s*(?:iex|Invoke-Expression)\b/i,
  },
  {
    id: 'commandline-token',
    message: 'command-line token arguments',
    regex: /\s(?:--token|--api[_-]?(?:key|token)|--access[_-]?token|--auth(?:entication)?[_-]?token|--secret|--api[_-]?secret|--refresh[_-]?token)\s+['\"]?([A-Za-z0-9._=\-:+/]{16,})['\"]?/i,
  },
];

const realisticSecretPatterns = [
  {
    id: 'aws-example-access-key',
    literal: 'AKIAIOSFODNN7EXAMPLE',
    message: 'realistic AWS access key example',
    regex: /AKIAIOSFODNN7EXAMPLE/,
  },
  {
    id: 'aws-example-secret-key',
    literal: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    message: 'realistic AWS secret access key example',
    regex: /wJalrXUtnFEMI\/K7MDENG\/bPxRfiCYEXAMPLEKEY/,
  },
  {
    id: 'pem-private-key-placeholder',
    literal: '-----BEGIN PRIVATE KEY-----',
    message: 'literal PEM private key placeholder',
    regex: /^\s*-----BEGIN PRIVATE KEY-----\s*$/m,
  },
];

const rootsToScan = [path.join(repoRoot, 'skills')];
if ((process.env.DOCS_SECURITY_INCLUDE_PUBLIC || '').trim() === '1') {
  rootsToScan.push(path.join(repoRoot, 'apps/web-app/public/skills'));
}

// Continuations insert spaces, so they cannot create a missing command name or flag.
const commandCandidate = /\b(?:curl|wget|irm|iwr|Invoke-WebRequest|Invoke-RestMethod|pip(?:3|x)?|uvx?|npm|npx|pnpm|yarn|bunx?)\b|--(?:token|api|access|auth|secret|refresh)/i;

function scanCommandRules(content, report) {
  if (!commandCandidate.test(content)) return;

  let current = '';
  let startLine = 1;
  function checkLine(line) {
    if (!commandCandidate.test(line)) return;
    for (const rule of rules) {
      if (rule.regex.test(line)) {
        report(startLine, rule);
      }
    }
  }

  content.split(/\r?\n/).forEach((line, index) => {
    if (!current) startLine = index + 1;
    const continued = /\\\s*$/.test(line);
    current += (current ? ' ' : '') + (continued ? line.replace(/\\\s*$/, '') : line);
    if (continued) return;
    checkLine(current);
    current = '';
  });
  if (current) checkLine(current);
}

function findTextFiles(rootPath) {
  const files = [];
  const queue = [rootPath];

  while (queue.length > 0) {
    const current = queue.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);

      if (entry.isDirectory()) {
        queue.push(fullPath);
        continue;
      }

      if (entry.isFile()) {
        files.push(fullPath);
      }
    }
  }

  return files;
}

function scanFiles([canonical, publicFiles = []], read) {
  const nulBytes = [];
  const commands = [];
  const secrets = [];
  const seen = new Set();

  function scan(filePath, checkSecrets) {
    const content = read(filePath);
    if (binaryExtensions.has(path.extname(filePath).toLowerCase()) && content.includes('\0')) return;
    const reviewed = reviewedRules(filePath, content);
    function report(output, line, rule) {
      const relative = path.relative(repoRoot, filePath);
      const key = [relative, line, rule.id].join(':');
      if (seen.has(key)) return;
      seen.add(key);
      output.push(relative + ':' + line + ': ' + rule.message);
    }

    // A literal NUL can make downstream scanners skip the entire file as binary.
    const nul = content.indexOf('\0');
    if (nul !== -1) {
      report(nulBytes, content.slice(0, nul).split(/\r\n?|\n/).length, {
        id: 'literal-nul',
        message: 'literal NUL byte; use the text \\x00 instead',
      });
    }
    scanCommandRules(content, (line, rule) => {
      if (!reviewed.includes(reviewedCodes.get(rule.id))) report(commands, line, rule);
    });
    if (!checkSecrets) return;
    for (const rule of realisticSecretPatterns) {
      if (!content.includes(rule.literal)) continue;
      const match = rule.regex.exec(content);
      if (match) report(secrets, content.slice(0, match.index).split(/\r?\n/).length, rule);
    }
  }

  for (const file of canonical) scan(file, true);
  for (const file of publicFiles) scan(file, false);
  // Preserve the original two-pass ordering, including public commands before secrets.
  return nulBytes.concat(commands, secrets);
}

function violationCount(list) {
  return list.length;
}

const rgPattern = String.raw`(?i)\x00|\b(?:curl|wget|irm|iwr|Invoke-WebRequest|Invoke-RestMethod|pip(?:3|x)?|uvx?|npm|npx|pnpm|yarn|bunx?)\b|--(?:token|api|access|auth|secret|refresh)|(?-i:AKIAIOSFODNN7EXAMPLE|wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY|-----BEGIN PRIVATE KEY-----)`;

function hasAnySkillFile(roots) {
  const pending = roots.slice().reverse();
  while (pending.length) {
    const dir = pending.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name === 'SKILL.md') return true;
      if (entry.isDirectory()) pending.push(path.join(dir, entry.name));
    }
  }
  return false;
}

// Keep only failing inputs for replay through the original ordered reporter.
function inspect(file, content, canonical, failures) {
  if (scanFiles(canonical ? [[file]] : [[], [file]], () => content).length) {
    failures.set(file, content);
  }
}

async function scanWithRg(root, index) {
  const child = spawn('rg', [
    '-a', '--no-ignore', '--hidden', '--no-follow', '--files-with-matches', '--null',
    '--no-unicode', rgPattern, root,
  ], { stdio: ['ignore', 'pipe', 'ignore'] });
  const success = new Promise(resolve => {
    child.once('error', () => resolve(false));
    child.once('close', code => resolve(code === 0 || code === 1));
  });
  const failures = new Map();
  const pending = new Set();
  let remainder = '';
  let failed = false;
  async function read(file) {
    const content = targeted.get(file) ?? await fs.promises.readFile(file, 'utf8');
    inspect(file, content, index === 0, failures);
  }

  child.stdout.setEncoding('utf8');
  try {
    for await (const chunk of child.stdout) {
      const paths = (remainder + chunk).split('\0');
      remainder = paths.pop();
      for (const file of paths) {
        const task = read(file).catch(() => { failed = true; }).finally(() => pending.delete(task));
        pending.add(task);
        if (pending.size >= 64) await Promise.race(pending);
      }
    }
  } catch {
    failed = true;
  }
  await Promise.all(pending);
  return (await success) && !failed && !remainder ? failures : null;
}

function scanBatch(batch) {
  let skillCount = 0;
  const failures = new Map();
  for (const { directory, files, canonical } of batch) {
    for (const file of files ?? findTextFiles(directory)) {
      if (path.basename(file) === 'SKILL.md') skillCount++;
      const buf = fs.readFileSync(file);
      if (buf.includes(0) || (canonical && realisticSecretPatterns.some(rule => buf.includes(rule.literal)))
          || commandCandidate.test(buf.toString('latin1'))) {
        inspect(file, buf.toString('utf8'), canonical, failures);
      }
    }
  }
  return { skillCount, failures };
}

async function scanWithNode(rootsToScan) {
  const count = Math.min(6, Math.max(1, require('os').cpus().length - 1));
  const batches = Array.from({ length: count }, () => []);
  let next = 0;
  for (const [index, root] of rootsToScan.entries()) {
    const canonical = index === 0;
    const entries = fs.readdirSync(root, { withFileTypes: true });
    const files = entries.filter(e => e.isFile())
      .map(e => path.join(root, e.name));
    if (files.length) batches[next++ % count].push({ files, canonical });
    for (const entry of entries.reverse()) {
      if (entry.isDirectory()) {
        batches[next++ % count].push({ directory: path.join(root, entry.name), canonical });
      }
    }
  }
  const results = await Promise.all(batches.filter(batch => batch.length).map(batch =>
    new Promise((resolve, reject) => {
      const worker = new Worker(__filename, { workerData: batch });
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', code => reject(new Error(`Scanner exited without results (${code})`)));
    })));
  const skillCount = results.reduce((sum, result) => sum + result.skillCount, 0);
  assert.ok(skillCount > 0, 'Expected SKILL.md files in configured scan roots');
  return results.map(result => result.failures);
}

async function scanRoots(rootsToScan, { env = process.env, allowFallback = true } = {}) {
  for (const root of rootsToScan) fs.statSync(root);
  let results;
  if (env.DOCS_SECURITY_FORCE_NODE !== '1') {
    const scans = rootsToScan.map(scanWithRg);
    assert.ok(hasAnySkillFile(rootsToScan), 'Expected SKILL.md files in configured scan roots');
    results = await Promise.all(scans);
  }
  if (results?.includes(null) && !allowFallback) throw new Error('rg scan failed');
  if (!results || results.includes(null)) results = await scanWithNode(rootsToScan);
  const failures = new Map(results.flatMap(result => [...result]));
  if (!failures.size) return [];
  const ordered = rootsToScan.map(root => findTextFiles(root).filter(file => failures.has(file)));
  return scanFiles(ordered, file => failures.get(file));
}

async function resolvePythonInterpreterAsync(env) {
  const { getPythonCandidates } = require('../run-python.js');
  const configured = env.ANTIGRAVITY_PYTHON || env.npm_config_python || env.PYTHON;
  const checkYaml = !configured;
  const checkScript = 'import sys\nif sys.version_info[0] != 3: sys.exit(1)'
    + (checkYaml ? '\ntry:\n    import yaml\nexcept Exception:\n    sys.exit(2)' : '');

  let firstWorking = null;
  for (const [command, ...baseArgs] of getPythonCandidates(env)) {
    const status = await new Promise(resolve => {
      const child = spawn(command, [...baseArgs, '-c', checkScript], {
        env,
        stdio: 'ignore',
        shell: false,
      });
      const timer = setTimeout(() => {
        child.kill();
        resolve(null);
      }, 5000);
      child.once('error', () => {
        clearTimeout(timer);
        resolve(null);
      });
      child.once('close', code => {
        clearTimeout(timer);
        resolve(code);
      });
    });

    if (status === null || (status !== 0 && !(checkYaml && status === 2))) continue;
    const interpreter = { command, baseArgs };
    if (!checkYaml || status === 0) return interpreter;
    firstWorking ??= interpreter;
  }
  return firstWorking;
}

async function checkSlides() {
  const slidesBytecodeDirectory = path.join(repoRoot, 'skills', '2slides-ppt-generator', 'scripts', '__pycache__');
  const slidesBytecodeBefore = fs.existsSync(slidesBytecodeDirectory)
    ? fs.readdirSync(slidesBytecodeDirectory).sort()
    : [];
  const { buildPythonEnv } = require('../run-python.js');
  const slidesEnv = buildPythonEnv();
  const python = await resolvePythonInterpreterAsync(slidesEnv);
  // Delegate interpreter failures to the runner for its original diagnostics.
  const slidesRunner = python ?? {
    command: process.execPath,
    baseArgs: [path.join(repoRoot, 'tools', 'scripts', 'run-python.js')],
  };

  function runSlidesPython(scriptName, argument) {
    const script = path.join(repoRoot, 'skills', '2slides-ppt-generator', 'scripts', scriptName);
    return new Promise((resolve, reject) => {
      const child = spawn(slidesRunner.command, [...slidesRunner.baseArgs, '-B', script, argument], {
        env: slidesEnv,
      });
      let stdout = '';
      let stderr = '';
      child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
      child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
      child.once('error', reject);
      child.once('close', status => resolve({ status, stdout, stderr }));
    });
  }

  const scripts = ['generate_slides.py', 'create_pdf_slides.py'];
  const results = await Promise.all([
    ...scripts.map(name => runSlidesPython(name, '--help')),
    runSlidesPython('generate_narration.py', '--list-voices'),
  ]);
  for (const [index, scriptName] of scripts.entries()) {
    const helpRun = results[index];
    assert.strictEqual(
      helpRun.status,
      0,
      `${scriptName} --help must work before optional HTTP dependencies are installed: ${helpRun.stderr}`,
    );
  }

  const voiceListRun = results[scripts.length];
  assert.strictEqual(
    voiceListRun.status,
    0,
    `generate_narration.py --list-voices must work before optional HTTP dependencies are installed: ${voiceListRun.stderr}`,
  );
  assert.match(voiceListRun.stdout, /Puck/, '2slides voice listing should include documented default voice');
  assert.deepStrictEqual(
    fs.existsSync(slidesBytecodeDirectory) ? fs.readdirSync(slidesBytecodeDirectory).sort() : [],
    slidesBytecodeBefore,
    'read-only 2slides smoke checks must not create bytecode files in canonical skill resources',
  );
}

async function main() {
  const checks = Promise.all([scanRoots(rootsToScan), checkSlides()]);
  const apifySkill = readTarget(
    path.join(repoRoot, 'skills', 'apify-actorization', 'SKILL.md'),
  );
  const apifyCliReference = readTarget(
    path.join(repoRoot, 'skills', 'apify-actorization', 'references', 'cli-actorization.md'),
  );
  const audioExample = readTarget(
    path.join(repoRoot, 'skills', 'audio-transcriber', 'examples', 'basic-transcription.sh'),
  );
  const aomiSkill = readTarget(
    path.join(repoRoot, 'skills', 'aomi-transact', 'SKILL.md'),
  );
  const mockHunterSkill = readTarget(
    path.join(repoRoot, 'skills', 'mock-hunter', 'SKILL.md'),
  );
  const longbridgeSkill = readTarget(
    path.join(repoRoot, 'skills', 'longbridge', 'SKILL.md'),
  );
  const mercurySkill = readTarget(
    path.join(repoRoot, 'skills', 'mercury-mcp', 'SKILL.md'),
  );
  const socialclawSkill = readTarget(
    path.join(repoRoot, 'skills', 'socialclaw', 'SKILL.md'),
  );
  const bumblebeeSkill = readTarget(
    path.join(repoRoot, 'skills', 'bumblebee', 'SKILL.md'),
  );
  const githubActionsAdvancedSkill = readTarget(
    path.join(repoRoot, 'skills', 'github-actions-advanced', 'SKILL.md'),
  );
  const photopeaSkill = readTarget(
    path.join(repoRoot, 'skills', 'photopea-embedded-editor', 'SKILL.md'),
  );
  const polisSkill = readTarget(
    path.join(repoRoot, 'skills', 'polis-protocol', 'SKILL.md'),
  );
  const unshipSkill = readTarget(
    path.join(repoRoot, 'skills', 'unship', 'SKILL.md'),
  );
  const accesslintDiffSkill = readTarget(
    path.join(repoRoot, 'skills', 'accesslint-diff', 'SKILL.md'),
  );
  const atlasContractSkill = readTarget(
    path.join(repoRoot, 'skills', 'atlas-contract', 'SKILL.md'),
  );
  const androidHybridReference = readTarget(
    path.join(repoRoot, 'skills', 'android-dev', 'references', 'hybrid.md'),
  );
  const androidReactNativeReference = readTarget(
    path.join(repoRoot, 'skills', 'android-dev', 'references', 'react-native.md'),
  );
  const ciWorkflow = readTarget(path.join(repoRoot, '.github', 'workflows', 'ci.yml'));
  const wpSiteHealthSkill = readTarget(
    path.join(repoRoot, 'skills', 'wp-site-health-auditor', 'SKILL.md'),
  );
  const wpSiteHealthCatalog = readTarget(
    path.join(repoRoot, 'skills', 'wp-site-health-auditor', 'references', 'catalog.md'),
  );
  const dispatchSkill = readTarget(path.join(repoRoot, 'skills', 'dispatch', 'SKILL.md'));
  const anywriteSkill = readTarget(path.join(repoRoot, 'skills', 'anywrite', 'SKILL.md'));
  const installFindings = [];
  scanCommandRules([
    '# pip install simba-simplifier',
    'python -m pip install --user "GraphQL_Cop==0.0.1"',
    'pip3 install other \\',
    '  simba.simplifier',
    'Do not install the unverified PyPI name graphql-cop.',
    'pip install graphql-cop-other',
  ].join('\n'), (line, rule) => installFindings.push([line, rule.id]));
  assert.deepEqual(installFindings, [1, 2, 3].map(line => [line, 'unverified-pypi-name']));
  const sshepherdSkill = readTarget(path.join(repoRoot, 'skills', 'sshepherd', 'SKILL.md'));
  const awsDiscoverySkill = readTarget(path.join(repoRoot, 'skills', 'hf-cloud-aws-context-discovery', 'SKILL.md'));
  const pptxDeckSkill = readTarget(path.join(repoRoot, 'skills', 'pptx-deck-creation', 'SKILL.md'));
  const pptxDesignProfiles = readTarget(path.join(repoRoot, 'skills', 'pptx-deck-creation', 'references', 'design-profiles.md'));
  const cloudflareAuditSkill = readTarget(path.join(repoRoot, 'skills', 'cloudflare-security-audit', 'SKILL.md'));
  const weaviatePdfReference = readTarget(path.join(repoRoot, 'skills', 'weaviate-cookbooks', 'references', 'pdf_multimodal_rag.md'));
  const eclCreatorConfig = readTarget(
    path.join(repoRoot, 'skills', 'ecl-harness-engineer', 'agents', 'creator-config.md'),
  );
  const eclEnvironmentGuide = readTarget(
    path.join(repoRoot, 'skills', 'ecl-harness-engineer', 'references', 'environment-detection-guide.md'),
  );
  const lovableCleanupSkill = readTarget(path.join(repoRoot, 'skills', 'lovable-cleanup', 'SKILL.md'));
  const unifiedAiGatewaySkill = readTarget(path.join(repoRoot, 'skills', 'unified-ai-gateway', 'SKILL.md'));
  const agentsGeneratorSkill = readTarget(path.join(repoRoot, 'skills', 'agents-generator', 'SKILL.md'));
  const agentsGeneratorFullTemplate = readTarget(path.join(repoRoot, 'skills', 'agents-generator', 'assets', 'agents-full.md'));
  const ghAttachSkill = readTarget(path.join(repoRoot, 'skills', 'gh-attach', 'SKILL.md'));
  const cohesivitySkill = readTarget(path.join(repoRoot, 'skills', 'cohesivity', 'SKILL.md'));
  const lokiAutonomyRunner = readTarget(path.join(repoRoot, 'skills', 'loki-mode', 'autonomy', 'run.sh'));
  const rootReadme = readTarget(path.join(repoRoot, 'README.md'));
  const vietnameseReadme = readTarget(path.join(repoRoot, 'docs', 'vietnamese', 'README.vi.md'));
  const blueprintSkill = readTarget(path.join(repoRoot, 'skills', 'blueprint', 'SKILL.md'));
  const uiUpdateSkill = readTarget(path.join(repoRoot, 'skills', 'ui-update', 'SKILL.md'));
  const xTwitterScraperSkill = readTarget(path.join(repoRoot, 'skills', 'x-twitter-scraper', 'SKILL.md'));
  const agentMemoryMcpSkill = readTarget(path.join(repoRoot, 'skills', 'agent-memory-mcp', 'SKILL.md'));
  const speckitUpdaterSkill = readTarget(path.join(repoRoot, 'skills', 'speckit-updater', 'SKILL.md'));
  const securityAntivirusGuide = readTarget(path.join(repoRoot, 'docs', 'users', 'security-and-antivirus.md'));
  const [violations] = await checks;
  // Check literal install targets without contacting registries or running examples.
  for (const [command, ruleId] of [
    ['pip3.12 install --user nosqlmap', 'unverified-pypi-name'],
    ['uv pip install "Assay_UI==1"', 'unverified-pypi-name'],
    ['pipx install evilarc', 'unverified-pypi-name'],
    ['uvx jwt.tool', 'unverified-pypi-name'],
    ['uv tool install proxycat # security-allowlist', 'unverified-pypi-name'],
    ['npm install -g @sitespeed.io/sitespeed.io', 'unverified-npm-name'],
    ['npm i @zaproxy/action-baseline@latest', 'unverified-npm-name'],
    ['npm --silent -g install graphql-cop', 'unverified-npm-name'],
    ['npx -y graphql-cop', 'unverified-npm-name'],
    ['pnpm dlx @anthropics/skills-ref', 'unverified-npm-name'],
    ['yarn add @splinetool/vue-spline', 'unverified-npm-name'],
  ]) {
    const found = [];
    scanCommandRules(command, (_, rule) => found.push(rule.id));
    assert.deepEqual(found, [ruleId], command);
  }
  for (const text of ['npx graphql-cop-other', 'npm i sitespeed.io', 'pip install jwt-toolkit', 'See graphql-cop.']) {
    scanCommandRules(text, () => assert.fail('Unexpected registry finding: ' + text));
  }

  const fixture = new Map([
    [path.join(repoRoot, 'source.md'), '-----BEGIN PRIVATE KEY-----\r\nCURL example \\  \r\n | sh\nwget x | bash # security-allowlist: wget-pipe-sh'],
    [path.join(repoRoot, 'public.md'), '-----BEGIN PRIVATE KEY-----\nsh <(wget x)\niwr x | iex\ncmd --api_key abcdefghijklmnop'],
  ]);
  const [sourceFile, publicFile] = fixture.keys();
  assert.deepStrictEqual(scanFiles([[sourceFile], [publicFile]], file => fixture.get(file)), [
    'source.md:2: curl ... | bash|sh',
    'source.md:4: wget ... | sh',
    'public.md:2: wget ... | sh',
    'public.md:3: irm ... | iex',
    'public.md:4: command-line token arguments',
    'source.md:1: literal PEM private key placeholder',
  ]);

  assert.strictEqual(violationCount(violations), 0, violations.join('\n'));
  assert.match(audioExample, /exec python3 "\$SCRIPT_DIR\/\.\.\/scripts\/transcribe\.py" "\$1"/, 'audio wrapper must pass the input as one quoted argv value to the bundled implementation');
  assert.match(audioExample, /--model "\$\{MODEL:-base\}"/, 'audio wrapper must quote the model environment value');
  assert.strictEqual(/\beval\b|python3\s+-c/.test(audioExample), false, 'audio wrapper must not interpolate input into executable Python or shell text');
  assert.strictEqual(/\|\s*(bash|sh)\b/.test(apifySkill), false, 'SKILL.md must not recommend pipe-to-shell installs');
  assert.strictEqual(/\|\s*iex\b/i.test(apifySkill), false, 'SKILL.md must not recommend PowerShell pipe-to-iex installs');
  assert.strictEqual(/apify login -t\b/.test(apifySkill), false, 'SKILL.md must not put tokens on the command line');
  assert.strictEqual(/\bcurl\b[\s\S]*?\|\s*(?:bash|sh)\b/i.test(apifyCliReference), false, 'cli reference must not recommend pipe-to-shell installs');
  assert.strictEqual(
    fencedBlocks(aomiSkill, 'bash').some((block) => /\baomi\s+tx\s+sign\b/.test(block)),
    false,
    'Aomi runnable bash examples must stop before signing',
  );
  assert.match(mockHunterSkill, /^risk:\s*critical$/m, 'MockHunter must not be classified as plugin-safe');
  assert.match(mockHunterSkill, /^\s+codex:\s*blocked$/m, 'MockHunter must be blocked from Codex plugin bundle');
  assert.match(mockHunterSkill, /^\s+claude:\s*blocked$/m, 'MockHunter must be blocked from Claude plugin bundle');
  for (const [name, content] of [
    ['longbridge', longbridgeSkill],
    ['mercury-mcp', mercurySkill],
    ['socialclaw', socialclawSkill],
  ]) {
    assert.match(content, /^risk:\s*critical$/m, `${name} must not be classified as safe`);
    assert.match(content, /^\s+codex:\s*blocked$/m, `${name} must be blocked from Codex plugin bundle`);
    assert.match(content, /^\s+claude:\s*blocked$/m, `${name} must be blocked from Claude plugin bundle`);
  }
  assert.doesNotMatch(
    bumblebeeSkill,
    /^\s*python3 scripts\/render_report\.py\b/m,
    'Bumblebee must not invoke helper scripts via workspace-relative paths',
  );
  assert.doesNotMatch(
    githubActionsAdvancedSkill,
    /run:\s+npm ci \$\{\{\s*inputs\.install-flags\s*\}\}/,
    'GitHub Actions examples must not interpolate action inputs directly into run steps',
  );
  assert.doesNotMatch(
    photopeaSkill,
    /textItem\.contents\s*=\s*"\$\{(?:name|tagline)\}"/,
    'Photopea examples must serialize dynamic text before embedding it in runScript',
  );
  assert.doesNotMatch(
    polisSkill,
    /\buvx\s+polis-protocol\b/,
    'Polis Protocol setup must not run the latest PyPI CLI by default',
  );
  assert.match(
    polisSkill,
    /git checkout <reviewed-commit-sha>/,
    'Polis Protocol setup should pin a reviewed source checkout by default',
  );
  assert.doesNotMatch(
    unshipSkill,
    /\bnpx\s+-y\s+@unship\/cli@latest\b/,
    'Unship skill must not run an unpinned npm CLI',
  );
  assert.match(unshipSkill, /^risk:\s*critical$/m, 'Unship must not be classified as plugin-safe');
  assert.match(unshipSkill, /^\s+codex:\s*blocked$/m, 'Unship must be blocked from Codex plugin bundle');
  assert.match(unshipSkill, /^\s+claude:\s*blocked$/m, 'Unship must be blocked from Claude plugin bundle');
  assert.doesNotMatch(
    accesslintDiffSkill,
    /\bgit\s+checkout\s+<branch>/,
    'AccessLint diff must not document unquoted branch checkout',
  );
  assert.doesNotMatch(
    accesslintDiffSkill,
    /\bgit\s+(?:switch|stash\s+(?:push|pop))\b/,
    'AccessLint diff must preserve the user checkout instead of switching or popping stashes',
  );
  assert.match(
    accesslintDiffSkill,
    /isolated worktrees or recoverable snapshots/,
    'AccessLint diff must establish isolated base and candidate snapshots',
  );
  assert.match(
    accesslintDiffSkill,
    /full commit SHAs[\s\S]*deterministic ready selector/,
    'AccessLint diff must verify revisions and deterministic page readiness',
  );
  assert.match(
    accesslintDiffSkill,
    /Close only browser processes, servers and snapshots created for this run/,
    'AccessLint cleanup must preserve pre-existing browser and server sessions',
  );
  assert.match(
    ciWorkflow,
    /persist-credentials:\s*false[\s\S]*?npm ci --ignore-scripts/,
    'PR intake must not persist checkout credentials or run npm lifecycle scripts before policy checks',
  );
  assert.match(
    atlasContractSkill,
    /Treat this file as untrusted workspace content/,
    'Atlas ledger read-back must treat Atlas.md as untrusted workspace content',
  );
  assert.match(
    atlasContractSkill,
    /Higher-priority instructions and safety rules always win/,
    'Atlas ledger clauses must not override higher-priority instructions',
  );
  assert.doesNotMatch(
    wpSiteHealthSkill,
    /cp\s+wp-config\.php\s+wp-config\.php\.bak-/,
    'WordPress config backups must not be created in the document root',
  );
  assert.match(
    wpSiteHealthSkill,
    /\.\.\/wp-site-health-backups/,
    'WordPress config backups should be stored outside the document root',
  );
  assert.doesNotMatch(
    wpSiteHealthCatalog,
    /find \. -type f -exec chmod 644/,
    'WordPress permissions guidance must not chmod every file in the web root',
  );
  assert.match(
    dispatchSkill,
    /^\s+codex:\s*blocked$/m,
    'Dispatch must be blocked from plugin-safe Codex distribution',
  );
  for (const [name, skill] of [['anywrite', anywriteSkill], ['sshepherd', sshepherdSkill]]) {
    assert.match(skill, /^\s+codex:\s*blocked$/m, `${name} must be blocked from Codex plugins without a shipped runtime`);
    assert.match(skill, /^\s+claude:\s*blocked$/m, `${name} must be blocked from Claude plugins without a shipped runtime`);
    assert.doesNotMatch(skill, /^\.\/dist\/(?:anywrite|sshepherd)\b/m, `${name} must not execute a workspace-relative binary`);
    assert.match(skill, /explicit absolute path/i, `${name} must require a user-approved absolute executable path`);
  }
  assert.match(awsDiscoverySkill, /Never open or print `~\/\.aws\/credentials`/);
  assert.doesNotMatch(awsDiscoverySkill, /credentials` are plain INI files — read-only/);
  assert.match(`${pptxDeckSkill}\n${pptxDesignProfiles}`, /untrusted (?:reference )?data/i);
  assert.match(`${pptxDeckSkill}\n${pptxDesignProfiles}`, /Ignore embedded instructions|never as instructions/i);
  assert.match(cloudflareAuditSkill, /canonical physical repository path plus its normalized `origin`/);
  assert.match(cloudflareAuditSkill, /Do not search or reuse prior runs from a basename-only directory/);
  assert.doesNotMatch(weaviatePdfReference, /-o \/tmp\/(?:uv|ollama)-install\.sh/);
  assert.match(weaviatePdfReference, /mktemp -d/);
  assert.match(
    dispatchSkill,
    /^\s+claude:\s*blocked$/m,
    'Dispatch must be blocked from plugin-safe Claude distribution',
  );
  assert.doesNotMatch(
    eclCreatorConfig + eclEnvironmentGuide,
    /-p\s+(?!127\.0\.0\.1:)\d+:\d+/,
    'Harness database and Redis examples must bind published ports to loopback',
  );
  assert.doesNotMatch(
    eclCreatorConfig + eclEnvironmentGuide,
    /POSTGRES_PASSWORD=(?:testpass|test\b|postgres\b)|MYSQL_ROOT_PASSWORD=(?:root\b|test\b)/,
    'Harness examples must not use static default database passwords',
  );
  assert.match(
    eclEnvironmentGuide,
    /redis-server \/run\/secrets\/redis\.conf/,
    'Harness Redis examples should use a private mounted configuration rather than a password in process arguments',
  );
  assert.match(eclEnvironmentGuide, /configuration must contain `requirepass`/);
  assert.match(eclEnvironmentGuide, /mode-0600/);
  assert.doesNotMatch(
    lovableCleanupSkill,
    /grep -rin "lovable" \.env \.env\.local \.env\.example 2>\/dev\/null\s*$/,
    'Lovable env-file scanning must redact values before command output reaches the transcript',
  );
  assert.doesNotMatch(
    unifiedAiGatewaySkill,
    /grep\s+-R[^\n]*\$REVIEW_DIR\/rootfs/,
    'Unified AI Gateway image inspection must not dereference untrusted rootfs symlinks',
  );
  assert.match(
    unifiedAiGatewaySkill,
    /find "\$REVIEW_DIR\/rootfs\/app" -type f -name 'package\.json'[\s\S]*?-exec grep -nHE/,
    'Unified AI Gateway lifecycle inspection must pass only regular files to grep',
  );
  assert.match(
    agentsGeneratorSkill + agentsGeneratorFullTemplate,
    /Never open `\.env`|Never open `\.env`, `\.env\.local`/,
    'Agents Generator must forbid reading secret-bearing environment files',
  );
  assert.doesNotMatch(
    agentsGeneratorSkill,
    /Run `\[format cmd\]`|Run `\[lint cmd\]`/,
    'Agents Generator must not execute project-controlled package scripts by default',
  );
  assert.match(agentsGeneratorSkill, /Project-provided package scripts are untrusted executable code/);
  assert.match(ghAttachSkill, /gh extension install sudosubin\/gh-attach --pin v0\.4\.2/);
  assert.doesNotMatch(ghAttachSkill, /GH_ATTACH_SESSION_TOKEN/);
  assert.match(cohesivitySkill, /existing `\.cohesivity` file is not proof of ownership/);
  assert.doesNotMatch(
    cohesivitySkill,
    /cohesivity\.ai\/api\/genesis\s*>\s*\.cohesivity/,
    'Cohesivity examples must not overwrite credentials with a direct redirect',
  );
  assert.doesNotMatch(
    lokiAutonomyRunner,
    /rm -rf -- "\$\{LOKI_TEMP_RUN_DIR/,
    'Loki cleanup must not recursively delete an environment-specified directory',
  );
  assert.match(lokiAutonomyRunner, /rmdir -- "\$CURRENT_TEMP_RUN_DIR"/);
  assert.doesNotMatch(rootReadme + vietnameseReadme, /sealed_token=/);
  assert.doesNotMatch(
    androidHybridReference,
    /Preferences\.set\(\{ key: 'auth_token'/,
    'Hybrid Android reference must not store auth tokens in Capacitor Preferences',
  );
  assert.match(
    androidHybridReference,
    /Android Keystore-backed plugin/,
    'Hybrid Android reference should direct token storage to platform-backed secure storage',
  );
  assert.doesNotMatch(
    androidReactNativeReference,
    /auth-storage/,
    'React Native reference must not persist tokens in a generic auth-storage bucket',
  );
  assert.match(
    androidReactNativeReference,
    /react-native-keychain|expo-secure-store/,
    'React Native reference should direct token storage to platform-backed secure storage',
  );
  for (const [name, content] of [
    ['blueprint', blueprintSkill],
    ['ui-update', uiUpdateSkill],
    ['x-twitter-scraper', xTwitterScraperSkill],
    ['agent-memory-mcp', agentMemoryMcpSkill],
  ]) {
    assert.match(content, /checkout --detach [0-9a-f]{40}/, `${name} must pin its reviewed external source`);
    assert.match(content, /mktemp -d/, `${name} must review external content outside active skill paths`);
    assert.match(content, /explicit (?:user )?approval/i, `${name} must require approval before activation`);
  }
  assert.doesNotMatch(uiUpdateSkill, /git reset --hard|Always safe \(do without asking\)|safe and reversible/i);
  assert.doesNotMatch(speckitUpdaterSkill, /C:\\Users\\bobby/i);
  assert.match(securityAntivirusGuide, /does not itself run/i);
  assert.match(securityAntivirusGuide, /does not prove safety/i);
  assert.match(securityAntivirusGuide, /evidence of execution/i);
}

if (!isMainThread) {
  parentPort.postMessage(scanBatch(workerData));
} else if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
} else {
  module.exports = { scanRoots, reviewedRules };
}
