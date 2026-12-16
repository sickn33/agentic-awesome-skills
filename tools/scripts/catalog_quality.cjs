"use strict";

// Static review leads only. Never resolve a Markdown link on the host or load
// code, dependencies, custom YAML tags or URLs named by a guide.
const path = require("node:path");
const fs = require("node:fs");
const { isUtf8 } = require("node:buffer");
const { parseAllDocuments } = require("yaml");
const { sha256 } = require("../lib/aas-v1/canonical-json");
const { MAX_READ_BYTES, readSkillFileBytes } = require("../lib/aas-v1/skill-files");
const { loadBundledCatalog } = require("../lib/aas-v1/catalog");
const { classify, readLedger } = require("./core_review.cjs");

function availability(skills, ledger, exclusions = {}) {
  const { enabled, excluded, pending } = classify(skills, ledger, exclusions);
  const known = new Set(skills.map(s => s.id));
  const unrecorded = pending.filter(row => row.issue === "unreviewed").map(row => row.id).sort();
  const changed = pending.filter(row => row.issue !== "unreviewed").map(row => row.id).sort();
  const absent = [...new Set([...Object.keys(ledger), ...Object.keys(exclusions)])].filter(id => !known.has(id)).sort();
  return { enabled, excluded, changed, absent, discoveryOnly: unrecorded.length, unrecorded };
}

function portable(file) {
  return file.normalize("NFC").toLowerCase();
}

function checkExample(format, source) {
  if (format === "json") JSON.parse(source);
  if (format === "jsonl" || format === "ndjson") {
    for (const row of source.trim().split(/\r?\n/)) JSON.parse(row);
  }
  if (format === "yaml" || format === "yml") {
    // Parse syntax without materializing aliases or constructing application objects.
    if (parseAllDocuments(source, { schema: "core", prettyErrors: false, logLevel: "silent" })
      .some(d => d.errors.length)) throw new Error("YAML syntax");
  }
  if (format === "csv") {
    // Count columns across logical records, respecting escaped quotes and newlines.
    let width, columns = 1, quoted = false;
    const text = source.trimEnd() + "\n";
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '"') {
        if (quoted && text[i + 1] === '"') i++;
        else quoted = !quoted;
      } else if (!quoted && text[i] === ",") columns++;
      else if (!quoted && text[i] === "\n") {
        width ??= columns;
        if (columns !== width) throw new Error("CSV width");
        columns = 1;
      }
    }
    if (quoted) throw new Error("CSV quotation");
  }
}

