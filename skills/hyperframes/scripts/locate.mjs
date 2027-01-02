#!/usr/bin/env node
// AAS modification: local files only, validated grid sizes and exclusive output. No provider upload.
/* locate.mjs — find "X" in an image WITHOUT any detector API or key.
 *
 * You (the author model) are weak at regressing pixel coordinates but strong at
 * "which numbered strip is the target in?" — so localization = RSVP grid-index
 * (ACL 2025 long.715): pick strips on a numbered grid, reconstruct the box
 * geometrically. Zero npm deps — node + ffmpeg (both already required by
 * hyperframes). Accuracy notes: references/film.md.
 *
 * THE LOOP (you read images between steps):
 *   1) node locate.mjs overlay <img> --out DIR
 *        → DIR/gv.png (vertical strips 1..9) + DIR/gh.png (horizontal 1..9).
 *        READ both, pick the strip numbers the target spans.
 *   2) node locate.mjs region <img> --vids 4,5 --hids 6,7 --out DIR
 *        → prints coarse region + writes DIR/gc.png (region cropped+upscaled,
 *        finer 6×6 grid). READ it, pick the finer strips.
 *   3) node locate.mjs final <img> --region x0,y0,x1,y1 --vids 3,4 --hids 3,4
 *        → {box, center} normalized to the FULL image.
 *   4) node locate.mjs mark <img> --box x0,y0,x1,y1 --out DIR/check.png
 *        → VERIFY: read check.png — is the red box on the target? If off,
 *        redo step 2/3 with corrected strips. Never skip this.
 */
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

// Use a private workspace without concurrent writers. Restrict FFmpeg to single local images.
function local(name, kind) {
  if (!name || name.split(/[\\/]/).includes("..") || /[%\0-\x1f]/.test(name)) {
    throw new Error("Missing or invalid local path.");
  }
  const path = resolve(name);
  const rel = relative(process.cwd(), path);
  if (isAbsolute(rel) || rel.includes(":") || rel.split(sep).includes("..")) {
    throw new Error("Expected a project-local path.");
  }
  let dir = process.cwd();
  for (const part of rel.split(sep).slice(0, -1)) {
    dir = join(dir, part);
    if (!lstatSync(dir).isDirectory()) throw new Error("Invalid parent directory.");
  }
  const st = lstatSync(path, { throwIfNoEntry: false });
  if (kind === "directory") {
    if (!st) mkdirSync(path, { mode: 0o700 });
    else if (!st.isDirectory()) throw new Error("Invalid output directory.");
  } else if (kind === "image") {
    if (!st?.isFile() || st.nlink !== 1 || !st.size || st.size > 32 * 1024 * 1024 || !/\.(png|jpe?g)$/i.test(path)) {
      throw new Error("Choose an unlinked local PNG or JPEG up to 32 MiB.");
    }
  } else if (st || !/\.png$/i.test(path)) {
    throw new Error("Choose a fresh PNG output.");
  }
  return path;
}
const singleImage = ["-protocol_whitelist", "file", "-f", "image2", "-pattern_type", "none"];

const N1 = 9,
  PAD1 = 0.4; // stage 1: strips per axis, padding in STRIP units
const N2 = 6,
  PAD2 = 0.25; // stage 2 (crop)
const GREEN = "0x3CDC5A",
  BLUE = "0x3C82FF",
  RED = "0xFF3232";

