"use strict";

const { spawn } = require("node:child_process");
const notices = require("../updates/notices");
const version = require("../../../../package.json").version;

// Run once at process startup or CLI exit, never from an MCP request.
// No inherited protocol streams. The worker rechecks consent and the
// per-home budget under its lock, then exits after a single bounded GET.
function launchNotices({ display = false } = {}) {
  try {
    if (process.env.AAS_UPDATE_PROBE === "1" || !notices.isEnabled()) return;
    if (display) {
      const notice = notices.consumeNotice(version);
      if (notice) process.stderr.write(`AAS ${notice.version} (${notice.level}) available. Run aas update --check.\n`);
    }
    if (!notices.refreshDue()) return;
    const worker = spawn(process.execPath, [require.resolve("../updates/notices")],
      { detached: true, stdio: "ignore", windowsHide: true, cwd: __dirname });
    worker.on("error", () => {}).unref();
  } catch { /* Optional notifications cannot affect the foreground command. */ }
}

module.exports = { launchNotices };
