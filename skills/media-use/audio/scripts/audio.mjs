#!/usr/bin/env node
// audio.mjs — the shared HyperFrames audio engine. ONE implementation of TTS +
// BGM + SFX. Callers do NOT vendor a copy: they write a neutral
// `audio_request.json` (mapping their storyboard/scenes into it) and call:
//
//   node <MEDIA_DIR>/scripts/audio.mjs --request ./audio_request.json --hyperframes . --out ./audio_meta.json
//
// A request cannot authorize external services. Use --provider for remote TTS,
// --bgm-mode retrieve for HeyGen music, --bgm-provider lyria for paid generation,
// and --allow-openverse for external effects. Otherwise use the bundled effects
// and no music by default. Local CLI model setup requires --allow-model-download.
//
// ── audio_request.json (input) ────────────────────────────────────────────────
//   {
//     "provider": "auto",          // auto|heygen|elevenlabs|kokoro|gemini (override: --provider)
//     "lang": "en", "speed": 1.0,
//     "lines": [                   // one TTS unit each; id joins back to the caller's model
//       { "id": "01", "text": "...", "sfx": ["whoosh", "ui click"] }
//     ],
//     "bgm": { "mode": "none",     // retrieve|generate|none (override: --bgm-mode / --no-bgm)
//              "provider": null,   // musicgen|lyria (override: --bgm-provider); Lyria is explicit
//              "query": "calm cinematic underscore",   // mood for retrieval
//              "prompt": null,      // full prompt for generation (else inferred)
//              "blob": "...", "archetype": "...", "arc": "..." }  // optional mood-inference hints
//   }
//
// ── audio_meta.json (output, id-keyed) ───────────────────────────────────────
//   { tts_provider, voice_id,
//     bgm: { path, volume, mode, query?, duration_s? } | null,
//     bgm_pending, bgm_provider, bgm_pid, bgm_log, bgm_mode, bgm_target_duration_s, …,
//     voices: [ { id, path, duration_s, words: [{id,text,start,end}] } ],
//     sfx:    [ { id, name, file, source, offset_s, duration_s, volume, license?, credit? } ],
//     total_duration_s }
//
// --only tts,bgm,sfx  runs a subset and MERGES into an existing --out (so a
// caller can do TTS+BGM early, then SFX later once cues exist). When BGM uses
// the generate path it is spawned detached (bgm_pending:true) — run wait-bgm.mjs
// before assembling.

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { localPath } from "../../scripts/lib/local-path.mjs";
import { refuseUnderLimit } from "../../scripts/lib/credit-limit.mjs";
import { heygenAuthHeaders, heygenCredential } from "./lib/heygen.mjs";
import {
  ffprobeDuration,
  pickProvider,
  resolveVoiceId,
  synthesizeOne,
  transcribeWav,
  withWordIds,
} from "./lib/tts.mjs";
import { generateBgmDetached, inferBgmPrompt, retrieveBgm } from "./lib/bgm.mjs";
import { BUNDLED_SFX_DIR, resolveSfx } from "./lib/sfx.mjs";
import { mapWithConcurrency } from "./lib/concurrency.mjs";
import { openAudioMeta } from "./lib/audio-meta.mjs";
import { recordInManifest, voicePaths, writtenAssets } from "./lib/media-record.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const options = Object.fromEntries([
  "request", "hyperframes", "out", "only", "provider", "bgm-mode", "bgm-provider",
  "voice", "speed", "lang", "seed-seconds", "tts-model", "style",
].map((name) => [name, { type: "string" }]));
for (const name of ["allow-openverse", "no-bgm", "allow-model-download", "allow-package-fetch"])
  options[name] = { type: "boolean" };
const { values, tokens } = parseArgs({ options, tokens: true });
if (new Set(tokens.map((t) => t.name)).size !== tokens.length)
  throw new Error("Duplicate flags");
const flag = (name, def) => values[name] ?? def;
const has = (name) => values[name] === true;
const die = (m) => {
  console.error(`✗ audio engine: ${m}`);
  process.exit(1);
};
const r3 = (x) => Number(x.toFixed(3));

