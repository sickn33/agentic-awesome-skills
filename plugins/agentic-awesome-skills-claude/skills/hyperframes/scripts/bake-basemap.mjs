// AAS modification: require provider consent, pinned dependencies, sandboxed rendering and fresh outputs.
// bake-basemap.mjs — bake a real-imagery map camera move for a composition (references/film.md, "Maps").
//
// WHAT IT DOES (and why baking at all): drives MapLibre in headless Chrome to record ONLY the
// real-imagery basemap as an MP4 (camera zoom→hold), and projects each requested country's border
// to SCREEN coordinates at the held view. The HF composition then plays the MP4 on track 0 and
// animates a *live* SVG overlay (border draw-on, colour-block / flag fills, labels, pins) from the
// exported `<NAME>-coords.json`. Borders/fills are NOT baked into the video — they stay editable in HF.
//
// Why bake the imagery at all (this is the real reason, not "smoothness"): HF forbids render-time
// network and requires deterministic output. Live raster tiles re-fetch every render and can change
// → non-deterministic. Baking FREEZES the imagery into pixels = deterministic + offline-reproducible.
// (Exposing the engine's per-frame `onBeforeCapture` hook would let MapLibre run live and smooth, but
// it would NOT remove the need to freeze tiles for determinism — so this bake step stays relevant.)
//
// After approval of the tile provider, location disclosure, CDN access, terms and cost. Example (Brazil + Argentina on satellite):
//   NAME=br-ar STYLE=satellite COUNTRIES="Brazil:#22d3ee,Argentina:#f59e0b" \
//   CENTER="-60,-25" ZSTART=2.4 ZEND=3.4 FPS=30 DUR=5 node bake-basemap.mjs --allow-network
// From space down to a street (globe, starfield, a turn from FROM to CENTER, then the dive):
//   NAME=mbs PROJECTION=globe FROM="18,16" CENTER="103.8607,1.2834" ZSTART=1.85 ZEND=16.2 \
//   PITCH=40 DUR=10 HOLD=0.8 node bake-basemap.mjs --allow-network
// It creates a private output directory and encodes frames-<NAME>/f%04d.png → <NAME>.mp4 (all-intra: -g 1) and writes <NAME>-coords.json
// for the HF composition. One bake at a time: several headless Chromes on a small machine stall.
import { isAbsolute, join } from "node:path";
import { mkdirSync, writeFileSync, lstatSync } from "node:fs";
import { spawnSync } from "node:child_process";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`usage: [NAME=..] [STYLE=satellite|dark|light] [CENTER="lng,lat"]
       [PROJECTION=mercator|globe] [FROM="lng,lat"] [PAN=0.35] [ZSTART=..] [ZEND=..] [PITCH=..]
       [BEARING=..] [FPS=30] [DUR=5] [HOLD=0.5] [COUNTRIES="Name:#hex,Name:#hex"] [OUT=dir]
       CHROME=absolute-path node bake-basemap.mjs --allow-network
PROJECTION=globe starts from Earth in space (starfield, atmosphere) and flattens as it zooms in.
FROM pans the camera from that point to CENTER over the first PAN of the move, while the zoom
runs from PAN/2 to HOLD; ZSTART about 1.8 frames the whole globe, ZEND 16 is a building.
Writes <OUT>/<NAME>.mp4 (all-intra basemap) and <OUT>/<NAME>-coords.json (projected borders).
Use a new child directory OUT (default bake-<NAME>) under the private project.
Requires reviewed puppeteer-core, ffmpeg, a sandbox-capable Chrome and approved access
to jsDelivr and the selected tile provider (Esri or CARTO). Tile URLs reveal the area.
Only use imagery with permission and include the provider's required attribution.
Run one bake at a time; it prints its pace and an estimate as it goes.`);
  process.exit(0);
}

if (process.argv.length !== 3 || process.argv[2] !== "--allow-network") {
  throw new Error("After approval for the location, provider, cost and CDN, pass --allow-network.");
}
// --- params (all overridable by env) ---
const NAME = process.env.NAME || "basemap";
const STYLE = process.env.STYLE || "satellite";
const CENTER = (process.env.CENTER || "2.6,46.6").split(",").map(Number);
const ZSTART = +(process.env.ZSTART || 4.2);
const ZEND = +(process.env.ZEND || 5.4);
const PITCH = +(process.env.PITCH || 0);
const BEARING = +(process.env.BEARING || 0);
const FPS = +(process.env.FPS || 30),
  DUR = +(process.env.DUR || 5),
  N = Math.max(1, Math.round(FPS * DUR));
