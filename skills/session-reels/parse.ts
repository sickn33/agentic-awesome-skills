// Reads a Claude Code session transcript (one JSON object per line, as written to
// ~/.claude/projects/<project>/<session>.jsonl) into a Session: what was asked, what was
// changed, what was run, what was seen. Pure and isomorphic: the dev server and the browser
// (a dropped .jsonl) both use it. Every string that leaves here has gone through redact(), and
// nothing about a line is trusted: one that isn't shaped as expected is skipped, never fatal.

import { isSensitiveFile, MAX_TEXT, redact, type RedactContext } from './redact.ts'

export type Beat =
  | { kind: 'prompt'; t: number; text: string }
  | { kind: 'say'; t: number; text: string }
  | { kind: 'edit'; t: number; file: string; added: number; removed: number; hunk: string[]; created: boolean }
  | { kind: 'command'; t: number; command: string; description: string; ok: boolean; tail: string[] }
  | { kind: 'test'; t: number; command: string; ok: boolean; passed: number; failed: number }
  | { kind: 'commit'; t: number; message: string }
  | { kind: 'image'; t: number; ref: number; from: 'tool' | 'user'; bytes: number; w: number; h: number }
  | { kind: 'web'; t: number; query: string }

export type SessionImage = { mediaType: string; data: string }

export type Session = {
  id: string
  project: string
  title: string
  start: string // ISO
  end: string // ISO
  wallMs: number // first to last message
  activeMs: number // time the agent was actually working (sum of turns)
  prompts: number
  toolCalls: number
  ranReels: boolean // it ran this skill
  added: number
  removed: number
  files: { file: string; added: number; removed: number; edits: number }[]
  model: string
  beats: Beat[]
  images: SessionImage[] // empty unless parsed with { images: true }
}

type Pending = { name: string; input: Record<string, unknown>; t: number }
type Block = { type: string; [k: string]: unknown }

// Lines that never carry anything a reel shows, recognised without JSON.parse. They are
// also the heaviest lines in a transcript (full API request bodies).
const SKIP_PREFIX = ['{"type":"api-request', '{"type":"file-history', '{"type":"mode"', '{"type":"permission-mode"', '{"type":"session-owner"', '{"type":"atis-latch"', '{"type":"last-prompt"', '{"type":"queue-operation"', '{"type":"tools-used"']

