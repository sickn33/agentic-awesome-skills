#!/usr/bin/env node
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { privateFile } from "./lib/local-path.mjs";
import { refuseUnderLimit } from "./lib/credit-limit.mjs";
import { spawnSync } from "node:child_process";
import { helperEnv, hyperframesNpxArgs, resolveNpxInvocation } from "./lib/npx-sync.mjs";

// A neighboring project is untrusted. Do not select its source tree as a CLI.
const args = process.argv.slice(2);
// Only expose reviewed flags. Direct URL ingestion precedes the external
// CLI's provider filter, so --local-only alone cannot stop a URL fetch.
const options = Object.create(null);
for (const name of ["type", "intent", "project", "entity", "provider", "variant", "days", "from",
  "source", "reuse", "params", "for", "avatar-id", "voice-id"]) options[name] = { type: "string" };
for (const name of ["help", "candidates", "adopt", "doctor", "stats", "dry-run", "local-only",
  "analyze", "json"]) options[name] = { type: "boolean" };
for (const [name, short] of Object.entries({ type: "t", intent: "i", project: "p", entity: "e", help: "h" }))
  options[name].short = short;
const { values, tokens } = parseArgs({ args, options, tokens: true });
if (tokens.length !== Object.keys(values).length) throw new Error("Ambiguous resolver options");
if (resolve(values.project ?? ".") !== process.cwd()) throw new Error("Run in the approved project");
if (values.type === "recipe") throw new Error("Use the bundled recipe.mjs with a new destination");
for (const key of ["from", "for"]) {
  if (values[key] !== undefined) privateFile(values[key], { max: 2 * 1024 ** 3 });
}
if (values.provider !== undefined && !/^[a-z0-9][a-z0-9._-]{0,80}$/i.test(values.provider))
  throw new Error("Choose one named provider");
if (values.provider && !values["local-only"]) refuseUnderLimit(process.cwd(), "a provider lookup");
if (!values.provider && !values["local-only"]) args.push("--local-only");
const invocation = resolveNpxInvocation(
  hyperframesNpxArgs(["media-use", "resolve", ...args]),
  { stdio: "inherit", timeout: 1_800_000, env: helperEnv(process.env, process.env.MEDIA_USE_ALLOW_MODEL_DOWNLOAD === "1") },
);
const result = spawnSync(invocation.cmd, invocation.args, invocation.opts);
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
