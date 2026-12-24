// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { webSkillSources } from './web-skill-sources.js';
import { renderSkillBody } from './render-skill-body.js';
import { releaseFileUrl } from '../src/utils/releaseLinks.js';

describe('sources for skills added between releases', () => {
  it('tracks separate nested skills using the selected release or source tree', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-web-nested-'));
    const git = (...args) => execFileSync('git', ['-c', 'user.email=test@example.com', '-c', 'user.name=Test', '-c', 'commit.gpgsign=false', ...args], { cwd });
    const parent = { path: 'skills/main-guide' };
    const child = { path: parent.path + '/group/child' };
    const grandchild = { path: child.path + '/separate' };
    const skills = [parent, child, grandchild];
    try {
      const current = { [parent.path]: [child.path], [child.path]: [grandchild.path] };
      expect(webSkillSources(skills, '1.0.0', cwd)).toMatchObject({ nested: current, releaseNested: current });
      git('init', '--quiet');
      fs.writeFileSync(path.join(cwd, 'skills_index.json'), JSON.stringify([parent]));
      for (const { path: folder } of skills) {
        fs.mkdirSync(path.join(cwd, folder), { recursive: true });
        fs.writeFileSync(path.join(cwd, folder, 'SKILL.md'), 'Guide');
        git('add', 'skills_index.json', 'skills');
        git('commit', '-qm', 'Add guide');
        if (folder === parent.path) git('tag', 'v1.0.0');
      }
      expect(webSkillSources(skills, '1.0.0', cwd)).toMatchObject({ nested: current, releaseNested: {} });
    } finally {
      fs.rmSync(cwd, { force: true, recursive: true });
    }
  });

  it('pins web-only content to HEAD without changing release links, even without local tags', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'aas-web-sources-'));
    const git = (...args) => execFileSync('git', ['-c', 'user.email=test@example.com', '-c', 'user.name=Test', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' }).trim();
    try {
      expect(webSkillSources([{ path: 'skills/released' }], '1.0.0', cwd)).toEqual({ commit: '', updated: [], pending: [] });
      git('init', '--quiet');
      const released = { path: 'skills/released' };
      const recent = { path: 'skills/new-skill' };
      const skills = [released, recent, { path: 'skills/not-committed' }];
      fs.writeFileSync(path.join(cwd, 'skills_index.json'), JSON.stringify([released]));
      fs.mkdirSync(path.join(cwd, released.path), { recursive: true });
      fs.writeFileSync(path.join(cwd, released.path, 'SKILL.md'), 'Previously released');
      git('add', 'skills_index.json', 'skills');
      git('commit', '-qm', 'Release index');
      fs.mkdirSync(path.join(cwd, recent.path), { recursive: true });
      fs.writeFileSync(path.join(cwd, recent.path, 'SKILL.md'), 'New content');
      git('add', 'skills');
      git('commit', '-qm', 'Add skill');
      const commit = git('rev-parse', 'HEAD');
      fs.writeFileSync(path.join(cwd, 'skills_index.json'), JSON.stringify(skills));
      const expected = { commit, updated: [recent.path], pending: [recent.path] };
      expect(webSkillSources(skills, '1.0.0', cwd)).toEqual(expected);
      git('tag', 'v1.0.0', 'HEAD~1');
      expect(webSkillSources(skills, '1.0.0', cwd)).toEqual({ ...expected, releaseCommit: git('rev-parse', 'HEAD~1') });
      expect(releaseFileUrl('note.md', recent.path + '/SKILL.md', false, commit)).toContain('/blob/' + commit + '/skills/new-skill/note.md');
      expect(releaseFileUrl('note.md', released.path + '/SKILL.md', false, '1.0.0')).toContain('/blob/v1.0.0/skills/released/note.md');
      expect(renderSkillBody('[Notes](note.md)', recent.path, 'https://example.com/skill/new-skill/', new Set(), commit)).toContain('/blob/' + commit + '/skills/new-skill/note.md');
      fs.writeFileSync(path.join(cwd, released.path, 'LICENSE'), 'Notice');
      git('add', 'skills');
      git('commit', '-qm', 'Add source notice');
      const withNotice = webSkillSources(skills, '1.0.0', cwd);
      expect(withNotice.pending).toEqual([recent.path]);
      expect(withNotice.updated).toEqual([recent.path, released.path]);
      expect(withNotice.commit).toEqual(git('rev-parse', 'HEAD'));
      expect(releaseFileUrl('../../../outside', recent.path + '/SKILL.md', false, commit)).toBe('');
    } finally {
      fs.rmSync(cwd, { force: true, recursive: true });
    }
  });
});

describe('in-page jumps in skill instructions', () => {
  const render = markdown => renderSkillBody(markdown, 'skills/demo', 'https://example.com/skill/demo/');
  it('resolves explicit IDs and literal empty anchors without enabling raw HTML', () => {
    const body = render('## 1. Example {#demo}\n\n<a id="details"></a>**Details**\n\n<a id="bad" onclick="bad()"></a>Other');
    expect(body).toContain('<h2 id="demo">1. Example</h2>');
    expect(body).toContain('<p id="details"><strong>Details</strong>');
    expect(body).not.toContain('<a id="bad"');
  });
  it('keeps local targets on the page and follows sections split into the linked guide', () => {
    const body = render('[Test](#verify) [Setup](#install)\n\n## Install\n\n## Continue the workflow\n\n[Local guide](references/guide.md)');
    expect(body).toContain('skills/demo/references/guide.md#verify');
    expect(body).toContain('https://example.com/skill/demo/#install');
    expect(render('[Test](#verify)')).toContain('https://example.com/skill/demo/#verify');
  });
});
