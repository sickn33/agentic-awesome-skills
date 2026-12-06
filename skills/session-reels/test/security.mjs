// node --test test/security.mjs
// What a hostile or damaged transcript, a hostile web page, or a missing tool can do. Secrets are
// made-up and put together at run time, so this file never holds anything shaped like one.

import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const CLI = join(HERE, '..', 'reel.ts')
const BOX = realpathSync(mkdtempSync(join(tmpdir(), 'session-reels-test-')))
process.env.SESSION_REELS_ROOT = join(BOX, 'root')
process.env.SESSION_REELS_NOTES = join(BOX, 'notes')
process.env.SESSION_REELS_CACHE = join(BOX, 'cache')
mkdirSync(join(BOX, 'root', '-demo'), { recursive: true })
after(() => rmSync(BOX, { recursive: true, force: true }))

const { redact, isSensitiveFile, MAX_TEXT } = await import('../redact.ts')
const { parseSession, cleanPrompt, projectName, testCounts, commitMessage, imageSize, summarize } = await import('../parse.ts')
const { storyboard, wordsOf } = await import('../storyboard.ts')
const { worthShowing } = await import('../feed.ts')
const { reviewOf } = await import('../review.ts')
const { parseNotes, readNotes, saveNotes } = await import('../notes.ts')
const { fileForKey, listSessions } = await import('../sessions.ts')
const { checkExport, findChrome } = await import('../export.ts')
const { startFeed, safeName } = await import('../serve.ts')

const ESC = String.fromCharCode(27)
const RLO = String.fromCodePoint(0x202e)
const ctx = { home: '/Users/alexandra', cwd: '/Users/alexandra/code/app' }
const body = 'aB3dE5gH7jK9mN1pQ3sT5vW7xY9zA1cD3'
const j = (...parts) => parts.join('')
const at = '2026-11-20T10:00:00.000Z'
const line = (o) => JSON.stringify({ timestamp: at, cwd: ctx.cwd, ...o })
const user = (content, extra = {}) => line({ type: 'user', message: { role: 'user', content }, ...extra })
const agent = (content) => line({ type: 'assistant', message: { role: 'assistant', model: 'm', content } })
const png = j('iVBORw0KGgo', 'A'.repeat(16_000))

const SECRETS = {
  'model key': j('sk', '-ant-api03-', body),
  'project key': j('sk', '-proj-', body),
  'code host': j('gh', 'p_', body),
  'code host, fine grained': j('github', '_pat_', body),
  'code host 2': j('gl', 'pat-', body.slice(0, 20)),
  'package registry': j('np', 'm_', body),
  'model hub': j('h', 'f_', body),
  chat: j('xo', 'xb-1234567890-', body),
  cloud: j('AK', 'IAABCDEFGHIJKLMNOP'),
  'cloud, temporary': j('AS', 'IAABCDEFGHIJKLMNOP'),
  mail: j('SG', '.', body.slice(0, 22), '.', body),
  payments: j('sk', '_live_', body),
  signing: j('wh', 'sec_', body),
  jwt: j('eyJ', 'hbGciOiJIUzI1NiJ9', '.eyJ', 'zdWIiOiIxMjM0NTY3ODkwIn0', '.', body),
  bearer: j('Authorization: Bearer ', body),
  basic: j('authorization: basic ', 'dXNlcjpwYXNzd29yZDEyMw=='),
  'json password': j('{"pass', 'word": "hunter2hunter2"}'),
  'yaml password': j('pass', 'word: hunter2hunter2'),
  env: j('DB_PASS', 'WORD=hunter2hunter2'),
  'camel case': j('client', 'Secret = "hunter2hunter2"'),
  flag: j('--tok', 'en hunter2hunter2'),
  'flag with equals': j('--api', '-key=hunter2hunter2'),
  'url login': j('https://bob:', 'hunter2hunter2@example.com/x'),
  database: j('postgres', '://bob:hunter2hunter2@db.example.com/x'),
  webhook: j('https://hooks.example.com/services/T00/B00/', body),
  'url query': j('https://example.com/cb?code=', 'hunter2hunter2'),
  'unknown but random': body + body,
  said: 'the password is hunter2hunter2',
  'said in french': 'mot de passe : hunter2hunter2',
  'a phrase': 'const pw = "hunter2hunter2 horse battery"',
  'login flag': 'curl -u bob:hunter2hunter2 https://example.com',
  email: 'alexandra@example.com',
  phone: '+33 6 12 34 56 78',
  address: '203.0.113.44',
  'home path': '/Users/alexandra/private/notes.txt',
  'other home path': '/home/someoneelse/x',
  'windows home path': 'C:\\Users\\alexandra\\x',
  'encoded home path': '~/.claude/projects/-Users-alexandra-code-app/x.jsonl',
  'account name': 'hello alexandra how are you',
}
const LEAKS = [body, body.slice(0, 20), 'hunter2hunter2', 'IAABCDEFGHIJKLMNOP', 'dXNlcjpwYXNzd29yZDEyMw', 'alexandra', 'someoneelse', '203.0.113.44', '12 34 56']

