# How to install agent skills safely and handle antivirus alerts

Start with the exact source revision and a single skill you can inspect. Read the instructions, support files and license, then preview where the installer would put them. Keep permissions limited to the task. Follow the [GitHub installation guide](getting-started.md#install-and-update-without-npm) for distribution options.

## The trust boundary

A skill is instruction content, not an executable process. Copying a `SKILL.md`
does not itself run the commands it contains. The security boundary changes when
an agent loads those instructions and receives permission to use a shell,
network, credentials, filesystem, browser, MCP server, or other tool.

Treat every community skill and every bundled file as untrusted input until you
have reviewed the exact installed revision. A risk label describes intended
capability; it is not a malware verdict or safety certificate. Repository stars,
contributors, Markdown-only packaging, and a commit pin are not substitutes for
review.

## Review before installation

| Check | What to look for |
| --- | --- |
| Identity | The expected author, repository, release commit, folder and license |
| Files | Commands in Markdown, scripts, linked files, dependencies and external destinations |
| Permissions | Whether the task requires network access, account credentials or changes outside the project |
| Destination | The exact skill directory and any existing files the installer might replace or remove |

For example, [prepare a reviewed checkout](getting-started.md#prepare-the-github-release-checkout) and choose a tag from [GitHub Releases](https://github.com/sickn33/agentic-awesome-skills/releases). Set `AAS_TAG` to that tag and `AAS_COMMIT` to the corresponding full 40-character commit ID. These commands fetch the chosen revision, check its identity and inspect `concise-planning` without executing the downloaded skill. Run the second command only after reviewing the audit.

```bash
node "$AAS_SOURCE/tools/bin/install.js" audit --tag "${AAS_TAG:?}" --commit "${AAS_COMMIT:?}" --skills concise-planning
node "$AAS_SOURCE/tools/bin/install.js" --tag "${AAS_TAG:?}" --commit "${AAS_COMMIT:?}" --skills concise-planning --path ./aas-review --dry-run
```

The audit recursively reads the selected skill directories and reports command,
network, credential, filesystem, privileged, destructive, symlink, and binary
signals. Read the files behind every finding and ask your agent to explain them.
Static pattern matching can miss dangerous logic and can flag legitimate
security examples, so a clean report does not prove safety.

The preview targets a review folder relative to your current directory. For the actual installation, choose the [directory used by your agent](getting-started.md#use-the-installer-from-a-github-checkout), preview again with that destination, and back up any existing work before approving changes.

For external sources, require a full commit pin or immutable release, download
to a temporary review directory, inspect package scripts and every bundled file,
and approve the final copy separately. Do not pipe remote content into a shell or
clone a moving branch directly into an active agent directory.

## If antivirus flags a skill

Security documentation often contains exploit names, commands, or payload
fragments that signature scanners recognize. A detection in Markdown can be a
correct content detection without showing that a Trojan executed. Do not dismiss
it, but distinguish content from activity:

1. Stop the agent and quarantine or move the flagged skill out of active paths.
2. Record the exact file, detector name, package version, and file hash.
3. Review the file and adjacent bundled content without executing anything.
4. Check agent transcripts, shell history, process logs, downloads, persistence
   locations, credential access, and unexpected filesystem or network changes.
5. Run your operating system's trusted security scan. Rotate credentials only
   when exposure or suspicious activity is plausible; reinstall the system when
   forensic evidence or incident-response guidance justifies it, not solely
   because a text signature matched.
6. Report reproducible findings privately through the process in
   [`SECURITY.md`](../../SECURITY.md). Include evidence of execution or impact
   separately from the flagged text.

## Safer operating defaults

- Install only the skills needed for the task when practical.
- Keep agent permissions least-privileged and avoid administrator access.
- Require current-conversation approval for destructive, privileged, financial,
  account-write, credential, publishing, and offensive-security actions.
- Use disposable environments for offensive or untrusted workflows.
- Preserve logs and backups so actions can be audited and reversed where possible.
