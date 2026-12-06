// The words a feed shows around a reel, so every page that plays reels says the same thing the
// same way. Pure; works on a Session or on the summaries the session list returns.

import type { SessionSummary } from './parse.ts'

// "claude-opus-5-5" -> "Claude Opus 5.5"; "claude-sonnet-4-5-20250929" -> "Claude Sonnet 4.5"
export function modelName(model: string): string {
  const m = model.replace(/-\d{8}$/, '').match(/^claude-([a-z]+)-(\d+)(?:-(\d+))?/)
  if (!m) return model
  return `Claude ${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? `.${m[3]}` : ''}`
}

// "58m ago", "3h ago", "4d ago", then a date
export function ago(iso: string, now = Date.now()): string {
  const ms = now - Date.parse(iso)
  if (!Number.isFinite(ms)) return ''
  const m = Math.round(ms / 60000)
  if (m < 60) return `${Math.max(1, m)}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// Counts as feeds print them: 999, 1.2k, 12k
export const compact = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n))

const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

export type FeedMeta = {
  tag: string // the chip: the project
  name: string // first line, medium weight: what was built
  time: string // beside the name: when
  caption: string // the ask, when the notes quote it
  sound: { model: string; facts: string[] } // the "sound" line: which model, and how much work
}

// The words around a reel follow the same rule as the words in it: only what the notes chose
export function feedMeta(s: SessionSummary, notes: { title?: string; ask?: string } = {}, now = Date.now()): FeedMeta {
  return {
    tag: s.project,
    name: notes.title || s.title || s.project,
    time: ago(s.start, now),
    caption: notes.ask ?? '',
    sound: { model: s.model ? modelName(s.model) : '', facts: [plural(s.prompts, 'prompt'), plural(s.toolCalls, 'tool call')] },
  }
}

// Sessions that built something: edits, or screens to show. Making reels isn't building, so a
// session that only ran this skill is left out; one that also changed files stays.
export const worthShowing = (s: SessionSummary): boolean => s.edits > 0 || (s.images > 2 && !s.ranReels)
