// Node only: the feed's small local server. createApi() answers /list, /reel, /image, /review,
// /export and /file from the transcripts on this machine; startFeed() adds the page.
//
// What it serves is private, so startFeed() listens on 127.0.0.1 only and asks for a key made for
// this run: the link carries it once, then a cookie does. Other sites, other machines and other
// accounts on this one are refused.

import { spawn } from 'node:child_process'
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findFont, moduleSource, renderMp4 } from './export.ts'
import { readNotes } from './notes.ts'
import type { Session } from './parse.ts'
import { fileForKey, listSessions, loadSession } from './sessions.ts'
import { reviewOf } from './review.ts'
import { storyboard } from './storyboard.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

export const safeName = (s: string) => s.replace(/[^\w.-]+/g, '-').replace(/^[.-]+/, '').slice(0, 60) || 'session'

export function createApi() {
  const recent = new Map<string, { stamp: string; session: Session }>()
  const get = (key: string): Session | null => {
    const file = fileForKey(key)
    if (!file) return null
    const st = statSync(file)
    const stamp = `${st.size}:${st.mtimeMs}`
    const hit = recent.get(key)
    if (hit?.stamp === stamp) return hit.session
    const session = loadSession(file)
    recent.delete(key)
    recent.set(key, { stamp, session })
    while (recent.size > 4) recent.delete(recent.keys().next().value!)
    return session
  }
  // Finished videos wait here until they are fetched, and never outlive the server
  const files = new Map<string, { dir: string; name: string }>()
  const forget = (id: string) => {
    const f = files.get(id)
    files.delete(id)
    if (f) rmSync(f.dir, { recursive: true, force: true })
  }
  let running: { abort: () => void; done: Promise<void> } | null = null

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    const fail = (code: number, text: string) => {
      res.statusCode = code
      res.setHeader('content-type', 'text/plain; charset=utf-8')
      res.end(text)
    }
    res.setHeader('x-content-type-options', 'nosniff')
    res.setHeader('cross-origin-resource-policy', 'same-origin')
    res.setHeader('cache-control', 'no-store')
    if (!LOOPBACK.has(req.socket.remoteAddress ?? '')) return fail(403, 'this feed is private')
    const site = req.headers['sec-fetch-site']
    if (site && site !== 'same-origin') return fail(403, 'this feed is private')
    try {
      const u = new URL(req.url ?? '/', 'http://localhost')
      const exportCall = u.pathname === '/export'
      if (req.method !== (exportCall ? 'POST' : 'GET')) return fail(405, 'method not allowed')
      // A form on another site can post without reading the answer: the page proves itself
      if (exportCall && req.headers['x-session-reels'] !== '1') return fail(403, 'this feed is private')
      const json = (v: unknown) => {
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify(v))
      }
      if (u.pathname === '/list') {
        // Enough to show the feed, and none of what was said in a session
        const listed = listSessions().map((s) => {
          const n = readNotes(s.id)
          return { ...s, notes: n && { title: n.title, ask: n.ask } }
        })
        return json(listed)
      }
      if (u.pathname === '/file') {
        const id = u.searchParams.get('id') ?? ''
        const f = files.get(id)
        if (!f) return fail(404, 'no such file')
        res.setHeader('content-type', 'video/mp4')
        res.setHeader('content-disposition', `attachment; filename="${f.name}"`)
        res.end(readFileSync(join(f.dir, f.name)))
        return forget(id)
      }
      const session = get(u.searchParams.get('key') ?? '')
      if (!session) return fail(404, 'no such session')
      const notes = readNotes(session.id)
      const reel = storyboard(session, { notes })
      if (u.pathname === '/reel') return json(reel)
      const review = reviewOf(reel, session.images)
      if (u.pathname === '/review') return json(review)
      if (u.pathname === '/image') {
        const ref = Number(u.searchParams.get('ref'))
        const img = reel.images.includes(ref) ? session.images[ref] : undefined // only what the reel shows
        if (!img) return fail(404, 'no such image')
        res.setHeader('content-type', img.mediaType) // one of four picture types, checked by the parser
        res.setHeader('cache-control', 'private, max-age=600')
        return void res.end(Buffer.from(img.data, 'base64'))
      }
      if (!exportCall) return fail(404, 'not found')
      if (u.searchParams.get('reviewed') !== review.code) return fail(409, 'this reel changed since it was reviewed: review it again')
      if (running) return fail(409, 'another export is running')
      const gone = new AbortController()
      let finished: () => void = () => {}
      running = { abort: () => gone.abort(), done: new Promise((ok) => (finished = ok)) }
      res.once('close', () => gone.abort())
      const dir = mkdtempSync(join(tmpdir(), 'session-reel-out-'))
      const name = `reel-${safeName(session.project)}-${session.id.slice(0, 8)}.mp4`
      try {
        res.setHeader('content-type', 'text/plain; charset=utf-8')
        await renderMp4(reel, session.images, join(dir, name), (done, total) => done % 15 === 0 && res.write(`${done / total}\n`), gone.signal)
        while (files.size >= 3) forget(files.keys().next().value!)
        const id = randomUUID()
        files.set(id, { dir, name })
        res.end(`file ${id}\n`)
      } catch (e) {
        rmSync(dir, { recursive: true, force: true })
        res.end(`error ${(e as Error).message.split('\n')[0]}\n`)
      } finally {
        running = null
        finished()
      }
    } catch {
      if (!res.headersSent) fail(500, 'that did not work')
      else res.end()
    }
  }
  // Ends an export under way and removes every video still waiting
  const stop = async () => {
    running?.abort()
    await running?.done
    for (const id of [...files.keys()]) forget(id)
  }
  return Object.assign(handle, { stop })
}

