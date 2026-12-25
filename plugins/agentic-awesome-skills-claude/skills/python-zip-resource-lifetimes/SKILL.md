---
name: python-zip-resource-lifetimes
description: Fix Python package resource paths that disappear after importlib.resources.as_file exits. Verify filesystem consumers against a real zip import.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [python, packaging, zipimport, importlib, resources]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Python packaged resource lifetimes

An `importlib.resources` entry is a traversable resource. When an API needs a native path, `as_file()` makes one available for its context. Files extracted from an archive can disappear when that context exits.

## When to Use

- A resource-backed function succeeds from a source checkout and raises `FileNotFoundError` from a zip import or packaged application.
- A helper returns a `Path` created in `as_file()` and a caller uses it later.
- A parser, child process, or lazy reader opens a packaged resource after the initial setup function returns.

## Prerequisites

Identify the actual package loader, packaging layout, and Python version. Locate who owns each resource read and when that read finishes. Check that the data is present in the built artifact before debugging lifetime.

## 1. Trace the resource consumer

- Resolve the entry with `importlib.resources.files(package).joinpath(...)`. Confirm the distribution contains it and the reference is relative to the correct package.
- Determine whether the consumer accepts bytes, text, a stream, or only an OS path. Prefer `.read_bytes()`, `.read_text()`, or `.open()` when its contract supports them.
- Trace startup, deferred parsing, callbacks, and child-process behavior. A function that accepts a path can still read outside the call that received it.

## 2. Keep the path alive through its final use

- For a path-only consumer, hold the `as_file()` context until it has finished reading. Include the full lifetime of a lazy object or subprocess. Materialize a validated result inside the context when feasible.
- If ownership outlives that call, move the context to the longer-lived owner or copy into a deliberately owned workspace with cleanup. Preserve close ordering for consumers that keep handles open on Windows.
- Avoid deriving resources from the current working directory or treating the package's `__file__` as a guarantee of a filesystem directory.

## 3. Verify the packaged behavior

- Import from a real archive in an isolated process or fixture. Assert the loader, that the temporary path works during its context, and that the result can still be used after cleanup.
- Exercise the same API from an unpacked installation and the actual distribution form. Check delayed reads and paths containing spaces where the consumer can encounter them.
- Report which version and loader you exercised and any separate artifact packaging or loader issue.

## Example

Run the [zip resource lifetime fixture](references/read-the-resource-before-cleanup.md). It reproduces a lost path after context exit and returns a parsed value that remains usable.

## Limitations

- The fixture covers one file under `zipimport`. Directory resources, custom import hooks, namespace packages, external binary dependencies, and embedded application loaders need their own checks.
- Normal wheel installation often unpacks files. Verify the environment that actually uses a non-filesystem loader.

## Safety and Side Effects

Use an archive with known, synthetic contents. Importing code runs its module body. The example creates its own scratch archive and lets the resource context manage its temporary extracted file.

## Related Skills and Documentation

- [Python importlib.resources](https://docs.python.org/3.11/library/importlib.resources.html#importlib.resources.as_file)
- [Python zipimport](https://docs.python.org/3.11/library/zipimport.html)
- [Python Packaging](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/python-packaging/SKILL.md)