// Two independent reports of an unbounded Promise.all over TTS lines
// overwhelming a machine: one OOM'd 12/13 concurrent Kokoro TTS +
// whisper-transcribe lines on a resource-constrained laptop, the other saw
// 7/8 lines fail on first run (concurrent cold-start model loads) and pass on
// retry once the model was cached. Kokoro/Whisper each load their own local
// model per subprocess, so firing every line at once multiplies that cost by
// the line count. mapWithConcurrency caps how many run at once — still
// parallel, just bounded.
const ttsConcurrency = Number(process.env.HYPERFRAMES_TTS_CONCURRENCY ?? "4");
if (!Number.isInteger(ttsConcurrency) || ttsConcurrency < 1 || ttsConcurrency > 8)
  die("HYPERFRAMES_TTS_CONCURRENCY must be an integer from 1 to 8");

const hyperframesDir = resolve(flag("hyperframes", "."));
const requestPath = localPath(hyperframesDir, flag("request", "audio_request.json"), { max: 1_048_576 });
const outPath = localPath(hyperframesDir, flag("out", "audio_meta.json"));
if (requestPath.toLowerCase() === outPath.toLowerCase() || !outPath.endsWith(".json"))
  die("Use a separate JSON metadata output.");
const sfxLibDir = BUNDLED_SFX_DIR;
const lyriaRecipe = join(HERE, "lyria-recipe.py");
const onlyArg = flag("only", "tts,bgm,sfx");
const only = new Set(
  onlyArg
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);
const providerOverride = flag("provider", null);
const bgmModeOverride = flag("bgm-mode", null);
const bgmProviderOverride = flag("bgm-provider", null);
const noBgm = has("no-bgm");
const voiceOverride = flag("voice", null);
const speedOverride = flag("speed", null);
const langOverride = flag("lang", null);
const seedSeconds = Number(flag("seed-seconds", "28"));
if (!Number.isFinite(seedSeconds) || seedSeconds < 10 || seedSeconds > 30) die("Invalid seed duration");
if (!/^(none|(tts|sfx|bgm)(,(tts|sfx|bgm))*)$/.test(onlyArg) || only.size !== onlyArg.split(",").length)
  die("Invalid --only");
if (noBgm && (bgmModeOverride || bgmProviderOverride)) die("Conflicting music flags");
const allowModelDownload = has("allow-model-download") || process.env.MEDIA_USE_ALLOW_MODEL_DOWNLOAD === "1";
if (has("allow-package-fetch")) process.env.MEDIA_USE_ALLOW_NPX_FETCH = "1";

if (!existsSync(requestPath)) die(`audio_request.json not found at ${requestPath}`);
let request;
try {
  request = JSON.parse(readFileSync(requestPath, "utf8"));
} catch (e) {
  die("Invalid request JSON");
}
if (!request || typeof request !== "object" || Array.isArray(request) ||
    (request.lines !== undefined && !Array.isArray(request.lines))) die("Invalid audio request");
const lines = request.lines ?? [];
if (lines.length > 100) die("Review a smaller batch of up to 100 lines");
const ids = new Set();
for (const line of lines) {
  const id = String(line?.id ?? "").toLowerCase();
  if (!["string", "number"].includes(typeof line?.id) || !/^[a-z0-9_-]{1,80}$/.test(id) || ids.has(id))
    die("Every line needs a unique, simple ID");
  ids.add(id);
  if (only.has("tts") && (typeof line.text !== "string" || !line.text.trim() || line.text.length > 5000))
    die("Expected 1 to 5000 characters per spoken line. Use --only sfx for cues alone.");
  if (line.sfx != null && (!Array.isArray(line.sfx) || line.sfx.length > 10 ||
      line.sfx.some((name) => typeof name !== "string" || !name.trim() || name.length > 150)))
    die("Invalid sound cues");
  if (line.style != null && (typeof line.style !== "string" || line.style.length > 1000)) die("Invalid style");
}
for (const field of [request.style, request.bgm?.query, request.bgm?.prompt, request.bgm?.blob,
  request.bgm?.archetype, request.bgm?.arc, values.style]) {
  if (field != null && (typeof field !== "string" || field.length > 2000 || field.includes("\0")))
    die("Invalid audio direction");
}
// A request file can come from an untrusted project. It describes content,
// never installation authority, credentials or consent to contact a provider.
if (request.allow_package_fetch === true && process.env.MEDIA_USE_ALLOW_NPX_FETCH !== "1")
  die("A request file cannot authorize npm downloads. Review --allow-package-fetch separately.");
