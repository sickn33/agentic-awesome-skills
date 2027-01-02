#!/usr/bin/env node
// Phase 4c pre-assemble helper — wait for detached BGM, then write status.
//
// audio.mjs may launch Lyria / MusicGen in a detached process so voice work can
// keep moving. Before assemble-index.mjs decides whether to emit the BGM audio
// track, this script gives the background renderer a bounded chance to finish
// and converts log/process state into a small bgm_status.json file.
//
// A failed or timed-out requested track exits 1. Never print the job log.
//
// Usage:
//   node wait-bgm.mjs --audio-meta ./audio_meta.json --hyperframes . \
//     [--timeout-ms 120000] [--interval-ms 2000] [--out ./bgm_status.json]

import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { localPath, storeFile } from "../../scripts/lib/local-path.mjs";
import { recordInManifest } from "./lib/media-record.mjs";

const { values, tokens } = parseArgs({
  tokens: true,
  options: Object.fromEntries(["audio-meta", "hyperframes", "out", "timeout-ms", "interval-ms"]
    .map((key) => [key, { type: "string" }])),
});
function die(msg) {
  console.error(`wait-bgm: ${msg}`);
  process.exit(1);
}
if (tokens.length !== Object.keys(values).length) die("Duplicate arguments");
const hyperframesDir = resolve(values.hyperframes ?? ".");
const audioMetaPath = localPath(hyperframesDir, values["audio-meta"] ?? "audio_meta.json");
const outPath = localPath(hyperframesDir, values.out ?? "bgm_status.json", { fresh: true });
if (!outPath.endsWith(".json")) die("Choose a fresh .json status file");
const timeoutMs = Number(values["timeout-ms"] ?? "120000");
const intervalMs = Number(values["interval-ms"] ?? "2000");
if (!Number.isInteger(timeoutMs) || timeoutMs < 0 || timeoutMs > 3600000 ||
    !Number.isInteger(intervalMs) || intervalMs < 100 || intervalMs > 60000) die("Invalid polling limits");

// The two renderers publish canonical PCM16 WAVs after closing the staging
// file. Verify their header, exact length, sample rate and intended duration.
function completeTrack(file, seconds, provider) {
  const b = readFileSync(file);
  const channels = provider === "lyria" ? 2 : 1;
  const rate = provider === "lyria" ? 48000 : 32000;
  const frame = channels * 2;
  return b.length > 44 && b.toString("ascii", 0, 4) === "RIFF" &&
    b.readUInt32LE(4) === b.length - 8 && b.toString("ascii", 8, 16) === "WAVEfmt " &&
    b.readUInt32LE(16) === 16 && b.readUInt16LE(20) === 1 &&
    b.readUInt16LE(22) === channels && b.readUInt32LE(24) === rate &&
    b.readUInt32LE(28) === rate * frame && b.readUInt16LE(32) === frame && b.readUInt16LE(34) === 16 &&
    b.toString("ascii", 36, 40) === "data" && b.readUInt32LE(40) === b.length - 44 &&
    (b.length - 44) % frame === 0 && Math.abs((b.length - 44) / frame - seconds * rate) <= 1;
}

function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

function isProcessAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try {
    process.kill(Number(pid), 0);
    return true;
  } catch {
    return false;
  }
}

function readTail(path, maxChars = 6000) {
  if (!path) return "";
  try {
    const txt = readFileSync(path, "utf8");
    return txt.slice(Math.max(0, txt.length - maxChars));
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return "";
    throw error;
  }
}

function detectFailure(logTail) {
  if (!logTail) return "";
  const lines = logTail.split("\n");
  // Bare "out of range" over-matched benign BGM-renderer logs (e.g. a "sample rate
  // out of range, resampling" notice), mislabelling a healthy track as failed and
  // silently dropping the music. Anchor to the actual crash strings instead:
  // Python "(list) index out of range" and torch "index … out of bounds".
  const idx = lines.findIndex((line) =>
    /(Traceback|IndexError|RuntimeError|Exception|Killed|No space left|Cannot allocate|index out of range|out of bounds)/i.test(
      line,
    ),
  );
  if (idx < 0) return "";
  return lines.slice(idx).join("\n").trim();
}

