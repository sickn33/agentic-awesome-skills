#!/usr/bin/env node
"use strict";

// Keep the historical entry point on the same release snapshot as npm run readme.
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const result = spawnSync(process.execPath, [
  path.join(__dirname, "run-python.js"),
  path.join(__dirname, "update_readme.py"),
  ...process.argv.slice(2),
], { stdio: "inherit" });

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
