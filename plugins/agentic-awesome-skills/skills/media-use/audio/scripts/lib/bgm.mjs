// bgm.mjs — background music for the media audio engine. Two routes, both with
// explicit boundaries:
//
//   retrieve — search HeyGen's music library by mood, download the top track.
//        Synchronous. Requested only with explicit --bgm-mode retrieve.
//   generate — local MusicGen by default; Google Lyria only when explicitly
//        requested via provider "lyria" (cloud: $GEMINI_API_KEY/$GOOGLE_API_KEY
//        + preinstalled google-genai). MusicGen needs preinstalled
//        transformers/torch/soundfile/numpy and uses a cached model unless
//        model download is explicitly opted in. Spawned DETACHED so the engine
//        can return while audio renders; the caller marks bgm_pending and runs
//        wait-bgm.mjs before assembling. assets/bgm/track.wav.
//
// No automatic pip install and no silent model download: missing dependencies
// or an uncached model stop with setup guidance. Always verify the result.

import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, openSync, closeSync } from "node:fs";
import { join } from "node:path";
import { downloadTo, searchSounds } from "./heygen.mjs";
import { agentWritePath } from "./media-record.mjs";
import { pythonInvocation } from "./python.mjs";

const r3 = (x) => Number(x.toFixed(3));
const lyriaKey = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
export const allowModelDownload = () => process.env.MEDIA_USE_ALLOW_MODEL_DOWNLOAD === "1";

import { bgmDefaultVolume } from "./bgm-volume.mjs";
export { BGM_BED_VOLUME, BGM_SILENT_VOLUME, bgmDefaultVolume } from "./bgm-volume.mjs";

const BGM_PY_DEPS = ["transformers", "torch", "soundfile", "numpy"];
const BGM_PY_PROBE =
  "import transformers, soundfile, torch, numpy; from transformers import MusicgenForConditionalGeneration";
const LYRIA_PY_DEPS = ["google-genai"];
const LYRIA_PY_PROBE = "import google.genai";

function pyOk(probe) {
  const { cmd, args } = pythonInvocation(["-c", probe]);
  return spawnSync(cmd, args, { stdio: "ignore", timeout: 60000 }).status === 0;
}

// Guidance only: packages must be installed into a separate approved Python
// environment by the caller/agent; this module never runs pip.
function setupGuidance(deps) {
  return (
    `install ${deps.join(" ")} in a separate approved Python environment ` +
    `(for example: uv venv ~/.venvs/media-use && VIRTUAL_ENV=~/.venvs/media-use uv pip install ${deps.join(" ")}) ` +
    `and point HYPERFRAMES_PYTHON at its interpreter; media-use does not install packages automatically`
  );
}

export function musicgenSetupGuidance() {
  return setupGuidance(BGM_PY_DEPS);
}

export function lyriaSetupGuidance() {
  return setupGuidance(LYRIA_PY_DEPS);
}

// ── retrieval (HeyGen music library) ──────────────────────────────────────────
export async function retrieveBgm({ query, headers, hyperframesDir, hasVoice, anomalies }) {
  const q = query || "calm cinematic underscore";
  const results = await searchSounds(q, "music", headers, { limit: 5 });
  if (!results.length) return null;
  const top = results[0];
  const rel = agentWritePath(hyperframesDir, "assets/bgm/track.mp3", { anomalies });
  await downloadTo(top.audio_url, join(hyperframesDir, rel));
  return {
    path: rel,
    volume: bgmDefaultVolume(hasVoice),
    query: q,
    mode: "retrieve",
    duration_s: typeof top.duration === "number" ? r3(top.duration) : null,
  };
}

