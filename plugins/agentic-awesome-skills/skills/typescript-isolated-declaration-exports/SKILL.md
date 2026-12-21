---
name: typescript-isolated-declaration-exports
description: Fix TypeScript exports that block isolated declaration emission. Verify emitted declarations and a downstream type check.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-04"
author: ShianMike
tags: [typescript, declaration-files, libraries, build, compatibility]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/7ffe1b4369f3d81eb89407cfbdd7febfa13364f2/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2823. Code and third-party material have separate terms."
---

# TypeScript isolated declaration exports

Give public exports enough type information to support declaration generation across file boundaries. Whole-program declaration emission can infer a public type from its implementation even when an isolated declaration build rejects the export.

## When to Use

- `isolatedDeclarations` reports that it cannot infer the type of an export or a value in its return expression.
- A package emits declarations with ordinary `tsc`, then fails when it opts into isolated declaration generation.
- You need to add explicit annotations while preserving the public return types consumers rely on.

## Prerequisites

- The package's installed compiler and effective declaration build configuration.
- The public entry points and a known-good consumer or previous declaration artifact for comparison.
- TypeScript 5.5 or later for `isolatedDeclarations`. The example uses a local project and PowerShell 7.

## 1. Find the public type that needs an annotation

1. Reproduce the package's normal declaration command and record its diagnostics.
2. Inspect `tsc --showConfig` for the actual declaration build, including inherited configurations. `isolatedDeclarations` adds export constraints when declaration generation is enabled.
3. Follow the failing compiler location to the export, then confirm its current public shape in the previous declaration artifact or a representative consumer.

## 2. Add a precise type at the export boundary

- Annotate the exported declaration using the existing API contract. A named exported interface or type can make a complex public result easier to review.
- Keep property types, overloads, generic constraints, discriminants, nullability and optionality relied on by callers. Type-check the implementation against the annotation.
- Verify re-exports and declaration-only dependencies from the actual consumer package. Keep a separate full type check when the build uses an independent or unchecked declaration emitter.

## 3. Check the artifact from a consumer

- Emit into a fresh output folder to prevent a stale declaration from hiding a failure.
- Point an independent consumer at the emitted `.d.ts` output folder. Include a known-valid call and a type assertion or rejected use that would reveal an accidentally widened contract.
- Verify the packaged entry points separately when a build step rewrites files or a package exports map controls resolution.

## Example

[Emit declarations for an annotated export](references/compile-the-declaration-consumer.md) compares ordinary and isolated emission for the same function and compiles a consumer of the corrected declaration.

## Limitations

- The fixture covers one exported function and direct local declaration resolution. Test package exports, project references and third-party emitters independently when they apply.
- Compiler diagnostics and behavior can vary by version. Run the package's pinned toolchain before changing an API.

## Safety and Side Effects

The example writes source, TypeScript configurations and output in a new scratch tree. A public annotation change can affect downstream types. Compare the emitted API and run consumer checks before publishing a package.

## Related Skills and Documentation

- [TypeScript expert](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/typescript-expert/SKILL.md) for diagnosing project-level compiler behavior.
- [TypeScript isolatedDeclarations](https://www.typescriptlang.org/tsconfig/isolatedDeclarations.html) for the export annotation requirement.
- [TypeScript 5.5 isolated declarations](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html#isolated-declarations) for the feature and its limits.
