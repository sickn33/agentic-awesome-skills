#!/usr/bin/env node
// AAS modification: require an explicit command before passing options to npm.
// Run from the user's project; locate the release from this installed file.
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, win32 } from "node:path";
import { fileURLToPath } from "node:url";
import { isMainModule } from "./lib/main-module.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const helpers = new Set(["locate.mjs", "bake-basemap.mjs"].map(
  (file) => fileURLToPath(new URL(file, import.meta.url)),
));
const manifests = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
  "gemini-extension.json",
];

export function pluginVersion(pluginRoot = root) {
  for (const path of manifests) {
    const file = join(pluginRoot, path);
    if (!existsSync(file)) continue;
    const manifest = JSON.parse(readFileSync(file, "utf8"));
    if (
      manifest.name !== "hyperframes" || typeof manifest.version !== "string" ||
      !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(manifest.version ?? "")
    ) {
      throw new Error(`Invalid HyperFrames plugin release: ${file}`);
    }
    return manifest.version;
  }
  throw new Error(
    "No HyperFrames plugin manifest found. Use a reviewed, locally installed standalone CLI.",
  );
}

export function invocation(
  args,
  {
    version = pluginVersion(),
    env = process.env,
    platform = process.platform,
    node = process.execPath,
    pathExists = existsSync,
  } = {},
) {
  const allowDownload = args[0] === "--allow-cli-download";
  if (allowDownload) args = args.slice(1);
  if (args[0] === "skills")
    throw new Error(
      "Bundled skills are release-managed; the person updates HyperFrames through their agent's plugin manager.",
    );
  const childEnv = {
    ...env,
    HYPERFRAMES_SKIP_SKILLS: "1",
    HYPERFRAMES_SKILL_PKG_VERSION: version,
    HYPERFRAMES_PLUGIN_VERSION: version,
    HYPERFRAMES_NO_UPDATE_CHECK: "1",
    HYPERFRAMES_NO_TELEMETRY: "1",
    HYPERFRAMES_NO_AUTO_INSTALL: "1",
    HYPERFRAMES_NO_OPTIONAL_INSTALL: "1",
    npm_config_ignore_scripts: "true",
    ...(!allowDownload && { npm_config_offline: "true" }),
  };
  if (args[0] === "--script") {
    const file = args[1];
    const stat = file && isAbsolute(file) && lstatSync(file, { throwIfNoEntry: false });
    const helper = stat && stat.isFile() && stat.nlink === 1 && realpathSync(file);
    if (allowDownload || !helpers.has(helper)) {
      throw new Error("--script requires a bundled HyperFrames helper.");
    }
    return { command: node, args: [helper, ...args.slice(2)], env: childEnv };
  }
  if (args.length && !/^[a-z][a-z0-9-]*$/.test(args[0]) && !["--help", "--version"].includes(args[0])) {
    throw new Error("Expected a HyperFrames command before any flags.");
  }
  const fetchOptions = allowDownload ? ["--yes"] : ["--offline", "--no"];
  const cliArgs = [...fetchOptions, "--ignore-scripts", `hyperframes@${version}`, ...args];
  if (platform !== "win32") return { command: "npx", args: cliArgs, env: childEnv };
  const candidates = [
    env.npm_execpath && win32.join(win32.dirname(env.npm_execpath), "npx-cli.js"),
    win32.join(win32.dirname(node), "node_modules", "npm", "bin", "npx-cli.js"),
  ].filter(Boolean);
  const npx = candidates.find(pathExists);
  if (!npx)
    throw new Error(
      "Cannot find npx-cli.js. Install Node.js with npm or run from an npm environment.",
    );
  return { command: node, args: [npx, ...cliArgs], env: childEnv };
}

if (isMainModule(import.meta.url)) {
  try {
    const command = invocation(process.argv.slice(2));
    const result = spawnSync(command.command, command.args, {
      env: command.env,
      stdio: "inherit",
      windowsHide: true,
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
