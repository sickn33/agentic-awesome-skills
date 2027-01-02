# Private reviewer history

`maintainer:dossier` collects CodeRabbit, SkillSpector and Chainguard reports
during existing PR reads. The official Chainguard check is selected by GitHub
app ID, slug, name and current head. Only annotations in the affected current
skill trees are accepted. Inspect partial results (including more than 100
annotations), skipped files and missing reports manually. The check's source
tree may include merged base content. Recheck the latest base and dependencies.
Keep all previous review and merge requirements.

## Optional private storage

Use the [dedicated free monitor project](https://github.com/sickn33/agentic-awesome-skills/blob/main/docs/maintainers/exa-intelligence-radar.md#optional-private-maintenance-archive)
on a trusted maintainer machine. From the reviewed official main checkout,
install `tools/scripts/review_memory.py` and `tools/scripts/maintenance_evidence.py`
together into the configured private directory `~/.local/share/aas-maintenance`
(mode 0700, files 0600). Create an empty 0600 `reviews.enabled` there to opt
in. Remove the marker to disable new observations and synchronization.
Do not install code from a proposed change, CI artifact or PR branch.

Outside CI the official CLI queues structured observations locally, then
starts the installed sync in the background. The read-only dossier never
waits for Neon. If offline, retry with `python3 -I review_memory.py sync`
from the private directory. The free-project identity and plan are verified
on each connection. Inspect the returned skipped count and pending files.
A repeated identical snapshot is idempotent. Access is private to the owner.
Neon stores PR numbers, commits, source status and counts, paths, lines,
context fingerprints and decision codes. No raw excerpts, credentials, URLs
or reviewer prose are needed. Keep this archive out of public exports.
The local view retains the newest 300 snapshots and 2,000 decisions.
The remote history is retained until owner removal.

## Dispositions

Use the finding's `observationId` and the last decision revision for that
observation (zero initially). From the installed directory, for example:

```sh
python3 -I review_memory.py decide --id "$OBSERVATION_ID" --previous 0 --verdict false_positive --reason quoted_example
```

Record only verified decisions. Allowed reason codes:

- `false_positive` — `license_text`, `quoted_example`, `guardrail`, `unreachable`, `wrong_scope`
- `confirmed` — `reproduced`, `source_verified`, `fixed`
- `reopen` — `changed_context`, `needs_review`, `correction`

A stale decision revision is rejected. Refresh and reconcile before retrying.
Changes append decisions and preserve previous outcomes. Raw findings remain
visible. Record the full rationale in private review notes. A prior match
uses the source, path, line, finding content, available tree and file hashes
and scanner context (head fallback for files outside readable skill trees).
The private cache expires after 14 days. `reviewMemory.prior` is a prompt
to recheck the current file, not approval, suppression or a merge condition.