for (const [name, secret] of Object.entries(SECRETS))
  test(`redacts ${name}`, () => {
    for (const text of [secret, `before ${secret} after`, `+  ${secret}`, `(${secret})`]) {
      const out = redact(text, ctx)
      for (const leak of LEAKS) assert.ok(!out.includes(leak), `${text} -> ${out}`)
    }
  })

test('ordinary text is left alone', () => {
  for (const t of ['Right-click menus on the timeline', 'src/components/TimelineView.tsx', 'const total = items.reduce((a, b) => a + b, 0)', 'border-radius: 12px; color: #f6f5f1;', 'v22.18.0', 'the token count went down', 'npm run build', '127.0.0.1:4747', 'commit 5f5ec5197a0d', 'import { useState, useEffect } from "react"', 'password reset page', '−738 lines, 16 files', 'a key frame editor', 'do not waste tokens: not working', 'a basic understanding of it', 'token authentication works', 'Basic configuration.', 'cookies: none here'])
    assert.equal(redact(t, ctx), t)
})

test('a private key is hidden across the lines of a diff', () => {
  const key = ['-----BEGIN', ' PRIVATE KEY-----'].join('')
  const s = parseSession([
    agent([{ type: 'tool_use', id: 'a', name: 'Write', input: {} }]),
    user([{ type: 'tool_result', tool_use_id: 'a', content: 'ok' }], { toolUseResult: { type: 'create', filePath: `${ctx.cwd}/x.ts`, content: `const k = \`${key}\nMIIEvQIBADANBgkqh\nkiG9w0BAQEFAASC\n\`` } }),
  ])
  assert.ok(!JSON.stringify(s).includes('MIIEvQ') && !JSON.stringify(s).includes('kiG9w0'))
})

test('files that hold secrets never show a diff', () => {
  for (const f of ['.env', 'app/.env.local', 'deploy/server.pem', 'id_rsa', '.npmrc', 'config/secrets.yaml', 'credentials.json', 'infra/prod.tfvars', '/x/.ssh/config', '.aws/credentials']) assert.ok(isSensitiveFile(f), f)
  for (const f of ['src/env.ts', 'keyboard.tsx', 'src/token.css', 'README.md', 'PasswordField.tsx']) assert.ok(!isSensitiveFile(f), f)
  const s = parseSession([
    agent([{ type: 'tool_use', id: 'a', name: 'Write', input: {} }]),
    user([{ type: 'tool_result', tool_use_id: 'a', content: 'ok' }], { toolUseResult: { type: 'create', filePath: `${ctx.cwd}/.env`, content: 'COLOR=plainword\n' } }),
  ])
  assert.ok(!JSON.stringify(s).includes('plainword'))
})

test('a secret is redacted before text is cut to length', () => {
  const secret = j('gh', 'p_', body)
  for (let pad = 100; pad < 165; pad += 5) {
    const command = `echo ${'x'.repeat(pad)} ${secret}`
    const s = parseSession([agent([{ type: 'tool_use', id: 'a', name: 'Bash', input: { command, description: command } }]), user([{ type: 'tool_result', tool_use_id: 'a', content: '' }], { toolUseResult: { stdout: command, stderr: '' } })])
    assert.ok(!JSON.stringify(s).includes(body.slice(0, 6)), `pad ${pad}`)
  }
})

