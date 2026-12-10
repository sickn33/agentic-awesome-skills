# Release process

Read the [maintenance contract](maintenance-contract.md) for provenance, candidate validation and the full-release-alignment gate.

1. Verify the [completed source cycle](maintenance-cycle.md) on exact current main. Prepare the changelog and run `npm run release:prepare -- X.Y.Z --state-dir /absolute/private/cycle` from that clean checkout. The release PR refreshes distribution snapshots, plugin mirrors, bundles, metadata and credits. Preparation commits and seals the release tree, packs it, and runs the complete test suite against that candidate before pushing.
2. Review and merge the release PR through `merge:batch`. Exactly one owner-authored merged release PR must identify the version.
3. Check out the immutable merged release commit and run `npm run release:publish -- X.Y.Z`. The publisher verifies protected-main ancestry, exact-commit CI and CodeQL, and the sealed snapshot. It creates or reuses the immutable tag and requires a successful distribution candidate for that tag and commit before creating the GitHub Release. Recheck live security alerts before publication.
4. `distribution-candidate.yml` builds the tarball and site once and tests the packed product on Linux and Windows with Node 22 and 24. Pages uses the candidate's verified site bytes. GitHub Release and Pages are the default public target.
5. Run `npm run release:finalize -- X.Y.Z /absolute/private/finalization` using a private state directory. The resumable finalizer dispatches release Pages, both protected legacy sync passes and hosted verification. Follow [release finalization](release-finalization.md) for exact workflow runs, uncertain dispatch recovery and the full-release-alignment gate.
6. `npm run release:verify -- --version X.Y.Z` defaults to `github-site`, verifying the immutable candidate and live site and marking npm and registry-backed local hosts as `not-requested`. A public artifact mismatch or stale surface blocks completion even if main advances.

AAS npm publication is permanently disabled.

Report personal environment alignment separately. Pin authorized existing MCP host entries to the exact runtime version and distinguish a standalone handshake from an actual running-client reload.

For compatible catalog-only changes, dispatch `catalog-distribution.yml` on protected main with a unique revision. Verify published `catalog-release.json`, archive SRI and live descriptor. This path does not bump/publish runtime npm. Legacy runtime releases retain embedded catalogs; explicit independent revisions require the compatible runtime described in the descriptor.

## Full local release rehearsal

Before a publication attempt, use `npm run release:rehearse -- X.Y.Z --state-dir /absolute/private/completed-cycle` from a clean committed checkout descended from the main verified by that cycle (topic rehearsal is allowed, production preparation still requires exact verified main). It clones the committed source into a disposable directory, copies cycle state privately, removes the clone remote, and executes the same cycle admission, version/metadata generation, bounded convergence, snapshot sealing, packed-candidate script tests, web coverage/build and final clean-tree verification as preparation. It never pushes, opens a release PR, tags, publishes npm or deploys. The source checkout and original cycle state remain unchanged; temporary candidates are discarded on success and failure. GitHub reads and normal dependency installation remain necessary; no paid review service is invoked. A rehearsal receipt is diagnostic, not merge or publication authority. Main/head/body/CI drift still requires fresh cycle verification; do not loop the same failure.

The final sealed commit must be the commit tested by preparation. Do not amend it after tests. Convergence preserves the initial candidate committer timestamp because Docs lastmod derives from Git commit dates, and fails closed after the bounded settling passes. Cycle verification records the same normalized resolved-PR records consumed by release admission. A closed non-merged PR never records GitHub's synthetic merge SHA as a real merge.

If another release is active, implement and validate this tooling on a separate topic branch; do not merge it, update installed maintainer skills, or edit that release's state while its owner is working. Adopt through the protected source path after that work finishes, then synchronize the installed skill from the adopted source.
