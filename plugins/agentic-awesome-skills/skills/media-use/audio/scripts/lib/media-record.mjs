// AAS modification (2026-11-01): reject media output paths that escape the project.
import { existsSync } from "node:fs";
import { extname, join, isAbsolute, win32 } from "node:path";
import { localPath } from "../../../scripts/lib/local-path.mjs";
import { recordInPlace } from "../../../scripts/lib/manifest.mjs";
import { regenerateIndex } from "../../../scripts/lib/index-gen.mjs";

// Reuse only independently verified bytes. Never overwrite an existing take.
export function agentWritePath(
  hyperframesDir,
  rel,
  { anomalies, taken = new Set(), reusable = () => false },
) {
  if (typeof rel !== "string" || !rel || rel.includes("\\") || rel.includes("\0") ||
      isAbsolute(rel) || win32.isAbsolute(rel) || rel.split("/").includes("..")) {
    throw new Error("media output must be a relative path within the project");
  }
  const free = (path) => {
    const file = localPath(hyperframesDir, path, { max: 256 * 1024 * 1024 });
    return !taken.has(path.toLowerCase()) && (!existsSync(file) || reusable(path));
  };
  if (free(rel)) return rel;
  const ext = extname(rel);
  const stem = rel.slice(0, rel.length - ext.length);
  let n = 2;
  while (!free(`${stem}-${n}${ext}`)) {
    if (++n > 10000) throw new Error("Too many existing takes");
  }
  const path = `${stem}-${n}${ext}`;
  const why = taken.has(rel.toLowerCase())
    ? "another file of this run goes there"
    : "an existing file occupies the path";
  const note = `${rel}: kept, because ${why}; writing ${path} instead (audio_meta.json has the path used)`;
  if (!anomalies.includes(note)) anomalies.push(note);
  return path;
}

/** Each spoken line's file, picked before lines synthesize concurrently so two never land on one free name. */
export function voicePaths(hyperframesDir, lines, anomalies) {
  const taken = new Set();
  const paths = new Map();
  const ids = new Set();
  for (const line of lines.filter((l) => String(l.text ?? "").trim())) {
    const key = String(line.id).toLowerCase();
    if (!/^[a-z0-9_-]{1,80}$/.test(key) || ids.has(key))
      throw new Error("Expected unique IDs for a relative path within the project");
    ids.add(key);
    const rel = agentWritePath(hyperframesDir, `assets/voice/${line.id}.wav`, { anomalies, taken });
    taken.add(rel.toLowerCase());
    paths.set(String(line.id), rel);
  }
  return paths;
}

// A cue's source as the manifest records it, and who provided it. A source missing here records as the person's
// file, so every rerun would write a numbered copy beside it.
const SFX_SOURCES = {
  openverse: { source: "search", provider: "openverse.audio" },
  local: { source: "bundled", provider: "bundled.sfx" },
};

// The files one engine run wrote, each with how it was made, for the project's media manifest.
export function writtenAssets({ only, lines, voices, ttsProvider, bgm, bgmFields, sfx }) {
  const textById = new Map(lines.map((line) => [String(line.id), String(line.text ?? "").trim()]));
  const assets = [];
  if (only.has("tts")) {
    for (const voice of voices) {
      assets.push({
        path: voice.path,
        type: "voice",
        source: "generated",
        intent: textById.get(voice.id),
        duration: voice.duration_s,
        provider: ttsProvider,
      });
    }
  }
  if (only.has("bgm") && bgm && !bgmFields.bgm_pending) {
    assets.push({
      path: bgm.path,
      type: "bgm",
      source: bgmFields.bgm_mode === "retrieve" ? "search" : "generated",
      intent: bgm.query,
      duration: bgm.duration_s,
      provider: bgmFields.bgm_provider,
    });
  }
  if (only.has("sfx")) {
    for (const cue of new Map(sfx.map((entry) => [entry.file, entry])).values()) {
      const { source, provider } = SFX_SOURCES[cue.source];
      assets.push({
        path: cue.file,
        type: "sfx",
        source,
        intent: cue.name,
        duration: cue.duration_s,
        provider,
      });
    }
  }
  return assets;
}

/** Records each asset where it lies; returns one anomaly per file left unrecorded. */
export function recordInManifest(hyperframesDir, assets) {
  const anomalies = [];
  for (const { path, type, source, intent, duration, provider } of assets) {
    try {
      recordInPlace(hyperframesDir, {
        type,
        path,
        source,
        description: intent,
        duration,
        provenance: { provider: provider || "local", ...(intent && { prompt: intent }) },
      });
    } catch (error) {
      anomalies.push(`${path}: not recorded in the media manifest (${error.message})`);
    }
  }
  try {
    if (anomalies.length < assets.length) regenerateIndex(hyperframesDir);
  } catch (error) {
    anomalies.push(`.media/index.md: not refreshed (${error.message})`);
  }
  return anomalies;
}
