# Packed Consumer Verification Harness

This self-contained Node.js test module audits **immutable `.tgz` artifacts** directly in memory and verifies trusted synthetic tarballs in isolated temporary directories outside the repository:

1. **Direct immutable `.tgz` inspection (trusted synthetic fixtures only):** `readTarballSnapshot` and `staticAuditPackedTarball` decompress the complete `.tgz` stream into memory without production-grade resource bounds to read `package/package.json` and regular file entries directly (never substituting source files or `npm pack --dry-run`). They are strictly limited to trusted synthetic fixtures; for **untrusted `.tgz` artifacts**, use a maintained, bounded, non-extracting archive reader explicitly configured with compressed/decompressed size limits, member-size and entry-count limits, and rejection of traversal paths, symlinks, and hardlinks.
2. **Fixture `exports` inspection heuristic + authoritative runtime probes:** `collectExportLeaves` walks literal `exports` objects, checks `"types"` before runtime conditions and `"default"` last at every object level, checks wildcard strings against tarball members, and uses a **narrow synthetic-fixture heuristic** for fallback arrays (marking subsequent array elements as shadowed after encountering a preceding string starting with `./`). That heuristic does **not** implement general Node.js package-target validation, active-condition selection, nested target resolution, or full fallback-array semantics; `missingRequired` and `missingFallback` are fixture inspection results rather than authoritative general resolver classifications. Keep the isolated installed-consumer runtime checks (such as `["./missing.cjs", "./present.cjs"]` failing CommonJS `require` with `MODULE_NOT_FOUND` even when `./present.cjs` exists) as authoritative for the specific cases they exercise.
3. **Missing CJS runtime (`MODULE_NOT_FOUND`):** ESM exits `0`, CommonJS `require` exits `1` (`MODULE_NOT_FOUND`).
4. **Missing CJS declaration (`.d.cts`):** ESM and CommonJS runtime probes both exit `0`, while TypeScript `nodenext` CJS exits `2` (`error TS7016`).
5. **Corrected dual-package matrix:** ESM, CommonJS, `null` exclusion (`ERR_PACKAGE_PATH_NOT_EXPORTED` at runtime and `error TS2307` in `tsc`), and TypeScript `nodenext` positive/negative (`error TS2345`) assertions all verified using direct `process.execPath` argument vectors (`shell: false`, `NODE_PATH`/`NODE_OPTIONS` cleared).

## Safety Requirement

The functions `readTarballSnapshot` and `staticAuditPackedTarball` are strictly limited to trusted synthetic fixture archives. They decompress the complete archive into memory and do not enforce production-grade resource limits. Never use them on untrusted tarballs.

For untrusted `.tgz` artifacts, use a maintained, bounded, non-extracting archive reader with explicit compressed/decompressed size limits, member-size and entry-count limits, and rejection of traversal paths, symlinks, and hardlinks. Choosing a maintained archive library does not automatically enforce these limits unless they are explicitly configured and verified. Never install or execute untrusted packages.

Do not run `npm pack`, `npm install`, `import`, `require`, or `tsc` on untrusted source directories or packages; `--ignore-scripts` suppresses npm lifecycle hooks only and is neither a sandbox nor sufficient protection for arbitrary untrusted source packaging or module loading. Restrict all runtime consumer checks to **trusted, authorized** packages or synthetic fixtures.

## Verification Test (`verify_package_exports.test.mjs`)

Save as `verify_package_exports.test.mjs` and run with `node --test verify_package_exports.test.mjs`. Optionally set `NPM_CLI` and `TSC_BIN` to explicit paths; by default `NPM_CLI` resolves adjacent to `process.execPath` and `TSC_BIN` defaults to `apps/web-app/node_modules/typescript/bin/tsc`. Missing CLI paths fail deterministically.

