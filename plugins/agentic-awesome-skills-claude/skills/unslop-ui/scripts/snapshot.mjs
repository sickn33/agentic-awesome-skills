// Based on unslop by Damir Sokolovsky (@heydamir), CC BY 4.0.
// AAS saves pixels only. Never serialize or reopen the source DOM.
import { writeFileSync } from "node:fs";
import { localFile, launch } from "./local.mjs";

const args = process.argv.slice(2);
const flags = args.filter((value) => value.startsWith("--"));
const positional = args.filter((value) => !value.startsWith("--"));
const [url, out, label = "Screen capture"] = positional;
const options = flags.map((value) => value.split("=")[0]);
if (positional.length < 2 || positional.length > 3 || label.length > 120 ||
    new Set(options).size !== flags.length ||
    (flags.includes("--dark") && flags.includes("--light")) ||
    flags.some((value) => !/^--(dark|light|scripts|(?:width|height)=[1-9]\d{0,3})$/.test(value))) {
  throw new Error("usage: node snapshot.mjs <url> <out.html> [label] [--dark | --light] [--width=1440] [--height=810] [--scripts]");
}
const dimension = (key, fallback) => {
  const value = Number(flags.find((v) => v.startsWith("--" + key + "="))?.split("=")[1] ?? fallback);
  if (value < 240 || value > 4096) throw new Error("Viewport outside 240–4096");
  return value;
};
const viewport = { width: dimension("width", 1440), height: dimension("height", 810) };
const target = new URL(url);
const local = ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
if (target.username || target.password || target.search || target.hash ||
    !(target.protocol === "https:" || (local && target.protocol === "http:"))) {
  throw new Error("Use an approved HTTPS page or HTTP loopback preview without credentials, query or fragment");
}
const output = localFile(out, /\.html?$/i);
const screenshot = localFile(output.replace(/\.html?$/i, ".live.png"), /\.png$/);
const scripts = flags.includes("--scripts");
const types = new Set(["document", "stylesheet", "font", "image"]);
if (scripts) types.add("script");
const browser = await launch();
try {
  const context = await browser.newContext({
    viewport, javaScriptEnabled: scripts, serviceWorkers: "block", acceptDownloads: false,
    colorScheme: flags.includes("--dark") ? "dark" : flags.includes("--light") ? "light" : "no-preference",
  });
  await context.routeWebSocket("**/*", (ws) => ws.close());
  let pending = true;
  let remaining = 128;
  await context.route("**/*", async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const main = req.isNavigationRequest();
    if (--remaining < 0 || req.method() !== "GET" || u.origin !== target.origin ||
        u.username || u.password || !types.has(req.resourceType()) ||
        (main && (!pending || u.href !== target.href))) return route.abort();
    if (main) pending = false;
    try {
      const response = await route.fetch({ timeout: 10000, maxRedirects: 0 });
      if (!response.ok()) return await route.abort();
      await route.fulfill({ response });
    } catch {
      await route.abort().catch(() => {});
    }
  });
  const page = await context.newPage();
  const response = await page.goto(target.href, { waitUntil: "load", timeout: 30000 });
  if (!response?.ok() || page.url() !== target.href) throw new Error("Approved page unavailable");
  await page.waitForTimeout(600);
  const pixels = await page.screenshot({ type: "png", animations: "disabled", timeout: 15000 });
  if (page.url() !== target.href) throw new Error("Page changed during capture");
  const title = label.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const html = `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${title}</title><body style="margin:0"><img alt="Screen capture" src="data:image/png;base64,${pixels.toString("base64")}">`;
  writeFileSync(screenshot, pixels, { flag: "wx", mode: 0o600 });
  writeFileSync(output, html, { flag: "wx", mode: 0o600 });
  console.log("Saved the PNG and a static image-only HTML preview.");
} finally {
  await browser.close();
}
