import { applySeoMeta, buildSkillMeta, compileSkillTemplate } from './prerender-routes.js';
import { expect, it } from 'vitest';
import { renderSkillRoutes } from './skill-body-pool.js';

const routes = Array.from({ length: 10 }, (_, index) => `example-${index}`);

async function renderBatch(concurrency) {
  const output = new Map();
  await renderSkillRoutes(routes, async (id, render) => {
    const markdown = `---\nname: ${id}\n---\n# ${id}\n\n## Details\n\n[Jump](#details)\n\n| A | B |\n|---|---|\n| ~~x~~ | ${id} |`;
    output.set(id, await render(markdown, `skills/${id}`, `https://example.com/skill/${id}`));
  }, concurrency);
  expect(output.size).toBe(routes.length);
  return routes.map((id) => output.get(id));
}

it('keeps Markdown bytes and route associations identical across lanes', async () => {
  expect(await renderBatch(2)).toEqual(await renderBatch(1));
});

it('propagates worker errors while shutting down other lanes', async () => {
  await expect(renderSkillRoutes(routes, (_, render) => render(null), 2)).rejects.toThrow(/replace/);
});

it('matches sequential tag replacement for repeated templates and special characters', () => {
  const template = '<head><title>Old</title><meta name="description" content="old"><script type="application/ld+json">{}</script></head>';
  const render = compileSkillTemplate(template);
  for (const name of ['A & B <test>', "O'Brien", 'Cost $$ & $&']) {
    const meta = buildSkillMeta({
      skill: { id: 'example', name, description: 'Try "this" & that.' },
      imageUrl: 'https://example.com/image.png',
      canonicalUrl: 'https://example.com/skill/example',
    });
    expect(render(meta)).toBe(applySeoMeta(template, meta));
  }
});
