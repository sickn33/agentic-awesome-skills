#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { helperEnv, hyperframesNpxArgs, resolveNpxInvocation } from "./lib/npx-sync.mjs";

// A neighboring project is untrusted. Do not select its source tree as a CLI.
const invocation = resolveNpxInvocation(
  hyperframesNpxArgs(["media-use", "resolve", ...process.argv.slice(2)]),
  { stdio: "inherit", env: helperEnv(process.env, process.env.MEDIA_USE_ALLOW_MODEL_DOWNLOAD === "1") },
);
const result = spawnSync(invocation.cmd, invocation.args, invocation.opts);
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
