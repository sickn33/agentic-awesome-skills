# Static catalog review

Use a disposable source checkout with the repository dependencies installed. Generate the preview before comparing files. The tracked release snapshot can legitimately lag behind source changes. Keep generated output out of source PRs.

```sh
npm run chain
npm run check:aas-v1-catalog
node tools/scripts/catalog_quality.cjs --mirrors > catalog-review.json
```

The existing offline catalog check prints a review summary and includes it in the GitHub Actions job summary. The JSON command emits a complete local report. Omit `--mirrors` when the two complete distributions are unavailable. A missing, extra, changed or unsafe file in either full mirror makes the mirror command fail. Target exclusions come from the generated plugin compatibility report. This comparison checks the Codex and Claude directory trees. It does not certify client behavior, marketplace updates or every optional starter pack.

## Check a committed Core change

Run `npm run maintenance:quick-check -- --base origin/main --head HEAD` from a clean branch with dependencies installed. For Core source and test changes, the command runs `npm run chain` in a temporary local clone of that commit. The tests and catalog check share that preview. The command removes the clone on success or failure and leaves your working tree untouched.

When the diff changes the offline snapshot or its generated indexes, Core checks read the committed files directly so generation cannot hide an inconsistent snapshot. Full preflight, CI and exact-head review still apply.

## Read the results

1. **Core availability.** Compare `availability.changed` and `availability.absent` against the previous report. A changed guide, asset or metadata field can leave a skill searchable but unavailable to read. Inspect the complete tree, suitability, provenance and notices under the [Core review rules](../../apps/core-remote/README.md#codex-plugin-update) before changing any fingerprint. Never refresh the ledger mechanically. `discoveryOnly` counts entries without a ledger record. Changed entries are reported separately.
2. **Files and examples.** Inspect the reported line and surrounding text. The scanner checks simple relative Markdown links against the inventory, explicit skill-relative script paths, common Windows filename problems, UTF-8, structured examples and the Core file read limit. Separate invalid examples and placeholders from examples intended to parse. The CSV check compares logical row widths. YAML is parsed without expanding aliases. JSON and JSON Lines are strict. TypeScript configuration files can use JSON with comments and are excluded. Fenced examples and structured files have a 64 KiB inspection budget (UTF-16 code units for inline text). Markdown coverage excludes files above the Core read limit. These heuristics do not validate schemas or parse all Markdown dialects.
3. **Descriptions.** Exact normalized matches and similar descriptions are candidates for reading together. Check explicit alias targets and distinct use cases before editing. For near matches, descriptions need at least eight distinct words, a shared word in at most 32 guides, and a word-set Jaccard similarity of at least 0.8. These values only bound review volume. They do not affect search, selection, acceptance or access.
4. **Dependencies and size.** Inspect `footprints` for aggregate bytes, guide size, common runtime manifests and mentions of cost, credentials or external services. A mention alone cannot establish a requirement. A manifest can belong to a nested example. Verify the setup instructions before proposing a correction. Byte counts are uncompressed file sizes, not token estimates.

Static findings are advisory. A stale digest, broken inventory or failed targeted regression remains an error. Add focused regression cases for confirmed defects, use synthetic fixtures for installer changes and record anything untested. The scanner never executes bundled scripts, follows external URLs, installs dependencies or writes review decisions.

## Reading individual findings

A failed structured block retains its format and line. The `hint` field identifies multiple independently valid JSON lines, an ellipsis, possible template syntax, a comment line or a remaining syntax issue. These are review hints, including when malformed data contains a comment. Check the surrounding instructions before editing. A link outside the catalog may work in a full checkout and fail in a standalone bundle. The scanner reports it separately without inspecting the host. A no-key statement alone does not count as a second mention of an API key.

For manifests absent from the main guide, `references` lists up to three supporting Markdown paths mentioning the same basename. The `hint` distinguishes those mentions, possible examples and remaining setup checks. A mention of `package.json` may concern an unrelated project. Inspect the document and exact manifest before adding installation instructions. Missing mentions are advisory even for a manifest containing only comments.
