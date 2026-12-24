#!/usr/bin/env node
"use strict";

const { main } = require("../lib/aas-v1/cli/main");

if (require.main === module) main().then((code) => {
  process.exitCode = code;
  if (code || process.argv[2] === "update" && process.argv[3] !== "--notifications") return;
  try {
    const notices = require("../lib/aas-v1/updates/notices");
    if (!notices.isEnabled()) return;
    const notice = notices.consumeNotice(require("../../package.json").version);
    if (notice) process.stderr.write(`AAS ${notice.version} (${notice.level}) available. Run aas update --check.\n`);
    const worker = require("node:child_process").spawn(process.execPath, [require.resolve("../lib/aas-v1/updates/notices")],
      { detached: true, stdio: "ignore", windowsHide: true });
    worker.on("error", () => {}).unref();
  } catch { /* Optional notifications cannot change command results. */ }
});

module.exports = { main };
