// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { renderSkillBody, setRootFallback } from './render-skill-body.js';

describe('initial skill HTML', () => {
  it('includes instructions, tables, code and stable anchors without YAML metadata', () => {
    const html = renderSkillBody('---\nname: sample\nrisk: safe\n---\n# Sample\n\n## When to Use\n\nInspect the full project.\n\n| Input | Output |\n| --- | --- |\n| Code | Review |\n\n```js\nconst value = 1;\n```\n\n[Jump](#when-to-use)', 'skills/sample', 'https://aaskills.tech/skill/sample/');
    expect(html).not.toContain('<h1');
    expect(html).toContain('<h2 id="sample">Sample</h2>');
    expect(html).toContain('<h3 id="when-to-use">When to Use</h3>');
    expect(html).toContain('Inspect the full project.');
    expect(html).toContain('<table>');
    expect(html).toContain('const value = 1;');
    expect(html).toContain('href="https://aaskills.tech/skill/sample/#when-to-use"');
    expect(html).not.toContain('risk: safe');
  });
  it('pins bundle links and images and rejects executable URLs, traversal and raw HTML', () => {
    const html = renderSkillBody('[Guide](references/guide.md)\n\n![Diagram](images/example.png)\n\n[Bad](javascript:alert)\n\n[Escape](../../../../secret)\n\n<script>alert(1)</script>', 'skills/sample', 'https://aaskills.tech/skill/sample/');
    expect(html).toMatch(/github\.com\/sickn33\/agentic-awesome-skills\/blob\/v[\d.]+\/skills\/sample\/references\/guide\.md/);
    expect(html).toMatch(/raw\.githubusercontent\.com\/sickn33\/agentic-awesome-skills\/v[\d.]+\/skills\/sample\/images\/example\.png/);
    expect(html).not.toContain('href="javascript:');
    expect(html).not.toContain('href="https://github.com/secret');
    expect(html).not.toContain('<script>');
  });
});

it('preserves literal replacement tokens from skill instructions when embedding the HTML', () => {
  const body = "<p>$& $' $` $$</p>";
  expect(setRootFallback('<html><div id="root"></div></html>', body)).toBe(`<html><div id="root">${body}</div></html>`);
});

describe('editorial skill references', () => {
  const render = (md) => renderSkillBody(md, 'skills/parent/sample', 'https://example.com/aas/skill/sample/',
    new Set(['sample', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']));
  it('links explicit recommendations once, keeping the rationale, code and hosted base', () => {
    const html = render([
      'Pair this skill with one when both are installed: check the implementation.',
      '## Related Skills',
      '- @one - Already paired',
      '- two (`two`) — Review the output',
      '- @three - Check the input',
      '- @four - Validate',
      '- @five - Export',
      '- @six - Over the cap',
    ].join('\n\n'));
    expect(html.match(/<a href=/g)).toHaveLength(5);
    expect(html).toContain('Pair this skill with <a href="https://example.com/aas/skill/one/">one</a> when');
    expect(html).toContain('<a href="https://example.com/aas/skill/two/">two</a> (<code>two</code>) — Review');
    expect(html).toContain('<a href="https://example.com/aas/skill/three/">@three</a>');
    expect(html).not.toContain('/six/');
  });

  it('leaves ambiguous, missing, existing and self references alone', () => {
    const html = render([
      '- @one - Outside the section',
      '## Related Skills',
      '- @sample - Self',
      '- @missing - Unknown',
      '- @two',
      '- three (`four`) - Mismatch',
      '- @five - Already linked later',
      '- @six - Already referenced',
      '> - @seven - Quoted',
      '```\n- @one - Example\n```',
      '## Other',
      '- @one - Another section',
      '[Existing](https://example.com/aas/skill/five/#usage) and [other][ref]',
      '[ref]: ../six/SKILL.md',
    ].join('\n\n'));
    expect(html.match(/<a href=/g)).toHaveLength(2);
    expect(html).toContain('/five/#usage');
  });
});

it('requires both a reviewed pair and a live catalog destination', async () => {
  const { reviewedTargets } = await import('../src/utils/skillReferences.js');
  const catalog = new Set(['cloudflare-pages', 'cloudflare-workers', 'unrelated']);
  expect([...reviewedTargets('cloudflare-workers', catalog)]).toEqual(['cloudflare-pages']);
  expect(reviewedTargets('constructor', catalog).size).toBe(0);
  expect(reviewedTargets('unrelated', catalog).size).toBe(0);
});
