"use strict";
const os = require("node:os");

// Limit contention with concurrent validation. Older Git ignores unknown config keys.
function isolatedCheckoutArgs(head, { quiet = false } = {}, available = os.availableParallelism?.() ?? os.cpus().length) {
  const workers = Math.max(1, Math.min(available, 4));
  return ["-c", `checkout.workers=${workers}`, "checkout", ...(quiet ? ["--quiet"] : []), "--detach", head];
}

module.exports = { isolatedCheckoutArgs };