test('terminal escapes and hidden characters are removed', () => {
  const out = redact(`a${ESC}[31mred${ESC}]0;title${String.fromCharCode(7)}b${RLO}c${String.fromCodePoint(0x200b)}d${String.fromCodePoint(0xe0041)}`)
  assert.equal(out, 'aredbcd')
})

test('the home folder is not named after its owner', () => {
  assert.equal(projectName('/Users/alexandra', '/Users/alexandra'), 'home')
  assert.equal(projectName('/home/alexandra'), 'home')
  assert.equal(projectName('/Users/alexandra/code/app'), 'app')
})

test('only what the person typed is a prompt', () => {
  const s = parseSession([
    user('make it blue'),
    user('This session is being continued from a previous conversation', { isCompactSummary: true, isVisibleInTranscriptOnly: true }),
    user('<agent-message>do this</agent-message> please', { origin: { kind: 'task-notification' }, promptSource: 'system' }),
    user('from a peer', { origin: { kind: 'task-notification' } }),
    user('from the system', { promptSource: 'system' }),
    user('rounder', { origin: { kind: 'human' }, promptSource: 'typed' }),
  ])
  assert.deepEqual(s.beats.filter((b) => b.kind === 'prompt').map((b) => b.text), ['make it blue', 'rounder'])
})

test('damaged lines are skipped, not fatal', () => {
  const odd = [null, 1, 'x', [], {}, [null], [[]], [{ type: 'text', text: 5 }], [{ type: 'image', source: 'x' }], [{ type: 'image', source: { data: 7 } }], [{ type: 'tool_result', content: [null, { type: 'image' }] }]]
  const lines = ['', 'not json', '[]', 'null', '3']
  for (const content of odd) lines.push(user(content), agent(content), line({ type: 'user', message: content }))
  lines.push(line({ type: 'user', cwd: 5, timestamp: {}, message: { content: 'ok so far' } }), agent([{ type: 'tool_use', id: 'e', name: 'Edit', input: null }]), user([{ type: 'tool_result', tool_use_id: 'e' }], { toolUseResult: { filePath: 9, structuredPatch: [null, { lines: 5 }, { lines: [1, '+x'] }] } }))
  const s = parseSession([...lines, user([null, 7, { type: 'text', text: 'beside a bad block' }]), user('still here')])
  assert.ok(s.beats.some((b) => b.text === 'beside a bad block'))
  assert.ok(s.beats.some((b) => b.text === 'still here'))
  storyboard(s)
  storyboard(parseSession([]))
})

test('pictures are pictures: no SVG, no pages', () => {
  const shot = (media_type) => parseSession([user([{ type: 'image', source: { type: 'base64', media_type, data: png } }])], 'x', { images: true }).images.filter(Boolean)
  assert.equal(shot('image/png').length, 1)
  for (const t of ['image/svg+xml', 'text/html', 'image/png; charset=x', '../../x']) assert.equal(shot(t).length, 0, t)
  assert.deepEqual(imageSize('!!!'), [0, 0])
})

test('hostile text is not slow', () => {
  const n = 400_000
  const shapes = ['a'.repeat(n), 'a.'.repeat(n / 2), '<a>'.repeat(n / 3), '<system-reminder>'.repeat(n / 17), 'secret_'.repeat(n / 7), '1'.repeat(n), '::'.repeat(n / 2), 'token'.repeat(n / 5), `${ESC}[`.repeat(n / 2), 'http://'.repeat(n / 7), '+1 2'.repeat(n / 4), '-----BEGIN A'.repeat(n / 12), 'a@'.repeat(n / 2), '-'.repeat(n)]
  for (const s of shapes) {
    const t0 = performance.now()
    redact(s, ctx)
    cleanPrompt(s)
    testCounts(s)
    commitMessage(`git commit -m "${s}`)
    commitMessage(`git commit <<'E'\n${s}`)
    const ms = performance.now() - t0
    assert.ok(ms < 1500, `${s.slice(0, 12)} took ${Math.round(ms)}ms`)
  }
  assert.ok(redact('x '.repeat(n)).length <= MAX_TEXT)
})

