// Node side: find transcripts on disk and read them line by line without loading a whole
// file into one string (transcripts with screenshots run to hundreds of MB).
// Claude Code keeps one folder per working directory under ~/.claude/projects, and one
// <session-id>.jsonl per session in it. Subagent transcripts live in <session-id>/ folders and
// are not sessions of their own.

import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { parseSession, summarize, type Session, type SessionSummary } from './parse.ts'

// SESSION_REELS_ROOT points the feed at other transcripts, such as a set made for a demo
export const PROJECTS_ROOT = process.env.SESSION_REELS_ROOT || join(homedir(), '.claude', 'projects')

export function* readLines(file: string, chunk = 1 << 20): Generator<string> {
  const fd = openSync(file, 'r')
  const buf = Buffer.alloc(chunk)
  let rest: Buffer[] = []
  try {
    for (;;) {
      const n = readSync(fd, buf, 0, chunk, null)
      if (n === 0) break
      let from = 0
      for (let i = buf.indexOf(10, 0); i >= 0 && i < n; i = buf.indexOf(10, i + 1)) {
        rest.push(buf.subarray(from, i))
        yield Buffer.concat(rest).toString('utf8')
        rest = []
        from = i + 1
      }
      if (from < n) rest.push(Buffer.from(buf.subarray(from, n)))
    }
    if (rest.length) yield Buffer.concat(rest).toString('utf8')
  } finally {
    closeSync(fd)
  }
}

export type Listed = SessionSummary & { key: string }

const SESSION_FILE = /^[\w-]{1,100}\.jsonl$/
const PROJECT_DIR = /^[\w.-]{1,255}$/

// key = "<project folder>/<session id>", the only thing the browser ever sends back. The file it
// names has to be a real file inside the root, once links are followed.
export function fileForKey(key: string, root = PROJECTS_ROOT): string | null {
  if (!/^[\w.-]{1,255}\/[\w-]{1,100}$/.test(key)) return null
  const file = resolve(root, key + '.jsonl')
  try {
    const real = realpathSync(file)
    return real.startsWith(realpathSync(root) + sep) && statSync(real).isFile() ? real : null
  } catch {
    return null
  }
}

// Reading every transcript takes seconds, so summaries (already redacted) are kept on disk and
// reused while a file is unchanged. Bump VERSION when what a summary holds, or redaction, changes.
const VERSION = 4
const cacheFile = () => join(process.env.SESSION_REELS_CACHE || join(homedir(), '.cache', 'session-reels'), 'sessions.json')
type Entry = { stamp: string; summary: Listed }
let cache: Map<string, Entry> | null = null

function readCache(): Map<string, Entry> {
  try {
    const c = JSON.parse(readFileSync(cacheFile(), 'utf8')) as { version: number; entries: [string, Entry][] }
    if (c.version === VERSION && Array.isArray(c.entries)) return new Map(c.entries)
  } catch {
    // No cache, or a damaged one: start again
  }
  return new Map()
}

function writeCache(entries: Map<string, Entry>) {
  try {
    const file = cacheFile()
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
    const temp = `${file}.${process.pid}.tmp`
    writeFileSync(temp, JSON.stringify({ version: VERSION, entries: [...entries] }), { mode: 0o600 })
    renameSync(temp, file)
  } catch {
    // Only a cache: listing works without it
  }
}

export function listSessions(root = PROJECTS_ROOT): Listed[] {
  cache ??= readCache()
  const seen = new Map<string, Entry>()
  let changed = false
  let dirs: string[] = []
  try {
    dirs = readdirSync(root).filter((d) => PROJECT_DIR.test(d))
  } catch {
    return []
  }
  for (const dir of dirs) {
    let names: string[] = []
    try {
      names = readdirSync(join(root, dir)).filter((f) => SESSION_FILE.test(f))
    } catch {
      continue // not a folder, or not ours to read
    }
    for (const name of names) {
      const id = name.slice(0, -6)
      const key = `${dir}/${id}`
      // One unreadable transcript must not hide the rest
      try {
        const file = fileForKey(key, root)
        if (!file) continue
        const st = statSync(file)
        const stamp = `${st.size}:${st.mtimeMs}`
        let hit = cache.get(file)
        if (hit?.stamp !== stamp) {
          hit = { stamp, summary: { ...summarize(parseSession(readLines(file), id, { home: homedir() })), key } }
          changed = true
        }
        seen.set(file, hit!)
      } catch {
        continue
      }
    }
  }
  if (changed) {
    for (const [file, e] of seen) cache.set(file, e)
    for (const file of cache.keys()) if (!existsSync(file)) cache.delete(file)
    writeCache(cache)
  }
  // Resuming a session copies its beginning into a new file: keep the one that got furthest
  const best = new Map<string, Listed>()
  for (const { summary: s } of seen.values()) {
    const same = s.start ? `${s.project} ${s.start} ${s.opening}` : s.key
    const other = best.get(same)
    if (!other || s.end > other.end) best.set(same, s)
  }
  return [...best.values()].sort((a, b) => b.start.localeCompare(a.start))
}

export function loadSession(file: string, images = true): Session {
  const id = (file.split(sep).pop() ?? '').replace(/\.jsonl$/, '').replace(/[^\w-]/g, '').slice(0, 100)
  return parseSession(readLines(file), id, { images, home: homedir() })
}
