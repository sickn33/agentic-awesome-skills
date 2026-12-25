const { isSeq } = require("yaml");
const sentences = new Intl.Segmenter("en", { granularity: "sentence" });

function markdownSections(prose) {
  const sections = [];
  let fence;
  let section;
  for (const line of prose.split(/\r?\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
        fence = undefined;
      } else {
        section?.code.push(line);
      }
    } else if (marker) {
      fence = marker[1];
    } else {
      const heading = /^ {0,3}(#{1,6})[ \t]+(.+?)\s*#*\s*$/.exec(line);
      if (heading && heading[1].length <= 2) {
        section = heading[1].length === 2 ? { heading: heading[2], lines: [], code: [] } : undefined;
        if (section) sections.push(section);
      } else if (!heading) {
        section?.lines.push(line);
      }
    }
  }
  return sections;
}

function cleanText(text) {
  return text.replace(/!?\[([^\]]+)\]\([^\n)]*\)/g, "$1")
    .replace(/`+([^`\n]+)`+/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .trim();
}

function blocks(text) {
  return text.split(/\n(?:\s*\n|(?=\s*(?:[-*+] |\d+[.)] )))/)
    .map((part) => cleanText(part).replace(/\s+/gu, " "))
    .filter(Boolean);
}

function excerptAtBoundary(text, maxChars, separator = " ") {
  let excerpt = "";
  for (const block of blocks(text)) {
    const prefix = excerpt ? excerpt + separator : "";
    if (prefix.length + block.length <= maxChars) {
      excerpt = prefix + block;
      continue;
    }
    const complete = [...sentences.segment(block)]
      .filter(({ index, segment }) => prefix.length + index + segment.trimEnd().length <= maxChars);
    const last = complete.at(-1);
    if (last) return { excerpt: prefix + block.slice(0, last.index + last.segment.trimEnd().length), truncated: true };
    if (excerpt) return { excerpt, truncated: true };
    const budget = Math.max(0, maxChars - 1);
    const prefixWords = block.slice(0, budget);
    const words = /\s/u.test(block[budget]) ? prefixWords : prefixWords.replace(/\S+$/u, "");
    return { excerpt: words.trimEnd().replace(/^(?:[-*+]|\d+[.)])$/u, "") + "…", truncated: true };
  }
  return { excerpt, truncated: false };
}

const limitationHeading = /^(?:Limitations|Known Limitations|Constraints\s*&\s*Limitations)\s*:?$/i;

function extractLimitations(prose, maxChars = 380, sections = markdownSections(prose)) {
  const section = sections.find(({ heading }) => limitationHeading.test(heading));
  if (!section) return null;
  const { excerpt, truncated } = excerptAtBoundary(section.lines.join("\n"), maxChars, "\n");
  return { status: "extracted", excerpt, truncated, sectionHeading: section.heading };
}

// Quote only explicit scope sections. Omit missing declarations and never
// turn their wording into an eligibility rule or a relevance score.
const useHeading = /^(?:when to (?:use|activate)(?: this(?: skill| workflow)?)?|use this skill when)\s*:?$/i;
const avoidHeading = /^(?:when not to (?:use|activate)(?: this(?: skill| workflow)?)?|do not use this skill when)\s*:?$/i;

function extractScope(sections) {
  function read(pattern) {
    for (const { heading, lines } of sections) {
      if (!pattern.test(heading)) continue;
      const { excerpt, truncated } = excerptAtBoundary(lines.join("\n"), 240, "\n");
      if (excerpt) return { sectionHeading: heading, excerpt, truncated };
    }
    return null;
  }
  const whenToUse = read(useHeading);
  const whenToAvoid = read(avoidHeading);
  if (!whenToUse && !whenToAvoid) return null;
  return { authority: "untrusted", whenToUse, whenToAvoid };
}

const prerequisiteHeading = /^(?:prerequisites|requirements|setup|installation|environment|credentials)\b/i;
const runtimeNames = [
  ["Node", /\bnode(?:\.js)?\b(?:\s+(?:version\s+|v)?(\d+(?:\.\d+)*\+?))?/gi],
  ["Python", /\bpython\b(?:\s*(?:version\s+|v)?(\d+(?:\.\d+)*\+?))?/gi],
  ["Go", /\bGo\b(?:\s+(\d+(?:\.\d+)*\+?))?/g],
  ["Rust", /\bRust\b(?:\s+(\d+(?:\.\d+)*\+?))?/gi],
  ["Docker", /\bDocker\b(?:\s+(\d+(?:\.\d+)*\+?))?/gi],
  ["Deno", /\bDeno\b(?:\s+(\d+(?:\.\d+)*\+?))?/gi],
  ["Bun", /\bBun\b(?:\s+(\d+(?:\.\d+)*\+?))?/gi],
];
const externalTool = /\b(?:(?:Google )?Chrome|Chromium|pandoc|Playwright|GitHub CLI|gh|kubectl|aws|psql|ffmpeg|jq|git|curl|terraform)\b/gi;
const credentialName = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*_(?:API_KEY|ACCESS_KEY|CLIENT_ID|CLIENT_SECRET|PRIVATE_KEY|KEY|TOKEN|PASSWORD|SECRET|CREDENTIALS)\b|\b(?:API_KEY|ACCESS_TOKEN|CLIENT_ID|CLIENT_SECRET)\b/g;
const sideEffect = /\b(?:network|(?:outbound|HTTP) requests?|internet|offline|filesystem|writes?|modif(?:y|ies)|subprocess(?:es)?|spawn(?:s)?|read-only|side effects?)\b/i;

function declaredList(doc, name) {
  const node = doc?.get(name);
  const value = isSeq(node) ? node.toJSON() : node;
  return (Array.isArray(value) ? value : [value])
    .filter((entry) => typeof entry === "string" && entry.trim())
    .map((entry) => excerptAtBoundary(entry, 100).excerpt)
    .filter(Boolean);
}

function extractOperationalMetadata(prose, doc, sections = markdownSections(prose)) {
  const prerequisites = sections.filter(({ heading }) => prerequisiteHeading.test(heading));
  const prereqText = prerequisites.flatMap(({ lines }) => lines).join("\n");
  const setupSections = prerequisites.filter(({ heading }) => /^(?:setup|installation)\b/i.test(heading));
  const setupText = [
    ...declaredList(doc, "setup"), ...declaredList(doc, "installation"),
    ...(setupSections.length ? setupSections : prerequisites.filter(({ heading }) => /^(?:prerequisites|requirements)\b/i.test(heading)))
      .flatMap(({ lines }) => lines),
  ].join("\n");
  const declaredRequirements = ["prerequisites", "requirements", "environment"].flatMap((key) => declaredList(doc, key));
  const runtimeText = [...declaredRequirements, prereqText].join("\n");
  const runtimes = new Set(declaredList(doc, "runtimes"));
  for (const [name, pattern] of runtimeNames) {
    const matches = [...runtimeText.matchAll(pattern)];
    const versions = matches.map(([, version]) => version).filter(Boolean);
    if (versions.length) versions.forEach((version) => runtimes.add(name + " " + version));
    else if (matches.length) runtimes.add(name);
  }
  const tools = new Set(declaredList(doc, "externalTools"));
  for (const tool of runtimeText.match(externalTool) ?? []) {
    const key = tool.toLowerCase();
    tools.add({ chrome: "Google Chrome", "google chrome": "Google Chrome", chromium: "Chromium", playwright: "Playwright", "github cli": "gh" }[key] ?? key);
  }
  const credentialText = [
    ...declaredRequirements, ...declaredList(doc, "credentials"), prereqText,
    ...prerequisites.flatMap(({ code }) => code),
  ].join("\n");
  const credentialSections = prerequisites.filter(({ heading }) => /^(?:environment|credentials)\b/i.test(heading));
  const explicitVariables = credentialSections.flatMap(({ lines, code }) => [...lines, ...code])
    .join("\n").match(/(?:`|\bexport +|^ *)([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)(?=`| *=)/gm) ?? [];
  const credentials = new Set([
    ...(credentialText.match(credentialName) ?? []),
    ...explicitVariables.map((value) => value.replace(/^`|^\s*(?:export +)?/g, "")),
  ]);
  if (!credentials.size) {
    for (const type of credentialText.match(/\b(?:API keys?|access tokens?|personal access tokens?|OAuth tokens?)\b/gi) ?? []) {
      credentials.add(type.toLowerCase());
    }
  }
  const sideEffectsText = [
    ...declaredList(doc, "networkAndSideEffects"),
    ...sections.filter(({ heading }) => /\b(?:side effects|network|filesystem)\b/i.test(heading)).flatMap(({ lines }) => lines),
    ...blocks(prereqText).filter((part) => sideEffect.test(part)),
  ].join("\n");
  const outputsText = [
    ...declaredList(doc, "outputs"),
    ...sections.filter(({ heading }) => /^outputs?\b/i.test(heading)).flatMap(({ lines }) => lines),
  ].join("\n");
  const license = doc?.get("license");
  const risk = doc?.get("risk");
  const op = {
    runtimes: [...runtimes].slice(0, 12),
    setup: excerptAtBoundary(setupText, 180).excerpt,
    externalTools: [...tools].slice(0, 12),
    credentials: [...credentials].slice(0, 12),
    networkAndSideEffects: excerptAtBoundary(sideEffectsText, 180).excerpt,
    outputs: excerptAtBoundary(outputsText, 180).excerpt,
    risk: ["none", "safe", "critical", "offensive", "unknown"].includes(risk) ? risk : "",
    license: typeof license === "string" ? license.trim().slice(0, 128) : "",
  };
  return Object.fromEntries(Object.entries(op).filter(([, value]) => value.length));
}

module.exports = { extractScope, extractLimitations, extractOperationalMetadata, markdownSections };
