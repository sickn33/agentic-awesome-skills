// Node only: renders a reel to MP4 with no dev server and no bundler. A throwaway local server
// hands render.ts to headless Chrome (TypeScript types stripped by Node), Chrome draws each
// frame on a canvas, and ffmpeg encodes the frames. Needs Chrome (or Chromium) and ffmpeg.
//
// While it runs, nothing else on the machine can reach the session: the server answers only under
// a random path, and Chrome is driven through a pipe rather than a debugging port.

import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { accessSync, constants, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import type { Readable, Writable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import type { SessionImage } from './parse.ts'
import type { Reel } from './storyboard.ts'

const HERE = dirname(fileURLToPath(import.meta.url))

// A skill module as JavaScript. Node still flags type stripping as experimental; that note says
// nothing to the person running this, so it is held back for the length of the call.
export function moduleSource(name: string): string {
  const emit = process.emitWarning
  process.emitWarning = () => {}
  try {
    return stripTypeScriptTypes(readFileSync(join(HERE, `${name}.ts`), 'utf8'))
  } finally {
    process.emitWarning = emit
  }
}

export function findChrome(): string | null {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ]
  return candidates.find((p) => p && existsSync(p)) ?? null
}

// Inter, when it is installed above this folder; otherwise the system sans. Never from the working
// directory: that can be a repo nobody here has vetted.
export function findFont(): string | null {
  for (let dir = HERE; ; dir = dirname(dir)) {
    const f = join(dir, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')
    if (existsSync(f)) return f
    if (dirname(dir) === dir) return null
  }
}

const PAGE = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000">
<canvas id="c" width="1080" height="1920"></canvas>
<script type="module">
import { drawFrame } from './render.ts'
const reel = await fetch('reel.json').then((r) => r.json())
const images = new Map()
try {
  const font = new FontFace('Inter Variable', 'url(font.woff2)', { weight: '100 900' })
  document.fonts.add(await font.load())
} catch {}
await Promise.all(reel.images.map((ref) => new Promise((ok) => {
  const img = new Image()
  img.onload = () => (images.set(ref, img), ok())
  img.onerror = ok
  img.src = 'img/' + ref
})))
const canvas = document.getElementById('c')
const ctx = canvas.getContext('2d')
const assets = { image: (ref) => images.get(ref) ?? null }
window.frame = (i) => (drawFrame(ctx, reel, i / reel.fps, assets), canvas.toDataURL('image/jpeg', 0.93))
window.ready = true
</script>`

type Message = { id?: number; result?: Record<string, unknown>; error?: { message: string } }

// Chrome's DevTools protocol over the two pipes it was started with
function connect(input: Writable, output: Readable) {
  const pending = new Map<number, { ok: (r: Record<string, unknown>) => void; fail: (e: Error) => void }>()
  let id = 0
  let dead: Error | null = null
  let buffered: Buffer[] = []
  const end = (e: Error) => {
    dead ??= e
    for (const p of pending.values()) p.fail(dead)
    pending.clear()
  }
  output.on('data', (chunk: Buffer) => {
    let from = 0
    for (let at = chunk.indexOf(0); at >= 0; at = chunk.indexOf(0, from)) {
      buffered.push(chunk.subarray(from, at))
      const msg = JSON.parse(Buffer.concat(buffered).toString('utf8')) as Message
      buffered = []
      from = at + 1
      const p = msg.id === undefined ? undefined : pending.get(msg.id)
      if (!p) continue
      pending.delete(msg.id!)
      if (msg.error) p.fail(new Error(msg.error.message))
      else p.ok(msg.result ?? {})
    }
    buffered.push(chunk.subarray(from))
  })
  output.on('error', end)
  input.on('error', end)
  const send = (method: string, params: Record<string, unknown> = {}, sessionId?: string) =>
    new Promise<Record<string, unknown>>((ok, fail) => {
      if (dead) return fail(dead)
      pending.set(++id, { ok, fail })
      input.write(JSON.stringify({ id, method, params, sessionId }) + '\0')
    })
  return { send, end }
}

// Says what is missing before anything starts
export function checkExport(out: string): { chrome: string; file: string } {
  const chrome = findChrome()
  if (!chrome) throw new Error('Chrome or Chromium was not found. Install it, or set CHROME_PATH to it.')
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).error) throw new Error('ffmpeg was not found. Install it, then try again.')
  const file = resolve(out) // absolute, so a name can't be read as an ffmpeg option or address
  if (!file.endsWith('.mp4')) throw new Error('The output file should end in .mp4')
  if (existsSync(file) && !statSync(file).isFile()) throw new Error(`${out} is not a file`)
  try {
    accessSync(dirname(file), constants.W_OK)
  } catch {
    throw new Error(`Can't write in ${dirname(file)}`)
  }
  return { chrome, file }
}

