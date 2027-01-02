#!/usr/bin/env node
// HeyGen voice clones: `clone <audio> --name <n> --consent`, `delete <voice_id> --confirm <voice_id>`, `list --prefix <p>` (references/tts.md).
// The clone id works as `heygen-tts.mjs --voice <id>`. A refusal prints a sanitized message and exits 1.
// Auth: same resolver as heygen-tts.mjs (lib/heygen.mjs).

import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { parseArgs } from "node:util";
import { heygenAuthHeaders, heygenJSON, heygenMessage } from "./lib/heygen.mjs";
import { isMainModule } from "./lib/main-module.mjs";

import { localPath } from "../../scripts/lib/local-path.mjs";
import { refuseUnderLimit } from "../../scripts/lib/credit-limit.mjs";
const localError = (message) => Object.assign(new Error(message), { local: true });
function voiceKey(id) {
  if (typeof id !== "string" || !/^[\w-]{1,160}$/.test(id)) throw localError("Invalid voice ID");
  return encodeURIComponent(id);
}
const MEDIA_TYPES = { ".mp3": "audio/mpeg", ".wav": "audio/wav" };
const POLL_MS = 2_000;
const DEADLINE_MS = 120_000;

async function clone(file, name, headers, { sleep, now }) {
  const mediaType = MEDIA_TYPES[extname(file).toLowerCase()];
  if (!mediaType) throw localError("Use .mp3 or .wav");
  const data = readFileSync(file).toString("base64");
  if (!data) throw localError("Empty clip");
  const created = await heygenJSON("/voices/clone", {
    method: "POST",
    headers,
    body: { voice_name: name, audio: { type: "base64", media_type: mediaType, data } },
  });
  const id = created.data.voice_clone_id;
  const deadline = now() + DEADLINE_MS;
  for (;;) {
    const { data: voice } = await heygenJSON(`/voices/${voiceKey(id)}`, { headers });
    if (voice.status === "complete") return { voice_id: voice.voice_id ?? id };
    if (voice.status === "failed") throw localError("Voice clone failed");
    if (now() >= deadline) throw localError(`voice clone ${id} not ready after 120 s`);
    await sleep(POLL_MS);
  }
}

async function list(prefix, headers) {
  const mine = [];
  const seen = new Set();
  let token;
  do {
    if (token && seen.has(token)) throw localError("Repeated page token");
    if (seen.size >= 20) throw localError("Voice page limit exceeded");
    if (token) seen.add(token);
    const query = new URLSearchParams({ type: "private", limit: "100" });
    if (token) query.set("token", token);
    const page = await heygenJSON(`/voices?${query}`, { headers });
    mine.push(...page.data.filter((v) => (v.name ?? "").startsWith(prefix)));
    if (mine.length > 50 || (page.has_more && !page.next_token))
      throw localError("Incomplete or oversized listing. Narrow the prefix.");
    token = page.has_more ? page.next_token : null;
  } while (token);
  // ponytail: the list response has no created_at, so one GET per match; bounded by the clone limit.
  return Promise.all(
    mine.map(async ({ voice_id, name }) => {
      const { data } = await heygenJSON(`/voices/${voiceKey(voice_id)}`, { headers });
      return { voice_id, name, created_at: data.created_at ?? null };
    }),
  );
}

export async function main(
  argv,
  {
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    now = Date.now,
    root = process.cwd(),
    out = (s) => process.stdout.write(`${s}\n`),
    err = (s) => process.stderr.write(`${s}\n`),
  } = {},
) {
  try {
    const { positionals, values, tokens } = parseArgs({
      tokens: true,
      args: argv,
      allowPositionals: true,
      options: { name: { type: "string" }, prefix: { type: "string" }, consent: { type: "boolean" }, confirm: { type: "string" } },
    });
    const [command, arg] = positionals;
    const flags = tokens.filter((t) => t.kind === "option").map((t) => t.name);
    if (new Set(flags).size !== flags.length || positionals.length !== (command === "list" ? 1 : 2))
      throw localError("Invalid extra arguments");
    if (command === "clone") {
      if (!values.consent || !values.name?.trim() || flags.length !== 2)
        throw localError("Adult speaker permission and approved upload required. Use clone <audio-file> --name <name> --consent.");
      refuseUnderLimit(root, "a voice clone");
      out(JSON.stringify(await clone(localPath(root, arg), values.name, heygenAuthHeaders(), { sleep, now })));
    } else if (command === "delete") {
      if (arg !== values.confirm || flags.length !== 1) throw localError("Use delete <voice_id> --confirm <voice_id>");
      await heygenJSON(`/voices/${voiceKey(arg)}`, {
        method: "DELETE",
        headers: heygenAuthHeaders(),
      });
    } else if (command === "list") {
      if (!values.prefix || flags.length !== 1) throw localError("Use list --prefix <prefix>");
      out(JSON.stringify(await list(values.prefix, heygenAuthHeaders())));
    } else {
      throw new Error("usage: heygen-voice.mjs clone|delete|list (see the header of this file)");
    }
    return 0;
  } catch (e) {
    err(heygenMessage(e));
    return 1;
  }
}

if (isMainModule(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
