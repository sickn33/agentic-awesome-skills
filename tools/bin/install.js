#!/usr/bin/env node

const { createHash } = require("node:crypto");
const { spawnSync } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");
const sanitizeFilename = require("sanitize-filename");
const { terminalText } = require("../lib/terminal-text");
const { assertSafeInstallAncestors, getRealPath, isPathInside, resolveSafeRealPath } = require("../lib/symlink-safety");
const { listSkillIdsRecursive, readSkill } = require("../lib/skill-utils");
const { normalizeCategory } = require("../lib/aas-v1/normalize");
const { readSkillFileBytes } = require("../lib/aas-v1/skill-files");
const { npmPackageForVersion } = require("../lib/aas-v1/npm-package");
const packageMetadata = require("../../package.json");

const REPO = "https://github.com/sickn33/agentic-awesome-skills.git";
const NPM_REGISTRY = "https://registry.npmjs.org";
const HOME = process.env.HOME || process.env.USERPROFILE || "";
const INSTALL_MANIFEST_FILE = ".antigravity-install-manifest.json";
const MAX_INSTALL_MANIFEST_BYTES = 1024 * 1024;
const DEFAULT_RELEASE_REF = packageMetadata.version ? `v${packageMetadata.version}` : null;
const FULL_GIT_SHA_PATTERN = /^[0-9a-f]{40}$/;
const EXACT_VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

function resolveDir(p) {
  if (!p) return null;
  const homePrefix = process.platform === "win32" ? /^~(?=$|[\\/])/ : /^~(?=$|\/)/;
  const s = p.replace(homePrefix, () => HOME);
  // Resolve the path exactly once. For relative input the resolved path
  // already contains the working directory, so joining the extracted
  // segments against cwd again would duplicate it.
  const resolved = path.resolve(s);
  const root = path.parse(resolved).root;
  const sanitizedSegments = resolved
    .slice(root.length)
    .split(path.sep)
    .filter(Boolean)
    .map((segment) => {
      const sanitized = sanitizeFilename(segment);
      if (sanitized !== segment || !sanitized) {
        throw new Error(`Unsafe path segment: ${segment}`);
      }
      return sanitized;
    });
  return path.resolve(root, ...sanitizedSegments);
}

