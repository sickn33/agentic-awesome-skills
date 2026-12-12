import { defineConfig, searchForWorkspaceRoot } from 'vite';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import refreshSkillsPlugin from './refresh-skills-plugin.js';
import { docsRuntimePlugin } from './scripts/docs-runtime.js';
import { releaseArchiveEntries } from './scripts/release-archive.js';
import archive from './src/data/releases.json' with { type: 'json' };

const releaseNotes = fs.readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8');
const { version } = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

// https://vite.dev/config/
// VITE_BASE_PATH set in CI for GitHub Pages (e.g. /agentic-awesome-skills/); default / for local dev
const base = process.env.VITE_BASE_PATH ?? '/';

export default defineConfig({
  base,
  // Prebundle the same CommonJS tokenizer used by the CLI and MCP in dev too.
  resolve: { alias: { 'aas-search-text': fileURLToPath(new URL('../../tools/lib/aas-v1/normalize.js', import.meta.url)) } },
  optimizeDeps: { include: ['aas-search-text'] },
  define: {
    __CATALOG_COUNT__: JSON.parse(fs.readFileSync(new URL('../../skills_index.json', import.meta.url), 'utf8')).length,
    __DOCS_METADATA__: 'globalThis.__AAS_DOCS_METADATA__',
    __AAS_RELEASE_ENTRIES__: JSON.stringify(releaseArchiveEntries(releaseNotes, version, archive.releases)),
  },
  server: {
    fs: {
      allow: [
        searchForWorkspaceRoot(process.cwd()),
        fileURLToPath(new URL('../../docs/users', import.meta.url)),
      ],
    },
  },
  plugins: [react(), refreshSkillsPlugin(), docsRuntimePlugin()],
});
