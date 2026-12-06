// Node only: the outcome notes written for a session, kept on this machine outside any repo.
// The agent writes them after reading a transcript, so they get the same treatment as the
// transcript: only known fields, bounded sizes, and every word through redact().

import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { redact } from './redact.ts'
import type { Notes } from './storyboard.ts'

const MAX_FILE = 64_000
const dir = () => process.env.SESSION_REELS_NOTES || join(homedir(), '.config', 'session-reels')
const fileFor = (id: string) => (/^[\w-]{1,100}$/.test(id) ? join(dir(), `${id}.json`) : null)

const text = (v: unknown, n: number) => redact(String(v), { home: homedir() }).replace(/\s+/g, ' ').trim().slice(0, n)
const ref = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : undefined)
const seconds = (v: unknown) => (typeof v === 'number' && v >= 1 && v <= 10 ? v : undefined)
const drop = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T

// Throws with a message that says what the file should look like
export function parseNotes(json: string): Notes {
  if (json.length > MAX_FILE) throw new Error('notes are too long')
  const n = JSON.parse(json) as Partial<Notes> | null
  const outcomes: unknown[] | null = Array.isArray(n?.outcomes) ? n.outcomes : null
  const bad = (o: unknown) => !o || typeof o !== 'object' || ref((o as { chapter?: unknown }).chapter) === undefined || typeof (o as { text?: unknown }).text !== 'string'
  if (!n || !outcomes || outcomes.some(bad)) throw new Error('notes should look like {"outcomes": [{"chapter": 1, "text": "Right-click menus on the timeline"}]}')
  return drop({
    title: typeof n.title === 'string' ? text(n.title, 80) : undefined,
    ask: typeof n.ask === 'string' ? text(n.ask, 170) : undefined,
    hero: ref(n.hero),
    heroHold: seconds(n.heroHold),
    outcomes: (outcomes as Notes['outcomes']).slice(0, 12).map((o) =>
      drop({
        chapter: o.chapter,
        text: text(o.text, 120),
        image: o.image === null ? null : ref(o.image),
        before: ref(o.before),
        focus: Array.isArray(o.focus) && o.focus.length === 4 && o.focus.every((x) => typeof x === 'number' && x >= 0 && x <= 1) ? o.focus : undefined,
        ask: typeof o.ask === 'string' ? text(o.ask, 120) : undefined,
        hold: seconds(o.hold),
        proof: typeof o.proof === 'string' && o.proof.trim() ? text(o.proof, 200) : undefined,
      }),
    ),
  })
}

// A damaged file is the same as none: the reel falls back to guessing
export function readNotes(id: string): Notes | undefined {
  const file = fileFor(id)
  if (!file || !existsSync(file)) return undefined
  try {
    return lstatSync(file).size > MAX_FILE ? undefined : parseNotes(readFileSync(file, 'utf8'))
  } catch {
    return undefined
  }
}

export function saveNotes(id: string, notes: Notes): string {
  const file = fileFor(id)
  if (!file) throw new Error('not a session id')
  const clean = parseNotes(JSON.stringify(notes))
  mkdirSync(dir(), { recursive: true, mode: 0o700 })
  // Written beside and moved into place, so a reader never sees half a file
  const temp = `${file}.${process.pid}.tmp`
  writeFileSync(temp, JSON.stringify(clean, null, 2), { mode: 0o600, flag: 'wx' })
  renameSync(temp, file)
  return file
}
