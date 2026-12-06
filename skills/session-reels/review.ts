// Node only: what leaves the machine is exactly what was reviewed. A review lists every word and
// every screen of a reel and gives it a code; exporting asks for that code, so a reel that changed
// since (new notes, more of the session) has to be reviewed again.

import { createHash } from 'node:crypto'
import type { SessionImage } from './parse.ts'
import { wordsOf, type Reel } from './storyboard.ts'

export type Review = { words: string[]; images: number[]; code: string }

export function reviewOf(reel: Reel, images: SessionImage[]): Review {
  const hash = createHash('sha256').update(JSON.stringify(reel))
  for (const ref of reel.images) hash.update(`${ref}:`).update(images[ref]?.data ?? '')
  return { words: wordsOf(reel), images: reel.images, code: hash.digest('hex').slice(0, 12) }
}