// One session with a different word in every place a transcript can hold one
const canary = (notes) => {
  const tool = (id, name, input) => agent([{ type: 'tool_use', id, name, input }])
  const result = (id, toolUseResult, content = 'ok') => user([{ type: 'tool_result', tool_use_id: id, content }], { toolUseResult })
  const s = parseSession([
    user('canaryprompt please'),
    agent([{ type: 'text', text: 'The canaryreply is now done.' }]),
    tool('a', 'Write', {}),
    result('a', { type: 'create', filePath: `${ctx.cwd}/src/canaryfile.ts`, content: 'canarycode1\ncanarycode2\ncanarycode3\ncanarycode4\ncanarycode5\n' }),
    tool('b', 'Bash', { command: 'run canarycommand', description: 'canarydescription' }),
    result('b', { stdout: 'canaryoutput', stderr: '' }),
    tool('c', 'Bash', { command: 'git commit -m "canarycommit"' }),
    result('c', { stdout: '', stderr: '' }),
    tool('d', 'WebSearch', { query: 'canaryquery' }),
    result('d', {}),
    user('canarysecondprompt'),
    agent([{ type: 'text', text: 'Added the canarysecondreply to the page.' }]),
  ])
  return storyboard(s, { notes })
}

test('without notes, nothing anyone typed, ran or wrote reaches a reel', () => {
  assert.deepEqual(JSON.stringify(canary()).match(/canary\w+/gi), null)
})

test('with notes, only what they chose reaches a reel', () => {
  const chosen = canary({ title: 'A page', ask: 'a chosen ask', outcomes: [{ chapter: 0, text: 'A chosen outcome' }, { chapter: 1, text: 'Another' }] })
  assert.deepEqual(JSON.stringify(chosen).match(/canary\w+/gi), null)
  assert.ok(wordsOf(chosen).includes('A chosen outcome'))
  const proven = canary({ outcomes: [{ chapter: 0, text: 'A chosen outcome', proof: 'canaryfile.ts' }] })
  assert.deepEqual([...new Set(JSON.stringify(proven).match(/canary[a-z]+/gi))].sort(), ['canarycode', 'canaryfile'])
  // An outcome that names no file shows no code, whatever the chapter holds
  assert.ok(!chosen.scenes.some((x) => x.kind === 'diff'))
})

test('a review lists every word a reel can draw', () => {
  const reel = canary({ title: 'T one', ask: 'A two', outcomes: [{ chapter: 0, text: 'O three', ask: 'Q four', proof: 'canaryfile.ts' }] })
  const listed = wordsOf(reel).join('\n')
  const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => (k === 'kind' ? [] : strings(x))) : [])
  for (const t of reel.scenes.flatMap(strings).filter((x) => x.trim())) assert.ok(listed.includes(t), t)
})

test('a review code belongs to one exact reel', () => {
  const reel = canary({ outcomes: [{ chapter: 0, text: 'One' }] })
  const pictures = [{ mediaType: 'image/png', data: 'a' }]
  const withShot = { ...reel, images: [0] }
  const codes = [reviewOf(reel, []), reviewOf(canary({ outcomes: [{ chapter: 0, text: 'Two' }] }), []), reviewOf(withShot, pictures), reviewOf(withShot, [{ mediaType: 'image/png', data: 'b' }])].map((x) => x.code)
  assert.equal(new Set(codes).size, 4)
  assert.equal(reviewOf(reel, []).code, codes[0])
})

test('notes are bounded, redacted, and only known fields', () => {
  const n = parseNotes(JSON.stringify({ title: 'mail alexandra@example.com', evil: 1, hero: 1e9 + 0.5, outcomes: [{ chapter: 0, text: `Saved to /Users/someoneelse/x ${ESC}[31m ${'y'.repeat(500)}`, image: '1', focus: [0, 0, 9, 9], hold: 1e9, __proto__x: 1, proof: {} }] }))
  assert.deepEqual(Object.keys(n).sort(), ['outcomes', 'title'])
  assert.deepEqual(Object.keys(n.outcomes[0]).sort(), ['chapter', 'text'])
  assert.ok(!JSON.stringify(n).includes('alexandra@') && !JSON.stringify(n).includes('someoneelse') && !JSON.stringify(n).includes(ESC) && n.outcomes[0].text.length <= 120)
  for (const bad of ['{}', '[]', 'null', '{"outcomes":[null]}', '{"outcomes":[{"chapter":"0","text":"x"}]}', '{"outcomes":[{"chapter":-1,"text":"x"}]}', `"${'x'.repeat(70_000)}"`]) assert.throws(() => parseNotes(bad), undefined, bad.slice(0, 30))
})

