#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { privateFile, storeFile, localPath } from "./lib/local-path.mjs";
import { normalizeWords } from "./lib/words.mjs";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { mergeTokensToWords } from "./lib/parakeet-words.mjs";
import { track } from "./lib/telemetry.mjs";
import { helperEnv, hyperframesNpxArgs, resolveNpxInvocation } from "./lib/npx-sync.mjs";

// Prefer an approved local transcription engine. The external CLI can
// perform setup and therefore needs explicit approval.
const { values: args } = parseArgs({
  options: {
    input: { type: "string", short: "i" },
    out: { type: "string", short: "o" },
    engine: { type: "string", default: "auto" }, // auto | parakeet | whisper
    model: { type: "string" },
    language: { type: "string" },
    json: { type: "boolean", default: false },
    "allow-model-download": { type: "boolean", default: false },
    "allow-package-fetch": { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
  strict: true,
});

if (args.help) {
  console.log(`media-use transcribe
  node transcribe.mjs --input audio.wav [--out audio.transcribe.json] [--engine auto|parakeet|whisper]
    [--language es] [--model small] [--allow-model-download] [--allow-package-fetch]

Use --engine whisper with multilingual models for non-English audio.
Ordinary runs never fetch a missing hyperframes CLI package (npx --no-install)
and skip external CLI model setup unless opted in with --allow-model-download or
MEDIA_USE_ALLOW_MODEL_DOWNLOAD=1. Package fetch requires --allow-package-fetch
or MEDIA_USE_ALLOW_NPX_FETCH=1.`);
  process.exit(0);
}

if (!args.input) {
  console.error("error: --input is required");
  process.exit(2);
}
const inputPath = privateFile(args.input, { max: 2 * 1024 ** 3 });
if (!existsSync(inputPath)) {
  console.error(`error: input not found: ${inputPath}`);
  process.exit(2);
}
const outPath = privateFile(
  args.out || `${inputPath.slice(0, inputPath.length - extname(inputPath).length)}.transcribe.json`,
  { fresh: true },
);
if (!outPath.endsWith(".json")) throw new Error("Use a fresh JSON destination");

// Locate the parakeet-mlx runner the same way the CLI does: env override, then
// the documented ~/.venvs/parakeet install, then PATH. Checking the venv (not
// just PATH) is what keeps a user who followed the install docs verbatim from
// silently falling through to whisper. Returns the runner path, or null.
function resolveParakeet() {
  for (const p of [
    process.env.HYPERFRAMES_PARAKEET,
    join(homedir(), ".venvs", "parakeet", "bin", "parakeet-mlx"),
  ]) {
    if (p && existsSync(p)) return p;
  }
  try {
    execFileSync("parakeet-mlx", ["--help"], {
      stdio: ["ignore", "ignore", "ignore"],
      timeout: 20000,
    });
    return "parakeet-mlx";
  } catch {
    return null;
  }
}

function verifyTranscript(data) {
  const words = normalizeWords(data);
  if (!words.length) throw new Error("No timed words returned");
  return words.length;
}

function report(engine, wordCount) {
  if (args.json) console.log(JSON.stringify({ ok: true, out: outPath, engine, words: wordCount }));
  else
    console.log(
      `transcribed ${basename(inputPath)} -> ${outPath}${wordCount != null ? ` (${wordCount} words,` : " ("}${engine})`,
    );
}

const allowModelDownload =
  args["allow-model-download"] === true || process.env.MEDIA_USE_ALLOW_MODEL_DOWNLOAD === "1";
const allowPackageFetch =
  args["allow-package-fetch"] === true || process.env.MEDIA_USE_ALLOW_NPX_FETCH === "1";
const childEnv = helperEnv(process.env, allowModelDownload, allowPackageFetch);

function runParakeet(runner) {
  const workDir = mkdtempSync(join(tmpdir(), "media-use-asr-"));
  try {
    execFileSync(
      runner,
      [inputPath, "--model", "mlx-community/parakeet-tdt-0.6b-v3", "--output-format", "json", "--output-dir", workDir],
      { stdio: ["ignore", "pipe", "pipe"], timeout: 1_800_000, env: childEnv },
    );
    const jsonPath = localPath(workDir, `${basename(inputPath, extname(inputPath))}.json`);
    if (!existsSync(jsonPath)) throw new Error("parakeet produced no JSON");
    const merged = mergeTokensToWords(JSON.parse(readFileSync(jsonPath, "utf8")));
    verifyTranscript(merged);
    storeFile(outPath, JSON.stringify(merged, null, 2));
    report("parakeet", merged.words.length);
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

// The hyperframes CLI (its Parakeet, else whisper.cpp built on first use — see
// SKILL.md): writes transcript.json into --dir; relocate to --out.
function runCli(cliEngine) {
  if (!allowModelDownload)
    throw new Error("The external transcription CLI may download a model or build Whisper. Review --allow-model-download first.");
  const workDir = mkdtempSync(join(tmpdir(), "media-use-whisper-"));
  try {
    // On Windows a bare "npx" is npx.cmd, which execFileSync cannot exec
    // (spawnSync npx ENOENT) — resolveNpxInvocation reroutes it through
    // node + npx-cli.js (and throws actionably when it can't), same
    // mechanism as the audio engine's TTS spawns.
    // Under auto or parakeet the CLI may run its own Parakeet; --json says which engine ran.
    const resolved = resolveNpxInvocation(
      hyperframesNpxArgs(
        ["transcribe", inputPath, "--dir", workDir, "--engine", cliEngine, "--json",
          ...(args.model ? ["--model", args.model] : []),
          ...(args.language ? ["--language", args.language] : [])],
        allowPackageFetch ? { ...process.env, MEDIA_USE_ALLOW_NPX_FETCH: "1" } : process.env,
      ),
      { stdio: ["ignore", "pipe", "pipe"], timeout: 1_800_000, env: childEnv },
    );
    let stdout;
    try {
      stdout = String(execFileSync(resolved.cmd, resolved.args, resolved.opts));
    } catch (e) {
      throw new Error(`Transcription CLI failed (exit ${e.status ?? "unknown"}). Check the approved installation.`);
    }
    const produced = localPath(workDir, "transcript.json");
    const transcript = JSON.parse(readFileSync(produced, "utf8"));
    const words = verifyTranscript(transcript);
    const status = JSON.parse(stdout.trim().split("\n").at(-1));
    const ran = status.engine;
    if (!status.ok || !["parakeet", "whisper"].includes(ran) ||
        (cliEngine !== "auto" && ran !== cliEngine))
      throw new Error("Unexpected transcription result");
    storeFile(outPath, JSON.stringify(transcript, null, 2));
    report(ran, words);
    return ran;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

try {
  const asked = args.engine;
  if (!["auto", "parakeet", "whisper"].includes(asked)) throw new Error("Unknown engine");
  if (args.language !== undefined && !/^[a-z]{2,3}$/.test(args.language)) throw new Error("Invalid language");
  if (args.model !== undefined && (asked !== "whisper" ||
      !["tiny.en", "base.en", "small.en", "medium.en", "small", "medium", "large-v3"].includes(args.model)))
    throw new Error("Choose a supported --model with --engine whisper");
  if (args.language && args.language !== "en" && (asked !== "whisper" || !args.model || args.model.endsWith(".en")))
    throw new Error("For a named non-English language use --engine whisper with a multilingual --model");
  const parakeetBin = asked === "whisper" ? null : resolveParakeet();
  // Without parakeet-mlx, the CLI's own Parakeet (any OS, `hyperframes models install parakeet`).
  let engine = "parakeet";
  if (asked !== "whisper" && parakeetBin) runParakeet(parakeetBin);
  else engine = runCli(asked);
  await track("media_use_transcribe", { engine });
} catch (err) {
  if (args.json) console.log(JSON.stringify({ ok: false, error: err.message }));
  else console.error(`error: transcription failed: ${err.message}`);
  process.exit(1);
}
