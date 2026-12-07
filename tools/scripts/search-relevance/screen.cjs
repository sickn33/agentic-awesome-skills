"use strict";

const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../../..");
const screens = {
  postgresql: /\bpostgre(?:sql|s)(?=\b|\d)|\bpsql\b|\bpgvector\b|\bpostgis\b|\bpg_(?:dump|restore|stat_\w+)\b|\bpgbouncer\b|\b(?:psycopg\w*|asyncpg|supabase|neon)\b/i,
  terraform: /\b(?:terraform|opentofu|terragrunt|hcl)\b|\.tf\b/i,
  playwright: /\bplaywright\b/i,
  "game-design": /\b(?:video.?games?|game (?:development|design|mechanic\w*|econom\w*)|level design|level layout|core (?:gameplay )?loop|skill (?:tree|point)|player progression|gameplay balance|gameplay mechanics|enemy encounters|difficulty curv\w*|quest design|loot tables?|combat system|tilemaps?|playtest\w*|gameplay|unity|godot|unreal engine)\b/i,
};
const files = execFileSync("git", ["ls-files", "-z", "--", "skills/*/SKILL.md"], { cwd: root, encoding: "utf8" })
  .split("\0").filter(Boolean);
const candidates = Object.fromEntries(Object.keys(screens).map((topic) => [topic, []]));
for (const file of files) {
  const content = readFileSync(path.join(root, file), "utf8");
  for (const [topic, expression] of Object.entries(screens)) {
    if (expression.test(file) || expression.test(content)) candidates[topic].push(file);
  }
}
console.log(JSON.stringify({ canonicalFilesScreened: files.length, candidates }, null, 2));