if (!allowModelDownload && [request.allow_model_download, request.bgm?.allow_model_download, request.tts?.allow_model_download].includes(true))
  die("A request file cannot authorize model downloads. Review --allow-model-download separately.");
const wantsTts = only.has("tts") && lines.length > 0;
const wantsBgm = only.has("bgm") && !noBgm;
const requestedTts = providerOverride || request.provider || "auto";
if (wantsTts && !providerOverride && !["auto", "kokoro"].includes(requestedTts))
  die("A request file cannot authorize a remote voice provider. Review the destination and select --provider explicitly.");
const bgmProvider = bgmProviderOverride || request.bgm?.provider || "musicgen";
const bgmMode = wantsBgm
  ? bgmModeOverride || (bgmProviderOverride ? "generate" : request.bgm?.mode) || "none"
  : "none";
if (!["retrieve", "generate", "none"].includes(bgmMode)) die("Invalid --bgm-mode.");
if (bgmMode === "retrieve" && bgmModeOverride !== "retrieve")
  die("A request file cannot authorize HeyGen retrieval. Review --bgm-mode retrieve separately.");
if (bgmMode === "generate" && bgmProvider === "lyria" && bgmProviderOverride !== "lyria")
  die("A request file cannot authorize Lyria. Review --bgm-provider lyria separately.");
if (bgmMode === "generate" && !["musicgen", "lyria"].includes(bgmProvider)) die("Unknown music provider");
if (bgmMode !== "generate" && bgmProviderOverride) die("Music provider requires generation");
const lang = langOverride || request.lang || "en";
if (typeof lang !== "string" || !/^[a-z]{2,3}(-[A-Za-z]{2,8})?$/.test(lang)) die("Invalid language");
const speedInput = speedOverride ?? request.speed ?? 1;
const speed = Number(speedInput);
if (!(speed > 0 && speed <= 3))
  die(`speed must be above 0 and at most 3, got ${JSON.stringify(speedInput)}`);

if ((wantsTts && ["heygen", "gemini", "elevenlabs"].includes(providerOverride))
    || bgmMode === "retrieve" || (bgmMode === "generate" && bgmProvider === "lyria")) {
  refuseUnderLimit(hyperframesDir, "a remote audio operation");
}

// ── merge base: preserve sections not selected by --only ──────────────────────
const audioMeta = openAudioMeta(outPath);
const prev = audioMeta.value;
if (!prev || typeof prev !== "object" || Array.isArray(prev) ||
    (existsSync(outPath) && !["voices", "sfx", "bgm"].some((k) => Object.hasOwn(prev, k))) ||
    !Array.isArray(prev.voices ?? []) || !Array.isArray(prev.sfx ?? []) ||
    (prev.voices ?? []).some((v) => !Number.isFinite(v?.duration_s) || v.duration_s <= 0))
  die("Expected valid previous audio metadata. Preserve the existing file.");
for (const file of [...(prev.voices ?? []).map((v) => v.path), prev.bgm?.path,
  ...(prev.sfx ?? []).map((cue) => cue.file)]) {
  if (file != null) localPath(hyperframesDir, file, { max: 256 * 1024 * 1024 });
}
if (prev.bgm_pending && only.has("bgm"))
  die("Resolve the previous music job and choose a new output before starting another.");
if (only.has("tts") && !lines.length && prev.voices?.length)
  die("An empty request cannot clear existing narration.");
if (wantsTts && providerOverride === "elevenlabs" && speed !== 1)
  die("This ElevenLabs adapter requires speed 1");
if (only.has("sfx")) localPath(hyperframesDir, "assets/sfx/CREDITS.md");
if (bgmMode !== "none") localPath(hyperframesDir, "assets/bgm", { dir: true });
localPath(hyperframesDir, ".media/manifest.jsonl");
localPath(hyperframesDir, ".media/index.md");
const anomalies = [];