export async function renderMp4(reel: Reel, images: SessionImage[], out: string, onProgress?: (done: number, total: number) => void, signal?: AbortSignal) {
  const { chrome, file } = checkExport(out)
  const font = findFont()
  const secret = randomUUID()
  const server = createServer((req, res) => {
    const [, key, ...path] = (req.url ?? '/').split('/')
    const name = path.join('/')
    const send = (type: string, body: string | Buffer) => {
      res.setHeader('content-type', type)
      res.setHeader('x-content-type-options', 'nosniff')
      res.end(body)
    }
    if (key === secret) {
      if (name === '') return send('text/html', PAGE)
      if (name === 'reel.json') return send('application/json', JSON.stringify(reel))
      if (name === 'font.woff2' && font) return send('font/woff2', readFileSync(font))
      const img = name.match(/^img\/(\d{1,6})$/)
      if (img && images[+img[1]]) return send(images[+img[1]].mediaType, Buffer.from(images[+img[1]].data, 'base64'))
      const mod = name.match(/^(render|storyboard|parse|redact)\.ts$/)
      if (mod) return send('text/javascript', moduleSource(mod[1]))
    }
    res.statusCode = 404
    res.end()
  })
  await new Promise<void>((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok))
  const port = (server.address() as { port: number }).port
  // Encoded beside the real file and moved into place, so a failed export leaves an older video alone
  const part = join(dirname(file), `.${basename(file, '.mp4')}.${secret.slice(0, 8)}.part.mp4`)
  const profile = mkdtempSync(join(tmpdir(), 'session-reel-'))

  const browser = spawn(chrome, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-pipe', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--hide-scrollbars', 'about:blank'], {
    stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
  })
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(reel.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', part], {
    stdio: ['pipe', 'ignore', 'pipe'],
  })
  const devtools = connect(browser.stdio[3] as Writable, browser.stdio[4] as Readable)

  // Anything that ends early ends the export, whichever step was waiting
  let stop: (e: Error) => void = () => {}
  const stopped = new Promise<never>((_, fail) => (stop = fail))
  stopped.catch(() => {})
  const within = <T>(work: Promise<T>, ms: number, what: string) => {
    let timer: NodeJS.Timeout
    const late = new Promise<never>((_, fail) => (timer = setTimeout(() => fail(new Error(`${what} took too long`)), ms)))
    return Promise.race([work, late, stopped]).finally(() => clearTimeout(timer))
  }
  let ffErr = ''
  ffmpeg.stderr.on('data', (d: Buffer) => (ffErr = (ffErr + d).slice(-2000)))
  ffmpeg.stdin.on('error', () => {}) // reported by close, with the reason
  const encoded = new Promise<void>((ok, fail) => {
    ffmpeg.once('error', () => fail(new Error('ffmpeg could not start')))
    ffmpeg.once('close', (code) => (code === 0 ? ok() : fail(new Error(ffErr.trim().split('\n').pop() || `ffmpeg stopped (${code})`))))
  })
  encoded.catch(stop)
  browser.once('error', () => stop(new Error('Chrome could not start')))
  browser.once('exit', () => {
    devtools.end(new Error('Chrome stopped'))
    stop(new Error('Chrome stopped'))
  })
  const abort = () => stop(new Error('cancelled'))
  signal?.addEventListener('abort', abort)
  let done = false
  try {
    if (signal?.aborted) throw new Error('cancelled')
    const { targetId } = (await within(devtools.send('Target.createTarget', { url: `http://127.0.0.1:${port}/${secret}/` }), 30_000, 'Starting Chrome')) as { targetId: string }
    const { sessionId } = (await within(devtools.send('Target.attachToTarget', { targetId, flatten: true }), 10_000, 'Starting Chrome')) as { sessionId: string }
    const evaluate = async (expression: string) => {
      const r = (await within(devtools.send('Runtime.evaluate', { expression, returnByValue: true }, sessionId), 30_000, 'Drawing a frame')) as { result: { value: unknown }; exceptionDetails?: { text: string } }
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text)
      return r.result.value
    }
    for (const t0 = Date.now(); !(await evaluate('window.ready === true')); ) {
      if (Date.now() - t0 > 30_000) throw new Error('The render page did not load')
      await new Promise((r) => setTimeout(r, 100))
    }
    const total = Math.round(reel.duration * reel.fps)
    for (let i = 0; i < total; i++) {
      const url = String(await evaluate(`window.frame(${i})`))
      const frame = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
      if (!ffmpeg.stdin.write(frame)) await within(new Promise((r) => ffmpeg.stdin.once('drain', r)), 60_000, 'Encoding')
      onProgress?.(i + 1, total)
    }
    ffmpeg.stdin.end()
    await within(encoded, 120_000, 'Encoding')
    renameSync(part, file)
    done = true
  } finally {
    signal?.removeEventListener('abort', abort)
    if (!done) ffmpeg.kill('SIGKILL')
    // Chrome keeps writing its profile while it exits: wait for it before removing the folder
    const exited = new Promise((r) => (browser.exitCode !== null || browser.signalCode !== null ? r(null) : browser.once('exit', r)))
    browser.kill()
    await Promise.race([exited, new Promise((r) => setTimeout(r, 5000).unref())])
    if (browser.exitCode === null && browser.signalCode === null) browser.kill('SIGKILL')
    server.close()
    server.closeAllConnections()
    if (!done) rmSync(part, { force: true })
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
    } catch {
      // Chrome's helpers can still be writing; it is a temp folder, so this must not fail a finished export
    }
  }
}
