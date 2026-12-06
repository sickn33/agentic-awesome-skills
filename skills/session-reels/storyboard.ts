// Turns a Session into a Reel: a short vertical video, as a list of timed scenes. Deterministic:
// the same session (and the same notes) always cut the same reel.
//
// A reel is made to be shown to people, and a transcript is private, so a reel holds only what was
// chosen for it: the words in the notes, the screens, and numbers. Nothing anyone typed, ran or
// committed is shown because a rule picked it. Without notes a reel is its title, its screens and
// its numbers. The edit:
//   1. The result: the finished screen, with the title.
//   2. The ask, when the notes quote it.
//   3. What changed: each outcome over its screen, after the ask the notes quote for it, and the
//      diff the notes name as proof. Tests, when a failing run later passed.
//   4. What changed, as a list, and one quiet line of numbers.

import type { Beat, Session } from './parse.ts'

export type Focus = [number, number, number, number] // x, y, w, h as fractions of a screen

export type Scene = { start: number; dur: number } & (
  | { kind: 'hero'; image: number | null; title: string }
  | { kind: 'ask'; text: string }
  | { kind: 'outcome'; ask: string; text: string; image: number | null; before: number | null; focus: Focus | null }
  | { kind: 'diff'; file: string; added: number; removed: number; lines: string[] }
  | { kind: 'shot'; image: number }
  | { kind: 'tests'; passed: number; failed: number }
  | { kind: 'outro'; title: string; outcomes: string[]; workMs: number; prompts: number; added: number; removed: number }
)
export type SceneKind = Scene['kind']
// A scene before it is placed on the timeline
type Draft = Scene extends infer S ? (S extends Scene ? Omit<S, 'start'> : never) : never

export type Reel = {
  id: string
  title: string
  project: string
  w: number
  h: number
  fps: number
  duration: number
  scenes: Scene[]
  images: number[] // image refs the reel shows, to preload
}

// What the agent running the skill writes after reading `reel.ts digest`
export type Notes = {
  title?: string // replaces the session title
  ask?: string // the opening ask, quoted: the person's own words, shortened
  hero?: number // screenshot ref to open on; default: the fullest one from the end of the session
  heroHold?: number // seconds on the opening screen
  outcomes: {
    chapter: number // from the digest
    text: string // the result, in a few words: "Right-click menus on the timeline"
    image?: number | null // screenshot ref to show it over; null for none; default: the chapter's last
    before?: number | null // a screenshot of the same view before the change, to fade from
    focus?: Focus // part of the screen to ease in on
    ask?: string // the ask that led to it, quoted
    hold?: number // seconds on screen, when it needs longer than usual
    proof?: string // a file (or the end of its path) whose diff follows this outcome
  }[]
}

export type ReelOptions = {
  maxSeconds?: number // 40 by default
  screens?: boolean // false: no screenshots
  notes?: Notes
}

// Seconds per scene. Long enough to read a line, short enough to feel like a feed.
const DUR = { hero: 2.8, outcome: 3.4, beforeAfter: 4.4, textOnly: 2.6, diff: 2.6, shot: 2.4, tests: 2.2 }
const outroDur = (n: number) => Math.min(6, 3 + n * 0.6)
const MAX_OUTCOMES = 6
const MAX_DIFFS = 2
const MAX_SHOTS = 6
const MIN_IMAGE_BYTES = 6000 // icons and 1px captures are not screens