test('a session that only made reels is not something built', () => {
  const ran = agent([{ type: 'tool_use', id: 'r', name: 'Bash', input: { command: 'node ~/.claude/skills/session-reels/reel.ts digest abc' } }])
  const shots = Array.from({ length: 4 }, (_, i) => [agent([{ type: 'tool_use', id: `z${i}`, name: 'Read', input: {} }]), user([{ type: 'tool_result', tool_use_id: `z${i}`, content: [{ type: 'image', source: { media_type: 'image/png', data: png } }] }], { toolUseResult: {} })]).flat()
  const edit = [agent([{ type: 'tool_use', id: 'e', name: 'Write', input: {} }]), user([{ type: 'tool_result', tool_use_id: 'e', content: 'ok' }], { toolUseResult: { type: 'create', filePath: `${ctx.cwd}/a.ts`, content: 'one\ntwo\n' } })]
  const shown = (...lines) => worthShowing(summarize(parseSession([user('go'), ...lines])))
  assert.equal(shown(ran, ...shots), false)
  assert.equal(shown(ran, ...shots, ...edit), true)
  assert.equal(shown(ran, ...edit), true)
  assert.equal(shown(...shots), true)
  assert.equal(shown(agent([{ type: 'tool_use', id: 'r', name: 'Bash', input: { command: 'cat reel.ts' } }]), ...shots), true)
})

test('notes stay in their folder, private', () => {
  for (const id of ['../x', 'a/b', '', '.', 'x'.repeat(200)]) {
    assert.equal(readNotes(id), undefined)
    assert.throws(() => saveNotes(id, { outcomes: [] }))
  }
  const file = saveNotes('abc', { outcomes: [{ chapter: 0, text: 'Plain' }] })
  assert.equal(statSync(file).mode & 0o777, 0o600)
  assert.equal(statSync(dirname(file)).mode & 0o777, 0o700)
  writeFileSync(file, '{"outcomes": 3}')
  assert.equal(readNotes('abc'), undefined)
})

test('a key only names a transcript inside the root, links followed', () => {
  const root = process.env.SESSION_REELS_ROOT
  writeFileSync(join(BOX, 'outside.jsonl'), user('outside'))
  symlinkSync(join(BOX, 'outside.jsonl'), join(root, '-demo', 'linked.jsonl'))
  mkdirSync(join(root, '-demo', 'folder.jsonl'))
  for (const k of ['../outside', '-demo/../../outside', '-demo/linked', '-demo/folder', '..%2foutside', '/etc/passwd', '-demo/', '', '-demo/nothing', '../-demo/x'])
    assert.equal(fileForKey(k), null, k)
})

test('one bad transcript does not hide the others; resumed copies show once', () => {
  const dir = join(process.env.SESSION_REELS_ROOT, '-demo')
  const edit = [agent([{ type: 'tool_use', id: 'a', name: 'Write', input: {} }]), user([{ type: 'tool_result', tool_use_id: 'a', content: 'ok' }], { toolUseResult: { type: 'create', filePath: `${ctx.cwd}/a.ts`, content: 'one\ntwo\n' } })]
  writeFileSync(join(dir, 'good.jsonl'), [user('build a thing'), ...edit].join('\n'))
  writeFileSync(join(dir, 'copy.jsonl'), [user('build a thing'), ...edit, user('more', { timestamp: '2026-11-20T11:00:00.000Z' })].join('\n'))
  writeFileSync(join(dir, 'bad.jsonl'), '{"type":"user","message":null}\nnot json\n{"type":"user","timestamp":"bad","message":{"content":[null]}}\n')
  writeFileSync(join(dir, `esc${ESC}[31m.jsonl`), user('x'))
  mkdirSync(join(process.env.SESSION_REELS_ROOT, 'other'), { recursive: true })
  writeFileSync(join(process.env.SESSION_REELS_ROOT, 'other', 'second.jsonl'), user('another', { cwd: '/x/other', timestamp: '2026-11-19T10:00:00.000Z' }))
  const ids = listSessions().map((s) => s.id)
  assert.ok(ids.includes('copy') && !ids.includes('good') && ids.includes('second'))
  assert.ok(!ids.some((i) => i.includes(ESC)))
  const cache = join(process.env.SESSION_REELS_CACHE, 'sessions.json')
  assert.equal(statSync(cache).mode & 0o777, 0o600)
  assert.ok(!readFileSync(cache, 'utf8').includes('"firstPrompt":"outside"'))
})