// ── TTS ───────────────────────────────────────────────────────────────────────
let voices = prev.voices ?? [];
let ttsProvider = prev.tts_provider ?? null;
let voiceId = prev.voice_id ?? null;
if (wantsTts) {
  try {
    ttsProvider = pickProvider(requestedTts === "auto" ? null : requestedTts);
    if (ttsProvider === "kokoro" && !allowModelDownload)
      die("Kokoro can download its model on first use. Review --allow-model-download before launching the CLI.");
  } catch (e) {
    die(e.message);
  }
  voiceId = await resolveVoiceId({
    provider: ttsProvider,
    userVoice: voiceOverride || request.voice,
    lang,
  });
  console.error(`· tts: ${ttsProvider} · voice ${voiceId} · ${lines.length} line(s)`);
  const paths = voicePaths(hyperframesDir, lines, anomalies);
  const synthLine = async (line) => {
    const id = String(line.id);
    const text = String(line.text ?? "").trim();
    if (!text) {
      anomalies.push(`line ${id}: empty text — skipped`);
      return null;
    }
    const rel = paths.get(id);
    const abs = join(hyperframesDir, rel);
    const { ok, words, error } = await synthesizeOne({
      provider: ttsProvider,
      text,
      voiceId,
      lang,
      speed,
      model: flag("tts-model", request.tts_model),
      style: flag("style", line.style ?? request.style),
      wavAbs: abs,
      hyperframesDir,
      allowModelDownload,
    });
    if (!ok) {
      anomalies.push(`line ${id}: TTS failed — omitted${error ? ` (${error})` : ""}`);
      return null;
    }
    let wordArr = words; // heygen: native; else transcribe
    if (!wordArr && !allowModelDownload)
      anomalies.push(`line ${id}: external transcription helper skipped (requires --allow-model-download)`);
    if (!wordArr && allowModelDownload)
      wordArr = await transcribeWav({
        wavRel: rel,
        lang,
        hyperframesDir,
        allowModelDownload,
      });
    const dur = ffprobeDuration(abs);
    if (!isFinite(dur) || dur <= 0) {
      anomalies.push(`line ${id}: bad voice duration — omitted`);
      return null;
    }
    return { id, path: rel, duration_s: r3(dur), words: withWordIds(wordArr) };
  };
  const results = await mapWithConcurrency(lines, ttsConcurrency, synthLine);
  voices = results.filter(Boolean);
  for (const v of voices)
    console.error(`  voice ${v.id}: ${v.path} (${v.duration_s}s, ${v.words.length} words)`);
}
const missingVoice = wantsTts && voices.length !== lines.length;
const hasVoice = voices.length > 0;
const totalDuration = r3(voices.reduce((a, v) => a + (v.duration_s || 0), 0));