export const fmtDuration = (ms: number) => {
  const m = Math.round(ms / 60000)
  if (m < 1) return `${Math.max(1, Math.round(ms / 1000))}s`
  if (m < 60) return `${m}m`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`
}

// First sentence, at most n characters, cut on a word.
export function clip(text: string, n: number): string {
  const s = text.replace(/https?:\/\/\S+/g, (u) => u.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0]).replace(/\s+/g, ' ').trim()
  const sentence = s.match(/^.{12,}?[.!?](\s|$)/)?.[0].trim() ?? s
  if (sentence.length <= n) return sentence
  const cut = sentence.slice(0, n - 1)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n * 0.6)).replace(/[,;:\s]+$/, '') + '…'
}

// Prompts are typed fast and lowercase; on screen they read as sentences
export const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// Markdown to plain words: no emphasis, code ticks, headings or code blocks
const plain = (s: string) =>
  s
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\*\*|__|`/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

// A guess at a chapter's outcome, offered to whoever writes the notes and never shown in a reel: the
// opening sentence of the agent's last reply, when it states a result.
export function outcomeOf(reply: string, max = 80): string {
  let s = plain(reply).split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim()
  s = s.replace(/^(?:perfect|great|done|okay|ok|sure|all set|got it|excellent|nice|alright)\b[!.,:;—–-]*\s*/i, '')
  s = s.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? s
  if (!s || s.endsWith('?') || /^(?:no|yes|not yet|not quite)\b[,.]/i.test(s) || /^(run|open|try|here|to test|you can test|test it|let me|i'll|i will|i'm going|first,|next,)\b/i.test(s)) return ''
  s = s
    .replace(/\s+(?:at|on|in)\s+(?:https?:\/\/)?localhost[^\s,;]*/gi, '') // where it runs is not what it is
    .replace(/(?:https?:\/\/)?localhost:\d+\S*/gi, '')
    .replace(/(?:[,;]\s*|\s+)(?:and\s+)?(?:it's|it is|they're|they are|everything is|both are)?\s*(?:committed|pushed)\b.*$/i, '') // shipping is not the outcome
    .replace(/^(?:i've|i have|i)\s+(?:now\s+|also\s+)?/i, '') // notes, not a report: "Added…", not "I added…"
    .replace(/[.!:,\s]+$/, '')
    .replace(/(?:\s+(?:of|at|on|in|to|for|from|is|are|was|were|lives|live|now))+$/i, '') // left hanging by a removed link
    .trim()
  // Says that something happened, not what: "All five changes are done", "I made your three changes"
  if (s.length < 8 || s.split(' ').length < 3 || /^(?:all|both|the|your)\s+(?:\S+\s+)?(?:changes|fixes|improvements|updates|removals|things)\b|\b(?:made|did|done with)\s+(?:your|the|all|both)\s+(?:\S+\s+)?(?:changes|fixes|removals)\b|^(?:it's|that's|this is) (?:done|ready|fixed)$|^(?:everything|it) (?:is|now) (?:done|works|working)$/i.test(s)) return ''
  if (s.length > max) {
    // Keep the main clause: cut at the first clause break after a few words
    const m = s.slice(24).search(/[,:;—–]\s| and | with | so | but /)
    if (m >= 0 && m + 24 <= max) s = s.slice(0, m + 24)
  }
  return sentence(s.length > max ? clip(s, max) : s)
}

type Shot = Extract<Beat, { kind: 'image' }>
type Edit = Extract<Beat, { kind: 'edit' }>

export type Chapter = {
  index: number
  ask: string // the prompt that opened it
  t0: number
  t1: number // its last beat
  reply: string // the agent's last words in it
  outcome: string // outcomeOf(reply)
  edits: number
  added: number
  removed: number
  files: string[]
  changes: { file: string; added: number; removed: number }[] // per file, biggest first
  diffs: Edit[]
  shots: Shot[]
  tests: { ok: boolean; passed: number; failed: number }[]
  commits: string[]
  chore: boolean // nothing to show: no edits, no screens (commit, merge, a question)
}

const isScreen = (b: Beat): b is Shot => b.kind === 'image' && b.from === 'tool' && (b.bytes === 0 || b.bytes >= MIN_IMAGE_BYTES) && !(b.w && b.h && (b.w < 240 || b.h < 160))

// Each prompt opens a chapter. Beats before the first prompt belong to the first chapter.
export function chapters(session: Session, screens = true): Chapter[] {
  const out: Chapter[] = []
  const open = (ask: string, t: number) => out.push({ index: out.length, ask, t0: t, t1: t, reply: '', outcome: '', edits: 0, added: 0, removed: 0, files: [], changes: [], diffs: [], shots: [], tests: [], commits: [], chore: false })
  for (const b of session.beats) {
    if (b.kind === 'prompt') {
      open(b.text, b.t)
      continue
    }
    if (!out.length) open('', b.t)
    const c = out[out.length - 1]
    c.t1 = b.t
    if (b.kind === 'say') c.reply = b.text
    if (b.kind === 'edit') {
      c.edits++
      c.diffs.push(b)
      c.added += b.added
      c.removed += b.removed
      if (!c.files.includes(b.file)) c.files.push(b.file)
      const change = c.changes.find((x) => x.file === b.file)
      if (change) Object.assign(change, { added: change.added + b.added, removed: change.removed + b.removed })
      else c.changes.push({ file: b.file, added: b.added, removed: b.removed })
    }
    if (b.kind === 'test') c.tests.push({ ok: b.ok, passed: b.passed, failed: b.failed })
    if (b.kind === 'commit') c.commits.push(b.message)
    if (screens && isScreen(b)) c.shots.push(b)
  }
  for (const c of out) {
    c.outcome = outcomeOf(c.reply)
    c.changes.sort((a, b) => b.added - a.added)
    c.chore = c.shots.length === 0 && (c.edits === 0 || (c.commits.length > 0 && c.edits <= 2))
  }
  return out
}

// The part of a hunk worth filming: the stretch with the most additions and fewest deletions
function diffWindow(hunk: string[], max = 18): string[] {
  const value = (l: string) => (l.startsWith('+') ? 1 : l.startsWith('-') ? -1 : 0)
  let best = 0
  let top = -Infinity
  for (let i = 0; i === 0 || i + max <= hunk.length; i++) {
    const v = hunk.slice(i, i + max).reduce((s, l) => s + value(l), 0)
    if (v > top) [best, top] = [i, v]
  }
  return hunk.slice(best, best + max)
}

const biggest = (list: Edit[]) => list.reduce<Edit | null>((b, e) => (!b || e.added > b.added ? e : b), null)

type Pick = { chapter: Chapter; text: string; ask: string; image: number | null; before: number | null; focus: Focus | null; hold?: number; proof: Draft[] }

const between = (n: unknown, low: number, high: number): n is number => typeof n === 'number' && n >= low && n <= high
const seconds = (n: unknown) => (between(n, 1, 10) ? n : undefined)
const validFocus = (f: unknown): Focus | null => (Array.isArray(f) && f.length === 4 && f.every((n) => between(n, 0, 1)) && f[2] > 0 && f[3] > 0 ? (f as Focus) : null)

// The result: the screen the notes name, or the fullest view among the last quarter. Area beats
// bytes: a tight crop of one button can be heavy, a whole page is what was built.
function heroOf(shots: Shot[], wanted?: number): Shot | null {
  const named = wanted === undefined ? undefined : shots.find((s) => s.ref === wanted)
  if (named) return named
  const fullness = (s: Shot) => s.w * s.h * 1e3 + s.bytes / 1e3 + s.t / 1e9
  return shots.slice(Math.floor(shots.length * 0.75)).reduce<Shot | null>((best, s) => (!best || fullness(s) >= fullness(best) ? s : best), null)
}

// A chapter's own picture: its last screen, unless that is the opening shot and it has another
function pictureOf(c: Chapter, hero: Shot | null): number | null {
  const last = c.shots.at(-1)
  return (last && hero && last.ref === hero.ref && c.shots.length > 1 ? c.shots.at(-2) : last)?.ref ?? null
}

function outcomesOf(notes: Notes, chs: Chapter[], hero: Shot | null, known: Set<number>): Pick[] {
  const valid = (ref: number | null | undefined) => (ref != null && known.has(ref) ? ref : null)
  return notes.outcomes
    .filter((o) => o.text?.trim() && chs[o.chapter])
    .sort((a, b) => a.chapter - b.chapter)
    .map((o) => ({
      chapter: chs[o.chapter],
      text: sentence(o.text.trim().replace(/\.$/, '')),
      ask: sentence(o.ask?.trim() ?? ''),
      image: o.image === undefined ? pictureOf(chs[o.chapter], hero) : valid(o.image),
      before: valid(o.before),
      focus: validFocus(o.focus),
      hold: seconds(o.hold),
      proof: [],
    }))
}

// Which outcome a moment belongs to: the first one told at or after its chapter, so an outcome
// also covers the untold chapters merged into it
const tellerOf = (picks: Pick[], chapter: number) => picks.find((p) => p.chapter.index >= chapter)

// The diffs the notes name, right after their outcome, and only those
function addDiffs(picks: Pick[], notes: Notes, chs: Chapter[]) {
  let left = MAX_DIFFS
  for (const o of notes.outcomes) {
    const pick = picks.find((p) => p.chapter.index === o.chapter && p.text === sentence(o.text.trim().replace(/\.$/, '')))
    if (!o.proof || !pick || !left) continue
    const covered = chs.filter((c) => tellerOf(picks, c.index)?.chapter === pick.chapter).flatMap((c) => c.diffs)
    const e = biggest(covered.filter((x) => x.hunk.length > 3 && x.added > 0 && x.file.endsWith(o.proof!)))
    if (!e) continue
    left--
    pick.proof.push({ kind: 'diff', dur: DUR.diff, file: e.file, added: e.added, removed: e.removed, lines: diffWindow(e.hunk) })
  }
}

// Tests, only when a failing run later passed: two numbers, and the chapter they ended in
function testsOf(chs: Chapter[]): { chapter: number; scene: Draft } | null {
  const runs = chs.flatMap((c) => c.tests.map((x) => ({ ...x, chapter: c.index })))
  const at = runs.findLastIndex((x) => x.ok && x.passed > 0)
  const red = runs.slice(0, Math.max(0, at)).filter((x) => !x.ok)
  if (at < 0 || !red.length) return null
  return { chapter: runs[at].chapter, scene: { kind: 'tests', dur: DUR.tests, passed: runs[at].passed, failed: Math.max(1, ...red.map((x) => x.failed)) } }
}

const durOf = (p: Pick) => p.hold ?? (p.image === null ? DUR.textOnly : p.before !== null ? DUR.beforeAfter : DUR.outcome)
const sum = (d: { dur: number }[]) => d.reduce((s, x) => s + x.dur, 0)

// Fit the length: proof goes first, then text-only outcomes, then the earliest ones
function fit(picks: Pick[], maxSeconds: number, fixed: number): Pick[] {
  const kept = [...picks]
  const total = () => fixed + kept.reduce((s, p) => s + durOf(p) + sum(p.proof), 0) + outroDur(kept.length)
  while (total() > maxSeconds) {
    const proven = kept.findLast((p) => p.proof.length)
    if (!proven) break
    proven.proof.pop()
  }
  while (kept.length > MAX_OUTCOMES || (kept.length && total() > maxSeconds)) {
    const i = kept.findIndex((p) => p.image === null)
    kept.splice(i >= 0 ? i : 0, 1)
  }
  return kept
}

export function storyboard(session: Session, opts: ReelOptions = {}): Reel {
  const maxSeconds = opts.maxSeconds ?? 40
  const { notes } = opts
  const chs = chapters(session, opts.screens !== false)
  const shots = chs.flatMap((c) => c.shots)
  const known = new Set(opts.screens === false ? [] : session.beats.flatMap((b) => (b.kind === 'image' ? [b.ref] : [])))
  const hero = heroOf(shots, notes?.hero)
  const title = clip(notes?.title || session.title || session.project, 64)

  const opening: Draft[] = [{ kind: 'hero', dur: seconds(notes?.heroHold) ?? DUR.hero, image: hero?.ref ?? null, title }]
  const ask = sentence(clip(notes?.ask ?? '', 170))
  if (ask) opening.push({ kind: 'ask', dur: Math.min(4, Math.max(1.9, 1.2 + ask.length * 0.018)), text: ask })

  let picks: Pick[] = notes ? outcomesOf(notes, chs, hero, known) : []
  if (notes) addDiffs(picks, notes, chs)
  const tests = testsOf(chs)
  const backed = tests && tellerOf(picks, tests.chapter)
  if (tests && backed) backed.proof.push(tests.scene)
  picks = fit(picks, maxSeconds, sum(opening))

  const middle: Draft[] = []
  for (const p of picks) middle.push({ kind: 'outcome', dur: durOf(p), ask: p.ask, text: p.text, image: p.image, before: p.before, focus: p.focus }, ...p.proof)
  if (!picks.length) {
    // Nothing written about it: its screens speak, the last of each chapter
    let budget = maxSeconds - sum(opening) - outroDur(0)
    const take = chs.flatMap((c) => c.shots.slice(-1)).filter((s) => s !== hero).slice(-MAX_SHOTS)
    for (const d of [...take.map((s): Draft => ({ kind: 'shot', dur: DUR.shot, image: s.ref })), ...(tests ? [tests.scene] : [])]) {
      if (d.dur > budget) continue
      middle.push(d)
      budget -= d.dur
    }
  }

  const drafts: Draft[] = [
    ...opening,
    ...middle,
    { kind: 'outro', dur: outroDur(picks.length), title, outcomes: picks.slice(-5).map((p) => p.text), workMs: session.activeMs || session.wallMs, prompts: session.prompts, added: session.added, removed: session.removed },
  ]
  let start = 0
  const scenes = drafts.map((d) => {
    const scene = { ...d, start } as Scene
    start += d.dur
    return scene
  })
  const images = new Set<number>()
  for (const s of scenes) for (const ref of s.kind === 'outcome' ? [s.image, s.before] : s.kind === 'hero' || s.kind === 'shot' ? [s.image] : []) if (ref !== null) images.add(ref)
  return { id: session.id, title, project: session.project, w: 1080, h: 1920, fps: 30, duration: start, scenes, images: [...images] }
}

// Every word a reel shows, scene by scene, for reviewing it before it leaves the machine
export function wordsOf(reel: Reel): string[] {
  const out: string[] = []
  for (const s of reel.scenes) {
    if (s.kind === 'hero') out.push(s.title)
    if (s.kind === 'ask') out.push(`“${s.text}”`)
    if (s.kind === 'outcome') out.push(...(s.ask ? [`“${s.ask}”`] : []), s.text)
    if (s.kind === 'diff') out.push(`${s.file} +${s.added} −${s.removed}`, ...s.lines)
    if (s.kind === 'tests') out.push(`${s.failed} tests failing, ${s.passed} passing`)
    if (s.kind === 'outro') out.push(`${fmtDuration(s.workMs)} of work, ${s.prompts} prompts, +${s.added} −${s.removed}`)
  }
  return [...new Set(out.filter((l) => l.trim()))]
}

export function sceneAt(reel: Reel, t: number): { scene: Scene; local: number; index: number } {
  const clamped = Math.min(Math.max(t, 0), reel.duration - 1e-6)
  let index = reel.scenes.findIndex((s) => clamped < s.start + s.dur)
  if (index < 0) index = reel.scenes.length - 1
  const scene = reel.scenes[index]
  return { scene, local: clamped - scene.start, index }
}