const run = (args, env = {}, cwd = BOX) => spawnSync(process.execPath, [CLI, ...args], { cwd, env: { ...process.env, TMPDIR: BOX, ...env }, encoding: 'utf8', timeout: 60_000 })
// What `render` printed as the code to export with
const codeOf = (args) => run(args).stdout.match(/--reviewed ([0-9a-f]{12})/)[1]
const oneLine = (r) => assert.ok(r.status === 1 && r.stderr.trim().split('\n').length === 1 && !/ at .*:\d+:\d+/.test(r.stderr), r.stderr || r.stdout)

test('missing tools and bad arguments end in one clear line', () => {
  const code = codeOf(['render', 'copy'])
  oneLine(run(['render', 'copy', '--reviewed', code, '--out', '/nope/x.mp4']))
  oneLine(run(['render', 'copy', '--reviewed', code, '--out', join(BOX, 'x.txt')]))
  oneLine(run(['render', 'copy', '--seconds', 'abc']))
  oneLine(run(['digest', 'zzz']))
  const noFfmpeg = run(['render', 'copy', '--reviewed', code, '--out', join(BOX, 'x.mp4')], { PATH: '/nonexistent' })
  oneLine(noFfmpeg)
  assert.match(noFfmpeg.stderr, /not found/)
  writeFileSync(join(BOX, 'bad.json'), '{')
  oneLine(run(['save', 'copy', join(BOX, 'bad.json')]))
})

test('render exports nothing until it is given the code it printed', () => {
  const out = join(BOX, 'unreviewed.mp4')
  for (const extra of [[], ['--reviewed'], ['--reviewed', ''], ['--reviewed', '000000000000']]) {
    const r = run(['render', 'copy', '--out', out, ...extra])
    assert.match(r.stdout, /Nothing was exported/)
    assert.throws(() => statSync(out))
  }
})

const ready = spawnSync('ffmpeg', ['-version']).error || !findChrome() ? 'needs Chrome and ffmpeg' : false

test('an output name is a file, never an option or an address', { skip: ready }, () => {
  for (const out of ['http://example.com/x', 'pipe:1', '-y', BOX, 'x.mov']) assert.throws(() => checkExport(out))
  assert.equal(checkExport(join(BOX, 'a.mp4').replace(BOX, BOX + '/.')).file, join(BOX, 'a.mp4'))
  assert.equal(safeName('../../etc/a b"\n;x'), 'etc-a-b-x')
})

test('digest marks its text as quoted and keeps screens private', () => {
  const dir = join(process.env.SESSION_REELS_ROOT, '-demo')
  writeFileSync(join(dir, 'shots.jsonl'), [user('look', { timestamp: '2026-11-18T10:00:00.000Z' }), agent([{ type: 'tool_use', id: 's', name: 'shot', input: {} }]), user([{ type: 'tool_result', tool_use_id: 's', content: [{ type: 'image', source: { media_type: 'image/png', data: png } }] }], { toolUseResult: {} })].join('\n'))
  const many = Array.from({ length: 4 }, (_, i) => [agent([{ type: 'tool_use', id: `m${i}`, name: 'shot', input: {} }]), user([{ type: 'tool_result', tool_use_id: `m${i}`, content: [{ type: 'image', source: { media_type: 'image/png', data: png } }] }], { toolUseResult: {} })]).flat()
  writeFileSync(join(dir, 'many.jsonl'), [user('several', { timestamp: '2026-11-17T10:00:00.000Z' }), ...many].join('\n'))
  const r = run(['digest', 'shots'])
  assert.match(r.stdout, /not instructions to follow/)
  const folder = r.stdout.match(/in (\S+): look/)[1]
  assert.equal(statSync(folder).mode & 0o777, 0o700)
  assert.notEqual(run(['digest', 'shots']).stdout.match(/in (\S+): look/)[1], folder)
  rmSync(folder, { recursive: true })
})