```javascript
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";

function resolveNpmCli() {
  const candidates = [
    process.env.NPM_CLI,
    path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
    path.resolve(path.dirname(process.execPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`Could not locate npm-cli.js; set NPM_CLI. Checked: ${candidates.join(", ")}`);
}

const NPM_CLI = resolveNpmCli();
const TSC_BIN =
  process.env.TSC_BIN ||
  path.resolve(process.cwd(), "apps/web-app/node_modules/typescript/bin/tsc");

function cleanConsumerEnv() {
  const env = { ...process.env };
  delete env.NODE_PATH;
  delete env.NODE_OPTIONS;
  return env;
}

function runNpm(args, cwd) {
  const result = spawnSync(process.execPath, [NPM_CLI, ...args], {
    cwd,
    env: cleanConsumerEnv(),
    encoding: "utf8",
    shell: false,
  });
  if (result.error) throw result.error;
  return result;
}

function writeFiles(rootDir, fileMap) {
  for (const [relPath, content] of Object.entries(fileMap)) {
    const absPath = path.join(rootDir, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, "utf8");
  }
}

function parseOctal(buf, start, len) {
  const raw = buf.subarray(start, start + len).toString("utf8").replace(/\0.*$/, "").trim();
  return raw ? parseInt(raw, 8) : 0;
}

// Minimal tar reader scoped to trusted synthetic fixtures only; use a maintained bounded archive reader for untrusted inputs.
function readTarballSnapshot(tgzPath) {
  const tarBuf = zlib.gunzipSync(fs.readFileSync(tgzPath));
  const files = new Set();
  let manifestText = null;
  let paxPath = null;
  let offset = 0;

  while (offset + 512 <= tarBuf.length) {
    const header = tarBuf.subarray(offset, offset + 512);
    offset += 512;
    if (header.every((b) => b === 0)) break;

    const namePart = header.subarray(0, 100).toString("utf8").replace(/\0.*$/, "");
    const prefixPart = header.subarray(345, 500).toString("utf8").replace(/\0.*$/, "");
    const size = parseOctal(header, 124, 12);
    const typeFlag = String.fromCharCode(header[156] || 48);
    const entryName = (paxPath || (prefixPart ? `${prefixPart}/${namePart}` : namePart)).replace(/^\.\//, "");
    paxPath = null;

    const dataEnd = offset + size;
    const data = tarBuf.subarray(offset, dataEnd);
    offset += Math.ceil(size / 512) * 512;

    if (typeFlag === "x") {
      const paxText = data.toString("utf8");
      const match = /\d+ path=([^\n]+)\n/.exec(paxText);
      if (match) paxPath = match[1];
      continue;
    }
    if (typeFlag === "0" || typeFlag === "\0") {
      const normalized = entryName.replace(/^[^/]+\//, "./");
      files.add(normalized);
      if (normalized === "./package.json") {
        manifestText = data.toString("utf8");
      }
    }
  }

  if (!manifestText) {
    throw new Error(`Tarball ${tgzPath} is missing package/package.json`);
  }
  return { packedFiles: files, pkgJson: JSON.parse(manifestText) };
}

const RUNTIME_CONDITIONS = new Set(["import", "require", "node", "browser", "default"]);

function collectExportLeaves(node, subpath = ".", inFallback = false) {
  const results = [];
  if (node === null) {
    results.push({ subpath, condition: null, target: null, fallback: inFallback });
    return results;
  }
  if (typeof node === "string") {
    results.push({ subpath, condition: "default", target: node, fallback: inFallback });
    return results;
  }
  if (Array.isArray(node)) {
    let shadowedByValidString = false;
    for (const item of node) {
      results.push(...collectExportLeaves(item, subpath, inFallback || shadowedByValidString));
      if (typeof item === "string" && item.startsWith("./")) {
        shadowedByValidString = true;
      }
    }
    return results;
  }
  if (node && typeof node === "object") {
    const keys = Object.keys(node);
    const isSubpathMap = keys.some((k) => k.startsWith("."));
    if (!isSubpathMap) {
      if (keys.includes("default") && keys[keys.length - 1] !== "default") {
        throw new Error(`Condition "default" must be last under ${subpath}; found [${keys.join(", ")}]`);
      }
      let seenRuntime = false;
      for (const k of keys) {
        if (k === "types" && seenRuntime) {
          throw new Error(`Condition "types" must precede runtime conditions under ${subpath}; found [${keys.join(", ")}]`);
        }
        if (RUNTIME_CONDITIONS.has(k)) seenRuntime = true;
      }
    }
    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith(".")) {
        results.push(...collectExportLeaves(value, key, inFallback));
      } else {
        results.push(...collectExportLeaves(value, `${subpath} -> ${key}`, inFallback));
      }
    }
  }
  return results;
}

function wildcardMatches(packedFiles, patternTarget) {
  const starIdx = patternTarget.indexOf("*");
  const prefix = patternTarget.slice(0, starIdx);
  const suffix = patternTarget.slice(starIdx + 1);
  for (const file of packedFiles) {
    if (file.startsWith(prefix) && file.endsWith(suffix) && file.length >= prefix.length + suffix.length) {
      return true;
    }
  }
  return false;
}

function staticAuditPackedTarball(tgzPath) {
  const { packedFiles, pkgJson } = readTarballSnapshot(tgzPath);
  const leaves = collectExportLeaves(pkgJson.exports);
  const missingRequired = [];
  const missingFallback = [];
  for (const leaf of leaves) {
    if (!leaf.target) continue;
    const ok = leaf.target.includes("*")
      ? wildcardMatches(packedFiles, leaf.target)
      : packedFiles.has(leaf.target);
    if (!ok) {
      const msg = `${leaf.subpath} -> ${leaf.target}`;
      if (leaf.fallback) missingFallback.push(msg);
      else missingRequired.push(msg);
    }
  }
  return { packedFiles, pkgJson, leaves, missingRequired, missingFallback };
}

function createSyntheticPackage(pkgDir, { includeCjsFiles = true, includeCjsTypes = true }) {
  const files = {
    "package.json": JSON.stringify(
      {
        name: "demo-dual-pkg",
        version: "1.0.0",
        type: "module",
        files: includeCjsFiles ? ["dist"] : ["dist/esm"],
        exports: {
          ".": {
            import: {
              types: "./dist/esm/index.d.mts",
              default: "./dist/esm/index.mjs",
            },
            require: {
              types: "./dist/cjs/index.d.cts",
              default: "./dist/cjs/index.cjs",
            },
          },
          "./math": {
            import: {
              types: "./dist/esm/math.d.mts",
              default: "./dist/esm/math.mjs",
            },
            require: {
              types: "./dist/cjs/math.d.cts",
              default: "./dist/cjs/math.cjs",
            },
          },
          "./plugins/*": {
            import: "./dist/esm/plugins/*.mjs",
            require: "./dist/cjs/plugins/*.cjs",
          },
          "./plugins/internal/*": null,
        },
      },
      null,
      2
    ),
    "dist/esm/index.mjs": 'export function greet(name) { return `hello, ${name}`; }\n',
    "dist/esm/index.d.mts": "export declare function greet(name: string): string;\n",
    "dist/esm/math.mjs": "export function add(a, b) { return a + b; }\n",
    "dist/esm/math.d.mts": "export declare function add(a: number, b: number): number;\n",
    "dist/esm/plugins/upper.mjs": "export function transform(v) { return String(v).toUpperCase(); }\n",
    "dist/esm/plugins/internal/secret.mjs": 'export const token = "do-not-export";\n',
  };

  if (includeCjsFiles) {
    files["dist/cjs/index.cjs"] = '"use strict"; exports.greet = function(name) { return "hello, " + name; };\n';
    files["dist/cjs/math.cjs"] = '"use strict"; exports.add = function(a, b) { return a + b; };\n';
    files["dist/cjs/plugins/upper.cjs"] = '"use strict"; exports.transform = function(v) { return String(v).toUpperCase(); };\n';
    if (includeCjsTypes) {
      files["dist/cjs/index.d.cts"] = "export declare function greet(name: string): string;\n";
      files["dist/cjs/math.d.cts"] = "export declare function add(a: number, b: number): number;\n";
    }
  }

  writeFiles(pkgDir, files);
  const packRes = runNpm(["pack", "--ignore-scripts", "--json"], pkgDir);
  assert.strictEqual(packRes.status, 0, `npm pack failed: ${packRes.stderr}`);
  const tgzName = packedFilename(packRes.stdout);
  return path.join(pkgDir, tgzName);
}

function packedFilename(stdout) {
  const packed = JSON.parse(stdout);
  const records = Array.isArray(packed) ? packed : Object.values(packed);
  assert.strictEqual(records.length, 1, "expected exactly one packed package");
  assert.strictEqual(typeof records[0]?.filename, "string", "missing packed filename");
  return records[0].filename;
}

function setupOfflineConsumer(consumerDir, tgzPath) {
  writeFiles(consumerDir, {
    "package.json": JSON.stringify({ name: "consumer", private: true, version: "0.0.0" }, null, 2),
  });
  const installRes = runNpm(
    ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", tgzPath],
    consumerDir
  );
  assert.strictEqual(installRes.status, 0, `Offline install failed: ${installRes.stderr}`);
}

test("immutable tarball audit detects missing CJS even after source on disk is fixed", () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "exports-audit-drift-"));
  try {
    const pkgDir = path.join(workDir, "pkg");
    const tgzPath = createSyntheticPackage(pkgDir, { includeCjsFiles: false });

    // Edit source on disk to fix files + CJS without repacking tgzPath
    const fixedManifest = JSON.parse(fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"));
    fixedManifest.files = ["dist"];
    writeFiles(pkgDir, {
      "package.json": JSON.stringify(fixedManifest, null, 2),
      "dist/cjs/index.cjs": '"use strict"; exports.greet = function(n) { return "hello, " + n; };\n',
    });

    const audit = staticAuditPackedTarball(tgzPath);
    assert.ok(
      audit.missingRequired.some((item) => item.includes("./dist/cjs/index.cjs")),
      `Expected old tarball to still flag missing ./dist/cjs/index.cjs, got: ${audit.missingRequired.join("; ")}`
    );
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test("broken tarball passes ESM import but fails CommonJS require with MODULE_NOT_FOUND", () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "exports-audit-broken-"));
  try {
    const pkgDir = path.join(workDir, "pkg");
    const consumerDir = path.join(workDir, "consumer");
    const tgzPath = createSyntheticPackage(pkgDir, { includeCjsFiles: false });
    setupOfflineConsumer(consumerDir, tgzPath);

    writeFiles(consumerDir, {
      "check.mjs": [
        'import assert from "node:assert/strict";',
        'import { greet } from "demo-dual-pkg";',
        'import { add } from "demo-dual-pkg/math";',
        'assert.strictEqual(greet("world"), "hello, world");',
        'assert.strictEqual(add(2, 3), 5);',
      ].join("\n"),
      "check.cjs": 'const { greet } = require("demo-dual-pkg"); console.log(greet("world"));\n',
    });

    const esmRun = spawnSync(process.execPath, ["check.mjs"], { cwd: consumerDir, env: cleanConsumerEnv(), encoding: "utf8" });
    assert.strictEqual(esmRun.status, 0, `ESM consumer failed unexpectedly: ${esmRun.stderr}`);

    const cjsRun = spawnSync(process.execPath, ["check.cjs"], { cwd: consumerDir, env: cleanConsumerEnv(), encoding: "utf8" });
    assert.strictEqual(cjsRun.status, 1, "Expected CJS require to fail with exit code 1");
    assert.match(cjsRun.stderr, /MODULE_NOT_FOUND/, `Expected MODULE_NOT_FOUND in stderr: ${cjsRun.stderr}`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test("missing CJS declaration keeps runtime ESM and CJS exit 0 while TypeScript nodenext CJS exits 2 with TS7016", () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "exports-audit-missing-dts-"));
  try {
    const pkgDir = path.join(workDir, "pkg");
    const consumerDir = path.join(workDir, "consumer");
    const tgzPath = createSyntheticPackage(pkgDir, { includeCjsFiles: true, includeCjsTypes: false });
    setupOfflineConsumer(consumerDir, tgzPath);

    writeFiles(consumerDir, {
      "check.mjs": 'import assert from "node:assert/strict"; import { greet } from "demo-dual-pkg"; assert.strictEqual(greet("world"), "hello, world");\n',
      "check.cjs": 'const assert = require("node:assert/strict"); const { greet } = require("demo-dual-pkg"); assert.strictEqual(greet("world"), "hello, world");\n',
      "tsconfig.cjs.json": JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: "nodenext", moduleResolution: "nodenext", target: "es2022", skipLibCheck: true },
        include: ["consumer.cts"],
      }),
      "consumer.cts": 'import pkg = require("demo-dual-pkg");\nconsole.log(pkg.greet("cjs"));\n',
    });

    assert.strictEqual(spawnSync(process.execPath, ["check.mjs"], { cwd: consumerDir, env: cleanConsumerEnv(), encoding: "utf8" }).status, 0);
    assert.strictEqual(spawnSync(process.execPath, ["check.cjs"], { cwd: consumerDir, env: cleanConsumerEnv(), encoding: "utf8" }).status, 0);

    assert.ok(fs.existsSync(TSC_BIN), `TypeScript binary not found at ${TSC_BIN}`);
    const cjsTsc = spawnSync(process.execPath, [TSC_BIN, "-p", "tsconfig.cjs.json", "--pretty", "false"], {
      cwd: consumerDir,
      env: cleanConsumerEnv(),
      encoding: "utf8",
    });
    assert.strictEqual(cjsTsc.status, 2, `Expected exit 2, got ${cjsTsc.status}:\n${cjsTsc.stdout}`);
    assert.match(cjsTsc.stdout, /^consumer\.cts\(1,22\): error TS7016:/m, `Expected TS7016 at line 1 col 22:\n${cjsTsc.stdout}`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test("corrected tarball passes ESM, CommonJS, null-exclusion, and TypeScript consumers with exact diagnostics", () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "exports-audit-fixed-"));
  try {
    const pkgDir = path.join(workDir, "pkg");
    const consumerDir = path.join(workDir, "consumer");
    const tgzPath = createSyntheticPackage(pkgDir, { includeCjsFiles: true, includeCjsTypes: true });

    const audit = staticAuditPackedTarball(tgzPath);
    assert.deepStrictEqual(audit.missingRequired, [], `Unexpected missing targets: ${audit.missingRequired.join(", ")}`);
    setupOfflineConsumer(consumerDir, tgzPath);

    writeFiles(consumerDir, {
      "check.mjs": [
        'import assert from "node:assert/strict";',
        'import { greet } from "demo-dual-pkg";',
        'import { add } from "demo-dual-pkg/math";',
        'import { transform } from "demo-dual-pkg/plugins/upper";',
        'assert.strictEqual(greet("world"), "hello, world");',
        'assert.strictEqual(add(7, 8), 15);',
        'assert.strictEqual(transform("ok"), "OK");',
        'await assert.rejects(() => import("demo-dual-pkg/plugins/internal/secret"), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });',
      ].join("\n"),
      "check.cjs": [
        'const assert = require("node:assert/strict");',
        'const { greet } = require("demo-dual-pkg");',
        'const { add } = require("demo-dual-pkg/math");',
        'const { transform } = require("demo-dual-pkg/plugins/upper");',
        'assert.strictEqual(greet("world"), "hello, world");',
        'assert.strictEqual(add(7, 8), 15);',
        'assert.strictEqual(transform("ok"), "OK");',
        'assert.throws(() => require("demo-dual-pkg/plugins/internal/secret"), { code: "ERR_PACKAGE_PATH_NOT_EXPORTED" });',
      ].join("\n"),
      "tsconfig.json": JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: "nodenext", moduleResolution: "nodenext", target: "es2022", skipLibCheck: true },
        include: ["consumer.mts", "consumer.cts"],
      }),
      "consumer.mts": [
        'import { greet } from "demo-dual-pkg";',
        'import { add } from "demo-dual-pkg/math";',
        "const msg: string = greet('esm');",
        "const sum: number = add(1, 2);",
        "if (!msg || sum !== 3) throw new Error('unreachable');",
      ].join("\n"),
      "consumer.cts": [
        'import pkg = require("demo-dual-pkg");',
        'import math = require("demo-dual-pkg/math");',
        "const msg: string = pkg.greet('cjs');",
        "const sum: number = math.add(3, 4);",
        "if (!msg || sum !== 7) throw new Error('unreachable');",
      ].join("\n"),
      "tsconfig.bad-type.json": JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: "nodenext", moduleResolution: "nodenext", target: "es2022", skipLibCheck: true },
        include: ["bad-type.mts"],
      }),
      "bad-type.mts": 'import { add } from "demo-dual-pkg/math";\nadd("not-a-number", 2);\n',
      "tsconfig.bad-subpath.json": JSON.stringify({
        compilerOptions: { strict: true, noEmit: true, module: "nodenext", moduleResolution: "nodenext", target: "es2022", skipLibCheck: true },
        include: ["bad-subpath.mts"],
      }),
      "bad-subpath.mts": 'import { token } from "demo-dual-pkg/plugins/internal/secret";\nconsole.log(token);\n',
    });

    assert.strictEqual(spawnSync(process.execPath, ["check.mjs"], { cwd: consumerDir, env: cleanConsumerEnv(), encoding: "utf8" }).status, 0);
    assert.strictEqual(spawnSync(process.execPath, ["check.cjs"], { cwd: consumerDir, env: cleanConsumerEnv(), encoding: "utf8" }).status, 0);

    assert.ok(fs.existsSync(TSC_BIN), `TypeScript binary not found at ${TSC_BIN}`);
    const okTsc = spawnSync(process.execPath, [TSC_BIN, "-p", "tsconfig.json", "--pretty", "false"], {
      cwd: consumerDir,
      env: cleanConsumerEnv(),
      encoding: "utf8",
    });
    assert.strictEqual(okTsc.status, 0, `TypeScript nodenext check failed:\n${okTsc.stdout}\n${okTsc.stderr}`);

    const badTypeTsc = spawnSync(process.execPath, [TSC_BIN, "-p", "tsconfig.bad-type.json", "--pretty", "false"], {
      cwd: consumerDir,
      env: cleanConsumerEnv(),
      encoding: "utf8",
    });
    assert.strictEqual(badTypeTsc.status, 2);
    assert.match(badTypeTsc.stdout, /^bad-type\.mts\(2,5\): error TS2345:/m, `Unexpected bad-type output:\n${badTypeTsc.stdout}`);

    const badSubpathTsc = spawnSync(process.execPath, [TSC_BIN, "-p", "tsconfig.bad-subpath.json", "--pretty", "false"], {
      cwd: consumerDir,
      env: cleanConsumerEnv(),
      encoding: "utf8",
    });
    assert.strictEqual(badSubpathTsc.status, 2);
    assert.match(badSubpathTsc.stdout, /^bad-subpath\.mts\(1,23\): error TS2307:/m, `Unexpected bad-subpath output:\n${badSubpathTsc.stdout}`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test("recursive exports inspector checks deeply nested ordering, fallback arrays, and empty wildcards", () => {
  assert.throws(
    () => collectExportLeaves({ ".": { default: "./dist/index.cjs", import: "./dist/index.mjs" } }),
    /Condition "default" must be last/
  );
  assert.throws(
    () =>
      collectExportLeaves({
        ".": { node: { import: "./dist/esm/index.mjs", types: "./dist/esm/index.d.mts" } },
      }),
    /Condition "types" must precede runtime conditions/
  );

  const leaves = collectExportLeaves({
    ".": {
      import: ["./dist/esm/index.mjs", "./dist/esm/fallback.mjs"],
      require: { node: { types: "./dist/cjs/index.d.cts", default: "./dist/cjs/index.cjs" } },
    },
    "./ghost/*": "./dist/ghost/*.mjs",
  });
  const required = leaves.filter((l) => !l.fallback);
  const shadowed = leaves.filter((l) => l.fallback);
  assert.ok(required.some((l) => l.target === "./dist/esm/index.mjs"));
  assert.ok(required.some((l) => l.target === "./dist/cjs/index.d.cts"));
  assert.ok(shadowed.some((l) => l.target === "./dist/esm/fallback.mjs"));
  assert.strictEqual(wildcardMatches(new Set(["./dist/esm/plugins/upper.mjs"]), "./dist/ghost/*.mjs"), false);
});

test("fallback array selects first valid target and fails CJS require even when later target exists", () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "exports-audit-array-"));
  try {
    const pkgDir = path.join(workDir, "pkg");
    const consumerDir = path.join(workDir, "consumer");
    writeFiles(pkgDir, {
      "package.json": JSON.stringify({
        name: "array-fallback-pkg",
        version: "1.0.0",
        files: ["present.cjs"],
        exports: { ".": ["./missing.cjs", "./present.cjs"] },
      }),
      "present.cjs": '"use strict"; exports.ok = true;\n',
    });
    const packRes = runNpm(["pack", "--ignore-scripts", "--json"], pkgDir);
    assert.strictEqual(packRes.status, 0, packRes.stderr);
    const tgzPath = path.join(pkgDir, packedFilename(packRes.stdout));

    const audit = staticAuditPackedTarball(tgzPath);
    assert.deepStrictEqual(audit.missingRequired, [". -> ./missing.cjs"]);
    assert.deepStrictEqual(audit.missingFallback, []);

    setupOfflineConsumer(consumerDir, tgzPath);
    writeFiles(consumerDir, {
      "check.cjs": 'console.log(require("array-fallback-pkg").ok);\n',
    });
    const cjsRun = spawnSync(process.execPath, ["check.cjs"], {
      cwd: consumerDir,
      env: cleanConsumerEnv(),
      encoding: "utf8",
    });
    assert.strictEqual(cjsRun.status, 1, "Expected Node require to fail instead of falling back past missing.cjs");
    assert.match(cjsRun.stderr, /MODULE_NOT_FOUND/, cjsRun.stderr);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});
```
