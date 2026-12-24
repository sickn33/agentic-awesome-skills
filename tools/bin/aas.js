#!/usr/bin/env node
"use strict";

const { main } = require("../lib/aas-v1/cli/main");

if (require.main === module) main().then((code) => {
  process.exitCode = code;
  if (code || process.argv[2] === "update" && process.argv[3] !== "--notifications") return;
  require("../lib/aas-v1/cli/notice-launcher").launchNotices({ display: true });
});

module.exports = { main };
