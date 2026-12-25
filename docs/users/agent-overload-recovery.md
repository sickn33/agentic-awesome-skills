# How to prevent agent context overload and recover in Antigravity

Keep the searchable library separate from the instructions loaded into each conversation. If an agent starts truncating messages after a large installation, compare the same short task in fresh sessions with and without those newly enabled skills. Preserve local changes before moving any folders.

## How can I tell whether skills caused the problem?

Record the error and the active skill directories. Disable the new pack through your client's settings if possible, restart the client and repeat the same request. If the problem persists with the pack disabled, check the size of the conversation, attached files and tool output before changing other folders.

In Antigravity, an error may mention truncation, context conversion or a trajectory that cannot be converted. The stronger clue is a crash that you can reproduce only when the large skills folder is present.

## Linux and macOS fast path

The [Antigravity activation script](../../scripts/activate-skills.sh) manages a live directory and a backing library. Its default `~/.agents/skills` directory may be shared with other clients. Check those paths, review the script and back up personal skills outside both directories first.

1. Fully close Antigravity.
2. Open a [reviewed checkout](getting-started.md#prepare-the-github-release-checkout) and inspect the skills you plan to activate. Before running any example, verify that the wrapper uses `tools/scripts/activate_skills.cjs` and supports `--dry-run`. Older scripts may change files immediately.
3. With Node.js 22 or later, preview the exact skill IDs or named bundles first. Both the shell and Windows batch wrappers use the same local helper without installing packages. Inspect the active directory, library and proposed archive. Omit `--clear` to keep your current skills.

```bash
./scripts/activate-skills.sh --dry-run --clear systematic-debugging
```

An exact local skill ID takes precedence over a bundle alias. For example, `python-pro` selects one skill. To preview the full Python bundle, use `./scripts/activate-skills.sh --dry-run aas-python-api-builder`.

After approving the archive and selection, remove only `--dry-run`. The helper copies only missing selected skills to `~/.agents/skills_library`. It archives the whole active directory before replacing it with the requested selection. A missing skill stops activation before any archive or library copy. Existing library entries stay intact. The helper uses the reviewed checkout first, then the library or active copy when a skill is missing from the checkout. Check the script's output and the files it activated. Restart Antigravity and repeat the original short task.

If you use a custom path, check the script's `AG_BASE_DIR`, `AG_SKILLS_DIR`, `AG_LIBRARY_DIR` and `AG_REPO_SKILLS_DIR` settings before running it.

## Windows recovery

If Windows keeps reopening a broken Antigravity session, follow the [Windows recovery guide](windows-truncation-recovery.md) for backup and cleanup steps.

## Prevention tips

- In Codex or Claude Code, [use the local catalog](aas-core.md) to inspect candidates before installing them. A searchable entry needs no active skill folder.
- In a custom host, [load the manifest](discovery-manifest.md) and fetch the instructions needed for the current task on demand.
- Restore reviewed skills in stages and repeat the same check. Record the first change that reproduces the problem.