const TEST_RE = /\b(vitest|jest|pytest|playwright test|mocha|(npm|pnpm|yarn|bun)( run)? test|cargo test|go test|swift test|xcodebuild test|rspec)\b/
// Harness messages that are not something a person typed. A <system-reminder> is not here: it
// is stripped by cleanPrompt, and what follows it can be the real prompt.
const NOT_A_PROMPT = /^(<command-|<local-command|<task-notification|<bash-|\[Request interrupted|Base directory for this skill|Caveat:)/

// Pixel size from the first bytes of a base64 PNG or JPEG, without decoding the image
export function imageSize(b64: string): [number, number] {
  if (!b64) return [0, 0]
  let bin = ''
  try {
    const head = b64.slice(0, 87_384).replace(/[^A-Za-z0-9+/]/g, '')
    bin = atob(head.slice(0, Math.min(65_536, head.length - (head.length % 4))))
  } catch {
    return [0, 0]
  }
  const u8 = (i: number) => bin.charCodeAt(i)
  const u16 = (i: number) => (u8(i) << 8) | u8(i + 1)
  const u32 = (i: number) => ((u16(i) << 16) >>> 0) + u16(i + 2)
  if (bin.startsWith('\x89PNG')) return [u32(16), u32(20)]
  if (u8(0) === 0xff && u8(1) === 0xd8) {
    // Walk the JPEG segments to the frame header (SOF0–SOF15, except DHT/JPG/DAC)
    for (let i = 2; i + 9 < bin.length; ) {
      if (u8(i) !== 0xff) return [0, 0]
      const marker = u8(i + 1)
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [u16(i + 7), u16(i + 5)]
      i += 2 + u16(i + 2)
    }
  }
  return [0, 0]
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const lines = (s: string) => (s ? s.replace(/\n$/, '').split('\n').length : 0)

// Replace <tag …>body</tag …> in one pass over the text, however it is nested or left open
function replaceTag(text: string, tag: string, by: (body: string) => string): string {
  let out = ''
  let from = 0
  for (;;) {
    const open = text.indexOf(`<${tag}`, from)
    const start = open < 0 ? -1 : text.indexOf('>', open)
    const close = start < 0 ? -1 : text.indexOf(`</${tag}`, start)
    if (close < 0) return out + text.slice(from)
    out += text.slice(from, open) + by(text.slice(start + 1, close))
    const end = text.indexOf('>', close)
    if (end < 0) return out
    from = end + 1
  }
}

// What a person typed, without the wrappers the harness adds around it.
export function cleanPrompt(raw: string): string {
  return replaceTag(replaceTag(raw, 'system-reminder', () => ''), 'pasted_content', (body) => `[pasted ${lines(body)} lines]`)
    .slice(0, MAX_TEXT)
    .replace(/<([a-z][a-z-]{0,40})>[^<]{0,2000}<\/\1>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Counts from the summary line of the common runners: "Tests  12 passed (12)", "3 failed, 9 passed",
// "== 4 passed in 0.2s ==", "test result: ok. 7 passed; 0 failed".
export function testCounts(output: string): { passed: number; failed: number } {
  const out = output.slice(-MAX_TEXT) // the summary is at the end
  const last = (re: RegExp) => {
    let n = -1
    for (const m of out.matchAll(re)) n = Number(m[1])
    return n
  }
  const passed = last(/(\d{1,7}) (?:tests? )?pass(?:ed|ing)?\b/gi)
  const failed = last(/(\d{1,7}) (?:tests? )?fail(?:ed|ing|ures?)?\b/gi)
  return { passed: Math.max(0, passed), failed: Math.max(0, failed) }
}

// First line of the message in `git commit -m "..."` or a heredoc commit.
export function commitMessage(command: string): string | null {
  const cmd = command.slice(0, MAX_TEXT)
  if (!/\bgit commit\b/.test(cmd)) return null
  const heredoc = cmd.match(/<<\s*'?(\w+)'?\n([\s\S]*?)\n\1/)
  if (heredoc) return heredoc[2].trim().split('\n')[0]
  const m = cmd.match(/-m\s+(?:"((?:[^"\\]|\\.)*)"|'([^']*)')/)
  return m ? (m[1] ?? m[2]).split('\n')[0].replace(/\$\(cat <<.*$/, '').trim() || null : null
}

type Patch = { lines?: string[] }[]
function patchStats(patch: unknown) {
  let added = 0
  let removed = 0
  const hunk: string[] = []
  for (const h of Array.isArray(patch) ? (patch as Patch) : [])
    for (const l of Array.isArray(h?.lines) ? h.lines : []) {
      if (typeof l !== 'string') continue
      if (l.startsWith('+')) added++
      else if (l.startsWith('-')) removed++
      // Keep the changed region and a little context: the part of a diff worth reading
      if (hunk.length < 40) hunk.push(l.slice(0, 2000))
    }
  return { added, removed, hunk }
}

// Screens are pictures a browser can show and nothing else: no SVG, which can carry scripts
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
const MAX_IMAGE_BYTES = 20_000_000

// Sent by the harness or another agent rather than typed by the person
const notTyped = (o: Record<string, unknown>) => {
  const origin = (o.origin as { kind?: unknown } | null | undefined)?.kind
  return !!o.isMeta || !!o.isCompactSummary || !!o.isVisibleInTranscriptOnly || o.promptSource === 'system' || (typeof origin === 'string' && origin !== 'human')
}

export type ParseOptions = { images?: boolean; home?: string }

export function parseSession(source: Iterable<string>, id = '', opts: ParseOptions = {}): Session {
  const ctx: RedactContext = { home: opts.home ?? '', cwd: '' }
  const r = (s: string) => redact(s, ctx)
  // Redact first, cut after: a secret cut in half no longer looks like one
  const cut = (s: string, n: number) => r(s).slice(0, n)
  // A key can span several lines of a diff, so a hunk is redacted as one text. A hunk from a
  // file that holds secrets is not shown at all.
  const redactHunk = (file: string, hunk: string[]) => (isSensitiveFile(file) ? [] : r(hunk.join('\n')).split('\n').map((l) => l.slice(0, 300)))
  const rel = (p: string) => {
    let f = p
    if (ctx.cwd && f.startsWith(ctx.cwd + '/')) f = f.slice(ctx.cwd.length + 1)
    return r(f)
  }

  const beats: Beat[] = []
  const images: SessionImage[] = []
  const pending = new Map<string, Pending>()
  const files = new Map<string, { file: string; added: number; removed: number; edits: number }>()
  let t0 = NaN
  let tEnd = NaN
  let title = ''
  let model = ''
  let activeMs = 0
  let toolCalls = 0
  let ranReels = false
  let imageCount = 0
  // Fallback when the transcript has no turn durations: time between events, idle gaps capped
  let gapMs = 0
  let lastMs = NaN

  const at = (ts: unknown) => {
    const ms = Date.parse(str(ts))
    if (!Number.isFinite(ms)) return Number.isFinite(tEnd) ? tEnd - t0 : 0
    if (!Number.isFinite(t0)) t0 = ms
    if (Number.isFinite(lastMs) && ms > lastMs) gapMs += Math.min(ms - lastMs, 120_000)
    lastMs = ms
    tEnd = Math.max(Number.isFinite(tEnd) ? tEnd : ms, ms)
    return ms - t0
  }
  // Scratch files and the agent's own memory are not part of what was built
  const offstage = (file: string) => file.startsWith('<tmp>') || file.startsWith('~/.claude/') || file.startsWith('/tmp/')
  const touch = (file: string, added: number, removed: number) => {
    const f = files.get(file) ?? { file, added: 0, removed: 0, edits: 0 }
    f.added += added
    f.removed += removed
    f.edits++
    files.set(file, f)
  }
  const image = (t: number, block: Block, from: 'tool' | 'user') => {
    const src = block.source as { media_type?: unknown; data?: unknown } | undefined
    const type = str(src?.media_type) || 'image/png'
    const bytes = Math.round((str(src?.data).length * 3) / 4)
    const ref = imageCount++
    if (opts.images && str(src?.data) && IMAGE_TYPES.has(type) && bytes <= MAX_IMAGE_BYTES) images[ref] = { mediaType: type, data: str(src?.data) }
    const [w, h] = imageSize(str(src?.data))
    beats.push({ kind: 'image', t, ref, from, bytes, w, h })
  }

  const read = (line: string) => {
    if (!line || SKIP_PREFIX.some((p) => line.startsWith(p))) return
    // Attachments (environment snapshots, skill listings) are large and never shown
    if (line.slice(0, 160).includes('"attachment":')) return
    // A summary pass does not need image bytes: blank them before parsing, which keeps the
    // rest of the line (a prompt sent with a pasted image, a tool result with a screenshot)
    const text = !opts.images && line.length > 200_000 ? line.replace(/"data":"[A-Za-z0-9+/=]{256,}"/g, '"data":""') : line
    let o: Record<string, unknown>
    try {
      o = JSON.parse(text)
    } catch {
      return
    }
    if (o.type === 'ai-title') {
      title = str(o.aiTitle)
      return
    }
    if (o.type === 'system' && o.subtype === 'turn_duration') {
      activeMs += Math.max(0, Number(o.durationMs) || 0)
      at(o.timestamp)
      return
    }
    if (o.type !== 'user' && o.type !== 'assistant') return
    if (o.isSidechain) return
    if (!ctx.cwd && typeof o.cwd === 'string') ctx.cwd = o.cwd
    const t = at(o.timestamp)
    const msg = o.message as { content?: unknown; model?: string } | undefined
    if (!msg) return
    const content: Block[] = typeof msg.content === 'string' ? [{ type: 'text', text: msg.content }] : Array.isArray(msg.content) ? (msg.content as Block[]).filter((b) => b && typeof b === 'object') : []

    if (o.type === 'assistant') {
      if (typeof msg.model === 'string' && !model && msg.model !== '<synthetic>') model = msg.model
      for (const b of content) {
        if (b.type === 'text' && str(b.text).trim()) beats.push({ kind: 'say', t, text: r(str(b.text).trim()) })
        if (b.type === 'tool_use') {
          toolCalls++
          if (/session-reels\/reel\.ts\b/.test(str((b.input as { command?: unknown } | null)?.command).slice(0, MAX_TEXT))) ranReels = true
          pending.set(str(b.id), { name: str(b.name), input: (b.input && typeof b.input === 'object' ? b.input : {}) as Record<string, unknown>, t })
        }
      }
      return
    }

    // A user line is either something the person typed (and pasted) or the result of a tool call
    const result = o.toolUseResult as Record<string, unknown> | undefined
    for (const b of content) {
      if (b.type === 'text' && !notTyped(o) && !result) {
        const raw = str(b.text)
        if (NOT_A_PROMPT.test(raw.trimStart())) continue
        const text = r(cleanPrompt(raw))
        if (!text) continue
        beats.push({ kind: 'prompt', t, text })
      }
      if (b.type === 'image') image(t, b, 'user')
      if (b.type !== 'tool_result') continue
      if (Array.isArray(b.content)) for (const c of b.content as Block[]) if (c?.type === 'image') image(t, c, 'tool')
      const call = pending.get(str(b.tool_use_id))
      if (!call) continue
      pending.delete(str(b.tool_use_id))
      const failed = b.is_error === true
      const name = call.name
      const res = result && typeof result === 'object' ? result : {}

      if ((name === 'Edit' || name === 'MultiEdit' || name === 'Write' || name === 'NotebookEdit') && !failed) {
        const file = rel(str(res.filePath) || str(call.input.file_path))
        if (!file || offstage(file)) continue
        if (res.type === 'create') {
          const body = str(res.content)
          const n = lines(body)
          touch(file, n, 0)
          beats.push({ kind: 'edit', t, file, added: n, removed: 0, created: true, hunk: redactHunk(file, body.split('\n', 40).map((l) => '+' + l.slice(0, 2000))) })
        } else {
          const s = patchStats(res.structuredPatch)
          if (!s.added && !s.removed) continue
          touch(file, s.added, s.removed)
          beats.push({ kind: 'edit', t, file, added: s.added, removed: s.removed, created: false, hunk: redactHunk(file, s.hunk) })
        }
        continue
      }

      if (name === 'Bash') {
        const command = str(call.input.command)
        const out = `${str(res.stdout)}\n${str(res.stderr)}`.trim() || (typeof b.content === 'string' ? b.content : '')
        // Shell commands that edit files (sed -i, heredocs) report their diff too
        const bashDiff = res.bashEditDiff as { files?: { filePath: string; hunks: Patch }[] } | undefined
        for (const f of Array.isArray(bashDiff?.files) ? bashDiff.files : []) {
          const s = patchStats(f?.hunks)
          if (!s.added && !s.removed) continue
          const file = rel(str(f?.filePath))
          if (offstage(file)) continue
          touch(file, s.added, s.removed)
          beats.push({ kind: 'edit', t, file, added: s.added, removed: s.removed, created: false, hunk: redactHunk(file, s.hunk) })
        }
        const message = commitMessage(command)
        if (message && !failed) {
          beats.push({ kind: 'commit', t, message: r(message) })
          continue
        }
        if (TEST_RE.test(command)) {
          const c = testCounts(out)
          beats.push({ kind: 'test', t, command: cut(command.split('\n')[0], 160), ok: !failed && c.failed === 0, ...c })
          continue
        }
        const tail = out.slice(-MAX_TEXT).split('\n').filter((l) => l.trim() && !/^Shell cwd was reset/.test(l)).slice(-4).map((l) => cut(l, 120))
        beats.push({ kind: 'command', t, command: cut(command.split('\n')[0], 160), description: cut(str(call.input.description), 200), ok: !failed, tail })
        continue
      }

      if (name === 'WebSearch' || name === 'WebFetch') {
        const query = str(call.input.query) || str(call.input.url)
        if (query) beats.push({ kind: 'web', t, query: cut(query, 120) })
      }
    }
  }
  for (const line of source) {
    try {
      read(line)
    } catch {
      // Not shaped as expected: leave this line out
    }
  }

  const start = Number.isFinite(t0) ? new Date(t0).toISOString() : ''
  const end = Number.isFinite(tEnd) ? new Date(tEnd).toISOString() : start
  const fileList = [...files.values()].sort((a, b) => b.added + b.removed - (a.added + a.removed))
  return {
    id,
    project: r(projectName(ctx.cwd, ctx.home)).slice(0, 60),
    title: r(title).replace(/\s+/g, ' ').slice(0, 120),
    start,
    end,
    wallMs: Number.isFinite(t0) ? tEnd - t0 : 0,
    activeMs: activeMs || gapMs,
    prompts: beats.filter((b) => b.kind === 'prompt').length,
    toolCalls,
    ranReels,
    added: fileList.reduce((s, f) => s + f.added, 0),
    removed: fileList.reduce((s, f) => s + f.removed, 0),
    files: fileList,
    model: /^[\w.:-]{1,60}$/.test(model) ? model : '',
    beats,
    images,
  }
}

// "/Users/x/code/my-app" -> "my-app"; worktrees and scratch dirs read as their parent. The home
// folder itself is "home", since its name is the person's account name.
export function projectName(cwd: string, home = ''): string {
  if (!cwd) return 'session'
  if (cwd === home || /^(?:\/(?:Users|home)\/[^/]+|\/root|[A-Za-z]:\\Users\\[^\\]+)[\\/]?$/.test(cwd)) return 'home'
  if (/scratch/.test(cwd) && /Application Support|claude-\d+/.test(cwd)) return 'scratch'
  const wt = cwd.match(/\/([^/]+)\/\.claude\/worktrees\//)
  if (wt) return wt[1]
  return cwd.split('/').filter(Boolean).pop() ?? 'session'
}

// A summary small enough to list hundreds of sessions: no beats, no images, and none of the words
// typed in it. `opening` only tells two copies of one session from two sessions.
export type SessionSummary = Omit<Session, 'beats' | 'images' | 'files'> & { files: number; images: number; edits: number; opening: string }

function fingerprint(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return h.toString(36)
}

export function summarize(s: Session): SessionSummary {
  const { beats, images: _i, files, ...rest } = s
  return {
    ...rest,
    files: files.length,
    images: beats.filter((b) => b.kind === 'image').length,
    edits: beats.filter((b) => b.kind === 'edit').length,
    opening: fingerprint((beats.find((b) => b.kind === 'prompt') as { text: string } | undefined)?.text ?? ''),
  }
}
