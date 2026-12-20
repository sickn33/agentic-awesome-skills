# Web UI Designer Synthesis Rubric (`DESIGN.web.md`)

Use this rubric whenever the user selects `web` or `both`.

## 1. Core Visual Synthesis Principles

1. **Explicit User Preferences = Hard Constraints:** Any stated rule in the user's description or image notes (for example, "bottom navbar", "sharp 0px corners", "high-density dashboard") is mandatory in `DESIGN.web.md`.
2. **UI Screenshots (with or without notes) = Structural DNA:** Extract layout density, border thickness, corner radius system, shadow/elevation style, button hierarchy, and spacing rhythm.
3. **Mood / Nature / Photography Inspo = Atmosphere & Palette:** Translate into emotional tone, surface/accent color roles, contrast, and texture. Never prescribe literal clip-art or decorative nature graphics.
4. **Typography System:** Use exact user-provided font names when given. If the user delegates typography choices, select clean, widely available font pairings suited to the product tone and mark them as AI-chosen.
5. **Cross-Platform Consistency (`both`):** When also generating `DESIGN.mobile.md`, share the exact `theme_name`, `mode`, 6-digit `#RRGGBB` palette, font family names, and 1:1 `px` to `dp`/`pt` radius/border/spacing values.
6. **Iteration Discipline:** When updating an existing `DESIGN.web.md` from user feedback, preserve working visual DNA and apply targeted, coherent adjustments rather than reinventing the entire system.

---

## 2. Required `DESIGN.web.md` Structure

1. **YAML Frontmatter:**
   ```yaml
   ---
   platform: web
   theme_name: <Theme Name>
   mode: light | dark
   ---
   ```
2. **`# DESIGN.md — <Product / Theme Name>`** + concise **Visual Theme & Atmosphere** summary.
3. **`## Color Palette & Roles`**
   - Markdown table with columns: `Token | CSS Var | Hex | Semantic Role & Contrast`
   - Cover primary, secondary, tertiary, neutral, frame/tile backgrounds, borders, inputs, nav, text primary/muted, `on-*` contrast pairs, inverted surface/text, and destructive states.
   - Use 6-digit `#RRGGBB` hex strings for all color values.
4. **`## Typography Rules`**
   - Roles: `Headline`, `Body`, `Label`, `Mono` (when numbers/code appear)
   - Specify exact font family names, weights, sizes in `rem`/`px`, line-heights, letter-spacing, and text transforms.
5. **`## Shape, Borders & Elevation`**
   - Corner radii scale in `px` (frame, tile/card, button, input, pill/FAB, nav bar, icon button).
   - Border widths in `px` (tile, input, outlined button) and CSS `box-shadow` tokens.
6. **`## Component Stylings & Interaction States`**
   - Specs for Buttons (`Primary`, `Secondary`, `Inverted`, `Outlined`), Inputs, Cards, Navigation, and FABs (if used).
   - Must explicitly define **Default / Hover / Active-Pressed / Focus-Visible / Disabled** states.
7. **`## Layout Principles`**
   - CSS Grid / Flexbox structure, spacing scale in `px`/`rem`, max-width container rules, and responsive breakpoints.
8. **`## Do / Don't`**
   - Concrete, actionable guardrails for web coding agents.