// ── mood inference (for the generate path's prompt) ──────────────────────────
// Industry base → archetype shape → emotional-arc tiebreaker. Exported so a
// workflow adapter can build a rich prompt from its own narrative metadata; the
// engine also calls it when generate has only a plain mood query.
export function inferBgmPrompt({ blob = "", archetype = "", arc = "", userPrompt = "" } = {}) {
  if (userPrompt) return userPrompt;
  const b = String(blob).toLowerCase();
  let base;
  let bpm;
  if (/\b(crypto|nft|web3|defi|token|blockchain|exchange|wallet|dao)\b/.test(b)) {
    base = "atmospheric electronic, deep bass, futuristic synths, restrained percussion";
    bpm = 100;
  } else if (/\b(finance|fintech|bank|payment|invest|wealth|insurance|treasury)\b/.test(b)) {
    base = "calm cinematic, soft strings, subtle piano, restrained percussion";
    bpm = 92;
  } else if (/\b(creative|agency|design|studio|art|brand|marketing|content)\b/.test(b)) {
    base = "playful electronic, warm pads, light percussion";
    bpm = 115;
  } else {
    base = "uplifting corporate tech, bright modern piano with synth pads";
    bpm = 108;
  }
  const at = String(archetype).toLowerCase();
  const ar = String(arc).toLowerCase();
  if (/\bpas\b|pain.agitate|pain.+solve/.test(at))
    return `${base}, starts with subtle tension then builds to resolution, BPM ${bpm}, transitions from MINOR to MAJOR`;
  if (/\bbab\b|before.after|future.pac|vision/.test(at))
    return `${base}, cinematic and aspirational, steady build with rising energy, BPM ${bpm}, MAJOR`;
  if (/cascade|feature.benefit/.test(at))
    return `${base}, energetic and driving, consistent momentum, BPM ${Math.min(bpm + 10, 128)}, MAJOR`;
  if (/demo.loop|question.+answer/.test(at))
    return `${base}, clean and focused, minimal arrangement, BPM ${Math.max(bpm - 8, 88)}`;
  if (/frustrat|anxiety|overwhelm|tension/.test(ar) && /relief|excite|triumph/.test(ar))
    return `${base}, builds from understated tension to uplifting resolution, BPM ${bpm}, MINOR to MAJOR`;
  if (/excit|awe|power|triumph/.test(ar))
    return `${base}, energetic and confident, BPM ${bpm}, MAJOR`;
  if (/trust|ease|clarity|reassur/.test(ar))
    return `${base}, warm and reassuring, BPM ${Math.max(bpm - 5, 85)}`;
  return `${base}, BPM ${bpm}, MAJOR`;
}

// ── generation (MusicGen local by default; Lyria only when explicit) ─────────
// Returns a bgmMeta the caller folds into audio_meta:
//   { path, mode, volume, provider, pid, log, target_duration_s, seed_duration_s,
//     loop_count, pending:true }  on success, or  { disabled:true, reason }.
export function generateBgmDetached({
  prompt,
  durationS,
  hyperframesDir,
  lyriaRecipe,
  seedSeconds = 28,
  hasVoice,
  anomalies,
  provider = null,
  allowModelDownload: allowDownload,
}) {
  const requested = !provider || provider === "auto" ? "musicgen" : provider;
  if (requested !== "musicgen" && requested !== "lyria") {
    return {
      disabled: true,
      reason: `unknown BGM provider "${provider}" (use "musicgen" or "lyria"); no track generated`,
    };
  }

  const rel = agentWritePath(hyperframesDir, "assets/bgm/track.wav", { anomalies });
  const abs = join(hyperframesDir, rel);
  const baseMeta = { path: rel, mode: null, volume: bgmDefaultVolume(hasVoice), pending: true };
  if (!Number.isFinite(durationS) || durationS <= 0 || durationS > 600 ||
      !Number.isFinite(seedSeconds) || typeof prompt !== "string" || prompt.length > 2000)
    return { disabled: true, reason: "Invalid music request or duration outside 0-600 seconds" };
  const targetS = Math.max(0.001, r3(durationS));

  if (requested === "lyria") {
    if (!lyriaKey()) {
      return {
        disabled: true,
        reason: `Lyria requested but neither GEMINI_API_KEY nor GOOGLE_API_KEY is set; no track generated`,
      };
    }
    if (!lyriaRecipe || !existsSync(lyriaRecipe)) {
      return {
        disabled: true,
        reason: `Lyria requested but lyria-recipe.py was not found; check the reviewed installation; no track generated`,
      };
    }
    if (!pyOk(LYRIA_PY_PROBE)) {
      return {
        disabled: true,
        reason: `Lyria requested but its Python dependencies are missing; ${lyriaSetupGuidance()}`,
      };
    }
  } else if (!pyOk(BGM_PY_PROBE)) {
    return {
      disabled: true,
      reason: `local MusicGen dependencies are missing; ${musicgenSetupGuidance()}`,
    };
  }

  mkdirSync(join(hyperframesDir, "assets", "bgm"), { recursive: true });
  const log = join(hyperframesDir, "assets", "bgm", `bgm-${randomUUID()}.log`);
  const launch = (cmd, args) => {
    const fd = openSync(log, "wx", 0o600);
    try {
      const proc = spawn(cmd, args, {
        cwd: hyperframesDir, detached: true, stdio: ["ignore", fd, fd],
      });
      proc.on("error", () => {});
      if (!proc.pid) throw new Error("Could not start music renderer");
      proc.unref();
      return proc;
    } finally { closeSync(fd); }
  };

  if (requested === "lyria") {
    const { cmd, args } = pythonInvocation([
      lyriaRecipe,
      "--output",
      rel,
      "--duration",
      String(targetS),
      `--prompt=${prompt}`,
    ]);
    const proc = launch(cmd, args);
    return {
      ...baseMeta,
      mode: "detached-single",
      provider: "lyria",
      pid: proc.pid,
      log,
      target_duration_s: r3(targetS),
    };
  }

  const downloadOk = allowDownload ?? allowModelDownload();
  const seedS = Math.min(Math.max(seedSeconds, 10), 30);
  const loops = targetS > seedS ? Math.ceil(targetS / seedS) : 1;
  const script = musicgenScript({
    prompt,
    abs,
    targetS,
    seedS,
    allowModelDownload: downloadOk,
  });
  const { cmd, args } = pythonInvocation(["-c", script]);
  const proc = launch(cmd, args);
  return {
    ...baseMeta,
    mode: targetS > seedS ? "detached-seed-loop" : "detached-seed-trim",
    provider: "musicgen",
    pid: proc.pid,
    log,
    target_duration_s: r3(targetS),
    seed_duration_s: seedS,
    loop_count: loops,
  };
}