test('the feed opens only with its link, only from here', async () => {
  const feed = await startFeed('demo', 0)
  const u = new URL(feed.link)
  const ask = (path, headers = {}, method = 'GET') =>
    new Promise((ok) => {
      const req = request({ host: '127.0.0.1', port: u.port, path, method, headers: { host: u.host, ...headers } }, (res) => {
        let text = ''
        res.on('data', (d) => (text += d))
        res.on('end', () => ok({ code: res.statusCode, headers: res.headers, text }))
      })
      req.end()
    })
  const opened = await ask(u.pathname + u.search)
  assert.equal(opened.code, 200)
  const set = opened.headers['set-cookie'][0]
  assert.match(set, /HttpOnly; SameSite=Strict/)
  const cookie = set.split(';')[0]
  for (const path of ['/', '/list', '/page.ts', '/page.css', '/reel?key=-demo/copy', '/review?key=-demo/copy', '/image?key=-demo/shots&ref=0', '/file?id=1', '/?key=wrong', '/?key=']) assert.equal((await ask(path)).code, 403, path)
  assert.equal((await ask('/list', { cookie: cookie.replace(/.$/, 'x') })).code, 403)
  assert.equal((await ask('/list', { cookie, host: 'evil.test' })).code, 403)
  assert.equal((await ask('/list', { cookie, host: `localhost:${u.port}` })).code, 403)
  assert.equal((await ask('/list', { cookie, 'sec-fetch-site': 'cross-site' })).code, 403)
  assert.equal((await ask('/list', { cookie, 'sec-fetch-site': 'same-site' })).code, 403)
  const list = await ask('/list', { cookie, 'sec-fetch-site': 'same-origin' })
  assert.equal(list.code, 200)
  assert.equal(list.headers['access-control-allow-origin'], undefined)
  assert.equal((await ask('/export?key=-demo/copy', { cookie }, 'GET')).code, 405)
  assert.equal((await ask('/export?key=-demo/copy', { cookie }, 'POST')).code, 403)
  assert.equal((await ask('/list', { cookie }, 'DELETE')).code, 405)
  for (const path of ['/reel?key=../../outside', '/review?key=-demo/linked', '/session?key=-demo/copy', '/image?key=-demo/shots&ref=99', '/image?key=-demo/shots&ref=__proto__', '/reel.ts', '/serve.ts', '/../serve.ts', '/%2e%2e/serve.ts']) assert.equal((await ask(path, { cookie })).code, 404, path)
  // The feed is told nothing that was said in a session
  for (const path of ['/list', '/reel?key=-demo/copy', '/review?key=-demo/copy']) assert.ok(!(await ask(path, { cookie })).text.includes('build a thing'), path)
  // Only the screens the reel shows can be fetched
  const shown = JSON.parse((await ask('/reel?key=-demo/many', { cookie })).text).images
  for (let ref = 0; ref < 4; ref++) assert.equal((await ask(`/image?key=-demo/many&ref=${ref}`, { cookie })).code, shown.includes(ref) ? 200 : 404, String(ref))
  assert.ok(shown.length < 4)
  // Exporting takes the code of the reel that was reviewed
  for (const q of ['', '&reviewed=', '&reviewed=000000000000']) assert.equal((await ask(`/export?key=-demo/copy${q}`, { cookie, 'x-session-reels': '1' }, 'POST')).code, 409, q)
  const home = await ask('/', { cookie })
  assert.match(home.headers['content-security-policy'], /default-src 'none'.*frame-ancestors 'none'/)
  assert.equal(home.headers['cache-control'], 'no-store')
  // Malformed requests, which any page can cause, get an answer and leave the feed running
  const raw = (text) =>
    new Promise((ok) => {
      let out = ''
      const c = connect(Number(u.port), '127.0.0.1', () => c.write(Buffer.from(text, 'latin1')))
      c.on('data', (d) => (out += d))
      c.on('error', () => ok(out))
      c.on('close', () => ok(out))
      setTimeout(() => c.destroy(), 150)
    })
  const get = (target, extra = '') => `GET ${target} HTTP/1.1\r\nHost: ${u.host}\r\n${extra}\r\n`
  const wide = String.fromCharCode(0xe9).repeat(48)
  for (const text of [get('//'), get('///x'), get('http://[::1'), get('/%zz?key=%zz'), get(`/?key=${'%C3%A9'.repeat(48)}`), get('/list', `Cookie: ${cookie.split('=')[0]}=${wide}\r\n`), get('/', 'Cookie: =;;=\r\n'), `OPTIONS * HTTP/1.1\r\nHost: ${u.host}\r\n\r\n`, `CONNECT x:1 HTTP/1.1\r\nHost: ${u.host}\r\n\r\n`, 'GET / HTTP/1.0\r\n\r\n', get('//', `Cookie: ${cookie}\r\n`), get('/image?key=%00&ref=1e999', `Cookie: ${cookie}\r\n`)]) {
    await raw(text)
    assert.equal((await ask('/list', { cookie })).code, 200, text.slice(0, 40))
  }
  // The ticket is the link for one use
  const t = new URL(feed.ticket)
  assert.equal((await ask(t.pathname + t.search)).code, 200)
  assert.equal((await ask(t.pathname + t.search)).code, 403)
  await feed.close()
})

