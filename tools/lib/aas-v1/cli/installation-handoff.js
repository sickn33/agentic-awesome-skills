"use strict";

const path = require("node:path");
const sanitizeFilename = require("sanitize-filename");
const { npmPackageForVersion } = require("../npm-package");
const packageMetadata = require("../../../../package.json");

// Text generation only: the caller owns selection and authorizes installation.
function installationHandoff(manifest, destination, shell = "posix") {
  function invalid(code) {
    const error = new Error(code);
    error.code = code;
    error.category = "invalidInput";
    throw error;
  }
  if (!["posix", "powershell"].includes(shell)) invalid("AAS_CLI_SHELL_INVALID");
  if (typeof destination !== "string" || !destination.trim() || destination.length > 1000
    || /^[~-]/.test(destination) || /[\x00-\x1f\x7f]/.test(destination)) {
    invalid("AAS_CLI_INSTALL_DESTINATION_INVALID");
  }
  if (shell === "powershell" && /["&|<>^%!`$()]/.test(destination)) {
    invalid("AAS_CLI_INSTALL_DESTINATION_INVALID");
  }
  const pathApi = shell === "powershell" ? path.win32 : path;
  const resolved = pathApi.resolve(destination);
  const segments = resolved.slice(pathApi.parse(resolved).root.length).split(pathApi.sep).filter(Boolean);
  if (segments.some((segment) => !sanitizeFilename(segment) || sanitizeFilename(segment) !== segment)) {
    invalid("AAS_CLI_INSTALL_DESTINATION_INVALID");
  }
  const ids = manifest.skills.map((skill) => skill.id);
  if (!ids.length) invalid("AAS_CLI_SELECTION_EMPTY");
  // Keep the command's shell grammar independent of future manifest changes.
  if (ids.some((id) => !/^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/.test(id)
    || id.split("/").some((part) => part === "." || part === ".."))) invalid("AAS_CLI_INSTALL_ID_INVALID");
  const quote = (value) => shell === "powershell"
    ? `'${value.split("'").join("''")}'` : `'${value.split("'").join("'\\''")}'`;
  const version = manifest.catalog.version;
  const packageName = npmPackageForVersion(version);
  if (manifest.catalog.package !== packageName) invalid("AAS_CLI_INSTALL_PACKAGE_INVALID");
  const executable = "node";
  const installer = path.resolve(__dirname, "../../../bin/install.js");
  const release = ["--tag", `v${version}`];
  if (version === packageMetadata.version && /^[0-9a-f]{40}$/.test(packageMetadata.gitHead || "")) {
    release.push("--commit", packageMetadata.gitHead);
  }
  const args = [installer, ...release, "--path", destination, "--skills", ids.join(","), "--dry-run"];
  return {
    executable, args,
    command: `${executable} ${quote(installer)} ${release.join(" ")} --path ${quote(destination)} --skills ${quote(ids.join(","))} --dry-run`,
  };
}

module.exports = { installationHandoff };
