"""Draw stills or frames in a private, muted, headless browser profile."""
import argparse
import asyncio
import base64
import html
import json
import math
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from common import SKILL, FPS, digest, write, project, timeline, find_browser

def url(path):
    return path.resolve().as_uri()

def page_for(story, times, build):
    source = SKILL / 'renderer'
    shell = (source / 'index.html').read_text(encoding='utf-8')
    data = json.dumps(story, ensure_ascii=True, allow_nan=False).replace('<', r'\u003c')
    cues = json.dumps(times, ensure_ascii=True, allow_nan=False).replace('<', r'\u003c')
    # Never run scripts from the working story directory. Data enters as escaped JSON.
    lines = []
    for line in shell.splitlines():
        if line.lstrip().startswith('<title>'):
            line = '<title>' + html.escape(story['title']) + '</title>'
        if '<script type="importmap">' in line:
            line = line.replace('./vendor/', url(source / 'vendor') + '/')
        if '<script src="../examples/' in line:
            line = '<script>window.STORY=' + data + ';window.CLOCK=' + cues + ';</script>'
        elif '<script src="' in line:
            line = line.replace('src="', 'src="' + url(source) + '/')
        lines.append(line)
    header = """<script>
window.ERR=null;window.READY=false;
window.onerror=(msg,s,n)=>{window.ERR=String(msg)+' @ '+n;};
document.addEventListener('webglcontextlost',()=>window.lostContext=true,true);
</script>"""
    page = build / 'preview.html'
    page.write_text('\n'.join(lines).replace('<main>', header + '<main>'), encoding='utf-8')
    return page


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


class Tab:
    def __init__(self, page, w, h, profile, software):
        self.page, self.w, self.h, self.profile = page, w, h, profile
        self.port = free_port()
        chrome = find_browser()
        if not chrome:
            sys.exit("no Chrome or Edge found: run setup.py")
        self.proc = subprocess.Popen([chrome, "--headless=new", "--mute-audio", *(["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] if software else []), "--hide-scrollbars", "--no-first-run",
                                      "--no-default-browser-check", "--force-device-scale-factor=1", "--allow-file-access-from-files",
                                      "--disable-background-timer-throttling", "--remote-debugging-port=%d" % self.port,
                                      "--user-data-dir=" + profile, "--window-size=%d,%d" % (w, h), "about:blank"],
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.i = 0

    async def open(self):
        import websockets
        for _ in range(100):
            try:
                tabs = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json" % self.port, timeout=2))
                ws_url = [t for t in tabs if t["type"] == "page"][0]["webSocketDebuggerUrl"]
                break
            except Exception:
                if self.proc.poll() is not None:
                    raise RuntimeError("Browser closed during startup")
                await asyncio.sleep(0.2)
        else:
            raise RuntimeError("Chrome did not start")
        self.ws = await websockets.connect(ws_url, max_size=200_000_000)
        await self.call("Emulation.setDeviceMetricsOverride", {"width": self.w, "height": self.h, "deviceScaleFactor": 1, "mobile": False})
        await self.call("Page.navigate", {"url": url(self.page)})
        t0 = time.time()
        while True:
            r = await self.eval("[window.READY, window.ERR]")
            if r and r[1]:
                raise RuntimeError("page error: " + r[1])
            if r and r[0]:
                break
            if time.time() - t0 > 90:
                raise RuntimeError("page did not get ready in 90 s")
            await asyncio.sleep(0.25)

    async def call(self, method, params=None):
        self.i += 1
        my = self.i
        await self.ws.send(json.dumps({"id": my, "method": method, "params": params or {}}))
        while True:
            m = json.loads(await self.ws.recv())
            if m.get("id") == my:
                if "error" in m:
                    raise RuntimeError(str(m["error"]))
                return m.get("result", {})

    async def eval(self, expr):
        r = await self.call("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
        if r.get("exceptionDetails"):
            raise RuntimeError("JS error: " + json.dumps(r["exceptionDetails"])[:1500])
        return r.get("result", {}).get("value")

    async def shot(self, t, path, quality=93):
        await self.eval("setT(%.6f)" % t)
        err = await self.eval("window.ERR || (window.lostContext && 'Lost WebGL context')")
        if err:
            raise RuntimeError(err)
        r = await self.call("Page.captureScreenshot", {"format": "jpeg", "quality": quality})
        open(path, "wb").write(base64.b64decode(r["data"]))

    async def close(self):
        try:
            await self.ws.close()
        except Exception:
            pass
        if self.proc.poll() is not None:
            return
        self.proc.terminate()
        try:
            self.proc.wait(10)
        except Exception:
            self.proc.kill()
            self.proc.wait()



async def capture(page, jobs, software):
    with tempfile.TemporaryDirectory(prefix='shorts-', ignore_cleanup_errors=True) as profile:
        tab = Tab(page, 1080, 1920, profile, software)
        try:
            await asyncio.wait_for(tab.open(), 95)
            await tab.eval('document.fonts.ready.then(()=>true)')
            for i, (t, path) in enumerate(jobs):
                await asyncio.wait_for(tab.shot(t, path), 60)
                if i % 30 == 0:
                    print(i + 1, 'of', len(jobs), flush=True)
        finally:
            await tab.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory')
    parser.add_argument('mode', choices=['stills', 'frames'])
    parser.add_argument('--draft', action='store_true', help='preview nominal timing before recording')
    parser.add_argument('--software', action='store_true')
    parser.add_argument('--times', type=str, help='comma-separated playback seconds for stills')
    args = parser.parse_args()
    if args.mode == 'frames' and (args.times or args.draft):
        parser.error('--times and --draft apply only to stills')
    story, build = project(args.directory)
    clock = timeline(story, build, args.draft)
    page = page_for(story, clock, build)
    duration = clock['duration']
    if args.mode == 'frames':
        times = [n / FPS for n in range(math.ceil(duration * FPS))]
    elif args.times:
        times = [float(v) for v in args.times.split(',')]
        if any(not 0 <= v <= duration for v in times):
            parser.error('Still time falls outside the episode')
    else:
        times = [0] + [a['at'] + (a['end']-a['at'])*u for a in clock['shots'] for u in (.29,.81)]
    root = build / args.mode
    root.mkdir(exist_ok=True)
    meta = build / (args.mode + '.json')
    write(meta, {'complete': False})
    jobs = [(t, root / f'f{i:05d}.jpg') for i, t in enumerate(times)]
    try:
        asyncio.run(capture(page, jobs, args.software))
    except Exception as exc:
        if args.software:
            raise
        print('First pass failed.', str(exc)[:300], 'Retrying from frame one with SwiftShader.')
        asyncio.run(capture(page, jobs, True))
    write(meta, {'complete': True, 'clock': digest(clock), 'times': times, 'draft':args.draft})
    print('Saved', len(times), args.mode, 'in', root)


if __name__ == '__main__':
    main()