function ff(args) {
  const dst = local(args.pop(), "output");
  const png = execFileSync("ffmpeg", ["-v", "error", "-nostdin", ...singleImage, ...args,
    "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "pipe:1"], {
    maxBuffer: 96 * 1024 * 1024, timeout: 30000,
  });
  if (!png.length) throw new Error("No frame decoded.");
  writeFileSync(dst, png, { mode: 0o600, flag: "wx" });
}
function probe(img) {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height",
    "-of",
    "csv=p=0",
    ...singleImage,
    "-i", img,
  ], { timeout: 15000 })
    .toString()
    .trim();
  const [w, h] = out.split(",").map(Number);
  if (![w, h].every((v) => Number.isInteger(v) && v >= 32 && v <= 8192) || w * h > 16777216) {
    throw new Error("Expected image sides of 32–8192 px and at most 16 megapixels.");
  }
  return { w, h };
}
function font() {
  const file = [
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  ].find(existsSync);
  if (!file) throw new Error("An installed Arial or DejaVu Sans font is required.");
  return file;
}
function gridFilters(w, h, n, axis, fz) {
  const F = font(),
    fs = [];
  if (axis === "v" || axis === "both") {
    for (let i = 1; i < n; i++)
      fs.push(`drawbox=x=${Math.round((i * w) / n)}:y=0:w=2:h=${h}:color=${GREEN}@0.8:t=fill`);
    for (let i = 0; i < n; i++)
      fs.push(
        `drawtext=fontfile=${F}:text='${i + 1}':x=${Math.round(((i + 0.5) * w) / n - fz * 0.3)}:y=6:fontsize=${fz}:fontcolor=black:box=1:boxcolor=white@0.95:boxborderw=5`,
      );
  }
  if (axis === "h" || axis === "both") {
    for (let j = 1; j < n; j++)
      fs.push(`drawbox=x=0:y=${Math.round((j * h) / n)}:w=${w}:h=2:color=${BLUE}@0.8:t=fill`);
    for (let j = 0; j < n; j++)
      fs.push(
        `drawtext=fontfile=${F}:text='${j + 1}':x=6:y=${Math.round(((j + 0.5) * h) / n - fz * 0.5)}:fontsize=${fz}:fontcolor=black:box=1:boxcolor=white@0.95:boxborderw=5`,
      );
  }
  return fs;
}
function grid(s) {
  const n = Number(s);
  if (!Number.isInteger(n) || n < 2 || n > 24) throw new Error("Grid size must be 2–24.");
  return n;
}
function ids(s, n) {
  const list = String(s).split(",").map(Number);
  if (list.length > n || list.some((i) => !Number.isInteger(i) || i < 1 || i > n)) {
    throw new Error("Use valid strip numbers.");
  }
  return list;
}
function rectangle(s) {
  const parts = String(s).split(",");
  const a = parts.map(Number);
  if (a.length !== 4 || parts.some((v) => !v.trim()) || !a.every((v) => v >= 0 && v <= 1)
      || a[0] >= a[2] || a[1] >= a[3]) throw new Error("Expected x0,y0,x1,y1 in [0,1].");
  return a;
}
const regionOf = (v, h, n, pad) => [
  Math.max(Math.min(...v) - 1 - pad, 0) / n,
  Math.max(Math.min(...h) - 1 - pad, 0) / n,
  Math.min(Math.max(...v) + pad, n) / n,
  Math.min(Math.max(...h) + pad, n) / n,
];
const roundCoord = (x) => Math.round(x * 1e7) / 1e7;
const out = (o) => console.log(JSON.stringify(o));

const [cmd, image, ...rest] = process.argv.slice(2);
const flags = {
  overlay: ["out", "n"], region: ["out", "n", "nf", "vids", "hids"],
  final: ["region", "nf", "vids", "hids"], mark: ["out", "box"],
};
if (!Object.hasOwn(flags, cmd)) throw new Error("usage: locate.mjs overlay|region|final|mark <image> …");
const opt = Object.create(null);
for (let i = 0; i < rest.length; i += 2) {
  const [key, value] = [rest[i].slice(2), rest[i + 1]];
  if (!rest[i].startsWith("--") || !flags[cmd].includes(key) || key in opt || !value || value.startsWith("--")) {
    throw new Error("Invalid or duplicate option.");
  }
  opt[key] = value;
}
const img = local(image, "image");

