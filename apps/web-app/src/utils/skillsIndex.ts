import type { Skill } from '../types';

const REQUIRED_TEXT_FIELDS = ['id', 'name', 'description', 'category', 'path'] as const;
const OPTIONAL_TEXT_FIELDS = ['source', 'source_repo', 'license', 'license_source', 'date_added'] as const;
const RISK_LEVELS = new Set(['none', 'safe', 'critical', 'offensive', 'unknown']);
const SOURCE_TYPES = new Set(['official', 'community', 'self']);

export function isCatalogSkillId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9._-]{0,199}$/.test(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function hasValidPluginMetadata(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const plugin = value as Record<string, unknown>;
  const targets = plugin.targets as Record<string, unknown> | undefined;
  const setup = plugin.setup as Record<string, unknown> | undefined;
  return Boolean(
    targets
    && setup
    && (targets.codex === 'supported' || targets.codex === 'blocked')
    && (targets.claude === 'supported' || targets.claude === 'blocked')
    && (setup.type === 'none' || setup.type === 'manual')
    && typeof setup.summary === 'string'
    && (setup.docs === null || typeof setup.docs === 'string')
    && isStringArray(plugin.reasons),
  );
}

/** Validate a complete public skills index before any consumer accepts it. */
export function isSkillsIndex(value: unknown): value is Skill[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 10_000) return false;

  const seenIds = new Set<string>();
  return value.every((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const skill = item as Record<string, unknown>;
    if (!REQUIRED_TEXT_FIELDS.every((field) => typeof skill[field] === 'string' && skill[field].length <= 2_000)) return false;
    if (!isCatalogSkillId(skill.id) || seenIds.has(skill.id)) return false;
    seenIds.add(skill.id);

    if (!OPTIONAL_TEXT_FIELDS.every((field) => skill[field] === undefined || typeof skill[field] === 'string')) return false;
    if (skill.risk !== undefined && (typeof skill.risk !== 'string' || !RISK_LEVELS.has(skill.risk))) return false;
    if (skill.source_type !== undefined && (typeof skill.source_type !== 'string' || !SOURCE_TYPES.has(skill.source_type))) return false;
    if (skill.tags !== undefined && !isStringArray(skill.tags)) return false;
    if (skill.former_category !== undefined && (typeof skill.former_category !== 'string'
      || !/^[a-z0-9][a-z0-9&-]{0,63}$/.test(skill.former_category))) return false;
    if (skill.technologies !== undefined && (!isStringArray(skill.technologies)
      || skill.technologies.some((value) => value.length > 59 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
      || new Set(skill.technologies).size !== skill.technologies.length)) return false;
    if (skill.plugin !== undefined && !hasValidPluginMetadata(skill.plugin)) return false;
    return true;
  });
}
