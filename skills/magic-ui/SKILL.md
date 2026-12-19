---
name: magic-ui
description: Use when adding, customizing or troubleshooting Magic UI components in React or Next.js with the shadcn registry.
category: development
risk: critical
source: https://github.com/magicuidesign/magicui/tree/e5cde3180ee339fccdebdd572cf0aaed60d0304f/skills/magic-ui
source_repo: magicuidesign/magicui
source_type: community
license: MIT
license_source: https://github.com/magicuidesign/magicui/blob/e5cde3180ee339fccdebdd572cf0aaed60d0304f/LICENSE.md
date_added: "2026-12-18"
author: Magic UI
tags: [react, nextjs, tailwindcss, shadcn]
metadata:
  short-description: Build and customize UIs with Magic UI components
---

# Magic UI

Use this skill when the task involves Magic UI components, animated UI sections, or converting static sections into interactive UI using the Magic UI registry.

## When to Use

Apply this skill when users ask to:

- Add a Magic UI component (for example: marquee, globe, blur-fade, shiny-button)
- Build a section with Magic UI effects (hero, testimonials, CTA, feature grid)
- Replace custom animation code with Magic UI components
- Troubleshoot installation/import issues for `@magicui/*`

## Safety and side effects

Review the CLI source and the selected registry entry before running commands. CLI requests send package and component names to npm and the registry. Keep private code and credentials out of requests. Ask for confirmation before running downloaded code, initializing shadcn or writing files. Installation can change project configuration, dependencies, styles and component files. Stop if a change would overwrite local work.

## Core Workflow

1. Define the UI outcome first.
  - Identify section type, tone, motion intensity, and responsive behavior.
  - Keep motion intentional; avoid stacking many high-motion effects in one viewport.

2. Confirm project prerequisites.
  - Project should be React/Next.js with Tailwind CSS.
  - Prefer the project's local `shadcn` binary (for example `pnpm exec shadcn` or `npx --no-install shadcn`) when installed; otherwise pin an explicit version instead of `@latest`.
  - shadcn must be initialized before adding registry components:
```bash
npx shadcn@4.24.1 init
```

3. Inspect and install the selected component(s).
  - Preview registry files or changes before writing to the project:
```bash
npx shadcn@4.24.1 view @magicui/<component-slug>
npx shadcn@4.24.1 add @magicui/<component-slug> --dry-run
```
  - Install with the local `shadcn` binary or the pinned CLI version:
```bash
npx shadcn@4.24.1 add @magicui/<component-slug>
```
  - Review fetched component files and diffs (for example via `git status` and `git diff`) to verify generated code, dependency changes, and CSS updates before integrating.

## Integration and verification

1. Integrate into the target section.
  - Import from the generated path (typically `@/components/ui/<component-slug>`).
  - Keep component APIs intact; prefer prop/className customization over rewriting internals.
  - If docs mention extra dependencies or CSS keyframes, add them during integration.

2. Validate quality before finishing.
  - Accessibility: semantic HTML, keyboard access, meaningful labels/text.
  - Responsiveness: check mobile layout and overflow behavior.
  - Performance: avoid unnecessary client-only wrappers and heavy animation stacking.
  - Maintainability: keep new code modular and consistent with existing project conventions.

## Examples

For a request to add a hover effect to a pricing card, preview `@magicui/magic-card` and check the dry run for file conflicts. After approval, run:
```bash
npx shadcn@4.24.1 add @magicui/magic-card
```

## References To Load On Demand

- For component choice, install shape, and dependency expectations:
  - Read `references/components.md`
- For section-level implementation patterns:
  - Read `references/recipes.md`

## Quick Component Selection Heuristics

- Social proof/logo rails: `marquee`, `avatar-circles`
- Hero visual impact: `globe`, `warp-background`, `animated-grid-pattern`
- Text animation: `blur-fade`, `text-animate`, `word-rotate`, `sparkles-text`
- CTA emphasis: `shiny-button`, `shimmer-button`, `rainbow-button`
- Ambient backgrounds: `grid-pattern`, `dot-pattern`, `particles`, `flickering-grid`, `dither`

Start with 1 core component + 1 supporting effect, then expand only if needed.

## Troubleshooting

- `components.json` or registry init error:
  - Run `npx shadcn@4.24.1 init` (or the project's local `shadcn` binary) in the project root.
- Import path mismatch (`@/` alias not configured):
  - Use the project's alias style or relative imports.
- Visual mismatch after install:
  - Check for required global CSS/keyframes listed in the component docs.
- Missing package errors:
  - Install dependencies listed in the component's manual installation steps.

## Limitations

These instructions assume React and Tailwind CSS. For a different stack, explain the mismatch before installing anything. Respect reduced motion preferences and keep content accessible when animation is disabled.

## Reference Links

- Magic UI docs: `https://magicui.design/docs`
- Component docs: `https://magicui.design/docs/components`
- Installation: `https://magicui.design/docs/installation`
- MCP setup (optional, for AI IDE workflows): `https://magicui.design/docs/mcp`
