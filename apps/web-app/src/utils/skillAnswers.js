import { createElement as h } from 'react';

// Only report the two plugin targets that the published catalog classifies.
// A blocked plugin target says nothing about a manual install.
function targets(skill) {
  const values = skill.plugin?.targets;
  if (!values || ![values.codex, values.claude].every(value => ['supported', 'blocked'].includes(value))) {
    return 'Unspecified';
  }
  return [values.codex === 'supported' && 'Codex', values.claude === 'supported' && 'Claude Code']
    .filter(Boolean).join(' and ') || 'Neither listed target';
}

function setup(skill) {
  const type = skill.plugin?.setup?.type;
  return type === 'manual' ? 'Manual setup' : type === 'none' ? 'No setup listed' : 'Unspecified';
}

const decisions = new Map([
  ['seo-audit', 'Start here when you know traffic has changed but have not isolated the cause. Bring sample URLs and the affected queries.'],
  ['seo-technical', 'Choose this for a page Google cannot fetch, render or index. Start with one URL and its expected canonical.'],
  ['seo-content-auditor', 'Choose this when the page is accessible and you want to check whether the copy answers a particular search.'],
  ['frontend-design', 'Use this to decide layout, hierarchy and visual direction before implementing a screen.'],
  ['frontend-developer', 'Use this when the design is settled and the work involves components, state or responsive behavior.'],
  ['write-design-md', 'Provide a stylesheet and two existing screens. Ask for DESIGN.md rules with a source for each color and spacing value.'],
  ['design-spells', 'Bring one interaction such as saving a form. Compare two feedback patterns before choosing a motion library.'],
  ['animejs-animation', 'Use this when timing and easing are specified. Test the final state with motion disabled.'],
  ['avoid-ai-writing', 'Give the editor a draft and the facts that must survive the edit. Compare every claim before publishing.'],
  ['de-ai-writer', 'Use this for a Chinese draft. Compare the edited Chinese text with the original for names, figures and qualifications.'],
  ['copywriting', 'Bring a verified offer and the action a reader can take. Ask for alternatives that make the same promise.'],
  ['content-creator', 'Supply approved examples and a publishing channel to shape a consistent series of posts.'],
  ['cinetic', 'For a product walkthrough, provide a recording you can share and a list of claims to demonstrate. Check each claim against the final frames.'],
  ['ui-a11y', 'Start with an existing page and a concrete task such as submitting a form with a keyboard.'],
  ['paper-research', 'Use this while building a reading list. Keep the query, inclusion criteria and source identifiers.'],
  ['citation-management', 'Choose this when the reading list exists and you need to organize or reconcile references.'],
  ['scientific-writing', 'Start with checked evidence and a target publication. Verify each claim against the original paper.'],
  ['brainstorming', 'Choose this when the desired behavior or acceptance criteria are still open.'],
  ['writing-plans', 'Start here once the requirements are agreed and the work needs a sequence of testable changes.'],
  ['executing-plans', 'Use this after reviewing an existing plan and deciding where to pause for feedback.'],
  ['data-scientist', 'Use this to investigate a dataset or test a statistical hypothesis before considering deployment.'],
  ['ml-engineer', 'Choose this when the next decision concerns serving, running or maintaining a model.'],
]);

export function SkillAnswer({ skill, description, t = text => text }) {
  return h('section', { className: 'skill-answer', 'aria-labelledby': 'skill-purpose' },
    h('h2', { id: 'skill-purpose' }, t('What does this skill do?')),
    h('p', null, description ?? skill.description),
    decisions.has(skill.id) && h('p', null, decisions.get(skill.id)),
    h('dl', null, ...[
      ['Plugin support', targets(skill)],
      ['Setup', setup(skill)],
      ['Declared risk', skill.risk || 'Unspecified'],
      ['License', skill.license || 'Unspecified'],
    ].map(([label, value]) => h('div', { key: label }, h('dt', null, t(label)), h('dd', null, value)))));
}

export function SkillComparison({ skill, alternatives, renderLink }) {
  if (!alternatives.length) return null;
  const columns = ['Skill', 'Task', 'Plugin support', 'Setup', 'Declared risk'];
  return h('section', { className: 'skill-detail__related skill-comparison', 'aria-labelledby': 'related-skills-title' },
    h('h2', { id: 'related-skills-title' }, 'Similar skills to consider'),
    h('p', null, 'Compare the task and setup before choosing. Suggestions come from editorial comparisons or shared terms. Check each source for permissions and requirements.'),
    h('table', null,
      h('caption', { className: 'sr-only' }, 'Compare ' + skill.id + ' with related skills'),
      h('thead', null, h('tr', null, columns.map(label => h('th', { key: label, scope: 'col' }, label)))),
      h('tbody', null, [skill, ...alternatives].map((item, index) =>
        h('tr', { key: item.id },
          h('th', { scope: 'row' }, index ? renderLink(item) : 'Current · ' + item.id),
          [decisions.get(item.id) || item.description, targets(item), setup(item), item.risk || 'Unspecified'].map((value, i) =>
            h('td', { key: columns[i + 1], 'data-label': columns[i + 1] }, value)))))));
}