function writeStatus(status) {
  const payload = {
    generated_at: new Date().toISOString(),
    ...status,
  };
  storeFile(outPath, JSON.stringify(payload, null, 2) + "\n");
  return payload;
}

if (!existsSync(audioMetaPath)) die(`audio_meta.json missing at ${audioMetaPath}`);

const audioMeta = JSON.parse(readFileSync(audioMetaPath, "utf8"));
const bgmPath = audioMeta.bgm?.path || "";
const pending = audioMeta.bgm_pending === true;
if (pending && (!/^assets\/bgm\/track(?:-\d+)?\.wav$/.test(bgmPath) ||
    !["musicgen", "lyria"].includes(audioMeta.bgm_provider) ||
    !Number.isFinite(audioMeta.bgm_target_duration_s) || audioMeta.bgm_target_duration_s <= 0 ||
    audioMeta.bgm_target_duration_s > 600)) die("Invalid detached music metadata");
const logPath = pending && audioMeta.bgm_log ? localPath(hyperframesDir, audioMeta.bgm_log) : "";
if (logPath && (dirname(logPath) !== join(hyperframesDir, "assets/bgm") ||
    !/^bgm-[\da-f-]+\.log$/.test(basename(logPath)))) die("Invalid renderer log");
const pid = audioMeta.bgm_pid || null;
const base = {
  enabled: pending,
  provider: audioMeta.bgm_provider || null,
  mode: audioMeta.bgm_mode || null,
  path: bgmPath || null,
  log: logPath || null,
  pid,
  target_duration_s: audioMeta.bgm_target_duration_s || null,
  seed_duration_s: audioMeta.bgm_seed_duration_s || null,
  loop_count: audioMeta.bgm_loop_count || null,
  timeout_ms: timeoutMs,
};

if (!base.enabled) {
  const status = writeStatus({
    ...base,
    status: "disabled",
    ready: false,
    waited_ms: 0,
    message: "BGM not requested or disabled in audio_meta.json.",
  });
  console.log(`✓ bgm: ${status.status} (${status.message})`);
  process.exit(0);
}

const started = Date.now();
let lastFailure = "";
let lastTail = "";

for (;;) {
  const alive = isProcessAlive(pid);
  if (logPath) localPath(hyperframesDir, logPath);
  lastTail = readTail(logPath);
  lastFailure = detectFailure(lastTail);
  const bgmAbsPath = localPath(hyperframesDir, bgmPath, { max: 128 * 1024 * 1024 });
  if (!alive && !lastFailure && existsSync(bgmAbsPath) &&
      completeTrack(bgmAbsPath, base.target_duration_s, base.provider)) {
    const size = statSync(bgmAbsPath).size;
    writeStatus({
      ...base,
      status: "ready",
      ready: true,
      waited_ms: Date.now() - started,
      size_bytes: size,
      message: `BGM ready at ${bgmPath}.`,
    });
    console.log(`✓ bgm: ready (${bgmPath}, ${size}B)`);
    const generated = { path: bgmPath, type: "bgm", source: "generated", provider: base.provider };
    for (const anomaly of recordInManifest(hyperframesDir, [generated]))
      console.error(`  ${anomaly}`);
    process.exit(0);
  }

  if (lastFailure || !alive) {
    const message = "Renderer failed or produced incomplete PCM audio. Inspect the private job before retrying.";
    const status = writeStatus({
      ...base,
      status: "failed",
      ready: false,
      waited_ms: Date.now() - started,
      process_alive: alive,
      message,
    });
    console.log(`! bgm: failed (${status.message})`);
    process.exit(1);
  }

  if (Date.now() - started >= timeoutMs) break;
  await sleep(Math.min(intervalMs, Math.max(0, timeoutMs - (Date.now() - started))));
}

const status = writeStatus({
  ...base,
  status: "timeout",
  ready: false,
  waited_ms: Date.now() - started,
  process_alive: isProcessAlive(pid),
  message: "Music may still be rendering. Check the original job before retrying.",
});
console.log(`! bgm: timeout after ${status.waited_ms}ms (${bgmPath})`);
process.exitCode = 1;
