# Apache Iceberg Retention Spec Semantics vs. Engine Behavior

## 1. Specification Properties & Reference Fields

Iceberg resolves snapshot expiration rules from per-ref fields (`refs.<name>`) down to table `properties`, then to specification defaults (only when absent — invalid or explicit `null` configured values must fail validation rather than silently defaulting):

| Setting | Scope | Spec Default (when unset) | Notes |
| --- | --- | --- | --- |
| `max-snapshot-age-ms` / `history.expire.max-snapshot-age-ms` | Branches (`main` and named branches) | `432000000` (5 days) | Maximum snapshot age before eligibility for expiration (`age <= max-snapshot-age-ms` stays retained). |
| `min-snapshots-to-keep` / `history.expire.min-snapshots-to-keep` | Branches (`main` and named branches) | `1` | Minimum recent ancestors retained along the branch regardless of snapshot age. |
| `max-ref-age-ms` / `history.expire.max-ref-age-ms` | Non-`main` branches and tags | Infinite (`Long.MAX_VALUE`) | Maximum age of the reference itself before expiration removes the reference (`age > max-ref-age-ms`). **`main` never expires.** |

## 2. Per-Reference Protection vs. Contiguous Surviving Ancestry

- **Tags (`type: "tag"`):** Protect only their target `snapshot-id`. However, if a tag protects an ancestor snapshot on `main` that fell outside `main`'s `max-snapshot-age-ms`, that snapshot remains in the **union of retained snapshots**, so `main`'s contiguous surviving rollback chain still includes it.
- **Branches (`type: "branch"`):** Walk `parent-snapshot-id` independently per active branch (`min-snapshots-to-keep` + `max-snapshot-age-ms`). Extending a diverging branch's `min-snapshots-to-keep` across a shared ancestor keeps that ancestor alive for `main`'s rollback boundary too. Note that `surviving_main_ancestry` models **contiguous retained lineage in `snapshots[]` only**, whereas SQL timestamp-based time travel (`AS OF TIMESTAMP`) also depends on `snapshot-log` entries and physical data/manifest file availability.
- **Materially incomplete/corrupt metadata vs. historical ancestry gaps:** Validate reference `type in {"branch", "tag"}` **before** ref-expiry evaluation (so expired refs with bogus types still fail), and inspect all supplied `snapshots[]` entries for cycles (`99 -> 99`), missing/invalid `timestamp-ms`, duplicate IDs, missing active heads, invalid retention properties, or partial `refs` missing `main` — marking all of those **indeterminate (`None`)**. By contrast, when a child snapshot's older `parent-snapshot-id` is absent from `snapshots[]` while active heads and schema fields remain valid, report it as a **historical ancestry gap** (distinguishing legitimate prior snapshot expiration from broken active heads or malformed exports) rather than falsely labeling every post-expiration gap as metadata corruption.

## 3. Spec-Derived Estimate vs. Actual Engine Behavior

A read-only assessment of `metadata.json` produces a **specification estimate only**, not proof of engine execution, safe deletion, or byte savings:

- **`gc.enabled=false`:** Documented Apache Iceberg implementations (such as `BaseExpireSnapshots` / `RemoveSnapshots` in Spark/Java) **reject `expire_snapshots` altogether** (`ValidationException: Cannot expire snapshots: GC is disabled`) to avoid removing snapshot history while shared files cannot be safely collected. Do not assume an engine will silently expire metadata while leaving files intact.
- **Runtime procedure arguments override table defaults:** Spark `CALL catalog.system.expire_snapshots(older_than => ..., retain_last => ...)` and Trino `EXECUTE expire_snapshots(retention_threshold => ...)` override `history.expire.*` table properties for that execution.
- **Data-file sharing & storage savings:** Retention metadata identifies snapshot IDs, not shared manifest/Parquet file graphs. Deleting a snapshot metadata entry does not guarantee file deletion or exact byte savings when live snapshots still reference those files.
- **Orphan-file & metadata cleanup:** `remove_orphan_files`, `write.metadata.delete-after-commit.enabled`, and `write.metadata.previous-versions-max` operate outside snapshot-ref retention.
