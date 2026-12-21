---
name: mac-maintenance
description: "Find files and verified duplicates on macOS, diagnose disk growth, audit stale Git worktrees and temporary files, inspect startup and app leftovers, and restore approved Trash moves."
category: devops
risk: critical
source: self
source_type: self
date_added: "2026-12-09"
author: sickn33
tags: [macos, storage, diagnostics, maintenance]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/66eae964df7a276b746f40db7d6d73baf755fea9/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2984. Code and third-party material have separate terms."
---

# macOS Maintenance

## When to Use

- Find a file by name, age, or size, or identify byte-for-byte duplicates.
- Explain what uses space on a Mac or external volume, what grew between scans, or what could be reclaimed safely.
- Find removable Git worktrees and temporary files without disturbing active sessions or unpublished work.
- Audit application leftovers, login items, launch agents, or performance before changing anything.
- Move a specific approved file to Trash and leave a receipt that can restore it.

## Prerequisites

Use macOS and Python 3. Run `python3 scripts/mds --help` from this skill's directory, or use the absolute path to the bundled launcher. Trash previews, moves, and restores also require the Apple Swift toolchain. The launcher compiles the bundled helper in a temporary directory. The core workflow runs locally and requires no account.

[DiskPilot](https://github.com/Devanshgoel-123/diskpilot/releases) is an optional graphical alternative. If it is already installed and permitted by macOS, select the requested root and verify the completed scan's root, date, and inaccessible folders. [Mole](https://github.com/tw93/Mole) is an optional CLI for a second estimate. Check `mo --version` and the installed command's help before use. The bundled CLI works independently. Respect Gatekeeper and macOS privacy permissions.

## Read-only diagnosis

Start with `df -k "$HOME"` for home storage, or pass the requested path to `df -k` for another volume. Record available space and keep the scan inside the requested scope.

| Question | Command | What to check |
| --- | --- | --- |
| Find files by name, size, or age | `python3 scripts/mds search "$HOME/Downloads" --name invoice --min-mib 1 --older-days 30 --limit 20` | Filters combine. Age uses modification time. The scan includes hidden files and reports total matches and access errors. |
| Find duplicates | `python3 scripts/mds duplicates "$HOME/Downloads" --min-bytes 1048576` | The scanner groups local regular files by size, samples them, then verifies SHA-256. It collapses hard links, excludes hidden entries, selected dependency folders, common bundles, and cloud placeholders, and reports files that changed or could not be read. |
| Find common storage consumers | `python3 scripts/mds catalog` | The 90-second default budget can be increased with `--budget-seconds`. Count a child marked `included_in` under its parent once. Measure `budget_exhausted` entries separately if they matter. |
| Measure a particular folder | `python3 scripts/mds survey "$HOME/Downloads"` | Reports allocated file bytes. A hard-linked inode is counted once. Check access errors and overlapping paths. |
| Audit Git worktrees | `python3 scripts/mds worktrees "$repo"` | Reports registered paths, Git status, remote-tracking reachability, open-file signals, age, and allocated file bytes. |
| Audit temporary files | `python3 scripts/mds temporaries "$temp_root"` | Ranks temporary items and flags recent content, open handles, Git metadata, backups, other owners, and incomplete measurements. |
| Inspect application leftovers | `python3 scripts/mds residues --app "/Applications/Example.app"` | Match by bundle ID when available. Review name-only matches and shared containers before drawing conclusions. |
| Inspect startup or performance | `python3 scripts/mds startup --live` or `python3 scripts/mds health "$HOME" --interval 2` | Confirm live service state and examine the volume, snapshots, memory pressure, and load before proposing changes. |

Use Spotlight for indexed text searches within the requested scope. The name scanner reads metadata. Ask before opening cloud placeholders. Duplicate results include APFS hints in `storage_by_path` where available. Show every independent copy and identify the keeper. Shared blocks, surviving hard links, snapshots, and purgeable space limit how confidently you can estimate physical recovery.

For System Data, check local Time Machine snapshots, iOS backups, and Docker or VM disk images. For projects, distinguish caches, dependencies, simulators, toolchains, and local models by current use and rebuild cost. Inspect Docker only after confirming the context is local. Review containers, mounts, and volumes before proposing an action. Inspect AI transcripts only if requested and omit secret values from results.

For a second estimate with Mole, choose a relevant supported dry run such as `mo clean --dry-run` or `mo installer --dry-run`. Read the active exclusions. Count overlapping paths once and use measured children as a lower bound when a parent has no size. Check the actual selection again before authorizing any cleanup in a separate tool. See [the maintenance guide](references/maintenance.md) for app removal, startup, performance, and external volumes.

## Worktrees and temporary files

Use these audits when storage keeps filling, especially if agent sessions create many checkouts or temporary Git directories. Start with one repository or one explicitly selected temporary root. Follow [the worktree and temporary file guide](references/worktrees-and-temporaries.md) before proposing a removal. Candidates still need an ownership and activity check, and a fresh audit of the approved path.

## Compare storage over time

Pass `--snapshot` a new private JSON path outside the scanned root. Later, run the same survey with `--compare` pointing to that baseline. Add `--html` with a new destination outside the scanned root for an offline report. Compare the same root and volume, and flag partial coverage in either scan.

## Move or restore an approved file

1. Show the absolute path, measured size, reason, likely impact, and proposed action. Keep documents, source repositories, credentials, agent history, browser profiles, cloud libraries, and databases out of cleanup proposals unless the user specifically requests a supported recovery or maintenance operation. Start with read-only checks and get approval for each exact candidate.
2. Run `python3 scripts/mds preview "$path"` before approval and retain the token with the candidate. Verify the approved selection, volume, file identity, and whether a process is using it before applying the move. Skip changed candidates.
3. For an approved regular file, use `python3 scripts/mds trash "$path" "$token"`. For a duplicate, use `python3 scripts/mds trash-duplicate "$path" "$token" "$keeper"` so the helper verifies the retained copy has a different inode, equal contents, and stable identity. Keep at least one independent copy.
4. The helper records intent before calling the macOS Trash API and returns a private receipt under `~/Library/Application Support/mac-disk-search/Receipts`. Report the receipt path. If it is pending or the result is uncertain, check the original path and Trash before any retry.
5. Restore an approved move with `python3 scripts/mds restore-receipt "$receipt"`. The helper checks the file's identity and refuses to overwrite an occupied destination. Verify the returned path and remeasure the same volume with `df -k`. Report moved bytes and available space separately. Emptying Trash requires reviewing its actual contents and getting separate approval.

For custom exclusions, use `~/Library/Application Support/mac-disk-search/keep-paths.txt` with one literal absolute or `~/` path per line. Each entry protects that path and its descendants. Use the data owner's maintenance procedure for whole directories. For an approved external-volume move outside the helper's scope, use Finder.

## Examples

- **“Which files in Downloads exceed 500 MiB?”** Run `python3 scripts/mds search "$HOME/Downloads" --min-mib 500` and report matching paths, sizes, and any access gaps.
- **“What grew this week?”** Compare a prior private snapshot with a new survey of the same volume and folder. Report the largest measured changes and any coverage gaps.
- **“Can I free space from old worktrees or temp folders?”** Run the two read-only audits against the named repository and temp root. Report exact candidate paths, evidence of inactivity, and any paths held for local work or recovery.
- **“Trash one of these two exports.”** Verify the two independent copies, show the selected path and keeper, obtain approval, then use the duplicate-specific move and report the receipt.

## Limitations and side effects

- Search, catalog, and survey measurements depend on accessible metadata. Duplicate checks also read matching local files. Missing APFS metadata or partial coverage prevents a reliable estimate of physical recovery.
- The Trash helper handles individual regular files inside the user's home, rejects indirect paths and common protected data, and requires a viable open-file check. The token binds the previewed path and file state. It is not a substitute for user approval.
- Local reports and receipts may contain private paths. Keep them private and outside the scanned root when possible. Keep any external assistant or cloud integration off unless explicitly requested.

## Sources

Original skill by Niccolò Lucioli (@sickn33). The storage target catalog adapts path rules from [Juba Kitiashvili's mac-storage-cleaner](https://github.com/JubaKitiashvili/mac-storage-cleaner/tree/e680613523f2557e3f5aebd422eb5efff6ab42d9) and [Yiqi Feng's CleanMyMac](https://github.com/fengyiqicoder/CleanMyMac/tree/d2485b07546aa3e927342076cd9966aac60e2910). The bundled catalog measures paths with local classifications. See the [mac-storage-cleaner license](references/storage-targets-LICENSE) and [CleanMyMac license](references/storage-targets-feng-LICENSE).