// Keep every syntax failure visible. These hints separate likely illustrative
// fragments from copyable data without silently accepting malformed input.
function exampleHint(format, source) {
  if (format === "json") {
    const rows = source.trim().split(/\r?\n/);
    if (rows.length > 1 && rows.every(row => {
      try { JSON.parse(row); return true; } catch { return false; }
    })) return "multiple-json-values";
  }
  if (/\.\.\.|…/.test(source)) return "ellipsis";
  if (/\{\{|\{%|<[%A-Za-z][^>]*>/.test(source)) return "template";
  if (/^\s*(?:\/\/|\/\*|#)/m.test(source)) return "comment";
  return "inspect-syntax";
}

function inspectMarkdown(text, file, files, counts, flag, base = path.posix.dirname(file)) {
  const lines = text.split(/\r?\n/);
  let fence;
  for (const [i, line] of lines.entries()) {
    for (const match of line.matchAll(/(?:<skill-dir>|\$SKILL_DIR|\$\{SKILL_DIR\})\/(scripts\/[a-zA-Z0-9_./-]+\.[a-zA-Z0-9]+)/g)) {
      if (!files.has(base + "/" + match[1])) flag("unbundled-script", i + 1);
    }
    if (fence) {
      const close = line.trim();
      if (close.length >= fence.marker.length && close[0] === fence.marker[0] &&
          /^(?:`+|~+)$/.test(close)) {
        const { format, start } = fence;
        fence = undefined;
        if (!["json", "jsonl", "ndjson", "csv", "yml", "yaml"].includes(format)) continue;
        const source = lines.slice(start, i).join("\n");
        if (!source.trim() || source.length > 65536) {
          flag("example-skipped", start);
          continue;
        }
        counts[format] = (counts[format] || 0) + 1;
        try { checkExample(format, source); }
        catch { flag("example-" + format, start, exampleHint(format, source)); }
      }
      continue;
    }
    const opening = /^ {0,3}(`{3,}|~{3,})\s*([^\s]*)/.exec(line);
    if (opening && !(opening[1][0] === "`" && line.slice(line.indexOf("`") + opening[1].length).includes("`"))) {
      fence = { marker: opening[1], format: opening[2].toLowerCase(), start: i + 1 };
      continue;
    }
    if (/^(?: {4}|\t)/.test(line)) continue;
    if (/^Use this skill when you need .+\.\.\.$/.test(line)) {
      flag("truncated-trigger", i + 1);
    }
    const prose = line.replace(/`[^`]*`/g, "code");
    for (const match of prose.matchAll(/\[[^\[\]\n]*\]\((<[^>\n]+>|[^()\s]+)(?:\s+"[^"]*")?\)/g)) {
      let ref = match[1].replace(/^<|>$/g, "").split(/[?#]/)[0];
      if (!ref || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(ref)) continue;
      counts.links++;
      try { ref = decodeURIComponent(ref); }
      catch { flag("link-encoding", i + 1); continue; }
      const resolved = path.posix.join(path.posix.dirname(file), ref).replace(/\/$/, "");
      if (!files.has(resolved)) {
        const outside = resolved !== "skills" && !resolved.startsWith("skills/");
        flag(outside && file.startsWith("skills/") ? "link-outside-catalog" : "link-unresolved", i + 1);
      }
    }
  }
  if (fence) flag("unclosed-fence", fence.start);
}

// Advisory similarity only. Seed candidates with uncommon words to avoid
// comparing every pair. No search ranking or review decisions use this list.
function similarDescriptions(skills) {
  const postings = new Map(), pairs = [];
  const tokens = skills.map(({ description }, index) => {
    const words = new Set(description.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
    if (words.size >= 8) for (const word of words) {
      if (!postings.has(word)) postings.set(word, []);
      postings.get(word).push(index);
    }
    return words;
  });
  for (const [i, words] of tokens.entries()) {
    if (words.size < 8) continue;
    const candidates = new Set();
    for (const word of words) {
      const bucket = postings.get(word);
      if (bucket.length <= 32) for (const j of bucket) if (j < i) candidates.add(j);
    }
    for (const j of candidates) {
      const other = tokens[j];
      if (skills[i].description.trim().toLowerCase() === skills[j].description.trim().toLowerCase()) continue;
      let common = 0;
      for (const word of words) if (other.has(word)) common++;
      const similarity = common / (words.size + other.size - common);
      if (similarity >= 0.8) pairs.push({ ids: [skills[j].id, skills[i].id], similarity });
    }
  }
  return pairs;
}

function audit(root, catalog, ledger, exclusions = {}) {
  const footprints = [];
  const findings = [];
  const aliases = new Map();
  const counts = { skills: catalog.skills.length, files: 0, bytes: 0, markdown: 0, links: 0 };
  const names = new Map(), files = new Set(), groups = new Map();
  function group(code, key, id) {
    if (!key) return;
    const bucket = code + ":" + sha256(key);
    if (!groups.has(bucket)) groups.set(bucket, { code, ids: [] });
    groups.get(bucket).ids.push(id);
  }
  for (const skill of catalog.skills) {
    const base = path.posix.dirname(skill.untrustedContentPath);
    for (const item of skill.untrustedFiles) {
      const file = base + "/" + item.path;
      const key = portable(file);
      if (names.has(key)) findings.push({ code: "portable-collision", file, other: names.get(key) });
      names.set(key, file);
      files.add(file);
      for (let dir = path.posix.dirname(file); dir !== "." && dir !== "/"; dir = path.posix.dirname(dir)) files.add(dir);
    }
  }
  for (const skill of catalog.skills) {
    const { id, untrustedContentPath: guide, untrustedFiles: items } = skill;
    group("same-description", skill.description.trim().replace(/\s+/g, " ").toLowerCase(), id);
    const base = path.posix.dirname(guide);
    const footprint = { id, files: items.length, bytes: items.reduce((sum, f) => sum + (f.size || 0), 0) };
    footprints.push(footprint);
    const manifests = items.filter(f => /(^|\/)(package\.json|requirements\.txt|pyproject\.toml|Cargo\.toml|go\.mod)$/.test(f.path));
    const manifestRefs = new Map(manifests.map(m => [path.posix.basename(m.path), []]));
    for (const item of items) {
      const file = base + "/" + item.path;
      const flag = (code, line, hint) => findings.push({ code, id, file, line, hint });
      counts.files++;
      counts.bytes += item.size || 0;
      if (file.split("/").some(part => /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)|[. ]$|[<>"|?*]/i.test(part))) flag("windows-name");
      if (item.type !== "file") { flag("unreadable-link"); continue; }
      if (item.size > MAX_READ_BYTES) { flag("over-read-limit"); continue; }
      if (!/\.(?:md|json|jsonl|ndjson|yaml|yml|csv)$/i.test(file)) continue;
      const bytes = readSkillFileBytes(root, file);
      if (sha256(bytes) !== item.sha256) throw new Error("Stale catalog inventory: " + JSON.stringify(file));
      if (!isUtf8(bytes)) { flag("invalid-utf8"); continue; }
      const text = bytes.toString("utf8");
      if (!/\.md$/i.test(file)) {
        // TypeScript configurations support comments and trailing commas.
        if (/^tsconfig(?:[.-].+)?\.json$/i.test(path.posix.basename(file))) {
          counts.jsoncSkipped = (counts.jsoncSkipped || 0) + 1;
          continue;
        }
        const format = file.split(".").at(-1).toLowerCase();
        // File reads are already bounded by MAX_READ_BYTES and hash-checked above.
        // JSON parsing is data-only. Retain the tighter cap for YAML and CSV.
        if (bytes.length > 65536 && !["json", "jsonl", "ndjson"].includes(format)) {
          flag("example-skipped");
          continue;
        }
        counts[format] = (counts[format] || 0) + 1;
        try { checkExample(format, text); } catch { flag("file-" + format); }
        continue;
      }
      counts.markdown++;
      inspectMarkdown(text, file, files, counts, flag, base);
      for (const [name, refs] of manifestRefs) {
        if (text.includes(name)) refs.push(item.path);
      }
      if (file !== guide) continue;
      const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
      footprint.guideBytes = item.size;
      footprint.runtimeManifests = manifests.map(m => m.path);
      footprint.mentions = [];
      for (const [topic, pattern] of [
        ["credentials", /\b(?:api[ _-]?key|oauth|credentials?|access[ _-]?token)\b/i],
        ["cost", /\b(?:costs?|pricing|paid|credits?|billing)\b/i],
        ["external-service", /\b(?:external service|cloud service|webhook|remote MCP|hosted API)\b/i],
      ]) if (pattern.test(body)) footprint.mentions.push(topic);
      const alias = /Compatibility alias of `([a-z0-9_-]+)`/i.exec(body);
      if (alias) aliases.set(id, alias[1]);
      group("same-body", body.trim().replace(/\s+/g, " "), id);
      // A statement such as "no API key required" must not contradict itself.
      const noKey = /\b(?:no credentials required|no api key (?:is )?(?:needed|required))\b/gi;
      if (body.match(noKey) &&
          /\b(?:API[_ -]?KEY|ACCESS_TOKEN)\b/i.test(body.replace(noKey, ""))) flag("credential-claims");
      if (/(?:\/Users\/|[A-Z]:[\\/]Users[\\/])[^\s/\\]+[\\/]/.test(body)) flag("host-path");
    }
    // Evaluate after the entire bundle so the result is independent of file order.
    for (const dep of manifests) {
      const refs = manifestRefs.get(path.posix.basename(dep.path));
      if (refs.some(ref => base + "/" + ref === guide)) continue;
      const hint = refs.length ? "mentioned-in-supporting-markdown"
        : /(^|\/)(?:examples?|test-corpus|templates?|boilerplate)\//i.test(dep.path)
          ? "possible-example" : "inspect-setup";
      findings.push({ code: "manifest-not-mentioned", id, file: base + "/" + dep.path, hint,
        references: refs.slice(0, 3) });
    }
  }
  const duplicates = [...groups.values()].filter(g => g.ids.length > 1);
  const ids = new Set(catalog.skills.map(skill => skill.id));
  for (const [id, target] of aliases) {
    if (!ids.has(target)) findings.push({ code: "missing-alias-target", id, target });
  }
  for (const group of duplicates) {
    const targets = new Set(group.ids.map(id => aliases.get(id) || id));
    if (targets.size === 1) group.sharedTarget = [...targets][0];
  }
  return {
    digest: catalog.digest, counts, availability: availability(catalog.skills, ledger, exclusions),
    duplicates, similar: similarDescriptions(catalog.skills), findings,
    footprints: footprints.sort((a, b) => b.bytes - a.bytes),
  };
}

function summarize(report) {
  const { counts, availability: view, duplicates, findings } = report;
  const ids = [...view.changed, ...view.absent].map(id => id.replace(/[^a-zA-Z0-9_.-]/g, "?"));
  return [
    "### Catalog review",
    `${counts.skills} guides, ${counts.files} files, ${counts.markdown} Markdown documents. ${view.enabled} readable on reviewed Core.`,
    `Changed, conflicting or retired decisions (${ids.length}): ${ids.slice(0, 40).join(", ") || "none"}.`,
    `${view.excluded} reviewed exclusions. ${view.changed.length + view.unrecorded.length} pending Core reviews.`,
    `${view.discoveryOnly} IDs without a review record. Check provenance and bundled files before granting access.`,
    ...(view.unrecorded.length ? [
      "<details><summary>Core IDs without fingerprints (discovery only)</summary>", "",
      ...view.unrecorded.map(id => "- `" + id.replace(/[^a-zA-Z0-9_.-]/g, "?") + "`"),
      "", "</details>",
    ] : []),
    `${findings.length} static review leads and ${duplicates.length} identical description/body groups. Run node tools/scripts/catalog_quality.cjs for paths. Run npm run core:review before release. No automatic approval.`,
  ].join("\n");
}

// Compare the full plugin trees only after generating the distribution snapshot.
// A source PR may legitimately carry the preceding release's tracked mirrors.
function checkMirrors(root, catalog, compatibility) {
  const policies = new Map(compatibility.skills.map(s => [s.path, s.targets]));
  const results = {};
  for (const [platform, plugin] of [["codex", "agentic-awesome-skills"], ["claude", "agentic-awesome-skills-claude"]]) {
    const prefix = "plugins/" + plugin + "/";
    const result = { supported: 0, excluded: 0, verifiedFiles: 0, issues: [] };
    const expected = new Map();
    for (const skill of catalog.skills) {
      const base = path.posix.dirname(skill.untrustedContentPath);
      const policy = policies.get(base)?.[platform];
      if (policy === "blocked") { result.excluded++; continue; }
      if (policy !== "supported") throw new Error("Missing compatibility policy: " + JSON.stringify(base));
      result.supported++;
      for (const item of skill.untrustedFiles) expected.set(base + "/" + item.path, item);
    }
    function visit(relative) {
      const directory = path.join(root, prefix, relative);
      if (!fs.lstatSync(directory).isDirectory()) throw new Error("Invalid mirror directory");
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = relative + "/" + entry.name;
        if (entry.isDirectory()) { visit(file); continue; }
        const item = expected.get(file);
        expected.delete(file);
        if (!item || !entry.isFile() || item.type !== "file") {
          result.issues.push({ file, code: "unexpected-or-unsafe" });
          continue;
        }
        const bytes = readSkillFileBytes(root, prefix + file, 64 * 1024 * 1024);
        if (item.size !== bytes.length || sha256(bytes) !== item.sha256) result.issues.push({ file, code: "changed" });
        else result.verifiedFiles++;
      }
    }
    for (const dir of ["plugins", prefix]) {
      if (!fs.lstatSync(path.join(root, dir)).isDirectory()) throw new Error("Unsafe mirror root");
    }
    visit("skills");
    for (const file of expected.keys()) result.issues.push({ file, code: "missing" });
    results[platform] = result;
  }
  return results;
}

function run(root, mirrors = false) {
  const catalog = loadBundledCatalog({ root });
  const ledger = JSON.parse(fs.readFileSync(path.join(root, "apps/core-remote/reviewed-bundles.json"), "utf8"));
  const report = audit(root, catalog, ledger, readLedger(root, "excluded"));
  if (mirrors) {
    const compatibility = JSON.parse(readSkillFileBytes(root, "data/plugin-compatibility.json", 32 * 1024 * 1024));
    report.mirrors = checkMirrors(root, catalog, compatibility);
  }
  return report;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== "--mirrors")) throw new Error("Expected [--mirrors]");
  const report = run(path.resolve(__dirname, "../.."), args.length === 1);
  if (report.mirrors && Object.values(report.mirrors).some(m => m.issues.length)) process.exitCode = 1;
  console.log(JSON.stringify(report, null, 2));
}
module.exports = { similarDescriptions, checkMirrors, audit, availability, checkExample, inspectMarkdown, run, summarize };
