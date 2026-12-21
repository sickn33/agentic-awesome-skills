---
name: rust-cargo-patch-resolution
description: Verify which Rust dependency Cargo selects after adding a patch. Reproduce lockfile retention and confirm the selected source with metadata and behavior.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-03"
tags: [rust, cargo, dependencies, lockfile, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Rust Cargo patch resolution

## When to Use

- A workspace adds a local `[patch]` entry and still builds the locked dependency.
- Cargo reports an unused patch after a local version or source changes.
- A test needs proof that a dependency's intended source and implementation are actually in use.

## Prerequisites

- Identify the workspace root, dependency source, resolved package ID, version requirement, and lockfile.
- Find the package manifest for the intended override and check its package name and version.
- Choose a command or test that can distinguish behavior in the intended implementation.

## Workflow

1. **Inspect the graph through the normal entry point.** Run `cargo metadata --format-version 1 --locked` with the relevant manifest and feature selection. Follow the consumer's resolved dependency edge to the exact package ID. Record its version, source, and manifest path. If Cargo needs to update the lockfile, the command returns no graph. Inspect the last matching manifest and lockfile in a separate checkout for a before comparison, or proceed with a deliberate lockfile update in step 3.
2. **Check where the patch applies.** Declare `[patch]` in the workspace root and use the dependency source it is meant to override. Check that the replacement's package name and version satisfy the dependency constraint and that its needed features exist.
3. **Reconcile the lockfile deliberately.** An eligible candidate can remain unused while the lockfile selects another version. A source change can also require a lockfile update when the version stays the same. Update the relevant package with `cargo update -p <package>`. For a versioned candidate, use `--precise <version>` when a specific compatible version is required. Review the lockfile diff and any dependency changes before repeating the locked inspection.
4. **Confirm both resolution and behavior.** Re-run locked metadata, look up the edge's package ID again, and verify the selected manifest path or source revision. Run the same consumer test and check for behavior unique to the intended implementation.
5. **Share a reproducible configuration.** Review whether the override path exists for collaborators and CI. Use the project's dependency policy when moving a temporary test patch into a shared configuration and lockfile.

## Example

Run [Verify the selected patch](references/verify-the-selected-patch.md). A synthetic workspace locks its baseline and then adds two local patch candidates. The compatible candidate stays unused until a targeted lockfile update. Locked metadata and runtime output both show the selected source.

## Limitations

- The fixture uses local path candidates and a single consumer. Git revisions, alternative registries, and multiple package IDs require their own resolution checks.
- Patch selection and feature resolution are distinct. Verify the actual feature set when it affects the behavior in question.
- Local absolute manifest paths are useful evidence on one machine. Use paths or revisions that others can reproduce when sharing them.

## Safety and Side Effects

- Run the example in an empty scratch Cargo project. It creates fixture manifests, a lockfile, and build artifacts.
- Review the replacement source before building it. Cargo dependencies may execute local build scripts during compilation.
- Confirm the precise package selection before updating a lockfile with several versions of the same package.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Systems programming Rust project](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/systems-programming-rust-project/SKILL.md)
- [Cargo dependency overrides](https://doc.rust-lang.org/cargo/reference/overriding-dependencies.html)
- [Cargo metadata](https://doc.rust-lang.org/cargo/commands/cargo-metadata.html)
- [Cargo update](https://doc.rust-lang.org/cargo/commands/cargo-update.html)