// Inline MusicGen: generate ONE seed clip (≤30s to stay under the decoder's
// positional limit), then trim it down or crossfade-loop it up to the target.
function musicgenScript({ prompt, abs, targetS, seedS, allowModelDownload = false }) {
  return `
import math, os, sys, tempfile
from pathlib import Path
import numpy as np
import soundfile as sf
from transformers import MusicgenForConditionalGeneration, AutoProcessor

prompt = ${JSON.stringify(prompt)}
out_path = ${JSON.stringify(abs)}
target_s = float(${targetS.toFixed(3)})
seed_s = float(${seedS.toFixed(3)})
allow_download = ${allowModelDownload ? "True" : "False"}
token_rate = 50
crossfade_s = 0.3

def apply_fade(arr, sr, fade_in_s=0.08, fade_out_s=0.5):
    n_in = min(int(round(fade_in_s * sr)), arr.shape[0] // 2)
    n_out = min(int(round(fade_out_s * sr)), arr.shape[0] // 2)
    if n_in > 1: arr[:n_in] *= np.linspace(0.0, 1.0, n_in, dtype="float32")
    if n_out > 1: arr[-n_out:] *= np.linspace(1.0, 0.0, n_out, dtype="float32")
    return arr

def loop_crossfade(seed, target_len, xf):
    if seed.shape[0] >= target_len: return seed[:target_len]
    xf = min(xf, seed.shape[0] // 2)
    if xf < 1:
        reps = int(math.ceil(target_len / seed.shape[0]))
        return np.tile(seed, reps)[:target_len]
    t = np.linspace(0.0, 1.0, xf, dtype="float32")
    fade_out = np.cos(t * (math.pi / 2)); fade_in = np.sin(t * (math.pi / 2))
    out = seed.copy()
    while out.shape[0] < target_len:
        tail = out[-xf:] * fade_out; head = seed[:xf] * fade_in
        out = np.concatenate([out[:-xf], tail + head, seed[xf:]])
    return out[:target_len]

try:
    Path(os.path.dirname(out_path)).mkdir(parents=True, exist_ok=True)
    processor = AutoProcessor.from_pretrained("facebook/musicgen-small", local_files_only=not allow_download)
    model = MusicgenForConditionalGeneration.from_pretrained("facebook/musicgen-small", local_files_only=not allow_download)
    model.eval()
    sr = int(model.config.audio_encoder.sampling_rate)
    gen_s = min(seed_s, target_s)
    tokens = max(1, int(math.ceil(gen_s * token_rate)))
    print(f"[musicgen] seed dur={gen_s:.2f}s tokens={tokens}", flush=True)
    inputs = processor(text=[prompt], padding=True, return_tensors="pt")
    audio = model.generate(**inputs, max_new_tokens=tokens)
    seed = audio[0, 0].detach().cpu().numpy().astype("float32")
    peak = float(np.max(np.abs(seed)))
    if peak > 1e-6: seed = seed * (0.89 / peak)
    want = max(1, int(round(target_s * sr)))
    if seed.shape[0] >= want:
        final = seed[:want].copy()
    else:
        final = loop_crossfade(seed, want, int(round(crossfade_s * sr)))
    if final.shape[0] < want: final = np.pad(final, (0, want - final.shape[0]))
    else: final = final[:want]
    final = apply_fade(final, sr)
    peak = float(np.max(np.abs(final)))
    if peak > 1.0: final = final / peak
    if not np.isfinite(final).all() or not np.any(final):
        raise ValueError("Invalid generated samples")
    with tempfile.TemporaryDirectory(dir=os.path.dirname(out_path)) as tmp:
        staged = os.path.join(tmp, "complete.wav")
        sf.write(staged, final, sr, subtype="PCM_16")
        os.link(staged, out_path)
    print(f"[musicgen] wrote {out_path} samples={final.shape[0]} sr={sr}", flush=True)
except Exception:
    print("RuntimeError: MusicGen failed. Verify the approved model cache and environment.", flush=True)
    sys.exit(1)
`;
}
