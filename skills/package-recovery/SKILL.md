---
name: package-recovery
description: "Recover source files, assets and behavior from a packaged app, executable or compiled bundle when the original project is missing. Trace a feature, inventory what survived, and verify..."
category: developer-tools
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["reasoning", "blackice", "agent-discipline"]
---
# Recover a packaged application

Use when someone has a build, installer, executable or bundle and needs a resource, an explanation of a feature, or a reconstruction they can maintain.

1. Identify the exact build and the target. Record the version or a digest of the artifact, its platform and the feature or files the user needs. Work on a copy. An installer and its installed application can contain different files.
2. Inspect the container before reconstructing anything. A package manifest may identify the entry point and resource paths. In a web or Electron bundle, check for source maps that actually match that build and whether they contain original text. A map containing only paths and positions can locate code. It cannot supply a missing source file.
3. For a native binary, inspect its format, architecture, sections, symbols and resources with a reader available in the environment. Trace one relevant input or visible result through the smallest set of functions that explain it. Keep inferred names and types labeled as hypotheses. An export name can locate a routine without proving what it does.
4. Save recoverable files into a separate directory when extraction is requested. Retain their paths and identify each as directly extracted, reconstructed from evidence, or still missing. Distinguish an asset recovered intact from a recreation of its appearance.
5. For behavior that must be rebuilt, compare the same representative input and an alternate case against the reference build or a saved output. Record the inputs, expected result, observed result and unresolved differences. If only static inspection was possible, report exactly which link in the explanation remains untested.

For example, if a desktop export feature is missing its project, first look for the export template in resources and the menu handler in matching source maps. A byte-identical template can be delivered immediately even if the handler still needs reconstruction.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `rea-curation-20261204`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
