"use strict";

const LEGACY_NPM_PACKAGE = "agentic-awesome-skills";
const NPM_PACKAGE = "aas_core";
const NPM_PACKAGE_FIRST_MAJOR = 22;

function npmPackageForVersion(version) {
  const major = Number(version.split(".", 1)[0]);
  return major >= NPM_PACKAGE_FIRST_MAJOR ? NPM_PACKAGE : LEGACY_NPM_PACKAGE;
}

function isAasNpmPackage(name) {
  return name === NPM_PACKAGE || name === LEGACY_NPM_PACKAGE;
}

module.exports = { LEGACY_NPM_PACKAGE, NPM_PACKAGE, npmPackageForVersion, isAasNpmPackage };