const HOLD = +(process.env.HOLD || 0.5); // p∈[0,1] at which the zoom finishes; camera holds after
const PROJECTION = process.env.PROJECTION || "mercator";
const FROM = process.env.FROM ? process.env.FROM.split(",").map(Number) : null; // pan start; null = no pan
const PAN = +(process.env.PAN || 0.35); // p at which the pan from FROM reaches CENTER
const MARGIN = (process.env.KEEPMARGIN || "16,13").split(",").map(Number); // [lon°,lat°] keep-box around each country's mainland
// COUNTRIES="Name:#hex,Name:#hex" — borders to project (optional; omit for a pure zoom-to / pin shot)
const COUNTRIES = (process.env.COUNTRIES || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => {
    const [name, color = "#38bdf8", ...extra] = s.split(":");
    if (extra.length || !/^[\p{L}][\p{L} .’'()-]{0,64}$/u.test(name) || !/^#[a-fA-F0-9]{6}$/.test(color)) {
      throw new Error("Use country names and optional six-digit hex colours.");
    }
    return { name, color };
  });

// fail fast on bad numeric env — otherwise NaN silently bakes zero/garbage frames and still prints "done"
for (const [k, v] of Object.entries({
  "CENTER.lng": CENTER[0],
  "CENTER.lat": CENTER[1],
  ZSTART,
  ZEND,
  PITCH,
  BEARING,
  FPS,
  DUR,
  HOLD,
  PAN,
  ...(FROM ? { "FROM.lng": FROM[0], "FROM.lat": FROM[1] } : {}),
}))
  if (!Number.isFinite(v))
    throw new Error(
      `bad numeric env: ${k}=${v} — check CENTER="lng,lat" / ZSTART / ZEND / FPS / DUR`,
    );

// IMPORTANT: tileSize:256 matches Esri/CARTO raster endpoints. MapLibre's INTERNAL world width is
// 512·2^zoom regardless — a 512px (@2x/retina/vector) tile source needs tileSize:512 or every zoom
// level is off by one. Keep 256 for these raster sources.
const OUT_NAME = process.env.OUT || `bake-${NAME}`;
const simple = (s) => /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(s);
if (!simple(NAME) || !simple(OUT_NAME) || !["satellite", "dark", "light"].includes(STYLE)
    || !["globe", "mercator"].includes(PROJECTION) || COUNTRIES.length > 32) {
  throw new Error("Invalid map name, output directory, style, projection or country count.");
}
const pair = (s) => s.split(",").length === 2 && s.split(",").every((x) => x.trim());
for (const key of ["CENTER", "FROM", "KEEPMARGIN"]) {
  if (process.env[key] && !pair(process.env[key])) throw new Error("Expected a numeric pair.");
}
if ([CENTER, FROM].some((p) => p && (Math.abs(p[0]) > 180 || Math.abs(p[1]) > 85))
    || !MARGIN.every((x) => x > 0 && x <= 360)
    || ![ZSTART, ZEND].every((z) => z >= 0 && z <= 18)
    || PITCH < 0 || PITCH > 60 || Math.abs(BEARING) > 360
    || !Number.isInteger(FPS) || FPS < 1 || FPS > 60 || DUR < 1 / FPS || DUR > 60 || N > 1800
    || HOLD <= 0 || HOLD > 1 || (FROM && (PAN <= 0 || PAN > HOLD))) {
  throw new Error("Map coordinates, camera or frame limits exceeded.");
}
const chrome = process.env.CHROME;
if (!chrome || !isAbsolute(chrome) || !lstatSync(chrome).isFile()) {
  throw new Error("Set CHROME to the absolute path of a reviewed local browser executable.");
}
const TILES =
  {
    satellite:
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    dark: "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
    light: "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
  }[STYLE];
const { default: puppeteer } = await import("puppeteer-core");
const OUT = join(process.cwd(), OUT_NAME);
if (OUT.includes("%")) throw new Error("FFmpeg image sequence paths cannot contain extra % signs.");
const framesDir = join(OUT, "frames-" + NAME);
mkdirSync(OUT, { mode: 0o700 });
mkdirSync(framesDir, { mode: 0o700 });

// A seeded star field behind the globe, so every bake of the same move is identical.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STARS = `<svg id="stars" width="1920" height="1080">${Array.from({ length: 260 }, () => {
  const x = (rnd() * 1920).toFixed(0),
    y = (rnd() * 1080).toFixed(0);
  const r = (rnd() * 1.3 + 0.3).toFixed(2),
    a = (rnd() * 0.6 + 0.2).toFixed(2);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${a}"/>`;
}).join("")}</svg>`;

// Deps PINNED exact (mutable @5/@2 majors would drift the bake over time).
const PAGE = `<!doctype html><html><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; worker-src blob:; style-src 'unsafe-inline' https://cdn.jsdelivr.net; connect-src https://cdn.jsdelivr.net ${new URL(TILES).origin}; img-src data: blob: ${new URL(TILES).origin}">
<link href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.css" integrity="sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK" crossorigin="anonymous" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.js" integrity="sha384-5+cfbwT0iiub6VsQAdn6yz16nr6sDiQoHx6tm4O8OVYXHYOxcffFmCJBL0dgdvGp" crossorigin="anonymous"></script>
<script src="https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js" integrity="sha384-Ukv1p/xTma6P4/2bY5KzWBw+ydSpXmhCMtyciIQVDJ1RmOxtCYNMF1uXT9T63H67" crossorigin="anonymous"></script>
<style>*{margin:0}html,body{width:1920px;height:1080px;overflow:hidden;background:radial-gradient(ellipse at 50% 55%,#0b1630 0%,#050812 55%,#020308 100%)}#stars{position:absolute;inset:0}#map{position:absolute;inset:0;width:1920px;height:1080px}.maplibregl-control-container{display:none!important}</style>
</head><body>${PROJECTION === "globe" ? STARS : ""}<div id="map"></div><script>
var CENTER=${JSON.stringify(CENTER)}, ZSTART=${ZSTART}, ZEND=${ZEND}, PITCH=${PITCH}, BEARING=${BEARING}, HOLD=${HOLD};
var FROM=${JSON.stringify(FROM)}, PAN=${PAN};
var MARGIN=${JSON.stringify(MARGIN)}, WANT=${JSON.stringify(COUNTRIES)};
var GLOBE=${PROJECTION === "globe"};
// On the globe the page behind the map shows through (stars), and the atmosphere fades out as the camera nears the ground.
var map=new maplibregl.Map({container:"map",style:{version:8,projection:{type:GLOBE?"globe":"mercator"},
  sky:GLOBE?{"atmosphere-blend":["interpolate",["linear"],["zoom"],0,1,5,1,7,0]}:undefined,
  sources:{s:{type:"raster",tiles:[${JSON.stringify(TILES)}],tileSize:256,maxzoom:19}},
  layers:(GLOBE?[]:[{id:"bg",type:"background",paint:{"background-color":"#05070d"}}]).concat([{id:"s",type:"raster",source:"s"}])},
  center:FROM||CENTER,zoom:ZSTART,pitch:0,bearing:0,interactive:false,attributionControl:false,fadeDuration:0,preserveDrawingBuffer:true,maxTileCacheSize:6000,
  canvasContextAttributes:{alpha:GLOBE,preserveDrawingBuffer:true}});
function ease(x){return x<0.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;} // easeInOutCubic (= Remotion interpolate+Easing)
function sine(x){return -(Math.cos(Math.PI*x)-1)/2;}
function seg(p,a,b){return b<=a?1:Math.min(1,Math.max(0,(p-a)/(b-a)));}
// With FROM, the camera turns to CENTER over [0,PAN] while the zoom runs over [PAN/2,HOLD]; without it, the zoom runs over [0,HOLD].
function camAt(p){
  var s=FROM?sine(seg(p,0,PAN)):1, t=ease(seg(p,FROM?PAN/2:0,HOLD));
  var c=FROM?[FROM[0]+(CENTER[0]-FROM[0])*s, FROM[1]+(CENTER[1]-FROM[1])*s]:CENTER;
  return {center:c, zoom:ZSTART+(ZEND-ZSTART)*t, pitch:PITCH*t, bearing:BEARING*t}; }
function ringCentroid(r){ var sx=0,sy=0; for(var k=0;k<r.length;k++){sx+=r[k][0];sy+=r[k][1];} return [sx/r.length, sy/r.length]; }
// Keep the polygons in a lon/lat box around the country's MAINLAND (the vertex-richest polygon),
// dropping far-flung overseas territories that would blow up the bbox. Generalizes per subject —
// no continent-specific constant. Keeps near islands (Corsica, Sicily); drops Guiana, Alaska, Hawaii.
function mainland(f){
  if(!f) return f;
  if(f.geometry.type!=="MultiPolygon"){ f.__anchorRing=f.geometry.coordinates[0]; return f; } // Polygon: outer ring
  var polys=f.geometry.coordinates, anchor=polys[0], amax=-1;
  polys.forEach(function(poly){ if(poly[0].length>amax){amax=poly[0].length;anchor=poly;} });
  var ac=ringCentroid(anchor[0]);
  var kept=polys.filter(function(poly){ var c=ringCentroid(poly[0]); return Math.abs(c[0]-ac[0])<=MARGIN[0] && Math.abs(c[1]-ac[1])<=MARGIN[1]; });
  var nf={type:"Feature",properties:f.properties,geometry:{type:"MultiPolygon",coordinates:kept}}; nf.__anchorRing=anchor[0]; return nf;
}
function lonSpan(f){ var mn=1e9,mx=-1e9; (f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.coordinates).forEach(function(poly){poly[0].forEach(function(c){if(c[0]<mn)mn=c[0];if(c[0]>mx)mx=c[0];});}); return mx-mn; }
// ANTIMERIDIAN unwrap (Russia/Fiji/NZ): make all lon contiguous around the camera-center ref so a
// feature touching ±180° doesn't smear when map.project() runs per-vertex (mercatorX is linear and
// accepts out-of-range lon, so 181 sits just east of center, not far-west at -179). Mutates in place;
// __anchorRing shares the same arrays so it's covered.
function unwrapLon(f, ref){ if(!f) return; function fix(r){ for(var i=0;i<r.length;i++){ var lon=r[i][0]; while(lon-ref>180)lon-=360; while(lon-ref<-180)lon+=360; r[i][0]=lon; } }
  var g=f.geometry; if(g.type==="Polygon") g.coordinates.forEach(fix); else g.coordinates.forEach(function(poly){ poly.forEach(fix); }); }
var FEATS=[]; window.__warn=[];
window.__failed=false;
map.on("error", function(){ window.__failed=true; });
window.__ready=new Promise(function(res,reject){ map.on("load", function(){
  if(!WANT.length){ res(); return; }
  fetch("https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json", {integrity:"sha384-yOCJ+8ShBm8UDqtAVtAvxTDDf4gXo5edxl/YG0FmVC5OTmqVLl7utuVGBDEeZWHf",redirect:"error"}).then(function(r){if(!r.ok)throw Error("Missing atlas");return r.json();}).then(function(w){
    var fc=topojson.feature(w,w.objects.countries);
    WANT.forEach(function(want){
      var f=fc.features.filter(function(x){return x.properties.name===want.name;})[0];
      if(!f){ window.__warn.push("country not found in world-atlas: "+want.name); return; }
      f=mainland(f);
      unwrapLon(f, CENTER[0]); // antimeridian: unwrap lons around the camera ref (CENTER must be near the subject) before projecting
      if(lonSpan(f)>180) window.__warn.push(want.name+" spans >180° lon even after unwrap — projection may still smear.");
      FEATS.push({name:want.name, color:want.color, f:f});
    });
    res();
  }).catch(reject);
});});
window.__setCam=function(p){ map.jumpTo(camAt(p)); };
// Resolves false once every tile for this camera is loaded and painted, true if ms passed first.
// Polls rather than waiting for "idle": that event can fire before a listener is attached, which
// left every cached frame sitting out the whole timeout.
window.__waitIdle=function(ms){ return new Promise(function(res){ var t0=performance.now();
  (function poll(){ if(map.loaded()&&map.areTilesLoaded()){ map.triggerRepaint(); requestAnimationFrame(function(){requestAnimationFrame(function(){res(false);});}); return; }
    if(performance.now()-t0>(ms||9000)){ res(true); return; } setTimeout(poll,40); })(); }); };
function featurePath(f){ function ring(r){ return r.map(function(c,i){ var p=map.project(c); return (i?"L":"M")+p.x.toFixed(1)+" "+p.y.toFixed(1); }).join(" ")+"Z"; }
  var g=f.geometry,d=""; if(g.type==="Polygon") g.coordinates.forEach(function(r){d+=ring(r);}); else g.coordinates.forEach(function(poly){poly.forEach(function(r){d+=ring(r);});}); return d; }
function bboxOf(f){ var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
  function eat(r){ r.forEach(function(c){ var p=map.project(c); if(p.x<mnx)mnx=p.x; if(p.y<mny)mny=p.y; if(p.x>mxx)mxx=p.x; if(p.y>mxy)mxy=p.y; }); }
  var g=f.geometry; if(g.type==="Polygon")g.coordinates.forEach(eat); else g.coordinates.forEach(function(poly){poly.forEach(eat);});
  return {x:+mnx.toFixed(1),y:+mny.toFixed(1),w:+(mxx-mnx).toFixed(1),h:+(mxy-mny).toFixed(1)}; }
window.__project=function(){ return {
  view:{center:CENTER, zoom:ZEND, pitch:PITCH, bearing:BEARING},
  countries: FEATS.map(function(e){ var lc=ringCentroid(e.f.__anchorRing); var lp=map.project(lc);
    return { name:e.name, color:e.color, d:featurePath(e.f), bbox:bboxOf(e.f), label:{x:+lp.x.toFixed(1),y:+lp.y.toFixed(1)} }; }),
}; };
</script></body></html>`;

const browser = await puppeteer.launch({
  executablePath: chrome,
  protocolTimeout: 45000,
  headless: true,
  args: [
    "--hide-scrollbars",
    "--enable-webgl",
    "--window-size=1920,1080",
  ],
});
try {
  const page = await browser.newPage();
  const urls = new Set([...PAGE.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/[^"]+/g)].map((m) => m[0]));
  const tile = STYLE === "satellite"
    ? /^https:\/\/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/\d+\/\d+\/\d+$/
    : new RegExp(`^https://a\\.basemaps\\.cartocdn\\.com/${STYLE}_all/\\d+/\\d+/\\d+\\.png$`);
  await page.setRequestInterception(true);
  let failed = false;
  page.on("request", (req) => {
    const url = req.url();
    const allowed = req.method() === "GET" && !req.redirectChain().length
      && (urls.has(url) || tile.test(url) || /^(blob:|data:image\/)/.test(url));
    if (!allowed) failed = true;
    (allowed ? req.continue() : req.abort()).catch(() => { failed = true; });
  });
  page.on("response", (response) => {
    if (!response.ok() && response.status() !== 304) failed = true;
  });
  page.on("pageerror", () => { failed = true; });
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.setContent(PAGE, { waitUntil: "load" });
  await page.evaluate(() => {
    if (!window.__ready) throw new Error("Map scripts unavailable or blocked.");
    return window.__ready;
  });
  const warnings = await page.evaluate(() => window.__warn);
  if (warnings.length) throw new Error(warnings.join(", "));
  console.log(
    `[${NAME}] ready (${STYLE}, ${PROJECTION}); baking ${N} frames, zoom ${ZSTART}→${ZEND} hold@p=${HOLD}, ${COUNTRIES.length} border(s)`,
  );
  const t0 = Date.now();
  let coords = null;
  for (let i = 0; i < N; i++) {
    const p = N === 1 ? 1 : i / (N - 1);
    await page.evaluate((pp) => window.__setCam(pp), p);
    const timedOut = await page.evaluate((ms) => window.__waitIdle(ms), 9000);
    if (timedOut || failed || await page.evaluate(() => window.__failed)) {
      throw new Error(`Incomplete map at frame ${i}. Check the provider and browser.`);
    }
    await page.screenshot({
      path: join(framesDir, `f${String(i).padStart(4, "0")}.png`),
      clip: { x: 0, y: 0, width: 1920, height: 1080 },
      optimizeForSpeed: true,
    });
    if (p >= HOLD && !coords && COUNTRIES.length)
      coords = await page.evaluate(() => window.__project()); // capture at first hold frame
    if (i % 20 === 0 || i === N - 1) {
      const per = (Date.now() - t0) / 1000 / (i + 1);
      console.log(
        `  [${NAME}] ${i + 1}/${N} · ${per.toFixed(2)} s/frame · about ${Math.ceil((per * (N - i - 1)) / 60)} min left`,
      );
    }
  }
  if (failed || await page.evaluate(() => window.__failed)) throw new Error("Map loading failed.");
  // Encode the fresh sequence only.
  const mp4 = join(OUT, NAME + ".mp4"),
    pat = join(framesDir, "f%04d.png");
  const ff = spawnSync(
    "ffmpeg",
    [
      "-nostdin", "-n", "-protocol_whitelist", "file", "-f", "image2",
      "-framerate",
      String(FPS),
      "-i",
      pat,
      "-frames:v", String(N),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-g",
      "1",
      "-crf",
      "16",
      "-movflags",
      "+faststart",
      mp4,
    ],
    { stdio: "ignore", timeout: 600_000 },
  );
  if (ff.error || ff.status !== 0 || !lstatSync(mp4).size) throw new Error("Map encoding failed.");
  if (coords) {
    writeFileSync(join(OUT, NAME + "-coords.json"), JSON.stringify(coords), { flag: "wx" });
    console.log(
      `[${NAME}] coords written: ${coords.countries.map((c) => c.name + "(" + c.d.length + "ch)").join(", ")}`,
    );
  }
  console.log(`[${NAME}] encoded ${N} frames to ${mp4}. Verify the tiles and add required attribution.`);
} finally {
  await browser.close();
}