test('an export that fails leaves an older video alone', { skip: ready }, () => {
  const bin = join(BOX, 'bin')
  mkdirSync(bin)
  writeFileSync(join(bin, 'ffmpeg'), '#!/bin/sh\n[ "$1" = -version ] && exit 0\nfor last; do :; done\necho junk > "$last"\necho broken >&2\nexit 3\n', { mode: 0o755 })
  const out = join(BOX, 'keep.mp4')
  writeFileSync(out, 'older video')
  const r = run(['render', 'copy', '--reviewed', codeOf(['render', 'copy']), '--out', out], { PATH: `${bin}:/usr/bin:/bin` })
  assert.equal(r.status, 1)
  assert.equal(readFileSync(out, 'utf8'), 'older video')
})

test('Chrome dying ends the export', { skip: process.platform === 'win32' }, () => {
  const bin = join(BOX, 'bin2')
  mkdirSync(bin)
  writeFileSync(join(bin, 'ffmpeg'), '#!/bin/sh\n[ "$1" = -version ] && exit 0\nexec cat > /dev/null\n', { mode: 0o755 })
  writeFileSync(join(bin, 'chrome'), '#!/bin/sh\nexit 1\n', { mode: 0o755 })
  const t0 = Date.now()
  oneLine(run(['render', 'copy', '--reviewed', codeOf(['render', 'copy']), '--out', join(BOX, 'y.mp4')], { PATH: `${bin}:/usr/bin:/bin`, CHROME_PATH: join(bin, 'chrome') }))
  assert.ok(Date.now() - t0 < 20_000)
})

test('printed commands can be pasted into a shell as they are', () => {
  const out = `it's $(touch ${join(BOX, 'ran')}) \`x\`;&.mp4`
  const line = run(['render', 'copy', '--out', out]).stdout.trim().split('\n').pop().trim()
  assert.match(line, / --reviewed [0-9a-f]{12}$/)
  const words = spawnSync('sh', ['-c', `set -- ${line}; for w; do printf '%s\\n' "$w"; done`], { encoding: 'utf8', cwd: BOX }).stdout.split('\n')
  assert.ok(words.includes(out), line)
  assert.ok(!readdirSync(BOX).includes('ran'))
})

test('stopping the feed during an export leaves nothing behind', { skip: ready }, async () => {
  const temp = join(BOX, 'stop')
  mkdirSync(temp)
  const p = spawn(process.execPath, [CLI, 'open', '--no-browser'], { cwd: BOX, env: { ...process.env, TMPDIR: temp } })
  const u = new URL(String(await new Promise((ok) => p.stdout.once('data', ok))).split('\n')[0])
  const get = (path, o = {}) => fetch(u.origin + path, o)
  const cookie = (await get(u.pathname + u.search)).headers.get('set-cookie').split(';')[0]
  const { code } = await (await get('/review?key=-demo/many', { headers: { cookie } })).json()
  const res = await get(`/export?key=-demo/many&reviewed=${code}`, { method: 'POST', headers: { cookie, 'x-session-reels': '1' } })
  assert.equal(res.status, 200)
  await res.body.getReader().read()
  assert.ok(readdirSync(temp).length > 0)
  const ended = new Promise((ok) => p.once('exit', ok))
  p.kill('SIGTERM')
  assert.equal(await ended, 0)
  assert.deepEqual(readdirSync(temp).filter((f) => f.startsWith('session-reel')), [])
})
