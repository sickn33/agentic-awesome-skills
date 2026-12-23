# Category inference for new skills

Start with the [category review guide](categorization-implementation.md).
The two editorial files define the English vocabulary and reviewed
assignments. Skills can be discovered by their goal and by each relevant
technology without duplicating catalog entries.

For a new skill, [the index generator](../../tools/scripts/generate_index.py)
uses declared metadata, directory context and conservative inference until
a maintainer reviews its placement. A weak match can remain
`uncategorized`. Check the actual task and supported tools before recording
an assignment.

The [maintenance cycle](maintenance-cycle.md#classify-new-skills) proposes
placements at intake. Run `npm run maintenance:categories` to preview a source
branch. Use `-- --write` to record unambiguous placements. Generate a private
draft with `npm run --silent maintenance:categories -- --template`. Correct
the proposals, fill in any missing categories and add new technologies or
aliases. Leave `guideHashes` intact. The command rejects an outdated draft
if a new guide has changed or moved since review. After a rebase, generate
a fresh draft and verify the current guides. Apply the file with
`-- --write --decisions PATH` on an owner source branch. Use `-- --check`
to check coverage and catch unused technology names before preflight.

The [command](../../tools/scripts/auto_categorize_skills.py) only writes
the two editorial JSON files. It leaves skill text, plugin mirrors, release
snapshots and Core access decisions untouched.