const page = (nonce: string) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Session reels</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/page.css">
<style nonce="${nonce}">@font-face{font-family:'Inter Variable';src:url(/font.woff2);font-weight:100 900}body{margin:0}</style>
<div id="feed"></div><script type="module" nonce="${nonce}">import { mountFeed } from '/page.ts'; mountFeed(document.getElementById('feed'), { api: '' })</script></html>`

const policy = (nonce: string) =>
  `default-src 'none'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'nonce-${nonce}'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`

// By digest, so whatever was sent compares in the same time and never throws
const digest = (s: string) => createHash('sha256').update(s).digest()
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b))

export type Feed = { link: string; ticket: string; close: () => Promise<void> }

// `link` opens the feed for as long as it runs. `ticket` is the same link good for one use, for
// handing to the browser on a command line, where other accounts could see it.
export async function startFeed(project = '', port = 4747): Promise<Feed> {
  const api = createApi()
  const font = findFont()
  const key = randomBytes(24).toString('hex')
  const session = randomBytes(24).toString('hex')
  const tickets = new Set<string>()
  let at = 0
  const answer = (req: IncomingMessage, res: ServerResponse) => {
    const deny = (code: number, text = '') => {
      res.statusCode = code
      res.setHeader('content-type', 'text/plain; charset=utf-8')
      res.end(text)
    }
    // By a local name only, so a site can't point its own name here
    if (req.headers.host !== `127.0.0.1:${at}`) return deny(403)
    res.setHeader('x-content-type-options', 'nosniff')
    res.setHeader('referrer-policy', 'no-referrer')
    res.setHeader('cross-origin-opener-policy', 'same-origin')
    res.setHeader('cache-control', 'no-store')
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${at}`)
    const cookie = `session_reels_${at}`
    const given = (req.headers.cookie ?? '').split(/;\s*/).find((c) => c.startsWith(`${cookie}=`))?.slice(cookie.length + 1) ?? ''
    const send = (type: string, body: string | Buffer) => {
      res.setHeader('content-type', type)
      res.end(body)
    }
    const nonce = randomBytes(16).toString('base64')
    if (url.pathname === '/' && url.searchParams.has('key')) {
      const k = url.searchParams.get('key') ?? ''
      if (!same(k, key) && !tickets.delete(k)) return deny(403, 'This link has expired. Run the open command again.')
      // Set by a page that then moves on itself: a strict cookie isn't sent after a redirect from elsewhere
      const next = project ? `/?project=${encodeURIComponent(project)}` : '/'
      res.setHeader('set-cookie', `${cookie}=${session}; HttpOnly; SameSite=Strict; Path=/`)
      res.setHeader('content-security-policy', policy(nonce))
      return send('text/html; charset=utf-8', `<!doctype html><title>Session reels</title><script nonce="${nonce}">location.replace(${JSON.stringify(next).replace(/</g, '\\u003c')})</script>`)
    }
    if (!same(given, session)) return deny(403, 'This feed is private. Open it with the link the open command printed.')
    if (url.pathname === '/') {
      res.setHeader('content-security-policy', policy(nonce))
      return send('text/html; charset=utf-8', page(nonce))
    }
    if (url.pathname === '/page.css') return send('text/css', readFileSync(join(HERE, 'page.css')))
    if (url.pathname === '/font.woff2') return font ? send('font/woff2', readFileSync(font)) : deny(404)
    const mod = url.pathname.match(/^\/(page|feed|render|storyboard|parse|redact)\.ts$/)
    if (mod) return send('text/javascript', moduleSource(mod[1]))
    void api(req, res)
  }
  const server = createServer((req, res) => {
    // Any page can send a request here, if not read the answer: a malformed one must not end the feed
    try {
      answer(req, res)
    } catch {
      if (!res.headersSent) res.statusCode = 400
      res.end()
    }
  })
  const listen = (p: number) =>
    new Promise<number>((ok, no) => {
      server.once('error', no)
      server.listen(p, '127.0.0.1', () => ok((server.address() as { port: number }).port))
    })
  // A steady port when it is free
  at = await listen(port).catch((e: NodeJS.ErrnoException) => (e.code === 'EADDRINUSE' ? listen(0) : Promise.reject(e)))
  const once = randomBytes(24).toString('hex')
  tickets.add(once)
  const base = `http://127.0.0.1:${at}/?key=`
  return {
    link: base + key,
    ticket: base + once,
    close: async () => {
      await api.stop()
      server.close()
      server.closeAllConnections()
    },
  }
}

// The browser, if there is one to open. Never waited for: it can stay open as long as the feed.
export function openBrowser(url: string): Promise<boolean> {
  return new Promise((ok) => {
    const p = spawn(process.platform === 'darwin' ? '/usr/bin/open' : 'xdg-open', [url], { stdio: 'ignore', detached: true })
    p.once('error', () => ok(false))
    p.once('spawn', () => ok(true))
    p.unref()
  })
}