function parseArgs(argv = process.argv.slice(2)) {
  const a = argv;
  let pathArg = null;
  let versionArg = null;
  let tagArg = null;
  let commitArg = null;
  let riskArg = null;
  let categoryArg = null;
  let tagsArg = null;
  let skillsArg = null;
  let versionInfo = false;
  let dryRun = false;
  let migrateClone = false;
  let installAll = false;
  let auditOnly = false;
  let cursor = false,
    claude = false,
    gemini = false,
    codex = false,
    antigravity = false,
    agy = false,
    kiro = false;

  for (let i = 0; i < a.length; i++) {
    if (a[i] === "--help" || a[i] === "-h") return { help: true };
    if (a[i] === "--version") {
      versionInfo = true;
      continue;
    }
    if (["--path", "--release", "--tag", "--commit", "--risk", "--category", "--tags", "--skills"].includes(a[i])) {
      const value = a[i + 1];
      if (!value || value.startsWith("--")) {
        throw new Error(`Option ${a[i]} requires a value.`);
      }
      if (a[i] === "--path") pathArg = value;
      if (a[i] === "--release") versionArg = value;
      if (a[i] === "--tag") tagArg = value;
      if (a[i] === "--commit") commitArg = value;
      if (a[i] === "--risk") riskArg = value;
      if (a[i] === "--category") categoryArg = value;
      if (a[i] === "--tags") tagsArg = value;
      if (a[i] === "--skills") skillsArg = value;
      i += 1;
      continue;
    }
    if (a[i] === "--migrate-clone") {
      migrateClone = true;
      continue;
    }
    if (a[i] === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (a[i] === "--all") {
      installAll = true;
      continue;
    }
    if (a[i] === "--cursor") {
      cursor = true;
      continue;
    }
    if (a[i] === "--claude") {
      claude = true;
      continue;
    }
    if (a[i] === "--gemini") {
      gemini = true;
      continue;
    }
    if (a[i] === "--codex") {
      codex = true;
      continue;
    }
    if (a[i] === "--antigravity") {
      antigravity = true;
      continue;
    }
    if (a[i] === "--agy") {
      agy = true;
      continue;
    }
    if (a[i] === "--kiro") {
      kiro = true;
      continue;
    }
    if (a[i] === "install") continue;
    if (a[i] === "audit") {
      auditOnly = true;
      continue;
    }
    throw new Error(`Unknown option or command: ${a[i]}`);
  }

  return {
    pathArg,
    versionArg,
    tagArg,
    commitArg,
    riskArg,
    categoryArg,
    tagsArg,
    skillsArg,
    versionInfo,
    dryRun,
    ...(migrateClone ? { migrateClone } : {}),
    installAll,
    auditOnly,
    cursor,
    claude,
    gemini,
    codex,
    antigravity,
    agy,
    kiro,
  };
}

function getTargets(opts) {
  const targets = [];
  if (opts.migrateClone && !opts.pathArg) throw new Error("--migrate-clone requires --path");
  if (opts.pathArg) {
    return [{ name: "Custom", path: resolveDir(opts.pathArg), migrateClone: opts.migrateClone }];
  }
  if (opts.cursor) {
    targets.push({ name: "Cursor", path: path.join(HOME, ".cursor", "skills") });
  }
  if (opts.claude) {
    targets.push({ name: "Claude Code", path: path.join(HOME, ".claude", "skills") });
  }
  if (opts.gemini) {
    targets.push({ name: "Gemini CLI", path: path.join(HOME, ".gemini", "skills") });
  }
  if (opts.codex) {
    const codexHome = process.env.CODEX_HOME;
    const codexPath = codexHome
      ? path.join(codexHome, "skills")
      : path.join(HOME, ".codex", "skills");
    targets.push({ name: "Codex CLI", path: codexPath });
  }
  if (opts.kiro) {
    targets.push({ name: "Kiro", path: path.join(HOME, ".kiro", "skills") });
  }
  if (opts.antigravity) {
    targets.push({ name: "Antigravity", path: path.join(HOME, ".agents", "skills") });
  }
  if (opts.agy) {
    targets.push({
      name: "Antigravity CLI",
      path: path.join(HOME, ".gemini", "antigravity-cli", "skills"),
    });
  }
  if (targets.length === 0) {
    targets.push({ name: "Antigravity", path: path.join(HOME, ".agents", "skills") });
  }
  return targets;
}

function printHelp() {
  console.log(`
agentic-awesome-skills — installer

  node tools/bin/install.js --tag <tag> [install] [options] --dry-run

  Fetches a GitHub release into temporary storage, then copies selected skills.
  Requires Git with partial clone and sparse-checkout support (Git 2.25+).
  Every install, including dry runs, requires --skills, an effective
  --risk/--category/--tags filter, or explicit --all before cloning.

Options:
  --cursor       Install to ~/.cursor/skills (Cursor)
  --claude       Install to ~/.claude/skills (Claude Code)
  --gemini       Install to ~/.gemini/skills (Gemini CLI)
  --codex        Install to ~/.codex/skills (Codex CLI)
  --kiro         Install to ~/.kiro/skills (Kiro CLI)
  --antigravity  Install to ~/.agents/skills; requires a selection or explicit --all
  --agy          Install to ~/.gemini/antigravity-cli/skills (Antigravity CLI slash commands)
  --path <dir>   Install to <dir> (default: ~/.agents/skills)
  --risk <csv>     Install only skills matching these risk labels
  --category <csv> Filter by category IDs from the selected release's catalog
  --tags <csv>     Match any included tag. Technology filters like tech-blender
                   require a release index with technology assignments
  --skills <csv>   Set exact managed skill names, ids, or nested skill paths
  --all            Explicitly select the complete catalog, including offensive/unknown skills
  --migrate-clone  Allow moving an existing Git checkout at an explicit --path into recovery
  --dry-run        Preview additions, replacements, and managed removals for every target without writing
  --version        Print the installer version
  --release <ver>  Legacy only: verify a previously published npm release
  --tag <tag>      Fetch a GitHub tag or branch
  --commit <sha>   Required to install from --tag unless the package already pins the full Git SHA

Examples:
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --skills brainstorming --dry-run
  node tools/bin/install.js audit --tag ${DEFAULT_RELEASE_REF} --skills brainstorming
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --cursor --risk safe,none --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --all --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --kiro --skills brainstorming --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --antigravity --skills brainstorming --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --antigravity --risk safe,none --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --agy --skills brainstorming --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --path .agents/skills --category development,backend --risk safe,none --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --path .agents/skills --tags debugging,typescript-legacy- --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --codex --skills frontend-design,game-development/2d-games --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --path ./my-skills --skills brainstorming --dry-run
  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --claude --codex --skills brainstorming --dry-run
`);
}

function normalizeFilterValue(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function uniqueValues(values) {
  return [...new Set(values.filter(Boolean))];
}

function parseSelectorArg(raw, normalize = normalizeFilterValue) {
  const include = [];
  const exclude = [];

  if (typeof raw !== "string" || !raw.trim()) {
    return { include, exclude };
  }

  for (const token of raw.split(",")) {
    const normalized = normalizeFilterValue(token);
    if (!normalized) continue;
    const negated = normalized.endsWith("-") && normalized.length > 1;
    const value = normalize(negated ? normalized.slice(0, -1) : normalized);
    if (!value) throw new Error("Empty filter value after normalization.");
    (negated ? exclude : include).push(value);
  }

  const excludeValues = uniqueValues(exclude);
  const includeValues = uniqueValues(include);
  const allowed = includeValues.filter((value) => !excludeValues.includes(value));
  return {
    // Keep an unsatisfiable positive restriction if every requested value was
    // excluded. An empty include list would select everything else.
    include: allowed.length ? allowed : includeValues,
    exclude: excludeValues,
  };
}

function parseExactSkillArg(raw) {
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }

  const values = raw.split(",").map((value) => value.trim());
  if (values.some((value) => !value)) {
    throw new Error("--skills must be a comma-separated list of non-empty exact skill names, ids, or paths.");
  }

  return uniqueValues(values);
}

function hasActiveSelector(selector) {
  return selector.include.length > 0 || selector.exclude.length > 0;
}

function buildInstallSelectors(opts) {
  return {
    risk: parseSelectorArg(opts.riskArg),
    category: parseSelectorArg(opts.categoryArg, normalizeCategory),
    tags: parseSelectorArg(opts.tagsArg),
  };
}

function hasInstallSelectors(selectors) {
  return Object.values(selectors).some(hasActiveSelector);
}

function buildExplicitSelectionMessage() {
  return [
    "An explicit skill selection is required before cloning or changing files.",
    "",
    "Use --skills with one or more exact skill names, ids, or nested paths,",
    "an effective --risk, --category, or --tags filter, or --all.",
    "",
    "Examples:",
    `  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --skills brainstorming --dry-run`,
    `  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --risk safe,none --dry-run`,
    `  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --all --dry-run`,
  ].join("\n");
}

function assertExplicitInstallSelection(opts, selectors, requestedSkills) {
  const hasSelectionOption = opts.skillsArg != null
    || opts.riskArg != null
    || opts.categoryArg != null
    || opts.tagsArg != null;
  const hasSelection = hasInstallSelectors(selectors) || requestedSkills.length > 0;
  if (opts.installAll && (hasSelection || hasSelectionOption)) {
    throw new Error("--all cannot be combined with --skills, --risk, --category, or --tags.");
  }
  if (opts.auditOnly && requestedSkills.length === 0) {
    throw new Error("The audit command requires --skills with one or more exact skill ids.");
  }
  if (opts.skillsArg != null && requestedSkills.length === 0) {
    throw new Error("--skills must be a comma-separated list of non-empty exact skill names, ids, or paths.");
  }
  // Never turn a cancelled positive selection into an exclusion-only request.
  for (const [name, selector] of Object.entries(selectors)) {
    const raw = opts[name + "Arg"];
    const hasPositive = raw?.split(",").some((token) => !token.trim().endsWith("-"));
    const effectivePositive = selector.include.some((value) => !selector.exclude.includes(value));
    if (raw != null && (!hasActiveSelector(selector) || (hasPositive && !effectivePositive))) {
      throw new Error("An explicit skill selection is required. Check empty or conflicting --" + name + " filters.");
    }
  }
  if (opts.auditOnly || opts.installAll || hasSelection) return;
  if (getTargets(opts).some((target) => target.name === "Antigravity")) {
    throw new Error(buildAntigravitySelectionMessage());
  }
  throw new Error(buildExplicitSelectionMessage());
}

function buildAntigravitySelectionMessage() {
  return [
    "Antigravity installation stopped before cloning or changing files.",
    "",
    "Installing the complete AAS catalog into ~/.agents/skills can exhaust the host context, slow startup, trigger truncation errors, or cause a crash loop.",
    "",
    "Recommended: ask a Codex or Claude agent with the read-only AAS Core MCP configured to inspect your project, search the complete catalog, and choose the exact skill IDs you need. Then have the agent preview the direct install with:",
    "",
    `  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --antigravity --skills skill-id-1,skill-id-2 --dry-run`,
    "",
    "Copyable agent prompt:",
    `  Inspect this project and use the AAS MCP to search the complete catalog and choose the exact relevant skill IDs. Replace the example IDs and run node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --antigravity --skills skill-id-1,skill-id-2 --dry-run. Show me the plan and do not install the complete catalog.`,
    "",
    "The agent chooses the IDs. AAS MCP validates them without installing. Verify the release SHA, preview with --commit <full-sha>, then keep the pin and remove --dry-run only after approval.",
    "",
    "Existing AAS Core installations: https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/aas-core.md",
    "",
    "If you intentionally accept the Antigravity context and crash-loop risk, use:",
    `  node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --antigravity --all --dry-run`,
    "",
    "Recovery: https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/users/windows-truncation-recovery.md",
  ].join("\n");
}

function buildRiskSummary(repoRoot, installEntries) {
  const skillsRoot = path.join(repoRoot, "skills");
  const summary = {};
  for (const entry of installEntries.filter((item) => item !== "docs")) {
    const risk = normalizeFilterValue(readSkill(skillsRoot, normalizeSourceEntry(entry)).risk) || "unclassified";
    summary[risk] = (summary[risk] || 0) + 1;
  }
  return Object.fromEntries(Object.entries(summary).sort(([left], [right]) => left.localeCompare(right)));
}

function matchesScalarSelector(value, selector) {
  const normalized = normalizeFilterValue(value);
  if (normalized && selector.exclude.includes(normalized)) {
    return false;
  }
  if (selector.include.length === 0) {
    return true;
  }
  if (!normalized) {
    return false;
  }
  return selector.include.includes(normalized);
}

function matchesArraySelector(values, selector) {
  const normalizedValues = uniqueValues(
    (Array.isArray(values) ? values : []).map((value) => normalizeFilterValue(value)),
  );

  if (normalizedValues.some((value) => selector.exclude.includes(value))) {
    return false;
  }
  if (selector.include.length === 0) {
    return true;
  }
  return normalizedValues.some((value) => selector.include.includes(value));
}

function matchesInstallSelectors(skill, selectors) {
  return (
    matchesScalarSelector(skill.risk, selectors.risk) &&
    matchesArraySelector([skill.category && normalizeCategory(skill.category), skill.formerCategory], selectors.category) &&
    matchesArraySelector(skill.tags, selectors.tags)
  );
}

function assertSafeDestinationPath(dest, destRoot) {
  const rootPath = path.resolve(destRoot);
  assertSafeInstallAncestors(path.dirname(rootPath));
  const destPath = path.resolve(dest);
  const relative = path.relative(rootPath, destPath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Refusing destination outside install root: ${dest}`);
  }

  const root = fs.lstatSync(rootPath, { throwIfNoEntry: false });
  if (root?.isSymbolicLink()) {
    throw new Error(`Refusing symlinked install root: ${destRoot}`);
  }

  const realRoot = root ? getRealPath(rootPath) : rootPath;
  let current = rootPath;
  for (const part of relative.split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    const component = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!component) break;
    if (component.isSymbolicLink()) {
      throw new Error(`Refusing unsafe destination symlink component: ${current}`);
    }
    if (!isPathInside(realRoot, getRealPath(current))) {
      throw new Error(`Refusing destination outside install root: ${current}`);
    }
  }
}

function copyRecursiveSync(
  src,
  dest,
  rootDir = src,
  skipGit = true,
  destRoot = dest,
  selectedSkillEntries = null,
) {
  const stats = fs.lstatSync(src);
  const resolvedSource = stats.isSymbolicLink()
    ? resolveSafeRealPath(rootDir, src)
    : src;

  if (!resolvedSource) {
    console.warn(`  Skipping symlink outside cloned skills root: ${terminalText(src)}`);
    return;
  }

  const resolvedStats = fs.statSync(resolvedSource);
  const relativeSource = path.relative(rootDir, resolvedSource);
  if (
    selectedSkillEntries &&
    relativeSource &&
    relativeSource !== "." &&
    resolvedStats.isDirectory() &&
    fs.existsSync(path.join(resolvedSource, "SKILL.md")) &&
    !selectedSkillEntries.has(path.normalize(relativeSource))
  ) {
    return;
  }
  if (fs.lstatSync(dest, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error(`Skipping unsafe destination symlink: ${dest}`);
  }
  assertSafeDestinationPath(dest, destRoot);
  if (resolvedStats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    const dir = fs.opendirSync(resolvedSource);
    try {
      for (;;) {
        const child = dir.readSync();
        if (!child) break;
        if (skipGit && child.name === ".git") continue;
        copyRecursiveSync(
          path.join(resolvedSource, child.name),
          path.join(dest, child.name),
          rootDir,
          skipGit,
          destRoot,
          selectedSkillEntries,
        );
      }
    } finally {
      dir.closeSync();
    }
  } else {
    fs.cpSync(resolvedSource, dest);
  }
}

function replaceManagedEntry(
  src,
  dest,
  rootDir,
  skipGit,
  targetRoot,
  selectedSkillEntries = null,
) {
  if (!fs.existsSync(targetRoot)) {
    fs.mkdirSync(targetRoot, { recursive: true });
  }
  assertSafeDestinationPath(dest, targetRoot);
  const stageRoot = fs.mkdtempSync(path.join(targetRoot, ".antigravity-stage-"));
  const stagedEntry = path.join(stageRoot, "entry");
  const backupEntry = path.join(stageRoot, "previous");
  let preservePreviousEntry = false;

  try {
    copyRecursiveSync(
      src,
      stagedEntry,
      rootDir,
      skipGit,
      stageRoot,
      selectedSkillEntries,
    );
    if (!fs.existsSync(stagedEntry)) {
      throw new Error(`Unable to stage managed install entry: ${src}`);
    }

    if (fs.existsSync(dest)) {
      assertSafeDestinationPath(dest, targetRoot);
      fs.renameSync(dest, backupEntry);
      preservePreviousEntry = true;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.renameSync(stagedEntry, dest);
    if (preservePreviousEntry) {
      fs.rmSync(backupEntry, { recursive: true, force: true });
      preservePreviousEntry = false;
    }
  } catch (error) {
    if (preservePreviousEntry) {
      try {
        // Even a dangling symlink belongs to the concurrent writer: do not replace it.
        const destinationExists = fs.lstatSync(dest, { throwIfNoEntry: false });
        if (destinationExists) throw new Error("destination is occupied");
        fs.renameSync(backupEntry, dest);
        preservePreviousEntry = false;
      } catch (restoreError) {
        throw new Error(
          `${error.message}. Restore failed: ${restoreError.message}. Previous content retained at ${backupEntry}; recover it before retrying.`,
          { cause: error },
        );
      }
    }
    throw error;
  } finally {
    if (!preservePreviousEntry) fs.rmSync(stageRoot, { recursive: true, force: true });
  }
}

/** Copy contents of repo's skills/ into target so each skill is target/skill-name/ (for Claude Code etc.). */
function resolveExactSkillSelections(repoSkills, skillEntries, requestedSkills = [], selectedMetadata) {
  if (requestedSkills.length === 0) {
    return null;
  }

  // Index only requested aliases. A skill can match the same alias in all three fields.
  const matchesBySelector = new Map(requestedSkills.map((key) => [key, []]));
  for (const skillId of skillEntries) {
    const skill = readSkill(repoSkills, skillId);
    const basename = path.basename(skill.id);
    matchesBySelector.get(skill.id)?.push(skill);
    if (skill.name !== skill.id) matchesBySelector.get(skill.name)?.push(skill);
    if (basename !== skill.id && basename !== skill.name) matchesBySelector.get(basename)?.push(skill);
  }

  const resolvedEntries = new Set();
  for (const requestedSkill of requestedSkills) {
    const matches = matchesBySelector.get(requestedSkill);
    if (matches.length === 0) {
      throw new Error(`Unknown skill requested by --skills: ${requestedSkill}`);
    }
    if (matches.length > 1) {
      throw new Error(
        `Ambiguous skill requested by --skills: ${requestedSkill}. Use one exact nested skill path: ${matches.map((skill) => skill.id).join(", ")}`,
      );
    }

    resolvedEntries.add(matches[0].id);
    selectedMetadata?.set(matches[0].id, matches[0]);
  }

  return resolvedEntries;
}

// A cone checkout includes the release's root index. Use only its editorial
// facets, keyed by directory. Inventory, risk and author tags still come
// from the selected skill tree, including nested skills and older releases.
function readInstallFacets(root) {
  const categories = new Map();
  const file = "skills_index.json";
  if (!fs.lstatSync(path.join(root, file), { throwIfNoEntry: false })) return categories;
  const rows = JSON.parse(readSkillFileBytes(root, file, 32 * 1024 * 1024));
  if (!Array.isArray(rows)) throw new Error("Invalid skills_index.json");
  for (const row of rows) {
    if (typeof row?.path !== "string" || !row.path.startsWith("skills/") || categories.has(row.path)) {
      throw new Error("Invalid or duplicate category entry in skills_index.json");
    }
    // Older indexes list only paths, names and descriptions. Keep the
    // directory reserved for duplicate detection and use its frontmatter.
    if (row.category == null && row.former_category === undefined && row.technologies === undefined) {
      categories.set(row.path, null);
      continue;
    }
    if (typeof row.category !== "string" || !row.category.trim()) {
      throw new Error("Invalid or duplicate category entry in skills_index.json");
    }
    if (row.former_category !== undefined && (typeof row.former_category !== "string" ||
        !/^[a-z0-9][a-z0-9&-]{0,63}$/.test(row.former_category))) {
      throw new Error("Invalid retired category in skills_index.json");
    }
    if (row.technologies !== undefined && (!Array.isArray(row.technologies) ||
        row.technologies.some((id) => typeof id !== "string" || id.length > 59 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) ||
        new Set(row.technologies).size !== row.technologies.length)) {
      throw new Error("Invalid technology entry in skills_index.json");
    }
    categories.set(row.path, {
      category: row.category, formerCategory: row.former_category, tags: (row.technologies ?? []).map((id) => `tech-${id}`),
    });
  }
  return categories;
}

function getInstallEntries(tempDir, selectors = buildInstallSelectors({}), requestedSkills = []) {
  const repoSkills = path.join(tempDir, "skills");
  if (!fs.existsSync(repoSkills)) {
    throw new Error("Cloned repo has no skills/ directory.");
  }

  const skillEntries = listSkillIdsRecursive(repoSkills);
  const hasFilters = hasInstallSelectors(selectors);
  const selectedMetadata = hasFilters && requestedSkills.length ? new Map() : null;
  const selectedEntries = resolveExactSkillSelections(repoSkills, skillEntries, requestedSkills, selectedMetadata);
  const technologyFilter = [...selectors.tags.include, ...selectors.tags.exclude].some((tag) => tag.startsWith("tech-"));
  const needsFacets = hasActiveSelector(selectors.category) || technologyFilter;
  const facets = needsFacets ? readInstallFacets(tempDir) : null;
  const filteredEntries = skillEntries.filter((skillId) => {
    if (selectedEntries && !selectedEntries.has(skillId)) return false;
    if (!hasFilters) return true;
    const skill = selectedMetadata?.get(skillId) ?? readSkill(repoSkills, skillId);
    const entry = facets?.get(`skills/${skillId}`);
    return matchesInstallSelectors(entry ? {
      ...skill, ...entry, tags: [...(skill.tags || []), ...entry.tags],
    } : skill, selectors);
  });

  if ((selectedEntries || hasFilters) && filteredEntries.length === 0) {
    const hint = technologyFilter && !Array.from(facets.values()).some(entry => entry?.tags.length)
      ? " This release index has no technology assignments. Preview exact IDs with --skills and --dry-run." : "";
    throw new Error("No skills matched the requested --skills/--risk/--category/--tags selection." + hint);
  }

  if (!selectedEntries && hasFilters && filteredEntries.length === skillEntries.length
      && Object.values(selectors).every((selector) => !selector.include.length)) {
    throw new Error("Exclusions matched no skills. Check the filters or explicitly request --all.");
  }
  const entries = [...filteredEntries];
  if (fs.existsSync(path.join(tempDir, "docs"))) {
    entries.push("docs");
  }
  return entries;
}

const AUDIT_PATTERNS = [
  ["external-install", /\b(?:git\s+clone|npm\s+install|npx\s+|pip(?:3)?\s+install|brew\s+install|apt(?:-get)?\s+install|plugin\s+marketplace\s+add)\b/i],
  ["network", /\b(?:curl|wget|Invoke-WebRequest|irm\s+https?:\/\/|fetch\s*\(|https?:\/\/)\b/i],
  ["credential", /\b(?:api[_ -]?key|access[_ -]?token|secret|password|private[_ -]?key|wallet|seed phrase)\b/i],
  ["filesystem-write", /\b(?:cp|mv|rm|chmod|chown|mkdir|git\s+reset|Set-Content|Add-Content|Remove-Item)\b/i],
  ["privileged", /\b(?:sudo|runas|administrator|systemctl|launchctl)\b/i],
  ["destructive-or-irreversible", /\b(?:rm\s+-rf|git\s+reset\s+--hard|drop\s+(?:database|table)|broadcast(?:ing)?\s+(?:a\s+)?transaction|format\s+[A-Z]:)\b/i],
];

function listAuditFiles(rootDir) {
  const files = [];
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const entryPath = path.join(current, entry.name);
      if (entry.isSymbolicLink()) {
        files.push({ path: entryPath, symlink: true });
      } else if (entry.isDirectory()) {
        walk(entryPath);
      } else if (entry.isFile()) {
        files.push({ path: entryPath, symlink: false });
      }
    }
  };
  walk(rootDir);
  return files;
}

function auditSkillEntries(repoRoot, installEntries) {
  const skillsRoot = path.join(repoRoot, "skills");
  return installEntries
    .filter((entry) => entry !== "docs")
    .map((entry) => {
      const skillRoot = path.join(skillsRoot, normalizeSourceEntry(entry));
      const findings = [];
      for (const item of listAuditFiles(skillRoot)) {
        const relativePath = path.relative(skillRoot, item.path).split(path.sep).join("/");
        if (item.symlink) {
          findings.push({ file: relativePath, line: null, categories: ["symlink"], text: "Symbolic link" });
          continue;
        }
        const stats = fs.statSync(item.path);
        if (stats.size > 1024 * 1024) {
          findings.push({ file: relativePath, line: null, categories: ["large-unread-file"], text: `${stats.size} bytes` });
          continue;
        }
        const buffer = fs.readFileSync(item.path);
        if (buffer.includes(0)) {
          findings.push({ file: relativePath, line: null, categories: ["binary-file"], text: `${stats.size} bytes` });
          continue;
        }
        const lines = buffer.toString("utf8").split(/\r?\n/);
        lines.forEach((line, index) => {
          const categories = AUDIT_PATTERNS.filter(([, pattern]) => pattern.test(line)).map(([name]) => name);
          // Source lines may contain credentials, terminal controls or instructions
          // addressed to the agent reading the audit. Report only their location.
          if (categories.length > 0) findings.push({ file: relativePath, line: index + 1, categories });
        });
      }
      return { skill: normalizeInstallEntry(entry), findings };
    });
}

function printAuditReport(report, ref) {
  console.log("\nStatic pre-install audit. No skill content was executed or installed.");
  console.log(`Ref: ${ref || "default release"}`);
  for (const skill of report) {
    console.log(`\n${terminalText(skill.skill)}: ${skill.findings.length} review signal(s)`);
    if (skill.findings.length === 0) {
      console.log("  No command, network, credential, filesystem, privilege, binary, or symlink signals found.");
      continue;
    }
    for (const finding of skill.findings) {
      const file = JSON.stringify(finding.file);
      const location = finding.line ? `${file}:${finding.line}` : file;
      console.log(`  [${finding.categories.join(", ")}] ${terminalText(location)}`);
      if (finding.text) console.log(`    ${terminalText(finding.text)}`);
    }
  }
  console.log("\nReview every signal and every external source before installation. This static report is not a guarantee of safety.");
}

function installSkillsIntoTarget(tempDir, target, installEntries) {
  const repoSkills = path.join(tempDir, "skills");
  const selectedSkillEntries = new Set(
    installEntries
      .filter((entry) => entry !== "docs")
      .map(normalizeSourceEntry),
  );
  installEntries.forEach((name) => {
    const destName = normalizeInstallEntry(name);
    if (destName === "docs") {
      const repoDocs = path.join(tempDir, "docs");
      const docsDest = path.join(target, "docs");
      replaceManagedEntry(repoDocs, docsDest, repoDocs, true, target);
      return;
    }
    const src = path.join(repoSkills, normalizeSourceEntry(name));
    const dest = path.join(target, destName);
    replaceManagedEntry(src, dest, repoSkills, true, target, selectedSkillEntries);
  });
}

function normalizeInstallEntry(entry) {
  if (entry === "docs") {
    return entry;
  }
  const normalized = typeof entry === "string" && entry.startsWith("skills/")
    ? entry.slice("skills/".length)
    : entry;
  if (typeof normalized !== "string") {
    return normalized;
  }
  const parts = normalized.split(/[\\/]+/);
  if (
    path.isAbsolute(normalized) || terminalText(normalized) !== normalized ||
    /[\\/]{2,}/.test(normalized) ||
    parts.some((part) => !part || part === "." || part === "..")
  ) {
    throw new Error(`Unsafe install entry: ${entry}`);
  }
  return parts.join(path.sep);
}

function normalizeSourceEntry(entry) {
  if (entry === "docs") {
    return entry;
  }
  if (typeof entry !== "string") {
    return entry;
  }
  const parts = entry.split(/[\\/]+/);
  if (
    path.isAbsolute(entry) || terminalText(entry) !== entry ||
    /[\\/]{2,}/.test(entry) ||
    parts.some((part) => !part || part === "." || part === "..")
  ) {
    throw new Error(`Unsafe install source entry: ${entry}`);
  }
  return parts.join(path.sep);
}

function getManagedEntries(installEntries, target = {}) {
  return installEntries.map(normalizeInstallEntry);
}

function resolveManagedPath(targetPath, entry) {
  const normalizedEntry = normalizeInstallEntry(entry);
  const resolvedTargetPath = path.resolve(targetPath);
  const candidate = path.resolve(targetPath, normalizedEntry);
  const relative = path.relative(resolvedTargetPath, candidate);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }
  return candidate;
}

function resolveInstallManifestPath(targetPath) {
  const manifestPath = path.join(targetPath, INSTALL_MANIFEST_FILE);
  assertSafeDestinationPath(manifestPath, targetPath);
  let stat;
  try { stat = fs.lstatSync(manifestPath); } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (stat && (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > MAX_INSTALL_MANIFEST_BYTES)) {
    throw new Error(`Refusing unsafe install manifest: ${manifestPath}`);
  }
  return manifestPath;
}

function readInstallManifest(targetPath, strict = false) {
  const manifestPath = resolveInstallManifestPath(targetPath);
  if (!fs.existsSync(manifestPath)) {
    return [];
  }
  let fd = null;
  try {
    fd = fs.openSync(manifestPath, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > MAX_INSTALL_MANIFEST_BYTES) {
      throw new Error("Unsafe manifest changed while opening");
    }
    const bytes = Buffer.alloc(MAX_INSTALL_MANIFEST_BYTES + 1);
    let length = 0;
    while (length < bytes.length) {
      const read = fs.readSync(fd, bytes, length, bytes.length - length, null);
      if (read === 0) break;
      length += read;
    }
    if (length > MAX_INSTALL_MANIFEST_BYTES) throw new Error("Manifest exceeds the size limit");
    const parsed = JSON.parse(bytes.subarray(0, length).toString("utf8"));
    if (!parsed || !Array.isArray(parsed.entries) || (strict && parsed.entries.some(e => typeof e !== "string"))) {
      if (strict) throw new Error("Invalid manifest entries");
      return [];
    }
    return parsed.entries.filter((entry) => typeof entry === "string");
  } catch (error) {
    if (strict) throw new Error("Cannot safely update with an unreadable manifest", { cause: error });
    console.warn(`  Ignoring invalid install manifest at ${terminalText(manifestPath)}`);
    return [];
  } finally {
    if (fd !== null) {
      fs.closeSync(fd);
    }
  }
}

function normalizeManifestEntries(entries) {
  const normalized = [];
  const invalid = [];
  for (const entry of entries) {
    try {
      normalized.push(normalizeInstallEntry(entry));
    } catch (error) {
      invalid.push(entry);
    }
  }
  return {
    entries: uniqueValues(normalized).sort(),
    invalid: uniqueValues(invalid).sort(),
  };
}

function writeInstallManifest(targetPath, installEntries) {
  const manifestPath = resolveInstallManifestPath(targetPath);
  const normalizedEntries = [...new Set(installEntries.map(normalizeInstallEntry).filter(Boolean))].sort();
  const manifest = JSON.stringify(
    {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      entries: normalizedEntries,
    },
    null,
    2,
  ) + "\n";
  const stageRoot = fs.mkdtempSync(path.join(targetPath, ".antigravity-manifest-"));
  const stagedManifest = path.join(stageRoot, "manifest.json");
  try {
    fs.writeFileSync(stagedManifest, manifest, { encoding: "utf8", flag: "wx", mode: 0o600 });
    resolveInstallManifestPath(targetPath);
    fs.renameSync(stagedManifest, manifestPath);
  } finally {
    try { fs.rmSync(stageRoot, { recursive: true, force: true }); }
    catch (error) { console.warn("Manifest staging cleanup failed at " + terminalText(stageRoot) + ": " + terminalText(error.message)); }
  }
}

// Preserve the freshly installed descendants of a deselected parent.
function removeExceptSelected(targetPath, entry, next, parents) {
  if (next.has(entry)) return;
  const candidate = resolveManagedPath(targetPath, entry);
  if (!candidate) throw new Error("Invalid managed path");
  assertSafeDestinationPath(candidate, targetPath);
  if (!parents.has(entry)) {
    fs.rmSync(candidate, { recursive: true, force: true });
    return;
  }
  if (!fs.lstatSync(candidate).isDirectory()) throw new Error("Missing selected subtree");
  for (const child of fs.readdirSync(candidate)) {
    if (child.includes("\\")) throw new Error("Unsupported filename in managed subtree");
    removeExceptSelected(targetPath, path.join(entry, child), next, parents);
  }
}

function pruneRemovedEntries(targetPath, previousEntries, installEntries) {
  const next = new Set(installEntries.map(normalizeInstallEntry));
  const parents = new Set();
  for (const selected of next) {
    for (let p = path.dirname(selected); p !== "."; p = path.dirname(p)) {
      parents.add(p);
    }
  }
  const normalizedPrevious = normalizeManifestEntries(previousEntries);
  for (const entry of normalizedPrevious.invalid) {
    console.warn(`  Skipping unsafe managed entry path from manifest: ${terminalText(entry)}`);
  }
  for (const normalizedEntry of normalizedPrevious.entries) {
    if (next.has(normalizedEntry)) {
      continue;
    }
    const candidate = resolveManagedPath(targetPath, normalizedEntry);
    if (!candidate) {
      console.warn(`  Skipping unsafe managed entry path from manifest: ${terminalText(normalizedEntry)}`);
      continue;
    }
    assertSafeDestinationPath(candidate, targetPath);
    removeExceptSelected(targetPath, normalizedEntry, next, parents);
    console.log(`  Removed stale managed entry: ${terminalText(normalizedEntry)}`);
  }
}

function ensureTargetIsDirectory(targetPath) {
  if (!fs.existsSync(targetPath)) {
    return;
  }
  const stats = fs.lstatSync(targetPath);
  if (stats.isDirectory()) {
    return;
  }
  if (stats.isSymbolicLink()) {
    try {
      if (fs.statSync(targetPath).isDirectory()) {
        return;
      }
    } catch (error) {
      // Fall through to the error below for dangling links or non-directory targets.
    }
  }
  throw new Error(`Install path exists but is not a directory: ${targetPath}`);
}

function isSafeGitRef(ref) {
  return (
    typeof ref === "string" &&
    ref.length > 0 &&
    ref.length <= 128 &&
    /^[A-Za-z0-9._/+\-]+$/.test(ref) &&
    !ref.startsWith("-") &&
    !ref.startsWith("/") &&
    !ref.endsWith("/") &&
    !ref.endsWith(".") &&
    !ref.includes("..") &&
    !ref.includes("//") &&
    !ref.includes("@{") &&
    ref !== "@" &&
    !ref.split("/").some((part) => part.endsWith(".lock"))
  );
}

function assertSafeGitRef(ref) {
  if (!isSafeGitRef(ref)) {
    throw new Error(`Unsafe git ref: ${ref}`);
  }
}

function normalizeExactReleaseVersion(version) {
  const normalized = typeof version === "string" && version.startsWith("v")
    ? version.slice(1)
    : version;
  if (typeof normalized !== "string" || !EXACT_VERSION_PATTERN.test(normalized)) {
    throw new Error(`Invalid exact release version: ${version}`);
  }
  return normalized;
}

function resolveInstallVersion(opts) {
  if (opts.tagArg || !opts.versionArg) return null;
  const version = normalizeExactReleaseVersion(opts.versionArg);
  if (Number(version.split(".", 1)[0]) >= 22) {
    throw new Error(`AAS ${version} is distributed through GitHub. Use --tag v${version}.`);
  }
  return version;
}

function resolveNpmInvocation(args, runtime = {}) {
  const platform = runtime.platform || process.platform;
  if (platform !== "win32") return { command: "npm", args };

  const environment = runtime.env || process.env;
  const nodeExecutable = runtime.execPath || process.execPath;
  const npmExecPath = environment.npm_execpath;
  if (
    typeof npmExecPath === "string"
    && path.win32.isAbsolute(npmExecPath)
    && /^npm-cli\.(?:c?js|mjs)$/i.test(path.win32.basename(npmExecPath))
  ) {
    return { command: nodeExecutable, args: [npmExecPath, ...args] };
  }
  return { command: "npm.cmd", args };
}

function resolvePublishedGitHead(version, spawn = spawnSync, runtime = {}) {
  const exactVersion = normalizeExactReleaseVersion(version);
  const npmArgs = [
    "view",
    `${npmPackageForVersion(exactVersion)}@${exactVersion}`,
    "gitHead",
    "--json",
    "--registry",
    NPM_REGISTRY,
    "--ignore-scripts",
    "--prefer-online",
    "--loglevel=error",
  ];
  const invocation = resolveNpmInvocation(npmArgs, runtime);
  const result = spawn(
    invocation.command,
    invocation.args,
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  if (result.error || result.status !== 0) {
    const detail = String(result.stderr || result.error?.message || "npm metadata lookup failed").trim();
    throw new Error(`Unable to resolve npm release identity for ${exactVersion}: ${detail}`);
  }

  let gitHead;
  const rawGitHead = String(result.stdout || "").trim();
  if (!rawGitHead) {
    throw new Error(
      `Unable to resolve npm release identity for ${exactVersion}: `
      + `the published metadata has no gitHead. This release cannot verify --release installs; `
      + `use --tag v${exactVersion} only if you accept an unverifiable ref, or report it at `
      + `${REPO.replace(/\.git$/, "")}/issues.`,
    );
  }
  try {
    gitHead = JSON.parse(rawGitHead);
  } catch {
    throw new Error(`Unable to resolve npm release identity for ${exactVersion}: invalid registry response`);
  }
  // npm >= 12 wraps single-field `npm view --json` output in an array.
  if (Array.isArray(gitHead) && gitHead.length === 1) {
    gitHead = gitHead[0];
  }
  if (typeof gitHead !== "string" || !FULL_GIT_SHA_PATTERN.test(gitHead)) {
    throw new Error(`Unable to resolve npm release identity for ${exactVersion}: gitHead is missing or invalid`);
  }
  return gitHead;
}

function resolveClonedGitHead(repoDir, spawn = spawnSync) {
  const result = spawn("git", ["-C", repoDir, "rev-parse", "HEAD"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error || result.status !== 0) {
    const detail = String(result.stderr || result.error?.message || "git rev-parse failed").trim();
    throw new Error(`Unable to verify cloned release identity: ${detail}`);
  }
  const gitHead = String(result.stdout || "").trim();
  if (!FULL_GIT_SHA_PATTERN.test(gitHead)) {
    throw new Error("Unable to verify cloned release identity: invalid Git commit");
  }
  return gitHead;
}

function assertClonedReleaseIdentity(actualGitHead, expectedGitHead, ref) {
  if (!FULL_GIT_SHA_PATTERN.test(String(actualGitHead || ""))
    || !FULL_GIT_SHA_PATTERN.test(String(expectedGitHead || ""))) {
    throw new Error("Unable to verify cloned release identity: invalid Git commit");
  }
  if (actualGitHead !== expectedGitHead) {
    throw new Error(
      `Release identity mismatch for ${ref}: cloned ${actualGitHead}, expected ${expectedGitHead}. `
      + "The Git ref may have been moved; refusing to install unreviewed content.",
    );
  }
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (r.error || r.status !== 0) {
    throw new Error(`${cmd} ${args[0]} failed (status ${r.status == null ? "unavailable" : r.status}). Check Git 2.25+ and network access.`);
  }
}

function buildCloneArgs(repo, tempDir, ref = null) {
  const args = ["clone", "--depth", "1"];
  if (ref) {
    assertSafeGitRef(ref);
    args.push("--branch", ref);
  }
  args.push("--filter=blob:none", "--sparse", repo, tempDir);
  return args;
}

function resolveInstallRef(opts) {
  if (opts.tagArg) {
    return opts.tagArg;
  }
  const version = resolveInstallVersion(opts);
  return version ? `v${version}` : DEFAULT_RELEASE_REF;
}

// A lock is never stolen. A crashed writer leaves plan.json and the original
// directory entries for offline reconciliation before the next update.
function sameInstallTree(a, b) {
  const x = fs.lstatSync(a, { throwIfNoEntry: false });
  const y = fs.lstatSync(b, { throwIfNoEntry: false });
  if (!x || !y) return !x && !y;
  if (x.isSymbolicLink() || y.isSymbolicLink()) throw new Error("Unexpected link during update");
  if (x.isFile() && y.isFile()) {
    return x.size === y.size && (x.mode & 0o777) === (y.mode & 0o777)
      && fs.readFileSync(a).equals(fs.readFileSync(b));
  }
  if (!x.isDirectory() || !y.isDirectory()) return false;
  const names = fs.readdirSync(a);
  return names.length === fs.readdirSync(b).length &&
    names.every(name => sameInstallTree(path.join(a, name), path.join(b, name)));
}

// Do not roll back an already committed manifest over a concurrent user save.
function fileSeal(root, file) {
  const full = path.join(root, file);
  assertSafeDestinationPath(full, root);
  if (!fs.lstatSync(full).isFile()) throw new Error("Non-regular destination");
  return createHash("sha256").update(fs.readFileSync(full)).digest("hex");
}

function updateLockedTarget(target, tempDir, resolvedInstallEntries, lock, state) {
  const desired = getManagedEntries(resolvedInstallEntries);
  const previous = readInstallManifest(target, true);
  const prior = normalizeManifestEntries(previous);
  if (prior.invalid.length) throw new Error("Cannot safely update with unsafe manifest entries");
  const paths = new Set([...prior.entries, ...desired]);
  const incoming = path.join(lock, "incoming");
  fs.mkdirSync(incoming);
  installSkillsIntoTarget(tempDir, incoming, resolvedInstallEntries);
  const entries = [];
  for (const entry of paths) {
    const dest = path.resolve(target, entry);
    if (entry.split(path.sep)[0] === INSTALL_MANIFEST_FILE) throw new Error("Reserved manifest path");
    assertSafeDestinationPath(dest, target);
    let ancestor = path.dirname(entry);
    while (ancestor !== "." && !paths.has(ancestor)) ancestor = path.dirname(ancestor);
    if (ancestor !== ".") continue;
    const staged = path.join(incoming, entry);
    if (sameInstallTree(dest, staged)) {
      // The entire root, including selected children, is already installed.
      fs.rmSync(staged, { recursive: true, force: true });
      continue;
    }
    entries.push({ entry, old: fs.existsSync(dest), next: fs.existsSync(staged) });
  }
  const manifest = resolveInstallManifestPath(target);
  const oldManifest = fs.existsSync(manifest) ? fs.readFileSync(manifest) : null;
  if (!entries.length && oldManifest &&
      JSON.stringify([...previous].sort()) === JSON.stringify([...desired].sort())) return;

  fs.writeFileSync(path.join(lock, "plan.json"), JSON.stringify({
    entries, desired, previous: oldManifest?.toString("base64") ?? null,
  }), { flag: "wx", mode: 0o600 });

  const expected = new Map();
  for (const file of fs.readdirSync(incoming, { recursive: true })) {
    if (fs.lstatSync(path.join(incoming, file)).isFile()) expected.set(file, fileSeal(incoming, file));
  }
  const moved = [];
  try {
    for (const item of entries) {
      const dest = path.join(target, item.entry);
      const old = path.join(lock, "originals", item.entry);
      assertSafeDestinationPath(dest, target);
      const change = { dest, old, item, installed: false };
      if (item.old) {
        fs.mkdirSync(path.dirname(old), { recursive: true });
        fs.renameSync(dest, old);
      }
      moved.push(change);
      if (fs.lstatSync(dest, { throwIfNoEntry: false })) throw new Error("Destination changed: " + dest);
      if (item.next) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.renameSync(path.join(incoming, item.entry), dest);
        change.installed = true;
      }
    }
    resolveInstallManifestPath(target);
    const current = fs.existsSync(manifest) ? fs.readFileSync(manifest) : null;
    if (oldManifest ? !current?.equals(oldManifest) : current !== null) {
      throw new Error("Manifest changed during update");
    }
    writeInstallManifest(target, desired);
  } catch (error) {
    state.restoring = true;
    for (const { dest, old, item, installed } of moved.reverse()) {
      if (!item.old && !installed) continue;
      assertSafeDestinationPath(dest, target);
      if (fs.lstatSync(dest, { throwIfNoEntry: false })) {
        const partial = path.join(lock, "interrupted", item.entry);
        fs.mkdirSync(path.dirname(partial), { recursive: true });
        fs.renameSync(dest, partial);
      }
      if (item.old) fs.renameSync(old, dest);
    }
    state.restoring = false;
    throw error;
  }
  try {
    for (const [file, hash] of expected) {
      if (fileSeal(target, file) !== hash) console.warn("File changed during update; kept current bytes: " + terminalText(file));
    }
  } catch (error) { console.warn("Committed; verify changed files: " + terminalText(error.message)); }
}

function installForTarget(tempDir, target, selectors = buildInstallSelectors({}), installEntries = null, requestedSkills = []) {
  const resolved = installEntries || getInstallEntries(tempDir, selectors, requestedSkills);
  const root = path.resolve(target.path);
  if (path.dirname(root) === root) throw new Error("Refusing filesystem root");
  assertSafeInstallAncestors(path.dirname(root));
  fs.mkdirSync(path.dirname(root), { recursive: true });
  const lock = root + ".aas-update-lock";
  try { fs.mkdirSync(lock, { mode: 0o700 }); }
  catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error("Update locked. Check active writer or recover from " + lock);
  }
  const state = { restoring: false };
  try {
    if (fs.lstatSync(root, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error("Refusing to migrate or update through symlinked target: " + root);
    }
    ensureTargetIsDirectory(root);
    const clone = path.join(lock, "previous-clone");
    const gitMarker = fs.lstatSync(path.join(root, ".git"), { throwIfNoEntry: false });
    if (gitMarker) {
      if (!gitMarker.isDirectory()) throw new Error("Cannot migrate a linked Git checkout");
      if (target.migrateClone !== true) throw new Error("Git checkout protected. Review --dry-run, then use --path with --migrate-clone.");
      fs.renameSync(root, clone);
      console.warn("Previous repository moved to " + terminalText(clone));
    }
    try {
      fs.mkdirSync(root, { recursive: true });
      updateLockedTarget(root, tempDir, resolved, lock, state);
    } catch (error) {
      if (!state.restoring && fs.existsSync(clone)) {
        state.restoring = true;
        if (fs.existsSync(root)) fs.renameSync(root, path.join(lock, "partial-clone"));
        fs.renameSync(clone, root);
        state.restoring = false;
      }
      throw error;
    }
    console.log(`  ✓ Installed to ${terminalText(root)}`);
  } finally {
    if (state.restoring) {
      console.warn("Restore incomplete; target locked for recovery at " + terminalText(lock));
    } else if (["originals", "interrupted", "previous-clone", "partial-clone"].some(
      name => fs.existsSync(path.join(lock, name)),
    )) {
      // Retain original inodes, including writes through an already open editor.
      console.warn("Recovery files retained in " + terminalText(lock));
      const archive = fs.mkdtempSync(root + ".aas-history-");
      fs.renameSync(lock, path.join(archive, "recovery"));
      console.warn("Recovery directory moved to " + terminalText(archive));
    } else {
      fs.rmSync(lock, { recursive: true, force: true });
    }
  }
}

function isOpenCodeStylePath(targetPath) {
  const normalizedPath = path.normalize(targetPath);
  return normalizedPath.endsWith(path.join(".agents", "skills"));
}

function getPostInstallMessages(targets, selectors = buildInstallSelectors({})) {
  const messages = [
    "Pick a bundle in docs/users/bundles.md and use @skill-name in your AI assistant.",
  ];

  if (targets.some((target) => target.name === "Antigravity")) {
    messages.push(
      "If Antigravity hits context/truncation limits, see docs/users/agent-overload-recovery.md",
    );
    messages.push(
      "For the agy CLI slash-command menu, install the Antigravity CLI layout with --agy.",
    );
    messages.push(
      "For clone-based installs, use scripts/activate-skills.sh or scripts/activate-skills.bat",
    );
  }

  if (targets.some((target) => target.name === "Antigravity CLI")) {
    messages.push(
      "Restart agy and type /skills or /<skill-name> to load installed Antigravity CLI skills.",
    );
  }

  if (targets.some((target) => isOpenCodeStylePath(target.path))) {
    const baseMessage =
      "For Antigravity 2.0, OpenCode, or other .agents/skills installs, prefer a reduced install with --skills, --risk, --category, or --tags to avoid context overload.";
    messages.push(baseMessage);
    if (!hasInstallSelectors(selectors)) {
      messages.push(
        `Example: node tools/bin/install.js --tag ${DEFAULT_RELEASE_REF} --path .agents/skills --category development,backend --risk safe,none --dry-run`,
      );
    }
  }

  return messages;
}

function buildDryRunTargetPlan(target, installEntries) {
  assertSafeInstallAncestors(path.dirname(path.resolve(target.path)));
  const desiredEntries = uniqueValues(getManagedEntries(installEntries, target)).sort();
  const stats = fs.lstatSync(target.path, { throwIfNoEntry: false });
  const targetExists = Boolean(stats);

  if (stats) {
    if (stats.isSymbolicLink()) {
      throw new Error(`Refusing to preview through symlinked target: ${target.path}`);
    }
    if (!stats.isDirectory()) {
      throw new Error(`Install path exists but is not a directory: ${target.path}`);
    }
  }

  const previous = normalizeManifestEntries(readInstallManifest(target.path));
  const desiredSet = new Set(desiredEntries);
  const remove = previous.entries.filter((entry) => !desiredSet.has(entry));
  const additions = [];
  const replacements = [];

  // Match the apply-time destination checks without creating any path. This
  // makes the preview fail before a later install could encounter a symlinked
  // managed destination or an unsafe stale manifest entry.
  for (const entry of desiredEntries) {
    const candidate = resolveManagedPath(target.path, entry);
    if (!candidate) {
      throw new Error(`Refusing unsafe managed entry in dry-run plan: ${entry}`);
    }
    assertSafeDestinationPath(candidate, target.path);
    const destinationExists = fs.lstatSync(candidate, { throwIfNoEntry: false });
    if (destinationExists) {
      replacements.push(entry);
    } else {
      additions.push(entry);
    }
  }
  for (const entry of remove) {
    const candidate = resolveManagedPath(target.path, entry);
    if (!candidate) {
      throw new Error(`Refusing unsafe managed entry in dry-run plan: ${entry}`);
    }
    assertSafeDestinationPath(candidate, target.path);
  }

  return {
    name: target.name,
    path: target.path,
    targetExists,
    replacesRepositoryClone: targetExists && fs.existsSync(path.join(target.path, ".git")),
    additions,
    replacements,
    installOrUpdate: desiredEntries,
    remove,
    ignoredUnsafeManifestEntries: previous.invalid,
  };
}

function buildDryRunPlan(ref, targets, installEntries) {
  return {
    ref: ref || "default release",
    targets: targets.map((target) => buildDryRunTargetPlan(target, installEntries)),
    skills: installEntries.filter((entry) => entry !== "docs").sort(),
  };
}

function printDryRunPlan(plan) {
  console.log("\nDry run: no target files or directories will be created, changed, or removed.");
  console.log(`Ref: ${plan.ref}`);
  console.log(`Exact skill set (${plan.skills.length}):`);
  for (const skill of plan.skills) {
    console.log(`  ${terminalText(skill)}`);
  }
  console.log("Target mutation plans:");
  for (const target of plan.targets) {
    console.log(`  ${terminalText(target.name)}: ${terminalText(target.path)}`);
    console.log(`    target: ${target.targetExists ? "existing directory" : "will be created"}`);
    if (target.replacesRepositoryClone) {
      console.log("    migration: moving a repository requires --path and --migrate-clone");
    }
    console.log("    existing different or removed files may create a private sibling backup");
    console.log(`    install/update managed entries (${target.installOrUpdate.length}):`);
    const additions = target.additions || [];
    const replacements = target.replacements || [];
    console.log(`      additions (${additions.length}):`);
    for (const entry of additions) {
      console.log(`        ${terminalText(entry)}`);
    }
    console.log(`      replacements (${replacements.length}):`);
    for (const entry of replacements) {
      console.log(`        ${terminalText(entry)}`);
    }
    console.log(`    remove stale managed entries (${target.remove.length}) (managed removals):`);
    for (const entry of target.remove) {
      console.log(`      ${terminalText(entry)}`);
    }
    for (const entry of target.ignoredUnsafeManifestEntries) {
      console.log(`    ignored unsafe manifest entry: ${terminalText(entry)}`);
    }
  }
}

function main() {
  let opts;
  try {
    opts = parseArgs();
  } catch (error) {
    console.error(`Error: ${terminalText(error.message)}`);
    process.exitCode = 1;
    return;
  }
  const selectors = buildInstallSelectors(opts);
  let requestedSkills;
  try {
    requestedSkills = parseExactSkillArg(opts.skillsArg);
  } catch (error) {
    console.error(`Error: ${terminalText(error.message)}`);
    process.exitCode = 1;
    return;
  }
  let ref;
  let releaseVersion;
  try {
    if (opts.commitArg && (!opts.tagArg || opts.versionArg || !FULL_GIT_SHA_PATTERN.test(opts.commitArg))) {
      throw new Error("--commit requires a full lowercase Git SHA, an explicit --tag, and no --release.");
    }
    ref = resolveInstallRef(opts);
    releaseVersion = resolveInstallVersion(opts);
  } catch (error) {
    console.error(`Error: ${terminalText(error.message)}`);
    process.exitCode = 1;
    return;
  }

  if (opts.help) {
    printHelp();
    return;
  }

  if (opts.versionInfo) {
    console.log(packageMetadata.version);
    return;
  }

  try {
    assertExplicitInstallSelection(opts, selectors, requestedSkills);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  let targets;
  try {
    targets = opts.auditOnly ? [] : getTargets(opts);
  } catch (error) {
    console.error(`Error: ${terminalText(error.message)}`);
    process.exitCode = 1;
    return;
  }
  if (!opts.auditOnly && (!targets.length || (!HOME && !opts.pathArg))) {
    console.error(
      "Could not resolve home directory. Use --path <absolute-path>.",
    );
    process.exit(1);
  }

  let expectedGitHead = opts.commitArg;
  if (!releaseVersion && ref === DEFAULT_RELEASE_REF && FULL_GIT_SHA_PATTERN.test(packageMetadata.gitHead || "")) {
    expectedGitHead ||= packageMetadata.gitHead;
  }
  if (releaseVersion) {
    try {
      console.log(`Resolving npm release identity for ${releaseVersion}…`);
      expectedGitHead = resolvePublishedGitHead(releaseVersion);
    } catch (error) {
      console.error(`Error: ${terminalText(error.message)}`);
      process.exitCode = 1;
      return;
    }
  } else if (!expectedGitHead && !opts.tagArg) {
    console.error(`This checkout has no packaged release commit. Select a GitHub release with --tag ${DEFAULT_RELEASE_REF}.`);
    process.exitCode = 1;
    return;
  } else if (!expectedGitHead && !opts.dryRun && !opts.auditOnly) {
    console.error(
      "Installation requires --commit <full-sha> with --tag. Run --dry-run, verify the commit "
      + "against the trusted release, and keep that exact pair for the preview and installation.",
    );
    process.exitCode = 1;
    return;
  } else if (!expectedGitHead) {
    console.warn(
      "WARNING: --tag selects a mutable Git ref and has no expected commit. "
      + "Use --commit with the full Git SHA from the release to verify the checkout.",
    );
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ag-skills-"));

  try {
    console.log("Cloning repository…");
    if (ref) {
      console.log(`Cloning repository at ${ref}…`);
    }
    run("git", buildCloneArgs(REPO, tempDir, ref));
    const clonedGitHead = resolveClonedGitHead(tempDir);
    if (expectedGitHead) {
      try {
        assertClonedReleaseIdentity(clonedGitHead, expectedGitHead, ref);
        console.log(`Verified release commit ${clonedGitHead}.`);
      } catch (error) {
        console.error(`Error: ${terminalText(error.message)}`);
        process.exitCode = 1;
        return;
      }
    } else {
      console.log("Unverified checkout: " + clonedGitHead + ". After independent review, pin this version with --commit " + clonedGitHead + ".");
    }

    // Materialize the complete canonical tree only after verifying the release.
    // Nested skills and ignored-by-npm support files remain available; plugin
    // mirrors, docs and app assets need not be checked out for an installation.
    run("git", ["-C", tempDir, "sparse-checkout", "set", "--cone", "skills"]);

    // Resolve the exact set once before touching any target. This keeps an
    // unknown/ambiguous --skills value or an empty filter intersection atomic
    // across multi-target installs.
    let installEntries;
    try {
      installEntries = getInstallEntries(tempDir, selectors, requestedSkills);
    } catch (error) {
      console.error(`Error: ${terminalText(error.message)}`);
      process.exitCode = 1;
      return;
    }

    if (opts.installAll) {
      const risks = buildRiskSummary(tempDir, installEntries);
      console.warn("Full catalog risk summary: " + Object.entries(risks).map(([risk, count]) => terminalText(risk) + "=" + count).join(", "));
    }

    if (opts.auditOnly) {
      printAuditReport(auditSkillEntries(tempDir, installEntries), ref);
      return;
    }

    // Preflight every target before mutating the first one. The same plan is
    // printed for --dry-run and acts as the multi-target safety gate for apply.
    let dryRunPlan;
    try {
      dryRunPlan = buildDryRunPlan(ref, targets, installEntries);
    } catch (error) {
      console.error(`Error: ${terminalText(error.message)}`);
      process.exitCode = 1;
      return;
    }

    if (opts.dryRun) {
      printDryRunPlan(dryRunPlan);
      return;
    }

    if (dryRunPlan.targets.some(item => item.replacesRepositoryClone) && !opts.migrateClone) {
      throw new Error("Git checkout protected. Review --dry-run, then use --path with --migrate-clone.");
    }
    console.log(`\nInstalling for ${targets.length} target(s):`);
    for (const target of targets) {
      console.log(`\n${terminalText(target.name)}:`);
      installForTarget(tempDir, target, selectors, installEntries);
    }

    for (const message of getPostInstallMessages(targets, selectors)) {
      console.log(`\n${message}`);
    }
  } catch (error) {
    console.error(`Error: ${terminalText(error.message)}`);
    process.exitCode = 1;
  } finally {
    try {
      if (fs.existsSync(tempDir)) {
        if (fs.rmSync) {
          fs.rmSync(tempDir, { recursive: true, force: true });
        } else {
          fs.rmdirSync(tempDir, { recursive: true });
        }
      }
    } catch (e) {
      // ignore cleanup errors
    }
  }
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  if (["catalog", "stack", "mcp"].includes(argv[0])) {
    require("../lib/aas-v1/cli/main").main(argv).then((code) => { process.exitCode = code; });
  } else {
    main();
  }
}

module.exports = {
  assertSafeDestinationPath,
  resolveInstallManifestPath,
  assertSafeInstallAncestors,
  copyRecursiveSync,
  replaceManagedEntry,
  getPostInstallMessages,
  getTargets,
  buildCloneArgs,
  buildDryRunPlan,
  buildDryRunTargetPlan,
  assertExplicitInstallSelection,
  auditSkillEntries,
  buildRiskSummary,
  buildInstallSelectors,
  getInstallEntries,
  getManagedEntries,
  installSkillsIntoTarget,
  installForTarget,
  isSafeGitRef,
  isOpenCodeStylePath,
  main,
  matchesInstallSelectors,
  normalizeInstallEntry,
  normalizeManifestEntries,
  parseExactSkillArg,
  parseSelectorArg,
  buildAntigravitySelectionMessage,
  printDryRunPlan,
  parseArgs,
  resolveDir,
  printAuditReport,
  pruneRemovedEntries,
  readInstallManifest,
  resolveClonedGitHead,
  resolveExactSkillSelections,
  resolveInstallRef,
  resolveInstallVersion,
  resolveNpmInvocation,
  resolvePublishedGitHead,
  assertClonedReleaseIdentity,
  normalizeExactReleaseVersion,
  writeInstallManifest,
};
