---
name: git-archive-attribute-verification
description: Fix Git source archives that include excluded files or omit required ones. Test committed export attributes against archive members from the release ref.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [git, gitattributes, archive, release, packaging]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Git archive attribute verification

Verify the source archive from the immutable release ref and the flags the publisher uses. A local attribute edit can make a working-tree preview pass while the committed release still has the wrong members.

## When to Use

- A tracked file intended only for development appears in a release ZIP or tarball.
- A local packaging run and a clean CI checkout produce different member lists.
- A change to `.gitattributes` adds or removes an `export-ignore` rule.

## Prerequisites

- The release ref, the actual archive producer, and the committed tree it reads.
- Required and excluded repository paths from the release contract.
- Git and Python 3.11 or later for the local example. No remote repository is required.

## 1. Establish which attributes the release reads

1. Resolve the tag or ref to the commit used for publishing. Inspect the relevant committed `.gitattributes` at the repository root and nearer the target paths.
2. Check user-local overrides such as `$GIT_DIR/info/attributes` and whether the publishing command enables `--worktree-attributes`. Local overrides can change the result for the same commit.
3. Confirm tracked paths independently with `git ls-tree -r --name-only <commit>`. An archive membership rule belongs in the attribute configuration used by the producer.

## 2. Correct the tracked attribute rule

- Set `export-ignore` for paths that the package contract excludes. Anchor or scope the pattern deliberately and check directories and their descendants.
- Commit the intended attribute configuration with the release changes so a fresh checkout can reproduce the selection.
- If the release ref already points to a different tree, verify the corrected candidate SHA before a normal release update. Keep the original archive and manifest available for comparison.

## 3. Verify the actual artifact

- Run the publication archive command against the exact commit or tag in a clean checkout or clone with the intended attributes. Preserve the actual flags, format and prefix.
- List members from the output without extracting it. Compare exact relative paths against required and excluded sets.
- Include a required file and a specifically excluded file in the regression check. If the producer is a hosting service, independently verify the downloaded archive whenever that is part of the release.

## Example

[Compare committed and working-tree attributes](references/compare-release-and-working-tree-archives.md) creates a local synthetic commit and proves how uncommitted attributes can mask the release error.

## Limitations

- The fixture uses local Git ZIP generation and one root file rule. Hosted archives, tar prefixes, submodules, LFS and other packaging tools need their own checks.
- The rule controls membership in a produced archive. Assess what the release contract requires before excluding files that are necessary for builds or licensing.

## Safety and Side Effects

The example creates local synthetic commits and ZIP files in a new scratch directory. It reads member names in place and runs entirely locally.

## Related Skills and Documentation

- [Git submodule release archive coverage](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/git-submodule-release-archive-coverage/SKILL.md) for required members from pinned submodules.
- [Git archive attributes](https://git-scm.com/docs/git-archive#ATTRIBUTES) for the source of attributes and `--worktree-attributes`.
- [Git attributes](https://git-scm.com/docs/gitattributes) for file patterns and attribute precedence.
