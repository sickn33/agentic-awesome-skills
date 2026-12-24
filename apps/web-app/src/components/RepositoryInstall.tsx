import { useState } from 'react';
import { useLocation } from 'react-router';
import type { Skill } from '../types';
import { catalogVersion, isWebOnly, nestedSkillPaths, releaseCommit, webSkillCommit } from '../utils/catalogRelease';
import { repositoryCommands } from '../utils/installationHandoff';

function Command({ label, text }: { label: string; text: string }) {
  const [status, setStatus] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied.');
    } catch {
      setStatus('Clipboard unavailable. Select the command above to copy it.');
    }
  }
  return <div>
    <textarea aria-label={label} readOnly rows={Math.min(8, Math.ceil(text.length / 52))} value={text} />
    <button type="button" onClick={copy}>Copy {label}</button>
    <span role="status" className="ml-2">{status}</span>
  </div>;
}

export function RepositoryInstall({ skill }: { skill: Pick<Skill, 'id' | 'path'> }) {
  const { search, hash } = useLocation();
  const requested = new URLSearchParams(search).get('release');
  const selected = 'v' + catalogVersion;
  const updated = webSkillCommit(skill.path);
  // The URL may restrict the release. It can never set a command's ref or path.
  const mismatch = requested !== null && (requested !== selected || isWebOnly(skill.path));
  const useWebCommit = requested === null && !!updated;
  const nested = nestedSkillPaths(skill.path, useWebCommit);
  const commands = !mismatch && repositoryCommands(skill, catalogVersion, useWebCommit ? updated : releaseCommit, useWebCommit, nested);
  const releases = 'https://github.com/sickn33/agentic-awesome-skills/releases';
  const previous = requested && /^v\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(requested) ? requested : null;
  return <details id="aas-install" className="installation-handoff scroll-mt-24" open={hash === '#aas-install'}>
    <summary className="cursor-pointer font-semibold">Install from GitHub</summary>
    {!commands ? <p>This page cannot confirm the requested source revision. Check the original path for <code>{skill.id}</code> in
      {' '}<a className="underline" href={previous ? releases + '/tag/' + previous : releases}>GitHub {previous ?? 'releases'}</a>.
      {' '}<a className="underline" href="/docs/getting-started/#if-github-cli-cannot-find-a-skill">Use the matching source ZIP</a> to review the folder.</p>
      : <>
        <p>Review <a className="underline" href={commands.source}>{commands.folder}</a> at
          {' '}<code>{commands.pin.slice(0, 12)}</code>, including scripts, licenses and setup. AAS Core is read-only. This page only copies commands.</p>
        {requested && updated && <p>The web guide has changed since {selected}. Review the linked release files before installing.</p>}
        {useWebCommit && <p>These commands use a source commit newer than {selected}.
          {!isWebOnly(skill.path) && <> <a className="underline" href={`?release=${selected}#aas-install`}>Use the {selected} release instead</a>.</>}</p>}
        <p><strong>1. Fetch it with Git.</strong> From your project, use bash, zsh or PowerShell 7 to stage just this skill for review. Keep the new review checkout out of your commits.</p>
        {nested.length > 0 && <p>This folder contains separate skills. The command excludes those subfolders. Review and select each additional skill separately.</p>}
        <Command key={commands.fetch} label="Git fetch command" text={commands.fetch} />
        <p><strong>2. Review and install.</strong> Inspect <code className="break-all">{commands.localFolder}</code>.
          Check for an existing copy. Copy the whole skill folder into <code>.agents/skills/</code> or use the command below.</p>
        <details className="mt-4">
          <summary className="cursor-pointer font-medium">Show Codex project install command</summary>
          <p>GitHub CLI installs from the reviewed local folder. Local copies have no automatic release updates.</p>
          <Command key={commands.localInstall} label="local install command" text={commands.localInstall} />
        </details>
        {commands.preview && commands.install && <details className="mt-4">
          <summary className="cursor-pointer font-medium">Alternative: use GitHub CLI directly</summary>
          <p>Preview the files first. If GitHub CLI cannot find the folder, use the Git command above.</p>
          <Command key={commands.preview} label="preview command" text={commands.preview} />
          <p>After review, install the same revision in this project.</p>
          <Command key={commands.install} label="Codex install command" text={commands.install} />
        </details>}
        <p><a className="underline" href="/docs/getting-started/#install-one-skill-from-github">Setup, other agents and ZIP downloads</a></p>
      </>}
  </details>;
}
