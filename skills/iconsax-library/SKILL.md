---
name: iconsax-library
description: Extensive icon library and AI-driven icon generation skill for premium UI/UX design.
risk: safe
source: community
date_added: "2026-03-07"
license: MIT
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/7c4c894a48654ecdc6a43fff17f6e9069ed4c2d2/LICENSE"
license_attribution: "Guide submitted by ziuus in PR #224. Retain LICENSE for the original contribution. Later AAS additions and third-party material have separate terms."
---

# Iconsax Library Skill

[Iconsax](https://iconsax.io/) is an intuitive and comprehensive icon library designed for modern digital products, offering a set of coordinated icon styles.

## Context

Use this skill to maintain visual consistency across an application with a coordinated icon set. The library is optimized for both designers and developers to create a distinctly premium feel.

## When to Use
Trigger this skill when:

- Designing or building highly crafted navigation menus, toolbars, and action buttons.
- You need an icon that is part of a cohesive, modern design system, moving away from stale, ubiquitous icons.
- Generating a custom, perfectly styled icon using **Iconsax AI** when a unique concept is required.

## Execution Workflow

1. **Identify Need**: Determine the concept the icon needs to represent.
2. **Choose Premium Style**: Select the style that matches the creative direction:
   - `Linear`: For ultra-minimalism and clarity.
   - `Bold`/`Bulk`: For solid weight and emphasis in premium dark modes.
   - `Two-tone`: For highly branded, colorful, and distinct aesthetics.
3. **Search or Generate**: Find the existing icon, or if it doesn't exist, use [Iconsax AI](https://app.iconsax.io/ai) to generate a custom variation that perfectly matches the chosen style.
4. **Integration**: Implementation using SVGs or web components, ensuring precise alignment and sizing.

Before integrating, verify the license for the specific icon source and retain required notices. Use a consistent size and stroke in the existing icon component. Mark purely decorative icons hidden from assistive technology and ensure icon-only buttons get accessible names. Check the smallest rendered size and all interactive states.

## Strict Rules

- Use the project's chosen icon system. Iconsax is an option when requested or compatible with that system; do not replace an existing library or buy/generate assets solely because this guide recommends it.
- **Strict Consistency**: Stick to ONE style (e.g., only "Two-tone") throughout a single project to maintain high-end polish.
- **Sizing & Alignment**: Use the design system's grid, stroke weight and optical alignment; 24x24 is a starting point, not a universal size or crispness guarantee.

## Example

**User request:**

> Design or building highly crafted navigation menus, toolbars, and action buttons.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.

Check asset and package licenses, inspect SVG content before embedding, and keep essential actions labeled and keyboard-accessible. Decorative icons should be hidden from assistive technology; meaningful icons need an accessible name. Hosted generation may transmit prompts and incur costs: use only an authorized provider and budget, and inspect the result.
