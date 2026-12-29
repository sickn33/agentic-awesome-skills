// Browse alternatives outside the author's Markdown. A category alone is too
// broad to justify a suggestion, especially for uncategorized skills.
const generic = new Set(('the for and with from when this that your use best practices guide expert skills skill patterns tools automation ' +
  'creator mastery builder principles professional manager development integration framework tutorial').split(' '));

function terms(text) {
  return new Set((text.toLowerCase().replace(/https?:\/\/\S+/g, '').match(/[\p{L}\p{N}]+/gu) || [])
    .filter(term => term.length >= 3 && !generic.has(term) && !/^\d+$/.test(term)));
}

// Offer a specific next task only where it complements the current one.
// These prompts live outside authors' instructions and never launch a tool.
const taskLinks = new Map([
  ['internal-comms-anthropic', { id: 'internal-comms', label: 'Open the main internal communications guide' }],
  ['internal-comms-community', { id: 'internal-comms', label: 'Open the main internal communications guide' }],
  ['reel-zach-3d-films', { id: 'reel-zach-d-films', label: 'Open the full cartoon explainer workflow' }],
  ['avoid-ai-writing', { id: 'de-ai-writer', label: 'Editing Chinese text? See de-ai-writer' }],
  ['de-ai-writer', { id: 'avoid-ai-writing', label: 'Review repetitive prose with avoid-ai-writing' }],
  ['expo-deployment', { id: 'eas-app-stores', label: 'Check signing and store submission requirements' }],
  ['expo-dev-client', { id: 'upgrading-expo', label: 'Fix dependency issues during an Expo SDK upgrade' }],
  ['devcontainer-setup', { id: 'devcontainers-nix', label: 'Compare Dev Containers with Nix and Devbox' }],
  ['codex-subagent', { id: 'codex-profiles', label: 'Keep separate Codex profiles for different projects' }],
  ['selenium-skill', { id: 'robot-framework-skill', label: 'Prefer keyword-driven tests? Explore Robot Framework' }],
  ['high-end-visual-design', { id: 'design-spells', label: 'Explore examples of interface micro-interactions' }],
  ['unity-developer', { id: 'unity-ai-game-creator', label: 'Plan a Unity scene and its assets from a game idea' }],
  ['gpu-server-management', { id: 'remote-gpu-trainer', label: 'Plan checkpoints and shutdown for a remote training job' }],
  ['fal-image-edit', { id: 'photopea-embedded-editor', label: 'Need manual editing controls? Embed Photopea in a web app' }],
  ['debugger', { id: 'falsify', label: 'Test what would disprove your root-cause hypothesis' }],
]);

export function relatedTask(id, catalog) {
  const match = taskLinks.get(id);
  return match && catalog.has(match.id) ? match : undefined;
}

// These groups answer a specific choice a reader can make. Only show
// available alternatives and never repeat an author's reviewed links.
const choices = new Map();
for (const group of [
  ['seo-audit', 'seo-technical', 'seo-content-auditor'],
  ['frontend-design', 'frontend-developer', 'ui-a11y'],
  ['write-design-md', 'design-spells', 'animejs-animation'],
  ['avoid-ai-writing', 'copywriting', 'content-creator'],
  ['paper-research', 'citation-management', 'scientific-writing'],
  ['brainstorming', 'writing-plans', 'executing-plans'],
  ['data-scientist', 'ml-engineer'],
]) {
  for (const id of group) choices.set(id, group.filter(other => other !== id));
}

export function buildSimilarSkills(skills) {
  // Index once per catalog. Shared rare terms carry more weight. A name or
  // explicit tag counts more than a passing mention in the description.
  const index = new Map();
  const items = new Map();
  for (const skill of skills) {
    const key = terms([skill.id, ...(skill.tags || [])].join(' '));
    const tokens = terms((skill.description || '').slice(0, 360));
    const parts = skill.id.split('-');
    for (let i = 1; i < parts.length; i++) {
      const phrase = parts[i - 1] + '-' + parts[i];
      if (phrase !== 'best-practices') key.add(phrase);
    }
    const namesTopic = tokens.has(parts[0]) || skill.tags?.some(tag => tag.toLowerCase() === parts[0]);
    const topic = namesTopic ? parts[0] : '';
    const entry = { skill, topic, weights: new Map(), norm: 0 };
    items.set(skill.id, entry);
    for (const word of new Set([...key, ...tokens])) {
      if (!index.has(word)) index.set(word, []);
      index.get(word).push(entry);
      entry.weights.set(word, (key.has(word) ? 2 : 0) + Number(tokens.has(word)));
    }
  }
  for (const [word, group] of index) {
    // Suppress boilerplate and reduce the penalty for names unique to one
    // entry. Words with no peers only contribute to the vector length.
    const common = group.length === skills.length || group.length > Math.max(12, skills.length * 0.045);
    const weight = common ? 0 : Math.log(1 + skills.length / group.length);
    for (const entry of group) {
      const value = weight * entry.weights.get(word);
      entry.norm += value * value * (group.length === 1 ? 0.1 : 1);
      if (!weight || group.length === 1) entry.weights.delete(word);
      else entry.weights.set(word, value);
    }
  }

  return function similarSkills(id, linked = new Set()) {
    const current = items.get(id);
    if (!current) return [];
    const curated = (choices.get(id) || []).filter(other => items.has(other) && !linked.has(other));
    if (curated.length) return curated.map(other => items.get(other).skill);
    if (!current.norm) return [];
    const candidates = new Map();
    const alternative = relatedTask(id, items);
    for (const [word, value] of current.weights) {
      for (const other of index.get(word)) {
        if (other !== current && other.skill.id !== alternative?.id && !linked.has(other.skill.id)) {
          let match = candidates.get(other);
          if (!match) {
            match = { dot: 0, terms: 0, sharedTopic: false };
            candidates.set(other, match);
          }
          match.dot += value * other.weights.get(word);
          match.terms++;
          if (current.topic === word && other.topic === word) match.sharedTopic = true;
        }
      }
    }
    // Weighted cosine similarity. Category only breaks close matches. Omit
    // weak matches instead of filling the last slot with a generic result.
    return [...candidates]
      // A single word like “projection” can describe unrelated tasks. Only
      // accept it alone when both IDs start with it and their descriptions or tags confirm it.
      .filter(([, match]) => match.terms >= 2 || match.sharedTopic)
      .map(([other, { dot }]) => {
        const same = current.skill.category && current.skill.category !== 'uncategorized'
          && current.skill.category === other.skill.category;
        const similarity = dot / Math.sqrt(current.norm * other.norm);
        return { skill: other.skill, score: similarity * (same ? 1.2 : 1) };
      })
      .filter(match => match.score >= 0.27)
      .sort((a, b) => b.score - a.score || a.skill.id.localeCompare(b.skill.id, 'en'))
      .slice(0, 3)
      .map(({ skill }) => skill);
  };
}
