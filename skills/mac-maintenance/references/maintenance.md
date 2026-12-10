# App removal, startup, performance, and external volumes

## Remove one application

1. Identify the installed bundle, vendor, and official uninstaller if available. Use the vendor or administrator procedure for managed software, drivers, system extensions, and security tools. For Homebrew-managed apps, confirm the exact cask with `brew list --cask`.
2. Run `python3 scripts/mds residues --app "/Applications/Example.app" --spotlight`. If already removed, pass `--bundle-id com.example.App --name Example` instead. Review exact bundle-name matches, name-only matches, and shared containers. Check entitlements for sibling bundles before acting on shared data. Ask about preferences, projects, licenses, and data that may need export.
3. If the installed Mole supports it, use its app listing and uninstall dry run. Present the exact app, leftovers, data to keep, and loaded services. Follow the selected uninstall procedure only after approval. If the tool cannot preserve the approved selection, stop before confirmation. Use the agreed Homebrew path for managed casks. Avoid options that also remove user data or bypass Trash by default.
4. Inventory the bundle ID and service state again. Report the removed app, intentional keeps, remaining files, errors, and any logout needed. An empty Spotlight result alone is inconclusive.

## Startup and background agents

Run `python3 scripts/mds startup --live`. The inventory checks known launchd plists in the GUI and system domains and queries macOS background items. A missing executable is only a signal. Check app relocation, unmounted volumes, programs found through PATH, and managed installations first. Report labels and status without exposing service arguments or environment variables.

For a requested user-agent change, record the exact plist, label, GUI domain, loaded state, and `launchctl print-disabled` result. Explain the specific action and reversal before approval. For that service only, `launchctl bootout` unloads it and `launchctl disable` persists the disabled state. To restore an initially enabled, loaded service, use `enable` and `bootstrap` with the original plist as applicable. Verify with `launchctl print`. Manage Login Items through macOS or the app's settings. Avoid global resets. System-wide changes require the appropriate administrator procedure.

## Performance and storage

Run `python3 scripts/mds health "$root" --interval 2`. Two short samples can point to disk pressure, memory pressure, or load. For persistent slowness, compare repeated samples from the installed Mole's `mo status --json` if supported, or from `memory_pressure -Q`, `vm_stat`, `iostat`, and `df`. Identify the bottleneck before recommending cleanup. For build caches, record the cost of the next build or download. For a storage target, rank candidates by plausible recovery, risk, and reversibility. Stop when the measured target is met.

For external volumes, use `diskutil info -plist` with the verified volume identifier to record the filesystem, mountpoint, capacity, and read-only state. Scan one root at a time. APFS snapshots and clones, sparse files, and cloud files can make logical size much larger than recoverable space. In duplicate output, unavailable `storage_by_path` values indicate incomplete metadata. Shared APFS blocks offer no guaranteed recovery.

For periodic comparisons, use the same volume and root with private snapshots stored outside it. Schedule read-only scans only when requested. Keep a limited history and distinguish net growth from paths moving between directories. For Docker, verify the local context and current use of images, mounts, and volumes. Avoid a broad prune. For simulators, compare runtimes, devices, and active projects before targeting a device UUID.

## Optional Mole history

Use `mo history --json --limit 20` if supported by the installed version. Keep its operation history distinct from the bundled helper's Trash receipts.
