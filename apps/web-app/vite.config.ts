import { researchPlugin } from './scripts/research.js';
import { webSkillSources } from './scripts/web-skill-sources.js';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import refreshSkillsPlugin from './refresh-skills-plugin.js';
import { docsRuntimePlugin } from './scripts/docs-runtime.js';
import { releaseArchiveEntries } from './scripts/release-archive.js';
import archive from './src/data/releases.json' with { type: 'json' };

const skills = JSON.parse(fs.readFileSync(new URL('../../skills_index.json', import.meta.url), 'utf8'));
const releaseNotes = fs.readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
const { version } = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
// Ship the browser's release list immediately. Keep the archived bodies in
// the original, versioned JSON asset until someone opens or searches them.
const archiveHeaders = {
  fetchedAt: archive.fetchedAt,
  releases: archive.releases.map((release, index) => ({
    ...release, body: index === 0 ? release.body : undefined,
  })),
};

// https://vite.dev/config/
// VITE_BASE_PATH set in CI for GitHub Pages (e.g. /agentic-awesome-skills/); default / for local dev
const base = process.env.VITE_BASE_PATH ?? '/';

export default defineConfig({
  base,
  // Prebundle the same CommonJS modules used by the CLI and MCP in dev too.
  resolve: { alias: {
    'aas-search-text': fileURLToPath(new URL('../../tools/lib/aas-v1/normalize.js', import.meta.url)),
    'aas-evidence-trace': fileURLToPath(new URL('../../tools/lib/aas-v1/evidence-trace.js', import.meta.url)),
  } },
  optimizeDeps: { include: ['aas-search-text', 'aas-evidence-trace'] },
  define: {
    __CATALOG_COUNT__: skills.length,
    __AAS_WEB_SKILLS__: JSON.stringify(webSkillSources(skills, version)),
    __DOCS_METADATA__: 'globalThis.__AAS_DOCS_METADATA__',
    __AAS_RELEASE_ENTRIES__: JSON.stringify(releaseArchiveEntries(releaseNotes, version, archive.releases)),
    __AAS_ARCHIVE_HEADERS__: JSON.stringify(archiveHeaders),
  },
  server: {
    fs: {
      allow: [
        searchForWorkspaceRoot(process.cwd()),
        fileURLToPath(new URL('../../docs/users', import.meta.url)),
      ],
    },
  },
  plugins: [react(), refreshSkillsPlugin(), docsRuntimePlugin(), researchPlugin()],
});
