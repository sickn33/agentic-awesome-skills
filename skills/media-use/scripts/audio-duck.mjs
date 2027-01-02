#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { privateFile } from "./lib/local-path.mjs";
import { parseArgs } from "node:util";
import { duckKeyframes, duckLane, speechSpans } from "./lib/duck.mjs";
import { track } from "./lib/telemetry.mjs";

const { values: args } = parseArgs({
  options: {
    meta: { type: "string" },
    target: { type: "string" },
    duck: { type: "string", default: "0.25" },
    attack: { type: "string", default: "0.15" },
    release: { type: "string", default: "0.4" },
    "merge-gap": { type: "string", default: "0.6" },
    sequential: { type: "boolean", default: false },
    gap: { type: "string", default: "0" },
    offsets: { type: "string" },
    composition: { type: "string" },
    json: { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
  strict: true,
});

if (args.help) {
  console.log(`media-use audio-duck — generate a volume ducking lane (data-automation)

Usage:
  node audio-duck.mjs --meta audio_meta.json --target "#bgm"

Options:
  --meta          audio_meta.json or JSON word transcript
  --target        GSAP selector for the background audio element
  --duck          Duck multiplier (default: 0.25)
  --attack        Duck-in duration seconds (default: 0.15)
  --release       Restore duration seconds (default: 0.4)
  --merge-gap     Bridge speech gaps smaller than this many seconds (default: 0.6)
  --sequential    Place multi-line meta back to back at composition time
  --gap           Extra seconds between sequential lines (default: 0)
  --offsets       Explicit placement, "l1=0,l2=3.4" (voice id = start seconds)
  --composition   Read target data-volume and data-start from this HTML file
  --json          Output { spans, keyframes, lane }
  --help, -h      Show this help`);
  process.exit(0);
}

try {
  run();
  await track("media_use_duck", { sequential: !!args.sequential });
} catch (err) {
  if (args.json) console.log(JSON.stringify({ ok: false, error: err.message }));
  else console.error(`error: ${err.message}`);
  process.exit(1);
}

function run() {
  if (!args.meta || !args.target) throw new Error("--meta and --target are required");
  const meta = JSON.parse(readFileSync(privateFile(args.meta), "utf8"));
  if (!/^#[a-zA-Z_][\w-]*$/.test(args.target)) throw new Error("Expected an audio ID selector");
  if (args.sequential && args.offsets) throw new Error("Choose sequential or explicit offsets");
  for (const key of ["duck", "gap", "attack", "release", "merge-gap"]) {
    if (!args[key].trim() || !Number.isFinite(Number(args[key])) || Number(args[key]) < 0)
      throw new Error("Invalid placement or gain");
  }
  if (Number(args.duck) > 1 || Number(args.attack) < 0.001 || Number(args.release) < 0.001)
    throw new Error("Use gain 0-1 and ramps of at least one millisecond");
  const target = args.target;
  const { clipStart } = readTargetAttrs(args.composition, target);
  // A volume lane multiplies data-volume. Do not square the base gain.
  const baseVolume = 1;
  const offsets = args.offsets
    ? Object.fromEntries(
        args.offsets.split(",").map((pair) => {
          if (!/^[\w-]+=(?:\d+(?:\.\d*)?|\.\d+)$/.test(pair) || !Number.isFinite(Number(pair.split("=")[1])))
            throw new Error("Invalid voice offset");
          const [id, t] = pair.split("=");
          return [id.trim(), Number(t)];
        }),
      )
    : undefined;
  const spans = speechSpans(meta, {
    mergeGap: Number(args["merge-gap"]),
    sequential: args.sequential,
    gap: Number(args.gap),
    offsets,
  });
  if (!spans.length) throw new Error("No timed speech available");
  const keyframes = duckKeyframes(spans, {
    duck: Number(args.duck),
    attack: Number(args.attack),
    release: Number(args.release),
    baseVolume,
  });

  const lane = duckLane(keyframes, { clipStart, baseVolume });

  if (args.json) {
    console.log(JSON.stringify({ spans, keyframes, lane }));
    return;
  }

  console.log(`<!-- auto-duck: ${target} under narration; add to its <audio> element -->`);
  console.log(`data-automation="${JSON.stringify(lane).replaceAll('"', "&quot;")}"`);
}

function readTargetAttrs(composition, target) {
  if (!composition || !target.startsWith("#")) return { baseVolume: 1, clipStart: 0 };
  const id = target.slice(1);
  const html = readFileSync(privateFile(composition), "utf8");
  // ponytail: regex is enough here because this only reads one attribute from
  // one user-authored composition element, not arbitrary HTML.
  const tags = html.match(new RegExp(`<audio\\b[^>]*\\sid\\s*=\\s*["']${escapeRegExp(id)}["'][^>]*>`, "gi"));
  if (tags?.length !== 1) throw new Error("Expected one matching audio element");
  const raw = tags[0].match(/\sdata-start\s*=\s*["']([^"']+)["']/i)?.[1];
  const clipStart = Number(raw ?? 0);
  if (!Number.isFinite(clipStart) || clipStart < 0) throw new Error("Invalid audio start");
  return { clipStart };
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