if (cmd === "overlay") {
  const n = grid(opt.n || N1);
  const { w, h } = probe(img);
  const dir = local(opt.out || ".", "directory");
  const fz = Math.max(16, Math.round(Math.min(w, h) / 22));
  ff(["-i", img, "-vf", gridFilters(w, h, n, "v", fz).join(","), `${dir}/gv.png`]);
  ff(["-i", img, "-vf", gridFilters(w, h, n, "h", fz).join(","), `${dir}/gh.png`]);
  out({
    w,
    h,
    n,
    vertical: `${dir}/gv.png`,
    horizontal: `${dir}/gh.png`,
    next: `Read both grids, then use region with --n ${n}, --vids and --hids in the same directory.`,
  });
} else if (cmd === "region") {
  const n = grid(opt.n || N1),
    nf = grid(opt.nf || N2);
  const reg = regionOf(ids(opt.vids, n), ids(opt.hids, n), n, PAD1);
  const { w, h } = probe(img);
  const cx = Math.min(w - 2, Math.floor(reg[0] * w)),
    cy = Math.min(h - 2, Math.floor(reg[1] * h));
  const cw = Math.max(2, Math.ceil(reg[2] * w) - cx),
    ch = Math.max(2, Math.ceil(reg[3] * h) - cy);
  // Return the pixels actually cropped, including rounding at the edges.
  const cropped = [cx / w, cy / h, (cx + cw) / w, (cy + ch) / h].map(roundCoord);
  const uw = Math.max(cw, 640),
    uh = Math.round((ch * uw) / cw);
  if (uh < 2 || uh > 8192 || uw * uh > 16777216) throw new Error("Crop exceeds limits.");
  const dir = local(opt.out || ".", "directory");
  const fz = Math.max(15, Math.round(Math.min(uw, uh) / 16));
  ff([
    "-i",
    img,
    "-vf",
    [
      `crop=${cw}:${ch}:${cx}:${cy}:exact=1`,
      `scale=${uw}:${uh}`,
      ...gridFilters(uw, uh, nf, "both", fz),
    ].join(","),
    `${dir}/gc.png`,
  ]);
  out({
    region: cropped,
    crop_grid: `${dir}/gc.png`,
    nf,
    next: `READ gc.png, then: locate.mjs final <img> --region ${cropped.join(",")} --nf ${nf} --vids .. --hids ..`,
  });
} else if (cmd === "final") {
  const nf = grid(opt.nf || N2);
  const reg = rectangle(opt.region);
  const rl = regionOf(ids(opt.vids, nf), ids(opt.hids, nf), nf, PAD2);
  const [x0, y0, x1, y1] = reg;
  const box = [
    x0 + rl[0] * (x1 - x0),
    y0 + rl[1] * (y1 - y0),
    x0 + rl[2] * (x1 - x0),
    y0 + rl[3] * (y1 - y0),
  ].map(roundCoord);
  rectangle(box.join(","));
  out({
    box,
    center: [roundCoord((box[0] + box[2]) / 2), roundCoord((box[1] + box[3]) / 2)],
    next:
      "VERIFY: locate.mjs mark <img> --box " +
      box.join(",") +
      " --out <dir>/check.png — then READ it",
  });
} else if (cmd === "mark") {
  const box = rectangle(opt.box);
  const { w, h } = probe(img);
  const bx = Math.min(w - 2, Math.floor(box[0] * w)),
    by = Math.min(h - 2, Math.floor(box[1] * h));
  const bw = Math.max(2, Math.ceil(box[2] * w) - bx),
    bh = Math.max(2, Math.ceil(box[3] * h) - by);
  const dst = opt.out || "./check.png";
  ff(["-i", img, "-vf", `drawbox=x=${bx}:y=${by}:w=${bw}:h=${bh}:color=${RED}@1:t=6`, dst]);
  out({
    marked: dst,
    next: "READ it — red box on the target? If off, redo region/final with corrected strips.",
  });
}
