import { skillSnippets } from '../data/skillSnippets.js';

// Keep the first useful information in snippets; do not prepend dates or boilerplate.
export function buildSkillDescription(skill) {
  const description = String(skill.description || '').replace(/\s+/gu, ' ').trim();
  const editorial = skillSnippets[skill.id];
  if (editorial && editorial.source === description) return editorial.snippet;
  const name = String(skill.name || skill.id || 'this skill').replace(/\s+/gu, ' ').trim() || 'this skill';
  let text = description || `Explore ${name}: reusable instructions for AI coding agents.`;
  if (description && skill.id && Array.from(description).length < 100) {
    const end = /[.!?。！？]$/u.test(description) ? '' : '.';
    const details = [
      `Review the instructions, source and permissions for @${skill.id} before installing it in your agent.`,
      `Read the @${skill.id} instructions and check the source before installation.`,
      `Review the @${skill.id} skill in AAS.`,
      'Check the skill instructions and source before installation.',
    ];
    const note = details.find(value => Array.from(description + end + ' ' + value).length <= 160);
    if (note) text = description + end + ' ' + note;
  }
  const characters = Array.from(text);
  if (characters.length <= 160) return text;
  const prefix = characters.slice(0, 159).join('');
  const wordBoundary = prefix.lastIndexOf(' ');
  return `${(wordBoundary >= 80 ? prefix.slice(0, wordBoundary) : prefix).trimEnd()}…`;
}

const examples = [
  {
    ids: ['avoid-ai-writing', 'content-creator', 'copywriting'],
    label: 'Compare editing, copywriting and brand content skills',
    path: '/docs/marketing-skills/#which-writing-skill-fits-my-draft',
  },
  {
    ids: ['analytics-tracking', 'page-cro', 'ab-test-setup'],
    label: 'Check what 40 clicks and 12 bookings tell you',
    path: '/docs/marketing-skills/#worked-example-with-a-workshop-signup-page',
  },
  {
    ids: ['systematic-debugging', 'test-driven-development'],
    label: 'Compare debugging and testing on the same bug',
    path: '/docs/choosing-agent-skills/#how-do-i-compare-two-candidates',
  },
];

export function exampleForSkill(id) {
  return examples.find(example => example.ids.includes(id));
}