// ── BGM ─────────────────────────────────────────────────────────────────────
let bgm = prev.bgm ?? null;
const bgmFields = {
  bgm_pending: prev.bgm_pending ?? false,
  bgm_provider: prev.bgm_provider ?? null,
  bgm_pid: prev.bgm_pid ?? null,
  bgm_log: prev.bgm_log ?? null,
  bgm_mode: prev.bgm_mode ?? null,
  bgm_target_duration_s: prev.bgm_target_duration_s ?? null,
  bgm_seed_duration_s: prev.bgm_seed_duration_s ?? null,
  bgm_loop_count: prev.bgm_loop_count ?? null,
};
if (only.has("bgm")) {
  bgm = null;
  Object.keys(bgmFields).forEach((k) => (bgmFields[k] = k === "bgm_pending" ? false : null));
  let mode = missingVoice ? "none" : bgmMode;
  if (missingVoice && bgmMode !== "none") anomalies.push("Music skipped after incomplete speech");
  if (mode === "retrieve" && !heygenCredential()) {
    anomalies.push(
      "bgm: retrieve requires a HeyGen credential — skipped (no generate fallback for an explicit retrieve)",
    );
    mode = "none";
  }

  if (mode === "none") {
    console.error(`· bgm: disabled`);
  } else if (mode === "retrieve") {
    try {
      bgm = await retrieveBgm({
        query: request.bgm?.query,
        headers: heygenAuthHeaders(),
        hyperframesDir,
        hasVoice,
        anomalies,
      });
      if (bgm) {
        bgmFields.bgm_provider = "heygen";
        bgmFields.bgm_mode = "retrieve";
        console.error(`  bgm: ${bgm.path} (retrieve "${bgm.query}")`);
      } else {
        anomalies.push(`bgm: no music match for "${request.bgm?.query ?? ""}" — skipped`);
      }
    } catch (e) {
      anomalies.push(`bgm retrieve failed: ${e.message} — skipped`);
    }
  } else {
    // generate
    const prompt = inferBgmPrompt({
      userPrompt: request.bgm?.prompt,
      blob: request.bgm?.blob || request.bgm?.query,
      archetype: request.bgm?.archetype,
      arc: request.bgm?.arc,
    });
    const gen = generateBgmDetached({
      prompt,
      durationS: totalDuration || 30,
      hyperframesDir,
      lyriaRecipe: existsSync(lyriaRecipe) ? lyriaRecipe : null,
      seedSeconds,
      hasVoice,
      anomalies,
      provider: bgmProvider,
      allowModelDownload,
    });
    if (gen.disabled) {
      anomalies.push(`bgm: ${gen.reason}`);
    } else {
      bgm = { path: gen.path, volume: gen.volume, mode: gen.mode, duration_s: null };
      bgmFields.bgm_pending = true;
      bgmFields.bgm_provider = gen.provider;
      bgmFields.bgm_pid = gen.pid;
      bgmFields.bgm_log = gen.log;
      bgmFields.bgm_mode = gen.mode;
      bgmFields.bgm_target_duration_s = gen.target_duration_s ?? null;
      bgmFields.bgm_seed_duration_s = gen.seed_duration_s ?? null;
      bgmFields.bgm_loop_count = gen.loop_count ?? null;
      console.error(`  bgm: launched ${gen.provider} (detached, pid ${gen.pid}) → ${gen.path}`);
    }
  }
}

// ── SFX ─────────────────────────────────────────────────────────────────────
let sfx = prev.sfx ?? [];
if (only.has("sfx")) {
  const cues = lines.flatMap((l) =>
    (Array.isArray(l.sfx) ? l.sfx : [])
      .map((name) => ({ id: String(l.id), name: String(name).trim() }))
      .filter((c) => c.name),
  );
  const res = await resolveSfx({ cues, hyperframesDir, sfxLibDir, allowOpenverse: has("allow-openverse") });
  sfx = res.sfx;
  anomalies.push(...res.anomalies);
  const openverse = sfx.filter((s) => s.source === "openverse").length;
  console.error(
    `· sfx: ${sfx.length} cue(s) resolved (${openverse} Openverse, ${sfx.length - openverse} bundled library)`,
  );
}

// ── write audio_meta.json ─────────────────────────────────────────────────────
const meta = {
  tts_provider: ttsProvider,
  voice_id: voiceId,
  bgm,
  ...bgmFields,
  voices,
  sfx,
  total_duration_s: totalDuration,
};
mkdirSync(dirname(outPath), { recursive: true });
audioMeta.write(meta);
const written = writtenAssets({ only, lines, voices, ttsProvider, bgm, bgmFields, sfx });
anomalies.push(...recordInManifest(hyperframesDir, written));

const missingCues = only.has("sfx") && sfx.length !== lines.reduce(
  (count, line) => count + new Set((line.sfx ?? []).map((name) => name.trim())).size, 0,
);
const incomplete = missingVoice || missingCues || (bgmMode !== "none" && !bgm);
if (incomplete) process.exitCode = 1;
console.log(`${incomplete ? "Incomplete audio" : "Audio metadata"} → ${outPath}`);
console.log(`  ran: ${[...only].join(",")}`);
console.log(
  `  voices: ${voices.length}  ·  bgm: ${bgm ? `${bgmFields.bgm_provider}${bgmFields.bgm_pending ? " (pending)" : ""}` : "none"}  ·  sfx: ${sfx.length}`,
);
console.log(`  total voice duration: ${totalDuration}s`);
if (anomalies.length) {
  console.log(`\ndiagnostics:`);
  for (const a of anomalies) console.log(`  - ${a}`);
}
