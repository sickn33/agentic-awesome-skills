#!/usr/bin/env node
// Self-contained HeyGen TTS — single text in → one wav (+ optional words JSON)
// out. A thin CLI over lib/tts.mjs (the same code the audio engine uses), so the
// HeyGen REST call, starfish voice pick, mp3→wav transcode, and word-timestamp
// filtering live in exactly one place. Bypasses the `hyperframes` CLI, which in
// the published build is Kokoro-only.
//
// Usage:
//   node heygen-tts.mjs "Text to speak"  -o narration.wav [--words narration.words.json]
//   node heygen-tts.mjs ./script.txt     -o narration.wav --words narration.words.json
//   node heygen-tts.mjs "Bonjour"        -o fr.wav --lang fr --voice <id>
//   node heygen-tts.mjs --list           # list starfish voices and exit
//
// Flags: -o/--output (.wav → ffmpeg transcode; .mp3 → raw bytes), --words,
//   --voice (starfish id), --speed, --lang, --list.
// Requires: $HEYGEN_API_KEY / OAuth ~/.hyperframes credentials and ffmpeg for .wav output.

import { parseArgs } from "node:util";
import { privateFile, storeFile } from "../../scripts/lib/local-path.mjs";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { heygenAuthHeaders, heygenJSON } from "./lib/heygen.mjs";
import { ffprobeDuration, resolveVoiceId, synthesizeOne, withWordIds } from "./lib/tts.mjs";

const { positionals, values, tokens } = parseArgs({
  allowPositionals: true, tokens: true,
  options: {
    output: { type: "string", short: "o" }, words: { type: "string" },
    voice: { type: "string" }, lang: { type: "string", default: "en" },
    speed: { type: "string", default: "1" }, list: { type: "boolean" },
  },
});
function die(message) {
  console.error(message);
  process.exit(1);
}
const flags = tokens.filter((token) => token.kind === "option").map((token) => token.name);
if (new Set(flags).size !== flags.length || positionals.length !== (values.list ? 0 : 1))
  die("Use one input and no duplicate flags, or --list alone.");
const [positional] = positionals;
const { voice: userVoice, lang, list: listOnly } = values;
const speed = Number(values.speed);
if (!(speed > 0 && speed <= 3) || !/^[a-z]{2,3}(-[A-Za-z]{2,8})?$/.test(lang))
  die("Invalid speed or language");
const output = listOnly ? null : privateFile(values.output ?? "narration.wav", { fresh: true });
const wordsPath = values.words ? privateFile(values.words, { fresh: true }) : null;
if (!listOnly && (!/\.(wav|mp3)$/.test(output) || (wordsPath && !/\.json$/.test(wordsPath))))
  die("Choose a fresh .wav or .mp3 and an optional .json file");
if (listOnly && flags.length !== 1) die("Use --list alone");
let authHeaders;
try {
  authHeaders = heygenAuthHeaders();
} catch (e) {
  die(e.message);
}

// ---------- --list ----------
if (listOnly) {
  const payload = await heygenJSON(`/voices?engine=starfish&type=public&limit=50`, {
    headers: authHeaders,
  });
  for (const v of payload.data ?? payload.voices ?? []) {
    console.log(`${v.voice_id}\t${v.name}\t${v.language ?? ""}`);
  }
  process.exit(0);
}

// ---------- resolve text + voice ----------
if (!positional) die("no text given. Pass a string or a .txt path, or use --list.");
const text =
  /\.txt$/i.test(positional)
    ? readFileSync(privateFile(positional, { max: 65536 }), "utf8").trim()
    : positional;
if (!text.trim() || text.length > 5000) die("Expected 1 to 5000 characters");

const voiceId = await resolveVoiceId({ provider: "heygen", userVoice, lang });
if (!userVoice) console.error(`· using voice ${voiceId}`);

// ---------- synthesize (shared engine code) ----------
const { ok, words, error } = await synthesizeOne({
  provider: "heygen",
  text,
  voiceId,
  lang,
  speed,
  wavAbs: output,
  hyperframesDir: process.cwd(),
});
// Keep provider error bodies out of logs.
if (!ok) die(error ?? "synthesis failed (HeyGen request/transcode error)");

let wordCount = 0;
if (wordsPath) {
  if (words && words.length) {
    mkdirSync(dirname(wordsPath), { recursive: true });
    storeFile(wordsPath, JSON.stringify(withWordIds(words), null, 2));
    wordCount = words.length;
  } else {
    process.exitCode = 1;
    console.error("Audio saved without requested word timings. Check before any retry.");
  }
}

const dur = ffprobeDuration(output);
if (!Number.isFinite(dur) || dur <= 0) die("Could not verify the saved speech");
const durStr = ` (${dur.toFixed(2)}s)`;
console.log(`✓ ${output}${durStr}${wordCount ? ` · ${wordsPath} (${wordCount} words)` : ""}`);
